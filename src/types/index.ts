/**
 * Shared Type Definitions — Unified AI Mission Control
 * 
 * Synthesized from Paperclip, Clawith, OpenClaw MC, and Claw Empire.
 * 
 * All domain types live here. These are shared between:
 *  - Integration Layer (services)
 *  - UI Layer (pages/components)
 *  - Data Layer (Supabase / mock)
 * 
 * NO logic lives here — purely type definitions.
 */

// ─── Status Enums ──────────────────────────────────────────────────

export type AgentStatus = 'online' | 'offline' | 'busy' | 'error' | 'sleeping';
export type TaskStatus = 'pending' | 'running' | 'completed' | 'failed' | 'blocked' | 'cancelled';
export type GoalStatus = 'active' | 'paused' | 'completed' | 'archived';
export type TriggerType = 'cron' | 'once' | 'interval' | 'poll' | 'on_message' | 'webhook';
export type TriggerStatus = 'active' | 'paused' | 'fired' | 'expired' | 'disabled';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'expired';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';
export type MeetingType = 'standup' | 'review' | 'planning' | 'adhoc' | 'kickoff' | 'retrospective';
export type MeetingStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type WorkflowStatus = 'pending' | 'running' | 'completed' | 'failed';
export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

// ─── Core: Agent (Paperclip + Clawith + Claw Empire) ───────────────

export interface MemoryEntry {
  id: string;
  timestamp: string;
  type: 'task_output' | 'decision' | 'learning' | 'context' | 'reflection';
  content: string;
}

export interface AgentBudget {
  allocated: number;
  spent: number;
  currency: string;
  policy_id?: string;
}

export interface AgentConfigRevision {
  id: string;
  agent_id: string;
  revision_number: number;
  config: Record<string, any>;
  changed_by: string;
  created_at: string;
  change_summary?: string;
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
  budget: AgentBudget;
  xp: number;
  level: number;
  memory: MemoryEntry[];
  role_id?: string;
  // Paperclip: agent config & API keys
  api_key?: string;
  config_revision?: number;
  // Clawith: LLM model binding
  primary_model_id?: string;
  // Claw Empire: multi-provider
  cli_provider?: string;
  api_provider_id?: string;
  avatar_emoji?: string;
  // Heartbeat
  last_heartbeat_at?: string;
  heartbeat_interval_seconds?: number;
  // Org
  is_board_lead?: boolean;
  board_id?: string;
}

// ─── Core: Task (All repos) ────────────────────────────────────────

export interface Task {
  id: string;
  title: string;
  description?: string;
  goalId: string;
  agentId: string;
  agentName: string;
  status: TaskStatus;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  createdAt: string;
  updatedAt: string;
  duration?: string;
  output?: string;
  cost?: number;
  // OpenClaw MC: dependencies
  depends_on?: string[];
  // OpenClaw MC: custom fields
  custom_fields?: Record<string, any>;
  // Claw Empire: dept routing
  department_id?: string;
  source_task_id?: string;
  assigned_agent_id?: string;
  // Paperclip: labels
  labels?: string[];
  // Paperclip: project binding
  project_id?: string;
}

// ─── Core: Goal (Paperclip) ────────────────────────────────────────

export interface Goal {
  id: string;
  title: string;
  description: string;
  status: GoalStatus;
  progress: number;
  tasks: number;
  completedTasks: number;
  createdAt: string;
  // Paperclip: goal hierarchy
  parent_id?: string;
  project_id?: string;
}

// ─── Finance: Budget & Cost (Paperclip) ────────────────────────────

export interface BudgetPolicy {
  id: string;
  name: string;
  max_spend_per_task: number;
  max_spend_per_day: number;
  max_spend_per_month: number;
  currency: string;
  alert_threshold_percent: number;
  auto_pause_on_exceed: boolean;
  created_at: string;
}

export interface BudgetIncident {
  id: string;
  policy_id: string;
  agent_id: string;
  type: 'threshold_exceeded' | 'limit_reached' | 'anomaly_detected';
  amount: number;
  description: string;
  resolved: boolean;
  created_at: string;
}

