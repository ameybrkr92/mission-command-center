/**
 * Supabase Data Hooks — React Query hooks for all entities
 * 
 * These hooks replace direct mock data imports with live Supabase queries.
 * Each entity gets a query hook (useXxx) and mutation hooks where needed.
 */

import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type {
  Agent, Task, Goal, LogEntry, ApprovalRequest, FeedItem,
  Trigger, Skill, Meeting, OrgNode, MemoryEntry, AutonomousTrigger, TriggerLog,
  Workflow, WorkflowStep, WorkflowRun, WorkflowTask,
  ExecutionLog, PerformanceMetric, Insight, AgentMessage,
  Company, Department
} from '@/types';

// =============================================
// HELPER: transform DB rows to app types
// =============================================

function dbAgentToAgent(row: any, memories: MemoryEntry[] = []): Agent {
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
  };
}

function dbTaskToTask(row: any): Task {
  return {
    id: row.id,
    title: row.title,
    goalId: row.goal_id,
    agentId: row.agent_id,
    agentName: row.agent_name,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    duration: row.duration ?? undefined,
    output: row.output ?? undefined,
    cost: row.cost ? Number(row.cost) : undefined,
  };
}

function dbGoalToGoal(row: any): Goal {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    progress: row.progress,
    tasks: row.tasks,
    completedTasks: row.completed_tasks,
    createdAt: row.created_at,
  };
}

function dbLogToLog(row: any): LogEntry {
  return {
    id: row.id,
    timestamp: row.timestamp,
    level: row.level,
    source: row.source,
    message: row.message,
    details: row.details ?? undefined,
  };
}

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
  };
}

function dbTriggerToTrigger(row: any): Trigger {
  return {
    id: row.id,
    name: row.name ?? '',
    agentId: row.agent_id,
    agentName: row.agent_name,
    type: row.type,
    config: row.config ?? {},
    focusRef: row.focus_ref,
    status: row.status,
    lastFired: row.last_fired ?? undefined,
    nextFire: row.next_fire ?? undefined,
    createdAt: row.created_at,
    fireCount: row.fire_count ?? 0,
    isEnabled: row.is_enabled ?? true,
  };
}

function dbSkillToSkill(row: any): Skill {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    level: row.level,
    agentsUsing: row.agents_using,
    icon: row.icon,
  };
}

function dbMeetingToMeeting(row: any): Meeting {
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    participants: row.participants ?? [],
    scheduledAt: row.scheduled_at,
    duration: row.duration,
    status: row.status,
    minutes: row.minutes ?? undefined,
    decisions: row.decisions ?? undefined,
  };
}

function dbFeedToFeed(row: any): FeedItem {
  return {
    id: row.id,
    timestamp: row.timestamp,
    type: row.type,
    message: row.message,
    severity: row.severity,
  };
}

// =============================================
// QUERY HOOKS
// =============================================

export function useAgents() {
  return useQuery({
    queryKey: ['agents'],
    queryFn: async (): Promise<Agent[]> => {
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
    },
  });
}

export function useTasks(filter?: { status?: string; goalId?: string; agentId?: string }) {
  return useQuery({
    queryKey: ['tasks', filter],
    queryFn: async (): Promise<Task[]> => {
      let query = supabase.from('tasks').select('*');
      if (filter?.status) query = query.eq('status', filter.status);
      if (filter?.goalId) query = query.eq('goal_id', filter.goalId);
      if (filter?.agentId) query = query.eq('agent_id', filter.agentId);

      const { data, error } = await query;
      if (error) throw error;
      return data.map(dbTaskToTask);
    },
  });
}

export function useGoals() {
  return useQuery({
    queryKey: ['goals'],
    queryFn: async (): Promise<Goal[]> => {
      const { data, error } = await supabase.from('goals').select('*');
      if (error) throw error;
      return data.map(dbGoalToGoal);
    },
  });
}

export function useLogs() {
  return useQuery({
    queryKey: ['logs'],
    queryFn: async (): Promise<LogEntry[]> => {
      const { data, error } = await supabase.from('logs').select('*').order('timestamp', { ascending: false });
      if (error) throw error;
      return data.map(dbLogToLog);
    },
  });
}



// =============================================
// AUTONOMOUS AGENT HOOKS
// =============================================

export function useAutonomousTriggers() {
  return useQuery({
    queryKey: ['autonomous_triggers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('autonomous_triggers')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as AutonomousTrigger[];
    }
  });
}

