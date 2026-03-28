/**
 * Webhook Dispatcher — Edge Function
 * 
 * Inspired by OpenClaw MC's dispatch.py (9.6KB) + queue.py (5KB).
 * 
 * Delivers webhook payloads to registered URLs with:
 * - Retry logic with exponential backoff
 * - Failure counting
 * - HMAC signature verification
 * - Activity event logging
 * 
 * Called when relevant events occur (approval resolved, task completed, etc.)
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    let body: any = {};
    try { body = await req.json(); } catch (_) {}

    const { event_type, entity_type, entity_id, payload } = body;

    if (!event_type) {
      return new Response(JSON.stringify({ error: 'event_type required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 1. Find all active webhooks subscribed to this event
    const { data: webhooks, error } = await supabase
      .from('webhooks')
      .select('*')
      .eq('is_active', true)
      .contains('events', [event_type]);

    if (error) throw error;
    if (!webhooks || webhooks.length === 0) {
      return new Response(JSON.stringify({ success: true, delivered: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Dispatch to each webhook
    const now = new Date();
    const results = [];

    for (const webhook of webhooks) {
      const deliveryPayload = {
        event_type,
        entity_type: entity_type || null,
        entity_id: entity_id || null,
        data: payload || {},
        timestamp: now.toISOString(),
        webhook_id: webhook.id,
      };

      const success = await deliverWithRetry(webhook, deliveryPayload);

      // 3. Update webhook state
      if (success) {
        await supabase.from('webhooks').update({
          last_delivered_at: now.toISOString(),
        }).eq('id', webhook.id);
      } else {
        const newFailureCount = (webhook.failure_count || 0) + 1;
        const updates: any = { failure_count: newFailureCount };

        // Auto-disable after 10 consecutive failures
        if (newFailureCount >= 10) {
          updates.is_active = false;
        }

        await supabase.from('webhooks').update(updates).eq('id', webhook.id);
      }

      results.push({ webhook_id: webhook.id, url: webhook.url, success });
    }

    // 4. Log activity
    await supabase.from('activity_events').insert({
      actor: 'webhook-dispatcher',
      actor_type: 'system',
      action: `Dispatched "${event_type}" to ${results.length} webhook(s). ${results.filter(r => r.success).length} succeeded.`,
      entity_type: entity_type || 'webhook',
      entity_id: entity_id || 'system',
      severity: results.every(r => r.success) ? 'info' : 'warning',
      timestamp: now.toISOString(),
    });

    return new Response(JSON.stringify({
      success: true,
      delivered: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results,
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

// ─── Deliver with retry (OpenClaw MC pattern) ──────────────────────

async function deliverWithRetry(webhook: any, payload: any): Promise<boolean> {
  const bodyStr = JSON.stringify(payload);

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'User-Agent': 'MissionControl-Webhook/1.0',
        'X-Webhook-Id': webhook.id,
      };

      // HMAC signature if secret is configured
      if (webhook.secret) {
        const encoder = new TextEncoder();
        const key = await crypto.subtle.importKey(
          'raw',
          encoder.encode(webhook.secret),
          { name: 'HMAC', hash: 'SHA-256' },
          false,
          ['sign']
        );
        const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(bodyStr));
        const hexSignature = Array.from(new Uint8Array(signature))
          .map(b => b.toString(16).padStart(2, '0'))
          .join('');
        headers['X-Webhook-Signature'] = `sha256=${hexSignature}`;
      }

      const response = await fetch(webhook.url, {
        method: 'POST',
        headers,
        body: bodyStr,
        signal: AbortSignal.timeout(10000), // 10s timeout
      });

      if (response.ok) return true;

      // Non-retryable status codes
      if (response.status >= 400 && response.status < 500 && response.status !== 429) {
        return false;
      }

    } catch (_) {
      // Network error, retry
    }

    // Exponential backoff
    if (attempt < MAX_RETRIES - 1) {
      await new Promise(r => setTimeout(r, BASE_DELAY_MS * Math.pow(2, attempt)));
    }
  }

  return false;
}
