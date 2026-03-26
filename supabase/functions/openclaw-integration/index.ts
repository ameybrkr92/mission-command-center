import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname.replace('/openclaw-integration', '');
    
    // Parse JSON body if present
    let body = {};
    if (req.method === 'POST') {
      try {
        body = await req.json();
      } catch (e) {
        // body might be empty
      }
    }

    // ROUTING
    
    // 1. POST /tasks (OpenClaw assigns a task to an agent)
    if (path === '/tasks' && req.method === 'POST') {
      const { id, title, agent_id, endpoint, goal_id, priority, payload } = body;
      
      // Get agent info for the name
      const { data: agent } = await supabase.from('agents').select('name').eq('id', agent_id).single();
      const agentName = agent?.name || 'Unknown Agent';

      const task = {
        id: id || `t${Date.now()}`,
        title: title || 'Assigned Task',
        goal_id: goal_id || 'g1',
        agent_id: agent_id,
        agent_name: agentName,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from('tasks').insert(task);
      if (error) throw error;

      // Add to feed
      await supabase.from('feed_items').insert({
        id: `f${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        type: 'system',
        message: `OpenClaw assigned task to ${agentName}`,
        severity: 'info'
      });

      return new Response(JSON.stringify({ success: true, task }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. POST /callback (Agent completes/fails a task)
    if (path === '/callback' && req.method === 'POST') {
      const { task_id, status, output, duration, cost, logs } = body;

      const updates = {
        status,
        output,
        duration,
        cost,
        updated_at: new Date().toISOString(),
      };

      const { data: task, error } = await supabase
        .from('tasks')
        .update(updates)
        .eq('id', task_id)
        .select()
        .single();
        
      if (error) throw error;

      // Create a memory entry
      await supabase.from('agent_memory').insert({
        id: `m${Date.now()}`,
        agent_id: task.agent_id,
        timestamp: new Date().toISOString(),
        type: 'task_output',
        content: `Task "${task.title}": ${status}. ${output || ''}`
      });

      // Update agent stats conditionally
      if (status === 'completed') {
        const { data: agent } = await supabase.from('agents').select('tasks_completed, xp').eq('id', task.agent_id).single();
        if (agent) {
          await supabase.from('agents').update({
            tasks_completed: agent.tasks_completed + 1,
            xp: agent.xp + 100,
            status: 'online'
          }).eq('id', task.agent_id);
        }
      } else if (status === 'failed') {
        await supabase.from('agents').update({ status: 'error' }).eq('id', task.agent_id);
      }

      // Roll up to goals
      const { data: allTasks } = await supabase.from('tasks').select('status').eq('goal_id', task.goal_id);
      const isGoalComplete = (allTasks || []).every((t: any) => t.status === 'completed');
      const hasFailed = (allTasks || []).some((t: any) => t.status === 'failed');

      let targetGoalStatus = null;
      if (hasFailed) targetGoalStatus = 'failed';
      else if (isGoalComplete && allTasks?.length > 0) targetGoalStatus = 'completed';

      if (targetGoalStatus) {
         // Update Goal
         await supabase.from('goals').update({ status: targetGoalStatus }).eq('id', task.goal_id);
         
         // Notify Workflow Runner
         try {
           fetch(`${supabaseUrl}/functions/v1/workflow-runner`, {
             method: 'POST',
             headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${supabaseServiceKey}` },
             body: JSON.stringify({ action: 'evaluate_goal', goal_id: task.goal_id })
           }).catch(console.error); // fire and forget
         } catch (e) {
             console.error('Failed to wake workflow runner:', e);
         }
      }

      // Add to execution logs (Learning Layer)
      if (status === 'completed' || status === 'failed') {
         // Resolve workflow_id if it was part of a workflow
         let workflowId = null;
         const { data: wfTask } = await supabase.from('workflow_tasks').select('workflow_run_id').eq('goal_id', task.goal_id).single();
         if (wfTask) {
           const { data: wfRun } = await supabase.from('workflow_runs').select('workflow_id').eq('id', wfTask.workflow_run_id).single();
           if (wfRun) workflowId = wfRun.workflow_id;
         }

         await supabase.from('execution_logs').insert({
           task_id: task.id,
           workflow_id: workflowId,
           agent_id: task.agent_id,
           status: status,
           duration: Number(duration) || 0,
           cost: Number(cost) || 0
         });
         
         // Wake up Learning Engine async
         try {
           fetch(`${supabaseUrl}/functions/v1/learning-engine`, {
             method: 'POST',
             headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${supabaseServiceKey}` },
             body: JSON.stringify({ action: 'analyze' })
           }).catch(console.error); // fire and forget
         } catch(e) {}
      }

      // Add to feed
      await supabase.from('feed_items').insert({
        id: `f${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        type: 'task',
        message: `Task ${status}: ${task.title}`,
        severity: status === 'completed' ? 'success' : 'error'
      });

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 3. POST /heartbeat (Agent reports status)
    if (path === '/heartbeat' && req.method === 'POST') {
      const { agent_id, status, timestamp, metrics, current_task_id } = body;

      const { data: agent } = await supabase
        .from('agents')
        .update({ status, last_seen: 'now' })
        .eq('id', agent_id)
        .select()
        .single();

      if (agent && status === 'error') {
         await supabase.from('feed_items').insert({
          id: `f${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          type: 'agent',
          message: `${agent.name} reported ERROR state`,
          severity: 'error'
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 4. POST /approvals (Agent requests human approval)
    if (path === '/approvals' && req.method === 'POST') {
      const { action, requested_by, agent_id, risk, details } = body;
      
      const { data: agent } = await supabase.from('agents').select('name').eq('id', agent_id).single();
      const agentName = agent?.name || 'Unknown Agent';

      const approval = {
        id: `ap${Date.now()}`,
        action,
        requested_by,
        agent_id,
        agent_name: agentName,
        risk: risk || 'medium',
        timestamp: new Date().toISOString(),
        details: details || '',
        status: 'pending'
      };

      await supabase.from('approvals').insert(approval);

      // Add to feed
      await supabase.from('feed_items').insert({
        id: `f${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        type: 'system',
        message: `Approval Required: ${action}`,
        severity: risk === 'critical' ? 'error' : risk === 'high' ? 'warning' : 'info'
      });

      return new Response(JSON.stringify({ success: true, id: approval.id }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Fallback
    return new Response(JSON.stringify({ error: 'Route not found or method not allowed' }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
