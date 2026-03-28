/**
 * Workflow Service — Domain service for workflows and task dependencies
 * 
 * Inspired by Claw Empire's orchestration engine (737 lines) and
 * OpenClaw MC's task_dependencies (7.5KB).
 */

import { supabase } from '@/lib/supabase';
import type { Workflow, WorkflowStep, WorkflowRun, WorkflowTask } from '@/types';

// ─── Workflow Queries ──────────────────────────────────────────────

export async function fetchWorkflows(): Promise<Workflow[]> {
  const { data, error } = await supabase
    .from('workflows')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchWorkflowSteps(workflowId: string): Promise<WorkflowStep[]> {
  const { data, error } = await supabase
    .from('workflow_steps')
    .select('*')
    .eq('workflow_id', workflowId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function fetchWorkflowRuns(workflowId?: string): Promise<WorkflowRun[]> {
  let query = supabase.from('workflow_runs').select('*').order('started_at', { ascending: false });
  if (workflowId) query = query.eq('workflow_id', workflowId);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function fetchWorkflowTasks(runId: string): Promise<WorkflowTask[]> {
  const { data, error } = await supabase
    .from('workflow_tasks')
    .select('*')
    .eq('workflow_run_id', runId)
    .order('started_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}
