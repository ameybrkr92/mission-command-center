/**
 * Heartbeat Monitor — Edge Function
 * 
 * Inspired by Clawith's heartbeat protocol + Paperclip's heartbeat.ts (139KB).
 * 
 * Checks agent liveness by comparing last_heartbeat_at against threshold.
 * Marks agents as 'offline' if heartbeat is stale.
 * Creates budget incidents if spending anomalies detected.
 * 
 * Designed to run on a cron schedule (e.g., every 60 seconds via pg_cron).
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Default heartbeat timeout: 2 minutes
const HEARTBEAT_TIMEOUT_MS = 2 * 60 * 1000;

// Budget alert threshold: 80% utilization
const BUDGET_ALERT_THRESHOLD = 0.8;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const now = new Date();
    const results = { stale: 0, budgetAlerts: 0, revived: 0 };

    // 1. Fetch all agents
    const { data: agents, error } = await supabase
      .from('agents')
      .select('id, name, status, last_heartbeat_at, heartbeat_interval_seconds, budget_allocated, budget_spent');

    if (error) throw error;
    if (!agents || agents.length === 0) {
      return new Response(JSON.stringify({ success: true, message: 'No agents found' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    for (const agent of agents) {
      const lastHeartbeat = agent.last_heartbeat_at ? new Date(agent.last_heartbeat_at) : null;
      const timeoutMs = (agent.heartbeat_interval_seconds || 120) * 1000;

      // 2. Check heartbeat staleness
      if (lastHeartbeat && (now.getTime() - lastHeartbeat.getTime() > timeoutMs)) {
        if (agent.status === 'online' || agent.status === 'busy') {
          // Mark as offline
          await supabase.from('agents').update({ status: 'offline' }).eq('id', agent.id);

          // Log activity event
          await supabase.from('activity_events').insert({
            actor: 'heartbeat-monitor',
            actor_type: 'system',
            action: `Agent "${agent.name}" marked offline — no heartbeat for ${Math.round((now.getTime() - lastHeartbeat.getTime()) / 1000)}s`,
            entity_type: 'agent',
            entity_id: agent.id,
            severity: 'warning',
            timestamp: now.toISOString(),
          });

          // Feed item
          await supabase.from('feed_items').insert({
            id: `f_hb_${Date.now()}_${agent.id.slice(0, 4)}`,
            timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            type: 'agent',
            message: `⚠️ ${agent.name} went offline (heartbeat timeout)`,
            severity: 'warning',
          });

          results.stale++;
        }
      }

      // 3. Check budget utilization
      const allocated = Number(agent.budget_allocated) || 0;
      const spent = Number(agent.budget_spent) || 0;
      if (allocated > 0 && spent / allocated >= BUDGET_ALERT_THRESHOLD) {
        const pct = Math.round((spent / allocated) * 100);

        // Only create incident if one doesn't already exist (unresolved)
        const { data: existing } = await supabase
          .from('budget_incidents')
          .select('id')
          .eq('agent_id', agent.id)
          .eq('resolved', false)
          .limit(1);

        if (!existing || existing.length === 0) {
          await supabase.from('budget_incidents').insert({
            agent_id: agent.id,
            type: pct >= 100 ? 'limit_reached' : 'threshold_exceeded',
            amount: spent,
            description: `Agent "${agent.name}" budget at ${pct}% ($${spent.toFixed(2)} / $${allocated.toFixed(2)})`,
            resolved: false,
            created_at: now.toISOString(),
          });
          results.budgetAlerts++;
        }
      }
    }

    return new Response(JSON.stringify({
      success: true,
      checked: agents.length,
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
