/**
 * Trigger Evaluator — Edge Function
 * 
 * Inspired by Clawith's trigger_daemon.py (707 lines).
 * Evaluates all 6 trigger types: cron, once, interval, poll, on_message, webhook.
 * 
 * Features adopted from Clawith:
 * - Agent dedup window (30s)
 * - Cooldown enforcement
 * - Max fires with auto-disable
 * - Expiry (expires_at) with auto-disable
 * - Poll change detection (fire_on: "change" | "match")
 * - Webhook payload delivery
 * 
 * Designed to run on pg_cron every 15 seconds.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Dedup window: don't fire same trigger within 30 seconds
const DEDUP_WINDOW_MS = 30 * 1000;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Handle webhook delivery (POST with trigger_id and payload)
    if (req.method === 'POST') {
      let body: any = {};
      try { body = await req.json(); } catch (_) {}

      if (body.webhook_token) {
        return await handleWebhook(body);
      }
    }

    const now = new Date();
    const results = { evaluated: 0, fired: 0, expired: 0, disabled: 0 };

    // 1. Fetch all active, enabled triggers
    const { data: triggers, error } = await supabase
      .from('triggers')
      .select('*')
      .eq('status', 'active')
      .eq('is_enabled', true);

    if (error) throw error;

    for (const trigger of triggers || []) {
      results.evaluated++;

      // Check expiry
      if (trigger.expires_at && new Date(trigger.expires_at) < now) {
        await supabase.from('triggers').update({ status: 'expired', is_enabled: false }).eq('id', trigger.id);
        results.expired++;
        continue;
      }

      // Check max fires
      if (trigger.max_fires && (trigger.fire_count || 0) >= trigger.max_fires) {
        await supabase.from('triggers').update({ status: 'disabled', is_enabled: false }).eq('id', trigger.id);
        results.disabled++;
        continue;
      }

      // Dedup window
      if (trigger.last_fired) {
        const lastFired = new Date(trigger.last_fired);
        const cooldown = (trigger.cooldown_seconds || 30) * 1000;
        if (now.getTime() - lastFired.getTime() < Math.max(DEDUP_WINDOW_MS, cooldown)) {
          continue;
        }
      }

      // Evaluate by type
      let shouldFire = false;

      switch (trigger.type) {
        case 'cron':
        case 'interval': {
          // Check if next_fire is due
          if (trigger.next_fire && new Date(trigger.next_fire) <= now) {
            shouldFire = true;
          }
          break;
        }
        case 'once': {
          const at = trigger.config?.at;
          if (at && new Date(at) <= now && (trigger.fire_count || 0) === 0) {
            shouldFire = true;
          }
          break;
        }
        case 'poll': {
          shouldFire = await evaluatePoll(trigger, now);
          break;
        }
        case 'on_message': {
          // on_message triggers are fired by the agent-messages function
          // via a webhook-like internal callback. Skip tick-based evaluation.
          break;
        }
        case 'webhook': {
          // Webhooks are fired on POST receipt (handled above).
          // Check if there's a pending payload.
          if (trigger.config?._webhook_pending) {
            shouldFire = true;
          }
          break;
        }
      }

      if (shouldFire) {
        await fireTrigger(trigger, now);
        results.fired++;
      }
    }

    return new Response(JSON.stringify({
      success: true,
      ...results,
      timestamp: now.toISOString(),
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

// ─── Fire a trigger ────────────────────────────────────────────────

async function fireTrigger(trigger: any, now: Date) {
  // 1. Create a goal (same pattern as autonomous-runner)
  const goalId = `g_trigger_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  
  await supabase.from('goals').insert({
    id: goalId,
    title: `Trigger: ${trigger.name || trigger.type}`,
    description: JSON.stringify({
      trigger_id: trigger.id,
      trigger_type: trigger.type,
      agent_id: trigger.agent_id,
      config: trigger.config,
      reason: trigger.reason,
    }),
    status: 'active',
    progress: 0,
    tasks: 0,
    completed_tasks: 0,
    created_at: now.toISOString(),
  });

  // 2. Update trigger state
  const newFireCount = (trigger.fire_count || 0) + 1;
  const nextFire = calculateNextFire(trigger, now);

  const updatePayload: any = {
    last_fired: now.toISOString(),
    fire_count: newFireCount,
    next_fire: nextFire ? nextFire.toISOString() : null,
  };

  // Clear webhook pending flag
  if (trigger.type === 'webhook' && trigger.config?._webhook_pending) {
    const updatedConfig = { ...trigger.config, _webhook_pending: false };
    updatePayload.config = updatedConfig;
  }

  // Auto-disable if max fires reached
  if (trigger.max_fires && newFireCount >= trigger.max_fires) {
    updatePayload.status = 'disabled';
    updatePayload.is_enabled = false;
  }

  // Auto-disable 'once' triggers after first fire
  if (trigger.type === 'once') {
    updatePayload.status = 'fired';
    updatePayload.is_enabled = false;
  }

  await supabase.from('triggers').update(updatePayload).eq('id', trigger.id);

  // 3. Log activity event
  await supabase.from('activity_events').insert({
    actor: 'trigger-evaluator',
    actor_type: 'system',
    action: `Trigger "${trigger.name || trigger.type}" fired (${trigger.type}). Goal ${goalId} created.`,
    entity_type: 'trigger',
    entity_id: trigger.id,
    severity: 'info',
    timestamp: now.toISOString(),
  });

  // 4. Feed item
  await supabase.from('feed_items').insert({
    id: `f_trigger_${Date.now()}`,
    timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    type: 'trigger',
    message: `⚡ Trigger "${trigger.name || trigger.type}" fired → Goal ${goalId.slice(0, 12)}`,
    severity: 'info',
  });
}

// ─── Calculate next fire time ──────────────────────────────────────

function calculateNextFire(trigger: any, now: Date): Date | null {
  switch (trigger.type) {
    case 'interval': {
      const minutes = trigger.config?.minutes || 60;
      return new Date(now.getTime() + minutes * 60000);
    }
    case 'cron': {
      // Simplified: use 1 hour default. Production should use a cron parser.
      return new Date(now.getTime() + 60 * 60000);
    }
    case 'poll': {
      const intervalMin = trigger.config?.interval_min || 5;
      return new Date(now.getTime() + intervalMin * 60000);
    }
    default:
      return null;
  }
}

// ─── Poll evaluation (Clawith JSONPath pattern) ────────────────────

async function evaluatePoll(trigger: any, now: Date): Promise<boolean> {
  const cfg = trigger.config;
  if (!cfg?.url) return false;

  // Check interval
  if (trigger.next_fire && new Date(trigger.next_fire) > now) return false;

  try {
    // SSRF protection: block private IPs (Clawith pattern)
    const urlObj = new URL(cfg.url);
    const hostname = urlObj.hostname.toLowerCase();
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.startsWith('10.') ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('172.') ||
      hostname === '0.0.0.0'
    ) {
      return false;
    }

    const response = await fetch(cfg.url, {
      method: cfg.method || 'GET',
      headers: cfg.headers || {},
    });

    if (!response.ok) return false;

    const text = await response.text();

    // Simple JSONPath extraction (e.g., "$.status")
    let value = text;
    if (cfg.json_path) {
      try {
        const json = JSON.parse(text);
        const path = cfg.json_path.replace(/^\$\.?/, '').split('.');
        let current: any = json;
        for (const key of path) {
          current = current?.[key];
        }
        value = String(current ?? '');
      } catch (_) {
        value = text;
      }
    }

    if (cfg.fire_on === 'change') {
      const lastValue = cfg._last_value;
      if (lastValue !== undefined && lastValue !== value) {
        // Value changed — update stored value and fire
        await supabase.from('triggers').update({
          config: { ...cfg, _last_value: value },
          next_fire: calculateNextFire(trigger, now)?.toISOString(),
        }).eq('id', trigger.id);
        return true;
      }
      // Store initial value
      if (lastValue === undefined) {
        await supabase.from('triggers').update({
          config: { ...cfg, _last_value: value },
          next_fire: calculateNextFire(trigger, now)?.toISOString(),
        }).eq('id', trigger.id);
      }
      return false;
    }

    if (cfg.fire_on === 'match' && cfg.match_value) {
      return value === cfg.match_value;
    }

    // Default: fire if poll succeeded
    return true;

  } catch (_) {
    return false;
  }
}

// ─── Webhook handler ───────────────────────────────────────────────

async function handleWebhook(body: any) {
  const { webhook_token, payload } = body;

  // Find trigger by token
  const { data: triggers, error } = await supabase
    .from('triggers')
    .select('*')
    .eq('type', 'webhook')
    .eq('is_enabled', true);

  if (error) throw error;

  const matched = (triggers || []).find(
    (t: any) => t.config?.webhook_token === webhook_token
  );

  if (!matched) {
    return new Response(JSON.stringify({ error: 'Invalid webhook token' }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  // Store payload and mark as pending
  await supabase.from('triggers').update({
    config: { ...matched.config, _webhook_pending: true, _webhook_payload: payload },
  }).eq('id', matched.id);

  return new Response(JSON.stringify({ success: true, trigger_id: matched.id }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
