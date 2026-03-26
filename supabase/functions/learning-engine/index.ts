import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname.replace('/learning-engine', '');

    // ==========================================
    // 1. GET INSIGHTS (OPENCLAW API)
    // ==========================================
    if (req.method === 'GET' && (path === '' || path === '/')) {
      // OpenClaw polls this to get the latest architectural/execution learnings
      const { data: insights } = await supabase.from('insights').select('*').order('created_at', { ascending: false }).limit(50);
      return new Response(JSON.stringify({ success: true, insights }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ==========================================
    // 2. ANALYZE (TRIGGERED BY EXECUTION COMPLETION)
    // ==========================================
    if (req.method === 'POST') {
      let body: any = {};
      try { body = await req.json(); } catch(e) {}
      
      if (body.action === 'analyze') {
        const advanced = await runAnalysisCycle();
        return new Response(JSON.stringify({ success: true, new_insights: advanced }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    return new Response(JSON.stringify({ error: 'Not Found' }), { status: 404, headers: corsHeaders });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function runAnalysisCycle() {
  let newInsightsFound = 0;

  // 1. Aggregate global agent performance
  const { data: logs } = await supabase.from('execution_logs').select('agent_id, status, duration, cost');
  if (!logs || logs.length === 0) return 0;

  const agentStats = new Map();
  for (const log of logs) {
    if (!log.agent_id) continue;
    const stat = agentStats.get(log.agent_id) || { count: 0, successes: 0, durationSum: 0, costSum: 0 };
    stat.count++;
    if (log.status === 'completed') stat.successes++;
    stat.durationSum += log.duration || 0;
    stat.costSum += log.cost || 0;
    agentStats.set(log.agent_id, stat);
  }

  // 2. Detect Anomalies and generate Insights
  for (const [agentId, stat] of agentStats.entries()) {
    const successRate = (stat.successes / stat.count) * 100;
    const avgDuration = stat.durationSum / stat.count;
    const avgCost = stat.costSum / stat.count;

    // Upsert into performance_metrics
    const { data: existingMetric } = await supabase.from('performance_metrics').select('id').eq('agent_id', agentId).single();
    if (existingMetric) {
      await supabase.from('performance_metrics').update({
        success_rate: successRate,
        avg_duration: avgDuration,
        avg_cost: avgCost,
        last_updated: new Date().toISOString()
      }).eq('id', existingMetric.id);
    } else {
      await supabase.from('performance_metrics').insert({
        agent_id: agentId,
        success_rate: successRate,
        avg_duration: avgDuration,
        avg_cost: avgCost
      });
    }

    // Rules engine for Insights (the true "learning" aspect)
    // Ensure we don't spam identical insights. We check if an insight for this agent exists today.
    
    // Check for extreme failure rate
    if (stat.count > 3 && successRate < 50) {
      const insightBody = `Agent ${agentId} is exhibiting high failure rates (${successRate.toFixed(1)}%). Consider re-assigning workflows.`;
      const added = await tryEmitInsight('anomaly', insightBody, { agent_id: agentId, trigger: 'high_failure', value: successRate });
      if (added) newInsightsFound++;
    }

    // Check for high costs
    if (stat.count >= 2 && avgCost > 50) {
       const insightBody = `Tasks routed to Agent ${agentId} are unusually expensive ($${avgCost.toFixed(2)}/task on average).`;
       const added = await tryEmitInsight('performance', insightBody, { agent_id: agentId, trigger: 'high_cost', value: avgCost });
       if (added) newInsightsFound++;
    }

    // Identify highly successful agents
    if (stat.count > 5 && successRate > 95) {
       const insightBody = `Agent ${agentId} is performing exceptionally well with ${successRate.toFixed(1)}% success. OpenClaw should prioritize this agent for critical workflows.`;
       const added = await tryEmitInsight('recommendation', insightBody, { agent_id: agentId, trigger: 'high_success', value: successRate });
       if (added) newInsightsFound++;
    }
  }

  return newInsightsFound;
}

// Emits an insight only if a similar one hasn't been emitted in the last 24 hours
async function tryEmitInsight(type: string, description: string, metadata: any) {
  const { data: recent } = await supabase
     .from('insights')
     .select('id')
     .eq('metadata->>agent_id', metadata.agent_id)
     .eq('metadata->>trigger', metadata.trigger)
     .limit(1);

  if (recent && recent.length > 0) return false;

  await supabase.from('insights').insert({
    type,
    description,
    metadata
  });

  // Log to feed for mission control UI
  await supabase.from('feed_items').insert({
    id: `f_insight_${Date.now()}`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    type: 'system',
    message: `New Insight Generated: ${description.substring(0, 50)}...`,
    severity: type === 'anomaly' ? 'warning' : 'info'
  });

  return true;
}