export function useTriggerLogs() {
  return useQuery({
    queryKey: ['trigger_logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('trigger_logs')
        .select('*')
        .order('execution_time', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data as TriggerLog[];
    }
  });
}

// =============================================
// WORKFLOW HOOKS
// =============================================

export function useWorkflows() {
  return useQuery({
    queryKey: ['workflows'],
    queryFn: async () => {
      const { data, error } = await supabase.from('workflows').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data as Workflow[];
    }
  });
}

export function useWorkflowSteps(workflowId?: string) {
  return useQuery({
    queryKey: ['workflow_steps', workflowId],
    queryFn: async () => {
      let query = supabase.from('workflow_steps').select('*').order('created_at', { ascending: true });
      if (workflowId) query = query.eq('workflow_id', workflowId);
      const { data, error } = await query;
      if (error) throw error;
      return data as WorkflowStep[];
    },
    enabled: workflowId !== undefined
  });
}

export function useWorkflowRuns(workflowId?: string) {
  return useQuery({
    queryKey: ['workflow_runs', workflowId],
    queryFn: async () => {
      let query = supabase.from('workflow_runs').select('*').order('started_at', { ascending: false });
      if (workflowId) query = query.eq('workflow_id', workflowId);
      const { data, error } = await query;
      if (error) throw error;
      return data as WorkflowRun[];
    }
  });
}

export function useWorkflowTasks(runId?: string) {
  return useQuery({
    queryKey: ['workflow_tasks', runId],
    queryFn: async () => {
      let query = supabase.from('workflow_tasks').select('*').order('started_at', { ascending: true });
      if (runId) query = query.eq('workflow_run_id', runId);
      const { data, error } = await query;
      if (error) throw error;
      return data as WorkflowTask[];
    },
    enabled: runId !== undefined
  });
}

// =============================================
// LEARNING LAYER HOOKS
// =============================================

export function useInsights() {
  return useQuery({
    queryKey: ['insights'],
    queryFn: async () => {
      const { data, error } = await supabase.from('insights').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data as Insight[];
    }
  });
}

export function usePerformanceMetrics() {
  return useQuery({
    queryKey: ['performance_metrics'],
    queryFn: async () => {
      const { data, error } = await supabase.from('performance_metrics').select('*');
      if (error) throw error;
      return data as PerformanceMetric[];
    }
  });
}

export function useExecutionLogs() {
  return useQuery({
    queryKey: ['execution_logs'],
    queryFn: async () => {
      const { data, error } = await supabase.from('execution_logs').select('*').order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      return data as ExecutionLog[];
    }
  });
}

export function useAgentMessages(taskId?: string) {
  return useQuery({
    queryKey: ['agent_messages', taskId],
    queryFn: async () => {
      let query = supabase.from('agent_messages').select('*').order('created_at', { ascending: true });
      if (taskId) {
        query = query.eq('task_id', taskId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data as AgentMessage[];
    }
  });
}

export function useToggleAutonomousTrigger() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'active' | 'paused' }) => {
      const { data, error } = await supabase
        .from('autonomous_triggers')
        .update({ status })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['autonomous_triggers'] });
    }
  });
}

// =============================================
// COMPANY SIMULATION HOOKS
// =============================================

export function useOrganizations() {
  return useQuery({
    queryKey: ['organizations'],
    queryFn: async () => {
      const { data, error } = await supabase.from('organizations').select('*').order('created_at', { ascending: true });
      if (error) throw error;
      return data as Company[];
    }
  });
}

export function useDepartments(orgId?: string) {
  return useQuery({
    queryKey: ['departments', orgId],
    queryFn: async () => {
      let query = supabase.from('departments').select('*').order('created_at', { ascending: true });
      if (orgId) query = query.eq('org_id', orgId);
      const { data, error } = await query;
      if (error) throw error;
      return data as Department[];
    }
  });
}

export function useRoles(deptId?: string) {
  return useQuery({
    queryKey: ['roles', deptId],
    queryFn: async () => {
      let query = supabase.from('roles').select('*').order('created_at', { ascending: true });
      if (deptId) query = query.eq('department_id', deptId);
      const { data, error } = await query;
      if (error) throw error;
      return data as any[];
    }
  });
}

export function useObjectives(deptId?: string) {
  return useQuery({
    queryKey: ['objectives', deptId],
    queryFn: async () => {
      let query = supabase.from('objectives').select('*').order('created_at', { ascending: true });
      if (deptId) query = query.eq('department_id', deptId);
      const { data, error } = await query;
      if (error) throw error;
      return data as Goal[];
    }
  });
}

export function useApprovals(filter?: { status?: string }) {
  return useQuery({
    queryKey: ['approvals', filter],
    queryFn: async (): Promise<ApprovalRequest[]> => {
      let query = supabase.from('approvals').select('*');
      if (filter?.status) query = query.eq('status', filter.status);
      const { data, error } = await query;
      if (error) throw error;
      return data.map(dbApprovalToApproval);
    },
  });
}

export function useTriggers() {
  return useQuery({
    queryKey: ['triggers'],
    queryFn: async (): Promise<Trigger[]> => {
      const { data, error } = await supabase.from('triggers').select('*');
      if (error) throw error;
      return data.map(dbTriggerToTrigger);
    },
  });
}

export function useSkills() {
  return useQuery({
    queryKey: ['skills'],
    queryFn: async (): Promise<Skill[]> => {
      const { data, error } = await supabase.from('skills').select('*');
      if (error) throw error;
      return data.map(dbSkillToSkill);
    },
  });
}

