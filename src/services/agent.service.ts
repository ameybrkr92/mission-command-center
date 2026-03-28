/**
 * Agent Service — Domain service for agent operations
 * 
 * Inspired by Paperclip's agent management (24KB service) and 
 * Clawith's agent_manager (13KB).
 * 
 * This service encapsulates all agent-related Supabase operations.
 */

import { supabase } from '@/lib/supabase';
import type { Agent, AgentConfigRevision, MemoryEntry } from '@/types';

// ─── DB Row Transformers ───────────────────────────────────────────

export function dbAgentToAgent(row: any, memories: MemoryEntry[] = []): Agent {
  return {
    id: row.id,
    name: row.name,
    endpoint: row.endpoint,
    capabilities: row.capabilities ?? [],
    skills: row.skills ?? [],
    status: row.status,
    lastSeen: row.last_seen,
    tasksCompleted: row.tasks_completed,
    uptime: row.uptime,
    role: row.role,
    department: row.department,
    reportsTo: row.reports_to,
    budget: {
      allocated: Number(row.budget_allocated),
      spent: Number(row.budget_spent),
      currency: row.budget_currency,
    },
    xp: row.xp,
    level: row.level,
    memory: memories,
    avatar_emoji: row.avatar_emoji,
    last_heartbeat_at: row.last_heartbeat_at,
    config_revision: row.config_revision,
    primary_model_id: row.primary_model_id,
    cli_provider: row.cli_provider,
    api_provider_id: row.api_provider_id,
    is_board_lead: row.is_board_lead,
    board_id: row.board_id,
  };
}

// ─── Queries ───────────────────────────────────────────────────────

export async function fetchAgents(): Promise<Agent[]> {
  const [agentsRes, memoryRes] = await Promise.all([
    supabase.from('agents').select('*'),
    supabase.from('agent_memory').select('*').order('timestamp', { ascending: false }),
  ]);

  if (agentsRes.error) throw agentsRes.error;
  if (memoryRes.error) throw memoryRes.error;

  const memoryByAgent = new Map<string, MemoryEntry[]>();
  for (const m of memoryRes.data) {
    const list = memoryByAgent.get(m.agent_id) ?? [];
    list.push({ id: m.id, timestamp: m.timestamp, type: m.type, content: m.content });
    memoryByAgent.set(m.agent_id, list);
  }

  return agentsRes.data.map(row => dbAgentToAgent(row, memoryByAgent.get(row.id) ?? []));
}

export async function fetchAgentById(id: string): Promise<Agent | null> {
  const { data, error } = await supabase.from('agents').select('*').eq('id', id).single();
  if (error) return null;
  return dbAgentToAgent(data);
}

// ─── Mutations ─────────────────────────────────────────────────────

export async function updateAgentStatus(id: string, status: Agent['status']): Promise<void> {
  const { error } = await supabase
    .from('agents')
    .update({ status, last_seen: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

export async function updateAgentBudget(id: string, spent: number): Promise<void> {
  const { error } = await supabase
    .from('agents')
    .update({ budget_spent: spent })
    .eq('id', id);
  if (error) throw error;
}

// ─── Config Revisions (Paperclip pattern) ──────────────────────────

export async function fetchConfigRevisions(agentId: string): Promise<AgentConfigRevision[]> {
  const { data, error } = await supabase
    .from('agent_config_revisions')
    .select('*')
    .eq('agent_id', agentId)
    .order('revision_number', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

// ─── Org Chart ─────────────────────────────────────────────────────

export async function fetchOrgChart() {
  const { data, error } = await supabase
    .from('agents')
    .select('id, name, role, department, status, reports_to, avatar_emoji');
  if (error) throw error;

  const childrenMap = new Map<string, string[]>();
  for (const agent of data) {
    if (agent.reports_to) {
      const children = childrenMap.get(agent.reports_to) ?? [];
      children.push(agent.id);
      childrenMap.set(agent.reports_to, children);
    }
  }

  return data.map(row => ({
    id: row.id,
    name: row.name,
    role: row.role,
    department: row.department,
    status: row.status,
    children: childrenMap.get(row.id) ?? [],
    avatar_emoji: row.avatar_emoji,
  }));
}
