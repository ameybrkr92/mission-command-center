import "https://esm.sh/@supabase/supabase-js@2";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );

    const url = new URL(req.url);

    // GET /agent-messages?task_id=XYZ&to_agent=ABC
    if (req.method === 'GET') {
      const taskId = url.searchParams.get('task_id');
      const toAgent = url.searchParams.get('to_agent');

      let query = supabaseClient.from('agent_messages').select('*').order('created_at', { ascending: false });
      
      if (taskId) query = query.eq('task_id', taskId);
      if (toAgent) query = query.eq('to_agent', toAgent);

      const { data, error } = await query.limit(50);
      
      if (error) throw error;

      return new Response(JSON.stringify({ success: true, messages: data }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    // POST /agent-messages
    if (req.method === 'POST') {
      const body = await req.json();
      const { from_agent, to_agent, task_id, payload } = body;

      if (!from_agent || !to_agent || !payload) {
        throw new Error('Missing required fields: from_agent, to_agent, payload');
      }

      const { data, error } = await supabaseClient
        .from('agent_messages')
        .insert({
          from_agent,
          to_agent,
          task_id: task_id || null,
          payload,
          status: 'sent'
        })
        .select()
        .single();
        
      if (error) throw error;
      
      // Since Realtime is enabled, 'MESSAGE_SENT' equivalent is broadcast directly by PostgREST
      // We don't need a side-channel broadcast, but we can emit a log if needed.

      return new Response(JSON.stringify({ success: true, message: data }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 201,
      });
    }

    throw new Error(`Method ${req.method} not supported`);
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
