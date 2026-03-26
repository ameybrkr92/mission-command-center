import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Extremely simple cron/interval calculation since Deno runtime might have limits on node modules
function calculateNextRun(triggerType: string, config: any): Date | null {
  const now = new Date();
  
  if (triggerType === 'interval' && config.minutes) {
    return new Date(now.getTime() + config.minutes * 60000);
  }
  
  if (triggerType === 'cron' && config.cron) {
    // For simplicity without importing a cron parser: run next hour if it's hourly, next day if daily.
    // In a real prod env, import 'https://deno.land/x/cron/mod.ts'
    // Hacky fallback for demo/seed data:
    if (config.cron === '0 9 * * *') {
      const nextDate = new Date();
      nextDate.setDate(now.getDate() + (now.getHours() >= 9 ? 1 : 0));
      nextDate.setHours(9, 0, 0, 0);
      return nextDate;
    }
    // Default fallback: 1 hour
    return new Date(now.getTime() + 60 * 60000);
  }
  
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    let body = {};
    if (req.method === 'POST') {
      try {
        body = await req.json();
      } catch (e) {
        // empty body allowed for cron
      }
    }

    // Is this an event-driven trigger?
    // Body from Supabase DB Trigger looks like { type: 'UPDATE', record: { ... } }
    if (body.type && body.table === 'tasks') {
      const task = body.record;
      // Find event triggers matching this outcome
      const eventType = task.status === 'failed' ? 'task_failed' : task.status === 'completed' ? 'task_completed' : null;
      
      if (eventType) {
        const { data: triggers } = await supabase
          .from('autonomous_triggers')
          .select('*')
          .eq('status', 'active')
          .eq('trigger_type', 'event');
          
        const matchingTriggers = (triggers || []).filter(t => t.trigger_config?.event_type === eventType);
        
        for (const trigger of matchingTriggers) {
          await executeTrigger(trigger, { original_task: task.id, ...body });
        }
      }
      
      return new Response(JSON.stringify({ success: true, processed: 'events' }), { headers: corsHeaders });
    }

    // TIME-BASED RUN (cron / interval)
    // Fetch triggers due for execution
    const now = new Date().toISOString();
    const { data: dueTriggers, error } = await supabase
      .from('autonomous_triggers')
      .select('*')
      .eq('status', 'active')
      .in('trigger_type', ['cron', 'interval'])
      .lte('next_run_at', now);

    if (error) throw error;
    
    const executed = [];
    for (const trigger of dueTriggers || []) {
      const success = await executeTrigger(trigger, body);
      executed.push({ id: trigger.id, success });
    }
    
    // Also fetch triggers that have NEVER run (next_run_at is null) and schedule their first run
    const { data: uninitialized } = await supabase
      .from('autonomous_triggers')
      .select('*')
      .eq('status', 'active')
      .in('trigger_type', ['cron', 'interval'])
      .is('next_run_at', null);
      
    for (const trigger of uninitialized || []) {
      const nextRun = calculateNextRun(trigger.trigger_type, trigger.trigger_config);
      if (nextRun) {
        await supabase
          .from('autonomous_triggers')
          .update({ next_run_at: nextRun.toISOString() })
          .eq('id', trigger.id);
      }
    }

    return new Response(JSON.stringify({ success: true, executed: executed.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function executeTrigger(trigger: any, context: any) {
  try {
    // 1. Resolve agent id for task
    // Try to find exact agent id by name, fallback to a mock id
    const { data: agents } = await supabase.from('agents').select('id, name').eq('name', trigger.agent).limit(1);
    const agentId = agents?.[0]?.id || `a_${Date.now()}`;

    // 2. Generate task payload
    const taskPayload = {
      title: `AutoTask: ${trigger.name}`,
      agent_id: agentId,
      endpoint: trigger.endpoint,
      payload: trigger.input_template || {},
      context: context
    };

    // 3. Send to OpenClaw / integration layer (or insert straight to db to act as orchestrator)
    // Since this is the integration layer, we push straight into the openclaw integration endpoint
    // so it handles logging, etc.
    const openclawEndpoint = `${supabaseUrl}/functions/v1/openclaw-integration/tasks`;
    const response = await fetch(openclawEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseServiceKey}`
      },
      body: JSON.stringify(taskPayload)
    });
    
    let resultMessage = 'Success';
    let taskId = null;
    
    if (response.ok) {
        const body = await response.json();
        taskId = body.task?.id;
    } else {
        resultMessage = `HTTP ${response.status}: ${await response.text()}`;
    }

    // 4. Log Execution
    await supabase.from('trigger_logs').insert({
      trigger_id: trigger.id,
      task_id: taskId,
      status: response.ok ? 'success' : 'error',
      result: resultMessage
    });

    // 5. Update next run
    const nextRun = calculateNextRun(trigger.trigger_type, trigger.trigger_config);
    await supabase.from('autonomous_triggers').update({
      last_run_at: new Date().toISOString(),
      next_run_at: nextRun ? nextRun.toISOString() : null
    }).eq('id', trigger.id);
    
    return true;

  } catch (e: any) {
    // Log failure
    await supabase.from('trigger_logs').insert({
      trigger_id: trigger.id,
      status: 'error',
      result: e.message
    });
    return false;
  }
}
