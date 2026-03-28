/**
 * Governance Service — Domain service for approvals, policies, and audit
 * 
 * Inspired by OpenClaw MC's approval_task_links (9.2KB) and
 * Paperclip's approvals service (9.8KB).
 */

import { supabase } from '@/lib/supabase';
import type { ApprovalRequest, ActivityEvent, BudgetPolicy, BudgetIncident } from '@/types';

// ─── DB Row Transformers ───────────────────────────────────────────

function dbApprovalToApproval(row: any): ApprovalRequest {
  return {
    id: row.id,
    action: row.action,
    requestedBy: row.requested_by,
    agentId: row.agent_id,
    agentName: row.agent_name,
    risk: row.risk,
    timestamp: row.timestamp,
    details: row.details,
    status: row.status,
    linked_task_ids: row.linked_task_ids ?? [],
    resolved_by: row.resolved_by,
    resolved_at: row.resolved_at,
  };
}

// ─── Approval Queries ──────────────────────────────────────────────

export async function fetchApprovals(filter?: { status?: string }): Promise<ApprovalRequest[]> {
  let query = supabase.from('approvals').select('*');
  if (filter?.status) query = query.eq('status', filter.status);
  const { data, error } = await query;
  if (error) throw error;
  return data.map(dbApprovalToApproval);
}

export async function resolveApproval(
  approvalId: string,
  action: 'approve' | 'reject',
  resolvedBy?: string
): Promise<ApprovalRequest> {
  const newStatus = action === 'approve' ? 'approved' : 'rejected';
  const { data, error } = await supabase
    .from('approvals')
    .update({
      status: newStatus,
      resolved_by: resolvedBy,
      resolved_at: new Date().toISOString(),
    })
    .eq('id', approvalId)
    .eq('status', 'pending')
    .select()
    .single();
  if (error) throw error;
  return dbApprovalToApproval(data);
}

// ─── Activity Events (OpenClaw MC pattern) ─────────────────────────

export async function fetchActivityEvents(limit = 100): Promise<ActivityEvent[]> {
  const { data, error } = await supabase
    .from('activity_events')
    .select('*')
    .order('timestamp', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function logActivityEvent(event: Omit<ActivityEvent, 'id' | 'timestamp'>): Promise<void> {
  const { error } = await supabase.from('activity_events').insert({
    ...event,
    timestamp: new Date().toISOString(),
  });
  if (error) throw error;
}

// ─── Budget Policies (Paperclip pattern) ───────────────────────────

export async function fetchBudgetPolicies(): Promise<BudgetPolicy[]> {
  const { data, error } = await supabase
    .from('budget_policies')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchBudgetIncidents(limit = 50): Promise<BudgetIncident[]> {
  const { data, error } = await supabase
    .from('budget_incidents')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}
