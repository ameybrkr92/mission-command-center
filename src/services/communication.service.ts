/**
 * Communication Service — Agent-to-agent messaging
 * 
 * Inspired by Clawith's A2A communication with relationship access
 * control, and Claw Empire's direct-chat system.
 */

import { supabase } from '@/lib/supabase';
import type { AgentMessage, AgentRelationship } from '@/types';

// ─── Message Queries ───────────────────────────────────────────────

export async function fetchMessages(filter?: {
  taskId?: string;
  agentId?: string;
  limit?: number;
}): Promise<AgentMessage[]> {
  let query = supabase.from('agent_messages').select('*').order('created_at', { ascending: true });
  if (filter?.taskId) query = query.eq('task_id', filter.taskId);
  if (filter?.agentId) {
    query = query.or(`from_agent.eq.${filter.agentId},to_agent.eq.${filter.agentId}`);
  }
  if (filter?.limit) query = query.limit(filter.limit);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function sendMessage(message: {
  from_agent: string;
  to_agent: string;
  content: string;
  message_type?: AgentMessage['message_type'];
  task_id?: string;
}): Promise<AgentMessage> {
  const { data, error } = await supabase
    .from('agent_messages')
    .insert({
      ...message,
      status: 'sent',
      created_at: new Date().toISOString(),
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ─── Relationship Queries (Clawith pattern) ────────────────────────

export async function fetchRelationships(agentId: string): Promise<AgentRelationship[]> {
  const { data, error } = await supabase
    .from('agent_relationships')
    .select('*')
    .or(`agent_a_id.eq.${agentId},agent_b_id.eq.${agentId}`);
  if (error) throw error;
  return data ?? [];
}

export async function canAgentMessage(fromId: string, toId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('agent_relationships')
    .select('can_message')
    .or(`and(agent_a_id.eq.${fromId},agent_b_id.eq.${toId}),and(agent_a_id.eq.${toId},agent_b_id.eq.${fromId})`)
    .single();
  if (error) return true; // Default to allowed if no relationship defined
  return data?.can_message ?? true;
}
