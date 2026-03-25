export type AgentStatus = 'online' | 'offline' | 'busy' | 'error';
export type TaskStatus = 'pending' | 'running' | 'completed' | 'failed';
export type GoalStatus = 'active' | 'paused' | 'completed';

export interface Agent {
  id: string;
  name: string;
  endpoint: string;
  capabilities: string[];
  status: AgentStatus;
  lastSeen: string;
  tasksCompleted: number;
  uptime: string;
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
  type: 'task' | 'agent' | 'system' | 'goal';
  message: string;
  severity: 'info' | 'success' | 'warning' | 'error';
}

export const agents: Agent[] = [
  { id: 'a1', name: 'CodeGen Alpha', endpoint: 'https://agents.ai/codegen-alpha', capabilities: ['code-generation', 'refactoring', 'testing'], status: 'online', lastSeen: '2s ago', tasksCompleted: 1247, uptime: '99.8%' },
  { id: 'a2', name: 'DataMiner v3', endpoint: 'https://agents.ai/dataminer-v3', capabilities: ['data-extraction', 'analysis', 'transformation'], status: 'busy', lastSeen: 'now', tasksCompleted: 892, uptime: '97.2%' },
  { id: 'a3', name: 'NLP Sentinel', endpoint: 'https://agents.ai/nlp-sentinel', capabilities: ['text-analysis', 'classification', 'summarization'], status: 'online', lastSeen: '5s ago', tasksCompleted: 2103, uptime: '99.9%' },
  { id: 'a4', name: 'Vision Scout', endpoint: 'https://agents.ai/vision-scout', capabilities: ['image-analysis', 'ocr', 'object-detection'], status: 'offline', lastSeen: '2h ago', tasksCompleted: 456, uptime: '85.1%' },
  { id: 'a5', name: 'Deploy Bot', endpoint: 'https://agents.ai/deploy-bot', capabilities: ['deployment', 'monitoring', 'rollback'], status: 'online', lastSeen: '1s ago', tasksCompleted: 678, uptime: '99.5%' },
  { id: 'a6', name: 'Research Agent', endpoint: 'https://agents.ai/research', capabilities: ['web-search', 'summarization', 'fact-checking'], status: 'error', lastSeen: '15m ago', tasksCompleted: 334, uptime: '72.3%' },
];

export const goals: Goal[] = [
  { id: 'g1', title: 'Automate CI/CD Pipeline', description: 'Set up fully automated deployment pipeline with testing and rollback', status: 'active', progress: 68, tasks: 12, completedTasks: 8, createdAt: '2026-03-24T10:00:00Z' },
  { id: 'g2', title: 'Data Lake Migration', description: 'Migrate legacy data warehouse to new data lake architecture', status: 'active', progress: 35, tasks: 20, completedTasks: 7, createdAt: '2026-03-22T08:00:00Z' },
  { id: 'g3', title: 'Security Audit Sweep', description: 'Comprehensive security audit across all microservices', status: 'active', progress: 90, tasks: 8, completedTasks: 7, createdAt: '2026-03-20T14:00:00Z' },
  { id: 'g4', title: 'API Documentation Gen', description: 'Auto-generate OpenAPI documentation for all services', status: 'completed', progress: 100, tasks: 5, completedTasks: 5, createdAt: '2026-03-18T09:00:00Z' },
];

export const tasks: Task[] = [
  { id: 't1', title: 'Run unit tests on auth module', goalId: 'g1', agentId: 'a1', agentName: 'CodeGen Alpha', status: 'running', createdAt: '2026-03-25T08:30:00Z', updatedAt: '2026-03-25T08:32:00Z', duration: '2m' },
  { id: 't2', title: 'Extract schema from PostgreSQL', goalId: 'g2', agentId: 'a2', agentName: 'DataMiner v3', status: 'running', createdAt: '2026-03-25T08:15:00Z', updatedAt: '2026-03-25T08:35:00Z', duration: '20m' },
  { id: 't3', title: 'Classify vulnerability reports', goalId: 'g3', agentId: 'a3', agentName: 'NLP Sentinel', status: 'completed', createdAt: '2026-03-25T07:00:00Z', updatedAt: '2026-03-25T08:00:00Z', duration: '1h', output: 'Found 3 critical, 12 medium, 45 low vulnerabilities' },
  { id: 't4', title: 'Deploy staging environment', goalId: 'g1', agentId: 'a5', agentName: 'Deploy Bot', status: 'pending', createdAt: '2026-03-25T08:40:00Z', updatedAt: '2026-03-25T08:40:00Z' },
  { id: 't5', title: 'Scan API endpoint screenshots', goalId: 'g3', agentId: 'a4', agentName: 'Vision Scout', status: 'failed', createdAt: '2026-03-25T06:00:00Z', updatedAt: '2026-03-25T06:30:00Z', duration: '30m', output: 'Agent offline - connection timeout' },
  { id: 't6', title: 'Generate API docs for user service', goalId: 'g4', agentId: 'a1', agentName: 'CodeGen Alpha', status: 'completed', createdAt: '2026-03-24T10:00:00Z', updatedAt: '2026-03-24T10:45:00Z', duration: '45m', output: 'Generated 47 endpoint docs' },
  { id: 't7', title: 'Transform CSV to Parquet format', goalId: 'g2', agentId: 'a2', agentName: 'DataMiner v3', status: 'running', createdAt: '2026-03-25T08:00:00Z', updatedAt: '2026-03-25T08:36:00Z', duration: '36m' },
  { id: 't8', title: 'Research best migration patterns', goalId: 'g2', agentId: 'a6', agentName: 'Research Agent', status: 'failed', createdAt: '2026-03-25T07:30:00Z', updatedAt: '2026-03-25T07:45:00Z', duration: '15m', output: 'Error: Agent health check failed' },
];

