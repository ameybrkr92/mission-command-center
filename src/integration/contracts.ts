/**
 * API Contracts — Standardized communication interfaces
 * 
 * This module defines the exact shape of all data flowing between:
 *   Mission Control ↔ Integration Layer ↔ External Orchestrator (OpenClaw) ↔ Agents
 * 
 * NO orchestration logic lives here — only type definitions and contracts.
 */

// =============================================
// TASK CONTRACTS (OpenClaw ↔ Integration Layer)
// =============================================

export interface TaskInput {
  task_id: string;
  goal_id: string;
  agent: string;
  endpoint: string;
  input: {
    task: string;
    context: Record<string, unknown>;
  };
}

export interface TaskOutput {
  task_id: string;
  status: 'success' | 'failure';
  result: Record<string, unknown>;
  logs: TaskLog[];
}

export interface TaskLog {
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
}

// =============================================
// EVENT SYSTEM CONTRACTS
// =============================================

export type EventType =
  | 'TASK_CREATED'
  | 'TASK_STARTED'
  | 'TASK_COMPLETED'
  | 'TASK_FAILED'
  | 'AGENT_REGISTERED'
  | 'AGENT_DEREGISTERED'
  | 'AGENT_STATUS_CHANGED'
  | 'APPROVAL_REQUESTED'
  | 'APPROVAL_RESOLVED'
  | 'TRIGGER_FIRED'
  | 'SYSTEM_HEALTH_UPDATE';

export interface SystemEvent<T = unknown> {
  id: string;
  type: EventType;
  timestamp: string;
  source: string;
  payload: T;
}

// =============================================
// AGENT REGISTRY CONTRACTS
// =============================================

export interface AgentRegistration {
  name: string;
  endpoint: string;
  capabilities: string[];
  skills: string[];
  role: string;
  department: string;
  reportsTo: string | null;
  budget: { allocated: number; currency: string };
}

export interface AgentHeartbeat {
  agent_id: string;
  status: 'online' | 'offline' | 'busy' | 'error';
  timestamp: string;
  metrics?: {
    cpu: number;
    memory: number;
    tasksInProgress: number;
  };
}

// =============================================
// CALLBACK CONTRACTS (Agent → Integration Layer)
// =============================================

export interface AgentCallback {
  task_id: string;
  agent_id: string;
  status: 'success' | 'failure' | 'progress';
  progress?: number;
  result?: Record<string, unknown>;
  logs: TaskLog[];
  timestamp: string;
}

// =============================================
// GOVERNANCE CONTRACTS
// =============================================

export interface ApprovalAction {
  approval_id: string;
  action: 'approve' | 'reject';
  resolved_by: string;
  reason?: string;
}

// =============================================
// INTEGRATION LAYER API ROUTES (for future backend)
// =============================================

export const API_ROUTES = {
  // Agent Registry
  AGENTS_REGISTER: '/integration/agents/register',
  AGENTS_DEREGISTER: '/integration/agents/:id',
  AGENTS_LIST: '/integration/agents',
  AGENTS_HEARTBEAT: '/integration/agents/:id/heartbeat',

  // Task Routing (receives from OpenClaw, forwards to agents)
  TASKS_RECEIVE: '/integration/tasks',
  TASKS_STATUS: '/integration/tasks/:id/status',
  TASKS_HISTORY: '/integration/tasks/history',

  // Callback (agents call back here)
  CALLBACK: '/integration/callback',

  // Events (WebSocket)
  EVENTS_STREAM: '/integration/events',

  // Governance
  APPROVALS_LIST: '/integration/approvals',
  APPROVALS_RESOLVE: '/integration/approvals/:id/resolve',

  // System
  HEALTH: '/integration/health',
  LOGS: '/integration/logs',
} as const;