export interface CostEvent {
  id: string;
  agent_id: string;
  task_id?: string;
  provider: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cost: number;
  currency: string;
  created_at: string;
}

// ─── Triggers (Clawith) ────────────────────────────────────────────

export interface TriggerConfig {
  // cron
  expr?: string;
  timezone?: string;
  // once
  at?: string;
  // interval
  minutes?: number;
  // poll
  url?: string;
  method?: string;
  headers?: Record<string, string>;
  json_path?: string;
  fire_on?: 'change' | 'match';
  match_value?: string;
  interval_min?: number;
  // on_message
  from_agent_name?: string;
  from_user_name?: string;
  // webhook
  webhook_token?: string;
  // internal state
  _last_value?: string;
  _webhook_pending?: boolean;
  _webhook_payload?: string;
  _matched_message?: string;
  _matched_from?: string;
}

export interface Trigger {
  id: string;
  name: string;
  agentId: string;
  agentName: string;
  type: TriggerType;
  config: TriggerConfig;
  reason?: string;
  focusRef?: string;
  status: TriggerStatus;
  lastFired?: string;
  nextFire?: string;
  createdAt: string;
  fireCount: number;
  maxFires?: number;
  cooldownSeconds?: number;
  expiresAt?: string;
  isEnabled: boolean;
}

// ─── Approvals & Governance (Paperclip + OpenClaw MC) ──────────────

export interface ApprovalRequest {
  id: string;
  action: string;
  requestedBy: string;
  agentId: string;
  agentName: string;
  risk: RiskLevel;
  timestamp: string;
  details: string;
  status: ApprovalStatus;
  // OpenClaw MC: approval-task linking
  linked_task_ids?: string[];
  // Paperclip: comments
  comments?: ApprovalComment[];
  resolved_by?: string;
  resolved_at?: string;
}

export interface ApprovalComment {
  id: string;
  approval_id: string;
  author: string;
  content: string;
  created_at: string;
}

// ─── Organization (Paperclip) ──────────────────────────────────────

export interface Company {
  id: string;
  name: string;
  logo_url?: string;
  created_at: string;
}

export interface OrgNode {
  id: string;
  name: string;
  role: string;
  department: string;
  status: AgentStatus;
  children: string[];
  avatar_emoji?: string;
}

export interface Department {
  id: string;
  name: string;
  lead_agent_id?: string;
  description?: string;
  color?: string;
}

// ─── Routines (Paperclip) ──────────────────────────────────────────

export interface Routine {
  id: string;
  name: string;
  description: string;
  cron_expression: string;
  timezone?: string;
  agent_id: string;
  is_enabled: boolean;
  last_run_at?: string;
  next_run_at?: string;
  run_count: number;
  created_at: string;
}

// ─── Meetings (Claw Empire) ────────────────────────────────────────

export interface Meeting {
  id: string;
  title: string;
  type: MeetingType;
  participants: string[];
  scheduledAt: string;
  duration: string;
  status: MeetingStatus;
  minutes?: string;
  decisions?: string[];
  // Claw Empire: review consensus
  review_round?: number;
  review_mode?: 'parallel_remediation' | 'merge_synthesis' | 'final_decision';
}

export interface MeetingMinute {
  id: string;
  meeting_id: string;
  speaker_agent_id: string;
  speaker_name: string;
  department: string;
  content: string;
  timestamp: string;
}

// ─── Skills (OpenClaw MC + Claw Empire) ────────────────────────────

export interface Skill {
  id: string;
  name: string;
  category: string;
  description: string;
  level: SkillLevel;
  agentsUsing: number;
  icon: string;
  // OpenClaw MC: marketplace
  pack_id?: string;
  is_marketplace?: boolean;
  install_count?: number;
  // Claw Empire: .md skill files
  content_md?: string;
}

export interface SkillPack {
  id: string;
  name: string;
  description: string;
  skills: string[];
  install_count: number;
  created_at: string;
}

// ─── Documents & Issues (Paperclip) ────────────────────────────────

