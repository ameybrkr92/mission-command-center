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
    let body = {};
    if (req.method === 'POST') {
      try {
        body = await req.json();
      } catch (e) {
        // empty body allowed
      }
    }

    const url = new URL(req.url);
    const path = url.pathname.replace('/workflow-runner', '');

    // ==========================================
    // 1. START WORKFLOW
    // ==========================================
    if (path === '/start' || body.action === 'start') {
      const { workflow_id } = body;
      if (!workflow_id) throw new Error('workflow_id is required');

      // Create a Run
      const { data: run, error: runError } = await supabase
        .from('workflow_runs')
        .insert({ workflow_id, status: 'running', started_at: new Date().toISOString() })
        .select()
        .single();
      if (runError) throw runError;

      // Get Steps
      const { data: steps } = await supabase.from('workflow_steps').select('*').eq('workflow_id', workflow_id);
      
      // Create Workflow Tasks
      const tasksToInsert = (steps || []).map(step => ({
        workflow_run_id: run.id,
        step_key: step.step_key,
        status: 'pending'
      }));

      if (tasksToInsert.length > 0) {
        await supabase.from('workflow_tasks').insert(tasksToInsert);
      } else {
        await supabase.from('workflow_runs').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', run.id);
        return new Response(JSON.stringify({ success: true, message: 'Workflow has no steps.' }), { headers: corsHeaders });
      }

      // Automatically set any linked pending objectives to active
      await supabase.from('objectives')
        .update({ status: 'active', progress: 0 })
        .eq('workflow_id', workflow_id)
        .eq('status', 'pending');

      // Advance
      const advanced = await advanceWorkflow(run.id);

      return new Response(JSON.stringify({ success: true, run_id: run.id, advanced }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ==========================================
    // 2. WAKE FROM OPENCLAW / INTEGRATION LAYER
    // ==========================================
    if (body.action === 'evaluate_goal') {
       const goalId = body.goal_id;
       const { data: goal } = await supabase.from('goals').select('status').eq('id', goalId).single();
       
       if (goal && (goal.status === 'completed' || goal.status === 'failed')) {
         const { data: wfTask } = await supabase.from('workflow_tasks').select('*').eq('goal_id', goalId).single();
         if (wfTask) {
           await supabase.from('workflow_tasks').update({
             status: goal.status,
             completed_at: new Date().toISOString()
           }).eq('id', wfTask.id);

           await advanceWorkflow(wfTask.workflow_run_id);
         }
       }
       return new Response(JSON.stringify({ success: true, processed: 'evaluate_goal' }), { headers: corsHeaders });
    }

    // ==========================================
    // 3. MANUAL ADVANCE
    // ==========================================
    if (path === '/advance' || body.action === 'advance') {
       const advanced = await advanceWorkflow(body.run_id);
       return new Response(JSON.stringify({ success: true, advanced }), { headers: corsHeaders });
    }

    return new Response(JSON.stringify({ success: true, message: 'Route not found' }), { headers: corsHeaders });

  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});


/**
 * Evaluates the DAG for a given workflow run and fires goals for ready steps.
 * CRITICAL BOUNDARY: Generates GOALS, does NOT select agents or execute task logic.
 */
async function advanceWorkflow(runId: string) {
  // 1. Fetch the Run
  const { data: run } = await supabase.from('workflow_runs').select('*').eq('id', runId).single();
  if (!run || run.status !== 'running') return 0;

  // 2. Fetch all workflow_tasks for this run
  const { data: wfTasks, error: tErr } = await supabase.from('workflow_tasks').select('*').eq('workflow_run_id', runId);
  if (tErr || !wfTasks) return 0;

  // 3. Fetch all step definitions for this workflow
  const { data: steps } = await supabase.from('workflow_steps').select('*').eq('workflow_id', run.workflow_id);
  const stepsMap = new Map((steps || []).map(s => [s.step_key, s]));

  // Evaluate state
  let failed = false;
  let allCompleted = true;
  let advancedCount = 0;

  for (const task of wfTasks) {
    if (task.status === 'failed') {
      failed = true;
      break; 
    }
    if (task.status !== 'completed') {
      allCompleted = false;
    }
  }

  // Handle workflow failure
  if (failed) {
    await supabase.from('workflow_runs').update({ status: 'failed', completed_at: new Date().toISOString() }).eq('id', runId);
    await supabase.from('objectives').update({ status: 'failed' }).eq('workflow_id', run.workflow_id).eq('status', 'active');
    return 0;
  }

  // Handle workflow completion
  if (allCompleted) {
    await supabase.from('workflow_runs').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', runId);
    await supabase.from('objectives').update({ status: 'completed', progress: 100 }).eq('workflow_id', run.workflow_id).eq('status', 'active');
    return 0;
  }

  // Map of step_key -> task status
  const statuses = new Map(wfTasks.map(t => [t.step_key, t.status]));

  // Find tasks that are pending, but dependencies are all completed
  for (const task of wfTasks) {
    if (task.status === 'pending') {
      const stepDef = stepsMap.get(task.step_key);
      if (!stepDef) continue;

      const deps = stepDef.depends_on || [];
      const dependenciesMet = deps.every((d: string) => statuses.get(d) === 'completed');

      if (dependenciesMet) {
        // Unlock this step! 

        // 1. Generate Goal ID
        const goalId = `g_wf_${Date.now()}_${task.step_key}`;
        
        // 2. Create the Goal in Supabase
        const payload = JSON.stringify({
          workflow_run_id: runId,
          step_key: task.step_key,
          workflow_task_id: task.id
        });

        const goalPayload = {
          id: goalId,
          title: `Workflow Step: ${stepDef.name || task.step_key}`,
          description: payload,
          status: 'active',
          progress: 0,
          tasks: 0,
          completedTasks: 0,
          createdAt: new Date().toISOString()
        };

        const { error: goalErr } = await supabase.from('goals').insert(goalPayload);
        
        if (!goalErr) {
          // 3. Mark the workflow_task as running
           await supabase.from('workflow_tasks').update({ 
             status: 'running', 
             goal_id: goalId,
             started_at: new Date().toISOString()
           }).eq('id', task.id);
           
           advancedCount++;

           // Log in feed
           await supabase.from('feed_items').insert({
             id: `f_wf_${Date.now()}_${Math.random()}`,
             timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
             type: 'goal',
             message: `[Workflow] Spawned Goal for step: ${stepDef.name}`,
             severity: 'info'
           });
        }
      }
    }
  }

  return advancedCount;
}
