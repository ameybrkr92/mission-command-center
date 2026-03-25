/**
 * Integration Layer — Main entry point
 * 
 * This is the single import point for all integration services.
 * 
 * ARCHITECTURE:
 * 
 *   ┌──────────────────────────────────────────────────────┐
 *   │              MISSION CONTROL (UI)                     │
 *   │   Dashboard │ Agents │ Workflows │ Logs │ Governance  │
 *   └──────────────────────┬───────────────────────────────┘
 *                          │ consumes
 *   ┌──────────────────────▼───────────────────────────────┐
 *   │              INTEGRATION LAYER                        │
 *   │                                                       │
 *   │  ┌─────────────┐  ┌──────────┐  ┌────────────────┐  │
 *   │  │ Agent       │  │ Task     │  │ Governance     │  │
 *   │  │ Registry    │  │ Router   │  │ Service        │  │
 *   │  └─────────────┘  └──────────┘  └────────────────┘  │
 *   │                                                       │
 *   │  ┌─────────────┐  ┌──────────┐  ┌────────────────┐  │
 *   │  │ Event Bus   │  │ System   │  │ API Contracts  │  │
 *   │  │ (pub/sub)   │  │ Monitor  │  │                │  │
 *   │  └─────────────┘  └──────────┘  └────────────────┘  │
 *   └──────────┬────────────┬──────────────┬───────────────┘
 *              │            │              │
 *   ┌──────────▼──┐  ┌─────▼─────┐  ┌────▼──────────┐
 *   │  OpenClaw   │  │  Agent 1  │  │  Agent N      │
 *   │ (external   │  │ (external │  │ (external     │
 *   │ orchestrator│  │  service) │  │  service)     │
 *   └─────────────┘  └───────────┘  └───────────────┘
 */

export { agentRegistry } from './agent-registry';
export { taskRouter } from './task-router';
export { governanceService } from './governance';
export { eventBus } from './event-bus';
export { systemMonitor } from './system-monitor';
export type {
  TaskInput,
  TaskOutput,
  AgentCallback,
  AgentRegistration,
  AgentHeartbeat,
  ApprovalAction,
  SystemEvent,
  EventType,
  API_ROUTES,
} from './contracts';