export interface Document {
  id: string;
  title: string;
  content: string;
  revision: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assigned_agent_id?: string;
  project_id?: string;
  labels: string[];
  created_at: string;
  updated_at: string;
}

export interface IssueComment {
  id: string;
  issue_id: string;
  author: string;
  content: string;
  created_at: string;
}

// ─── Projects (Paperclip) ──────────────────────────────────────────

export interface Project {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'paused' | 'completed' | 'archived';
  goal_ids: string[];
  workspace_path?: string;
  created_at: string;
}

// ─── Communication (Clawith) ───────────────────────────────────────

export interface AgentMessage {
  id: string;
  from_agent: string;
  to_agent: string;
  task_id?: string;
  payload: any;
  content?: string;
  message_type?: 'direct' | 'broadcast' | 'trigger_notification' | 'status_update';
  status: 'sent' | 'delivered' | 'read';
  created_at: string;
}

export interface AgentRelationship {
  id: string;
  agent_a_id: string;
  agent_b_id: string;
  relationship_type: 'peer' | 'supervisor' | 'subordinate' | 'collaborator';
  can_message: boolean;
  created_at: string;
}

// ─── Activity & Audit (OpenClaw MC + Claw Empire) ──────────────────

export interface ActivityEvent {
  id: string;
  timestamp: string;
  actor: string;
  actor_type: 'agent' | 'user' | 'system';
  action: string;
  entity_type: 'task' | 'agent' | 'goal' | 'trigger' | 'approval' | 'workflow' | 'meeting' | 'skill';
  entity_id: string;
  details?: Record<string, any>;
  severity: 'info' | 'success' | 'warning' | 'error';
}

// ─── Boards & Gateways (OpenClaw MC) ───────────────────────────────

export interface Board {
  id: string;
  name: string;
  description?: string;
  gateway_id?: string;
  organization_id: string;
  status: 'active' | 'archived';
  created_at: string;
}

export interface BoardGroup {
  id: string;
  name: string;
  board_ids: string[];
  organization_id: string;
}

export interface Gateway {
  id: string;
  name: string;
  url: string;
  organization_id: string;
  status: 'online' | 'offline' | 'degraded';
  last_ping_at?: string;
}

// ─── Webhooks (OpenClaw MC) ────────────────────────────────────────

export interface Webhook {
  id: string;
  name: string;
  url: string;
  events: string[];
  board_id?: string;
  is_active: boolean;
  secret?: string;
  last_delivered_at?: string;
  failure_count: number;
  created_at: string;
}

// ─── Custom Fields (OpenClaw MC) ───────────────────────────────────

export type CustomFieldType = 'text' | 'number' | 'select' | 'multi_select' | 'date' | 'checkbox' | 'url';

export interface CustomFieldDefinition {
  id: string;
  name: string;
  field_type: CustomFieldType;
  options?: string[];  // for select/multi_select
  default_value?: any;
  required: boolean;
  entity_type: 'task' | 'agent' | 'goal';
}

// ─── Workflows ─────────────────────────────────────────────────────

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
  status: WorkflowStatus;
  started_at: string | null;
  completed_at: string | null;
}

export interface WorkflowTask {
  id: string;
  workflow_run_id: string;
  step_key: string;
  goal_id: string | null;
  status: WorkflowStatus;
  started_at: string | null;
  logs: any[];
}

// ─── Execution & Performance ───────────────────────────────────────

export interface ExecutionLog {
  id: string;
  task_id: string;
  workflow_id?: string;
  agent_id: string;
  status: WorkflowStatus;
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

// ─── UI Types ──────────────────────────────────────────────────────

export interface FeedItem {
  id: string;
  timestamp: string;
  type: 'task' | 'agent' | 'system' | 'goal' | 'meeting' | 'trigger' | 'approval' | 'budget';
  message: string;
  severity: 'info' | 'success' | 'warning' | 'error';
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  source: string;
  message: string;
  details?: string;
}

// ─── Legacy (kept for backward compatibility) ──────────────────────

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