export function useMeetings() {
  return useQuery({
    queryKey: ['meetings'],
    queryFn: async (): Promise<Meeting[]> => {
      const { data, error } = await supabase.from('meetings').select('*');
      if (error) throw error;
      return data.map(dbMeetingToMeeting);
    },
  });
}

export function useFeedItems() {
  return useQuery({
    queryKey: ['feed_items'],
    queryFn: async (): Promise<FeedItem[]> => {
      const { data, error } = await supabase.from('feed_items').select('*');
      if (error) throw error;
      return data.map(dbFeedToFeed);
    },
  });
}

export function useOrgChart() {
  return useQuery({
    queryKey: ['org_chart'],
    queryFn: async (): Promise<OrgNode[]> => {
      const { data, error } = await supabase.from('agents').select('id, name, role, department, status, reports_to');
      if (error) throw error;

      // Build children map from reports_to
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
      }));
    },
  });
}

// Skill categories (derived)
export function useSkillCategories() {
  return useQuery({
    queryKey: ['skill_categories'],
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await supabase.from('skills').select('category');
      if (error) throw error;
      const cats = [...new Set(data.map((r: any) => r.category))];
      return ['All', ...cats.sort()];
    },
  });
}

// =============================================
// MUTATION HOOKS
// =============================================

export function useResolveApproval() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ approvalId, action }: { approvalId: string; action: 'approve' | 'reject' }) => {
      const newStatus = action === 'approve' ? 'approved' : 'rejected';
      const { data, error } = await supabase
        .from('approvals')
        .update({ status: newStatus })
        .eq('id', approvalId)
        .eq('status', 'pending')
        .select()
        .single();

      if (error) throw error;
      return dbApprovalToApproval(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approvals'] });
    },
  });
}

// =============================================
// REALTIME SYNC HOOK
// =============================================

export function useRealtimeSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    // Listen to all public schema tables
    const channel = supabase.channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to INSERT, UPDATE, DELETE
          schema: 'public',
        },
        (payload) => {
          // payload.table gives us the table name
          // We map the table to the queryKey used by React Query
          const tableToQueryKeys: Record<string, string[]> = {
            'agents': ['agents', 'org_chart'],
            'agent_memory': ['agents'],
            'tasks': ['tasks'],
            'goals': ['goals'],
            'feed_items': ['feed_items'],
            'approvals': ['approvals'],
            'triggers': ['triggers'],
            'autonomous_triggers': ['autonomous_triggers'],
            'trigger_logs': ['trigger_logs'],
            'workflows': ['workflows'],
            'workflow_steps': ['workflow_steps'],
            'workflow_runs': ['workflow_runs'],
            'workflow_tasks': ['workflow_tasks'],
            'execution_logs': ['execution_logs'],
            'performance_metrics': ['performance_metrics'],
            'insights': ['insights'],
            'agent_messages': ['agent_messages'],
            'organizations': ['organizations'],
            'departments': ['departments'],
            'roles': ['roles'],
            'objectives': ['objectives'],
            'meetings': ['meetings'],
            'logs': ['logs'],
            'skills': ['skills', 'skill_categories'],
          };

          const keysToInvalidate = tableToQueryKeys[payload.table];
          
          if (keysToInvalidate) {
            keysToInvalidate.forEach(key => {
              queryClient.invalidateQueries({ queryKey: [key] });
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);
}

// =============================================
// STATIC CONFIG (not from DB)
// =============================================

export const SYSTEM_CONFIG = {
  cpu: 62,
  memory: 74,
  uptime: '14d 7h 23m',
  eventsPerMin: 847,
  costToday: 18.65,
};

export const TASK_ACTIVITY_DATA = [
  { time: '00:00', completed: 2, failed: 0, running: 1 },
  { time: '02:00', completed: 1, failed: 0, running: 2 },
  { time: '04:00', completed: 3, failed: 1, running: 1 },
  { time: '06:00', completed: 4, failed: 1, running: 3 },
  { time: '08:00', completed: 2, failed: 1, running: 3 },
  { time: '10:00', completed: 5, failed: 0, running: 2 },
  { time: '12:00', completed: 3, failed: 0, running: 4 },
  { time: '14:00', completed: 6, failed: 1, running: 2 },
  { time: '16:00', completed: 4, failed: 0, running: 3 },
  { time: '18:00', completed: 7, failed: 0, running: 1 },
  { time: '20:00', completed: 3, failed: 0, running: 2 },
  { time: '22:00', completed: 2, failed: 0, running: 1 },
];

export const COST_TREND_DATA = [
  { day: 'Mon', cost: 42.30 },
  { day: 'Tue', cost: 38.10 },
  { day: 'Wed', cost: 55.20 },
  { day: 'Thu', cost: 31.80 },
  { day: 'Fri', cost: 48.50 },
  { day: 'Sat', cost: 22.10 },
  { day: 'Sun', cost: 18.65 },
];
