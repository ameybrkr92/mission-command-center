/**
 * API Documentation — Structured endpoint definitions
 * 
 * This module provides browsable API contract documentation so that
 * external systems (OpenClaw, agents) know exactly how to communicate
 * with the Integration Layer.
 * 
 * NO logic — purely documentation data.
 */

export interface ApiEndpoint {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  description: string;
  requestBody?: string;
  responseBody?: string;
}

export interface ApiGroup {
  name: string;
  description: string;
  endpoints: ApiEndpoint[];
}

export const apiDocumentation: ApiGroup[] = [
  {
    name: 'Task Routing',
    description: 'Receive task assignments from the orchestrator (OpenClaw) and track execution.',
    endpoints: [
      {
        method: 'POST',
        path: '/integration/tasks',
        description: 'Receive a new task assignment from the external orchestrator. The integration layer forwards the task to the specified agent endpoint without modification.',
        requestBody: JSON.stringify({
          task_id: 'string',
          goal_id: 'string',
          agent: 'string',
          endpoint: 'string',
          input: { task: 'string', context: {} },
        }, null, 2),
        responseBody: JSON.stringify({
          task_id: 'string',
          status: 'pending',
          agent: 'string',
          created_at: 'ISO 8601',
        }, null, 2),
      },
      {
        method: 'GET',
        path: '/integration/tasks/:id/status',
        description: 'Get the current status of a specific task.',
        responseBody: JSON.stringify({
          task_id: 'string',
          status: 'pending | running | completed | failed',
          agent: 'string',
          updated_at: 'ISO 8601',
        }, null, 2),
      },
      {
        method: 'GET',
        path: '/integration/tasks/history',
        description: 'List all tasks with optional filters (status, goalId, agentId).',
        responseBody: JSON.stringify([{
          task_id: 'string',
          title: 'string',
          status: 'string',
          agent: 'string',
          cost: 'number',
        }], null, 2),
      },
    ],
  },
  {
    name: 'Agent Callback',
    description: 'Agents call back to this endpoint asynchronously when they have results. Agents MUST NOT return blocking responses.',
    endpoints: [
      {
        method: 'POST',
        path: '/integration/callback',
        description: 'Receive an asynchronous result from an agent. Updates task state and emits events.',
        requestBody: JSON.stringify({
          task_id: 'string',
          agent_id: 'string',
          status: 'success | failure | progress',
          progress: 'number (0-100, optional)',
          result: {},
          logs: [{ timestamp: 'ISO 8601', level: 'info | warn | error | debug', message: 'string' }],
          timestamp: 'ISO 8601',
        }, null, 2),
        responseBody: JSON.stringify({ acknowledged: true }, null, 2),
      },
    ],
  },
  {
    name: 'Agent Registry',
    description: 'Dynamic registration and management of external agent services. No hardcoded agent URLs allowed.',
    endpoints: [
      {
        method: 'POST',
        path: '/integration/agents/register',
        description: 'Register a new external agent service.',
        requestBody: JSON.stringify({
          name: 'string',
          endpoint: 'string',
          capabilities: ['string'],
          skills: ['string'],
          role: 'string',
          department: 'string',
          reportsTo: 'string | null',
          budget: { allocated: 'number', currency: 'string' },
        }, null, 2),
        responseBody: JSON.stringify({
          id: 'string',
          name: 'string',
          status: 'offline',
        }, null, 2),
      },
      {
        method: 'DELETE',
        path: '/integration/agents/:id',
        description: 'Remove an agent from the registry.',
        responseBody: JSON.stringify({ success: true }, null, 2),
      },
      {
        method: 'GET',
        path: '/integration/agents',
        description: 'List all registered agents with their current status.',
      },
      {
        method: 'POST',
        path: '/integration/agents/:id/heartbeat',
        description: 'Process a health heartbeat from an agent. Updates agent status and last-seen timestamp.',
        requestBody: JSON.stringify({
          agent_id: 'string',
          status: 'online | offline | busy | error',
          timestamp: 'ISO 8601',
          metrics: { cpu: 'number', memory: 'number', tasksInProgress: 'number' },
        }, null, 2),
      },
    ],
  },
  {
    name: 'Governance',
    description: 'Human-in-the-loop approval workflow for critical actions.',
    endpoints: [
      {
        method: 'GET',
        path: '/integration/approvals',
        description: 'List all approval requests with optional status filter.',
      },
      {
        method: 'POST',
        path: '/integration/approvals/:id/resolve',
        description: 'Approve or reject a pending approval request.',
        requestBody: JSON.stringify({
          approval_id: 'string',
          action: 'approve | reject',
          resolved_by: 'string',
          reason: 'string (optional)',
        }, null, 2),
      },
    ],
  },
  {
    name: 'Events',
    description: 'Real-time event streaming via WebSocket. Events are emitted for all task and agent state transitions.',
    endpoints: [
      {
        method: 'GET',
        path: '/integration/events',
        description: 'WebSocket endpoint for real-time event streaming. Events: TASK_CREATED, TASK_STARTED, TASK_COMPLETED, TASK_FAILED, AGENT_REGISTERED, AGENT_DEREGISTERED, AGENT_STATUS_CHANGED, APPROVAL_REQUESTED, APPROVAL_RESOLVED.',
      },
    ],
  },
  {
    name: 'System',
    description: 'Health monitoring and observability endpoints.',
    endpoints: [
      {
        method: 'GET',
        path: '/integration/health',
        description: 'System health check endpoint.',
        responseBody: JSON.stringify({
          status: 'healthy',
          uptime: 'string',
          agents: { total: 'number', online: 'number' },
          tasks: { running: 'number', pending: 'number' },
        }, null, 2),
      },
      {
        method: 'GET',
        path: '/integration/logs',
        description: 'Retrieve system logs with optional level and source filters.',
      },
    ],
  },
  {
    name: 'Edge Functions',
    description: 'Supabase Edge Functions for autonomous operations. These run as serverless Deno functions.',
    endpoints: [
      {
        method: 'POST',
        path: '/functions/v1/heartbeat-monitor',
        description: 'Checks agent liveness via heartbeat timestamps. Marks stale agents as offline. Detects budget threshold breaches and creates incidents. Run via pg_cron every 60s.',
        responseBody: JSON.stringify({
          success: true,
          checked: 'number',
          stale: 'number',
          budgetAlerts: 'number',
        }, null, 2),
      },
      {
        method: 'POST',
        path: '/functions/v1/trigger-evaluator',
        description: 'Evaluates all 6 trigger types (cron/once/interval/poll/on_message/webhook). Features: dedup window, cooldown, max_fires, expiry, poll change detection with SSRF protection. Run via pg_cron every 15s.',
        responseBody: JSON.stringify({
          success: true,
          evaluated: 'number',
          fired: 'number',
          expired: 'number',
          disabled: 'number',
        }, null, 2),
      },
      {
        method: 'POST',
        path: '/functions/v1/webhook-dispatcher',
        description: 'Delivers webhook payloads to registered URLs. Features: retry with exponential backoff, HMAC SHA-256 signatures, auto-disable after 10 failures.',
        requestBody: JSON.stringify({
          event_type: 'string',
          entity_type: 'string',
          entity_id: 'string',
          payload: {},
        }, null, 2),
        responseBody: JSON.stringify({
          success: true,
          delivered: 'number',
          failed: 'number',
        }, null, 2),
      },
    ],
  },
];
