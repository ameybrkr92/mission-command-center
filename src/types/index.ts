/**
 * Shared Type Definitions
 * 
 * All domain types live here. These are shared between:
 *  - Integration Layer (services)
 *  - UI Layer (pages/components)
 *  - Data Layer (mock data / future DB)
 * 
 * NO logic lives here — purely type definitions.
 */

export type AgentStatus = 'online' | 'offline' | 'busy' | 'error';
export type TaskStatus = 'pending' | 'running' | 'completed' | 'failed';
export type GoalStatus = 'active' | 'paused' | 'completed';
export type TriggerType = 'cron' | 'once' | 'interval' | 'poll' | 'on_message' | 'webhook';

export interface MemoryEntry {
  id: string;
  timestamp: string;
  type: 'task_output' | 'decision' | 'learning' | 'context';
  content: string;
}

export interface Agent {
  id: string;
  name: string;
  endpoint: string;
  capabilities: string[];
  skills: string[];
  status: AgentStatus;
  lastSeen: string;
  tasksCompleted: number;
  uptime: string;
  role: string;
  department: string;
  reportsTo: string | null;
  budget: { allocated: number; spent: number; currency: string };
  xp: number;
  level: number;
  memory: MemoryEntry[];
  role_id?: string;
}

export interface Task {
  id: string;
  title: string;
  goalId: string;
  agentId: string;
  agentName: string;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
  duration?: string;
  output?: string;
  cost?: number;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  status: GoalStatus;
  progress: number;
  tasks: number;
  completedTasks: number;
  createdAt: string;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  source: string;
  message: string;
  details?: string;
}

export interface ApprovalRequest {
  id: string;
  action: string;
  requestedBy: string;
  agentId: string;
  agentName: string;
  risk: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
  details: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface FeedItem {
  id: string;
  timestamp: string;
  type: 'task' | 'agent' | 'system' | 'goal' | 'meeting' | 'trigger';
  message: string;
  severity: 'info' | 'success' | 'warning' | 'error';
}

export interface Trigger {
  id: string;
  agentId: string;
  agentName: string;
  type: TriggerType;
  config: string;
  focusRef: string;
  status: 'active' | 'paused' | 'fired' | 'expired';
  lastFired?: string;
  nextFire?: string;
  createdAt: string;
  fireCount: number;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  agentsUsing: number;
  icon: string;
}

export interface Meeting {
  id: string;
  title: string;
  type: 'standup' | 'review' | 'planning' | 'adhoc';
  participants: string[];
  scheduledAt: string;
  duration: string;
  status: 'scheduled' | 'in_progress' | 'completed';
  minutes?: string;
  decisions?: string[];
}

export interface OrgNode {
  id: string;
  name: string;
  role: string;
  department: string;
  status: AgentStatus;
  children: string[];
}

export type AutonomousTriggerType = 'cron' | 'interval' | 'event';

export interface AutonomousTrigger {
  id: string;
  name: string;
  description: string;
  trigger_type: AutonomousTriggerType;
  trigger_config: Record<string, any>;
  agent: string;
  endpoint: string;
  input_template: Record<string, any>;
  status: 'active' | 'paused';
  last_run_at: string | null;
  next_run_at: string | null;
  created_at: string;
}

export interface TriggerLog {
  id: string;
  trigger_id: string;
  task_id: string | null;
  status: string;
  execution_time: string;
  result: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

export interface WorkflowStep {
  id: string;
  workflow_id: string;
  name: string;
  step_key: string;
  description: string;
  depends_on: string[];
  created_at: string;
}

export interface WorkflowRun {
  id: string;
  workflow_id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  started_at: string | null;
  completed_at: string | null;
}

export interface WorkflowTask {
  id: string;
  workflow_run_id: string;
  step_key: string;
  goal_id: string | null;
  status: 'pending' | 'running' | 'completed' | 'failed';
  started_at: string | null;
  logs: any[];
}

export interface ExecutionLog {
  id: string;
  task_id: string;
  workflow_id?: string;
  agent_id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  duration: number;
  cost: number;
  created_at: string;
}

export interface PerformanceMetric {
  id: string;
  workflow_id?: string;
  agent_id?: string;
  success_rate: number;
  avg_duration: number;
  avg_cost: number;
  last_updated: string;
}

export interface Insight {
  id: string;
  type: 'performance' | 'anomaly' | 'recommendation';
  description: string;
  metadata: any;
  created_at: string;
}

export interface AgentMessage {
  id: string;
  from_agent: string;
  to_agent: string;
  task_id?: string;
  payload: any;
  status: 'sent' | 'delivered' | 'read';
  created_at: string;
}