export const logs: LogEntry[] = [
  { id: 'l1', timestamp: '2026-03-25T08:36:12Z', level: 'info', source: 'TaskEngine', message: 'Task t7 progress: 72% complete' },
  { id: 'l2', timestamp: '2026-03-25T08:35:58Z', level: 'warn', source: 'AgentRegistry', message: 'Research Agent health check failed - 3 consecutive failures' },
  { id: 'l3', timestamp: '2026-03-25T08:35:44Z', level: 'error', source: 'Vision Scout', message: 'Connection timeout after 30s - agent unreachable', details: 'ETIMEDOUT: https://agents.ai/vision-scout/health' },
  { id: 'l4', timestamp: '2026-03-25T08:34:20Z', level: 'info', source: 'OpenClaw', message: 'Received new task assignment: Deploy staging environment' },
  { id: 'l5', timestamp: '2026-03-25T08:33:10Z', level: 'debug', source: 'WebSocket', message: 'Client reconnected - session restored' },
  { id: 'l6', timestamp: '2026-03-25T08:32:05Z', level: 'info', source: 'CodeGen Alpha', message: 'Started unit test execution on auth module - 142 tests' },
  { id: 'l7', timestamp: '2026-03-25T08:30:00Z', level: 'info', source: 'GovernanceEngine', message: 'Auto-approved low-risk task: Run unit tests on auth module' },
  { id: 'l8', timestamp: '2026-03-25T08:28:45Z', level: 'warn', source: 'ResourceMonitor', message: 'DataMiner v3 CPU usage at 87% - approaching threshold' },
  { id: 'l9', timestamp: '2026-03-25T08:25:00Z', level: 'info', source: 'NLP Sentinel', message: 'Vulnerability classification complete - results stored' },
  { id: 'l10', timestamp: '2026-03-25T08:20:00Z', level: 'error', source: 'Research Agent', message: 'Memory allocation failed - OOM killer triggered', details: 'Process killed: PID 4521, RSS: 4.2GB' },
];

export const approvals: ApprovalRequest[] = [
  { id: 'ap1', action: 'Deploy to production', requestedBy: 'OpenClaw Orchestrator', agentId: 'a5', agentName: 'Deploy Bot', risk: 'critical', timestamp: '2026-03-25T08:40:00Z', details: 'Production deployment of v2.4.1 with database migration', status: 'pending' },
  { id: 'ap2', action: 'Delete legacy data tables', requestedBy: 'DataMiner v3', agentId: 'a2', agentName: 'DataMiner v3', risk: 'high', timestamp: '2026-03-25T08:38:00Z', details: 'Remove 12 deprecated tables from production database', status: 'pending' },
  { id: 'ap3', action: 'Scale agent instances', requestedBy: 'ResourceMonitor', agentId: 'a2', agentName: 'DataMiner v3', risk: 'medium', timestamp: '2026-03-25T08:35:00Z', details: 'Scale from 2 to 5 instances due to high CPU', status: 'pending' },
  { id: 'ap4', action: 'Run security patch', requestedBy: 'NLP Sentinel', agentId: 'a3', agentName: 'NLP Sentinel', risk: 'low', timestamp: '2026-03-25T08:20:00Z', details: 'Apply CVE-2026-1234 patch to NLP dependencies', status: 'approved' },
];

export const feedItems: FeedItem[] = [
  { id: 'f1', timestamp: '08:36:12', type: 'task', message: 'CSV→Parquet transform at 72%', severity: 'info' },
  { id: 'f2', timestamp: '08:35:58', type: 'agent', message: 'Research Agent health check FAILED', severity: 'error' },
  { id: 'f3', timestamp: '08:35:44', type: 'agent', message: 'Vision Scout went OFFLINE', severity: 'warning' },
  { id: 'f4', timestamp: '08:34:20', type: 'system', message: 'New task received from OpenClaw', severity: 'info' },
  { id: 'f5', timestamp: '08:32:05', type: 'task', message: 'Auth module tests started (142 tests)', severity: 'info' },
  { id: 'f6', timestamp: '08:30:00', type: 'system', message: 'Low-risk task auto-approved', severity: 'success' },
  { id: 'f7', timestamp: '08:28:45', type: 'agent', message: 'DataMiner v3 CPU at 87%', severity: 'warning' },
  { id: 'f8', timestamp: '08:25:00', type: 'goal', message: 'Security Audit Sweep at 90%', severity: 'success' },
];

export const systemHealth = {
  cpu: 62,
  memory: 74,
  activeAgents: 4,
  totalAgents: 6,
  tasksRunning: 3,
  tasksPending: 1,
  uptime: '14d 7h 23m',
  eventsPerMin: 847,
};
