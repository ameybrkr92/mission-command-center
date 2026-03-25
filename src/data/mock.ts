export type AgentStatus = 'online' | 'offline' | 'busy' | 'error';
export type TaskStatus = 'pending' | 'running' | 'completed' | 'failed';
export type GoalStatus = 'active' | 'paused' | 'completed';
export type TriggerType = 'cron' | 'once' | 'interval' | 'poll' | 'on_message' | 'webhook';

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
}

export interface MemoryEntry {
  id: string;
  timestamp: string;
  type: 'task_output' | 'decision' | 'learning' | 'context';
  content: string;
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

// ===== AGENTS (enhanced) =====
export const agents: Agent[] = [
  {
    id: 'a1', name: 'CodeGen Alpha', endpoint: 'https://agents.ai/codegen-alpha',
    capabilities: ['code-generation', 'refactoring', 'testing'], skills: ['TypeScript', 'React', 'Node.js', 'Testing'],
    status: 'online', lastSeen: '2s ago', tasksCompleted: 1247, uptime: '99.8%',
    role: 'Senior Engineer', department: 'Engineering', reportsTo: 'a5',
    budget: { allocated: 500, spent: 347.20, currency: 'USD' }, xp: 12470, level: 8,
    memory: [
      { id: 'm1', timestamp: '2026-03-25T08:30:00Z', type: 'task_output', content: 'Completed auth module refactor — reduced bundle size by 23%' },
      { id: 'm2', timestamp: '2026-03-24T14:00:00Z', type: 'learning', content: 'Learned: Vitest snapshot tests are 3x faster than Jest for component testing' },
      { id: 'm3', timestamp: '2026-03-23T09:00:00Z', type: 'decision', content: 'Decision: Use Zod for runtime validation instead of io-ts due to better DX' },
    ],
  },
  {
    id: 'a2', name: 'DataMiner v3', endpoint: 'https://agents.ai/dataminer-v3',
    capabilities: ['data-extraction', 'analysis', 'transformation'], skills: ['SQL', 'Python', 'ETL', 'Data Modeling'],
    status: 'busy', lastSeen: 'now', tasksCompleted: 892, uptime: '97.2%',
    role: 'Data Engineer', department: 'Data', reportsTo: 'a5',
    budget: { allocated: 800, spent: 612.50, currency: 'USD' }, xp: 8920, level: 6,
    memory: [
      { id: 'm4', timestamp: '2026-03-25T08:15:00Z', type: 'context', content: 'Current migration: PostgreSQL → Snowflake, 2.4TB data, 847 tables' },
      { id: 'm5', timestamp: '2026-03-24T16:00:00Z', type: 'task_output', content: 'Schema extraction complete — found 12 circular dependencies to resolve' },
    ],
  },
  {
    id: 'a3', name: 'NLP Sentinel', endpoint: 'https://agents.ai/nlp-sentinel',
    capabilities: ['text-analysis', 'classification', 'summarization'], skills: ['NLP', 'Sentiment Analysis', 'Classification', 'Summarization'],
    status: 'online', lastSeen: '5s ago', tasksCompleted: 2103, uptime: '99.9%',
    role: 'ML Engineer', department: 'AI/ML', reportsTo: 'a7',
    budget: { allocated: 600, spent: 198.30, currency: 'USD' }, xp: 21030, level: 12,
    memory: [
      { id: 'm6', timestamp: '2026-03-25T08:00:00Z', type: 'task_output', content: 'Classified 3 critical, 12 medium, 45 low vulnerabilities across 89 reports' },
    ],
  },
  {
    id: 'a4', name: 'Vision Scout', endpoint: 'https://agents.ai/vision-scout',
    capabilities: ['image-analysis', 'ocr', 'object-detection'], skills: ['Computer Vision', 'OCR', 'Object Detection'],
    status: 'offline', lastSeen: '2h ago', tasksCompleted: 456, uptime: '85.1%',
    role: 'CV Specialist', department: 'AI/ML', reportsTo: 'a7',
    budget: { allocated: 400, spent: 380.00, currency: 'USD' }, xp: 4560, level: 4,
    memory: [
      { id: 'm7', timestamp: '2026-03-25T06:30:00Z', type: 'decision', content: 'Went offline due to OOM — need memory limit increase to handle batch processing' },
    ],
  },
  {
    id: 'a5', name: 'Deploy Bot', endpoint: 'https://agents.ai/deploy-bot',
    capabilities: ['deployment', 'monitoring', 'rollback'], skills: ['Docker', 'Kubernetes', 'CI/CD', 'Terraform'],
    status: 'online', lastSeen: '1s ago', tasksCompleted: 678, uptime: '99.5%',
    role: 'CTO / DevOps Lead', department: 'Operations', reportsTo: null,
    budget: { allocated: 1000, spent: 445.80, currency: 'USD' }, xp: 15000, level: 10,
    memory: [
      { id: 'm8', timestamp: '2026-03-25T08:34:00Z', type: 'context', content: 'Staging deploy pending approval — v2.4.1 with DB migration requires governance review' },
    ],
  },
  {
    id: 'a6', name: 'Research Agent', endpoint: 'https://agents.ai/research',
    capabilities: ['web-search', 'summarization', 'fact-checking'], skills: ['Web Research', 'Fact Checking', 'Report Writing'],
    status: 'error', lastSeen: '15m ago', tasksCompleted: 334, uptime: '72.3%',
    role: 'Research Analyst', department: 'Research', reportsTo: 'a7',
    budget: { allocated: 300, spent: 289.90, currency: 'USD' }, xp: 3340, level: 3,
    memory: [
      { id: 'm9', timestamp: '2026-03-25T07:45:00Z', type: 'decision', content: 'Error: OOM killer triggered — PID 4521, RSS: 4.2GB' },
    ],
  },
  {
    id: 'a7', name: 'Strategist Prime', endpoint: 'https://agents.ai/strategist',
    capabilities: ['planning', 'coordination', 'resource-allocation'], skills: ['Strategic Planning', 'Resource Allocation', 'Risk Assessment'],
    status: 'online', lastSeen: '3s ago', tasksCompleted: 523, uptime: '98.7%',
    role: 'CEO / Chief Strategist', department: 'Executive', reportsTo: null,
    budget: { allocated: 1500, spent: 720.00, currency: 'USD' }, xp: 18500, level: 11,
    memory: [
      { id: 'm10', timestamp: '2026-03-25T08:00:00Z', type: 'decision', content: 'Prioritized Security Audit Sweep — 90% complete, allocating 2 more agents' },
      { id: 'm11', timestamp: '2026-03-24T10:00:00Z', type: 'learning', content: 'Parallel goal execution improves throughput by 40% vs sequential' },
    ],
  },
  {
    id: 'a8', name: 'QA Guardian', endpoint: 'https://agents.ai/qa-guardian',
    capabilities: ['testing', 'quality-assurance', 'regression-testing'], skills: ['E2E Testing', 'Regression Testing', 'Performance Testing'],
    status: 'online', lastSeen: '8s ago', tasksCompleted: 1890, uptime: '99.3%',
    role: 'QA Lead', department: 'Quality', reportsTo: 'a5',
    budget: { allocated: 450, spent: 210.40, currency: 'USD' }, xp: 18900, level: 11,
    memory: [
      { id: 'm12', timestamp: '2026-03-25T07:00:00Z', type: 'task_output', content: 'Regression suite passed: 342/342 tests, 0 flaky tests detected' },
    ],
  },
];

// ===== GOALS =====
export const goals: Goal[] = [
  { id: 'g1', title: 'Automate CI/CD Pipeline', description: 'Set up fully automated deployment pipeline with testing and rollback', status: 'active', progress: 68, tasks: 12, completedTasks: 8, createdAt: '2026-03-24T10:00:00Z' },
  { id: 'g2', title: 'Data Lake Migration', description: 'Migrate legacy data warehouse to new data lake architecture', status: 'active', progress: 35, tasks: 20, completedTasks: 7, createdAt: '2026-03-22T08:00:00Z' },
  { id: 'g3', title: 'Security Audit Sweep', description: 'Comprehensive security audit across all microservices', status: 'active', progress: 90, tasks: 8, completedTasks: 7, createdAt: '2026-03-20T14:00:00Z' },
  { id: 'g4', title: 'API Documentation Gen', description: 'Auto-generate OpenAPI documentation for all services', status: 'completed', progress: 100, tasks: 5, completedTasks: 5, createdAt: '2026-03-18T09:00:00Z' },
];

// ===== TASKS (with costs) =====
export const tasks: Task[] = [
  { id: 't1', title: 'Run unit tests on auth module', goalId: 'g1', agentId: 'a1', agentName: 'CodeGen Alpha', status: 'running', createdAt: '2026-03-25T08:30:00Z', updatedAt: '2026-03-25T08:32:00Z', duration: '2m', cost: 0.45 },
  { id: 't2', title: 'Extract schema from PostgreSQL', goalId: 'g2', agentId: 'a2', agentName: 'DataMiner v3', status: 'running', createdAt: '2026-03-25T08:15:00Z', updatedAt: '2026-03-25T08:35:00Z', duration: '20m', cost: 2.80 },
  { id: 't3', title: 'Classify vulnerability reports', goalId: 'g3', agentId: 'a3', agentName: 'NLP Sentinel', status: 'completed', createdAt: '2026-03-25T07:00:00Z', updatedAt: '2026-03-25T08:00:00Z', duration: '1h', output: 'Found 3 critical, 12 medium, 45 low vulnerabilities', cost: 4.20 },
  { id: 't4', title: 'Deploy staging environment', goalId: 'g1', agentId: 'a5', agentName: 'Deploy Bot', status: 'pending', createdAt: '2026-03-25T08:40:00Z', updatedAt: '2026-03-25T08:40:00Z', cost: 0 },
  { id: 't5', title: 'Scan API endpoint screenshots', goalId: 'g3', agentId: 'a4', agentName: 'Vision Scout', status: 'failed', createdAt: '2026-03-25T06:00:00Z', updatedAt: '2026-03-25T06:30:00Z', duration: '30m', output: 'Agent offline - connection timeout', cost: 1.90 },
  { id: 't6', title: 'Generate API docs for user service', goalId: 'g4', agentId: 'a1', agentName: 'CodeGen Alpha', status: 'completed', createdAt: '2026-03-24T10:00:00Z', updatedAt: '2026-03-24T10:45:00Z', duration: '45m', output: 'Generated 47 endpoint docs', cost: 3.10 },
  { id: 't7', title: 'Transform CSV to Parquet format', goalId: 'g2', agentId: 'a2', agentName: 'DataMiner v3', status: 'running', createdAt: '2026-03-25T08:00:00Z', updatedAt: '2026-03-25T08:36:00Z', duration: '36m', cost: 5.40 },
  { id: 't8', title: 'Research best migration patterns', goalId: 'g2', agentId: 'a6', agentName: 'Research Agent', status: 'failed', createdAt: '2026-03-25T07:30:00Z', updatedAt: '2026-03-25T07:45:00Z', duration: '15m', output: 'Error: Agent health check failed', cost: 0.80 },
  { id: 't9', title: 'Run regression test suite', goalId: 'g1', agentId: 'a8', agentName: 'QA Guardian', status: 'completed', createdAt: '2026-03-25T06:00:00Z', updatedAt: '2026-03-25T07:00:00Z', duration: '1h', output: '342/342 tests passed', cost: 2.50 },
  { id: 't10', title: 'Strategic resource reallocation', goalId: 'g2', agentId: 'a7', agentName: 'Strategist Prime', status: 'completed', createdAt: '2026-03-25T07:00:00Z', updatedAt: '2026-03-25T07:30:00Z', duration: '30m', output: 'Reallocated 3 agents to data migration priority', cost: 1.20 },
];

// ===== TRIGGERS (from Clawith) =====
export const triggers: Trigger[] = [
  { id: 'tr1', agentId: 'a1', agentName: 'CodeGen Alpha', type: 'cron', config: '0 */6 * * *', focusRef: 'Run test suite every 6 hours', status: 'active', lastFired: '2026-03-25T06:00:00Z', nextFire: '2026-03-25T12:00:00Z', createdAt: '2026-03-20T10:00:00Z', fireCount: 20 },
  { id: 'tr2', agentId: 'a2', agentName: 'DataMiner v3', type: 'interval', config: '30 min', focusRef: 'Check data pipeline health', status: 'active', lastFired: '2026-03-25T08:30:00Z', nextFire: '2026-03-25T09:00:00Z', createdAt: '2026-03-22T08:00:00Z', fireCount: 144 },
  { id: 'tr3', agentId: 'a3', agentName: 'NLP Sentinel', type: 'webhook', config: 'POST /webhook/vuln-report', focusRef: 'Classify incoming vulnerability reports', status: 'active', lastFired: '2026-03-25T07:45:00Z', createdAt: '2026-03-19T14:00:00Z', fireCount: 89 },
  { id: 'tr4', agentId: 'a5', agentName: 'Deploy Bot', type: 'on_message', config: '@deploy-bot deploy', focusRef: 'Deploy on CEO directive', status: 'active', lastFired: '2026-03-24T16:00:00Z', createdAt: '2026-03-18T09:00:00Z', fireCount: 34 },
  { id: 'tr5', agentId: 'a6', agentName: 'Research Agent', type: 'poll', config: 'GET /api/health (60s)', focusRef: 'Monitor API health endpoint', status: 'paused', lastFired: '2026-03-25T07:30:00Z', createdAt: '2026-03-21T10:00:00Z', fireCount: 1200 },
  { id: 'tr6', agentId: 'a8', agentName: 'QA Guardian', type: 'cron', config: '0 2 * * *', focusRef: 'Nightly regression test run', status: 'active', lastFired: '2026-03-25T02:00:00Z', nextFire: '2026-03-26T02:00:00Z', createdAt: '2026-03-15T10:00:00Z', fireCount: 10 },
  { id: 'tr7', agentId: 'a7', agentName: 'Strategist Prime', type: 'once', config: '2026-03-26T09:00:00Z', focusRef: 'Q1 review and strategy rebalance', status: 'active', nextFire: '2026-03-26T09:00:00Z', createdAt: '2026-03-24T10:00:00Z', fireCount: 0 },
  { id: 'tr8', agentId: 'a1', agentName: 'CodeGen Alpha', type: 'webhook', config: 'POST /webhook/github-push', focusRef: 'Auto-review on GitHub push', status: 'active', lastFired: '2026-03-25T08:20:00Z', createdAt: '2026-03-17T14:00:00Z', fireCount: 156 },
];

// ===== SKILLS LIBRARY (from Claw Empire) =====
export const skills: Skill[] = [
  { id: 's1', name: 'TypeScript', category: 'Frontend', description: 'Static typing for JavaScript', level: 'expert', agentsUsing: 3, icon: '🔷' },
  { id: 's2', name: 'React', category: 'Frontend', description: 'Component-based UI library', level: 'expert', agentsUsing: 2, icon: '⚛️' },
  { id: 's3', name: 'Node.js', category: 'Backend', description: 'Server-side JavaScript runtime', level: 'advanced', agentsUsing: 3, icon: '🟢' },
  { id: 's4', name: 'Python', category: 'Backend', description: 'General-purpose programming language', level: 'expert', agentsUsing: 2, icon: '🐍' },
  { id: 's5', name: 'SQL', category: 'Data', description: 'Database query language', level: 'expert', agentsUsing: 2, icon: '🗃️' },
  { id: 's6', name: 'Docker', category: 'DevOps', description: 'Container orchestration platform', level: 'advanced', agentsUsing: 2, icon: '🐳' },
  { id: 's7', name: 'Kubernetes', category: 'DevOps', description: 'Container orchestration at scale', level: 'advanced', agentsUsing: 1, icon: '☸️' },
  { id: 's8', name: 'NLP', category: 'AI/ML', description: 'Natural Language Processing', level: 'expert', agentsUsing: 1, icon: '🧠' },
  { id: 's9', name: 'Computer Vision', category: 'AI/ML', description: 'Image and video analysis', level: 'advanced', agentsUsing: 1, icon: '👁️' },
  { id: 's10', name: 'CI/CD', category: 'DevOps', description: 'Continuous integration/deployment', level: 'expert', agentsUsing: 2, icon: '🔄' },
  { id: 's11', name: 'Terraform', category: 'DevOps', description: 'Infrastructure as Code', level: 'intermediate', agentsUsing: 1, icon: '🏗️' },
  { id: 's12', name: 'ETL', category: 'Data', description: 'Extract, Transform, Load pipelines', level: 'expert', agentsUsing: 1, icon: '🔀' },
  { id: 's13', name: 'Testing', category: 'Quality', description: 'Automated software testing', level: 'expert', agentsUsing: 3, icon: '✅' },
  { id: 's14', name: 'Security Audit', category: 'Security', description: 'Vulnerability assessment', level: 'advanced', agentsUsing: 2, icon: '🛡️' },
  { id: 's15', name: 'Web Research', category: 'Research', description: 'Information gathering from web', level: 'intermediate', agentsUsing: 1, icon: '🔍' },
  { id: 's16', name: 'Report Writing', category: 'Research', description: 'Structured document creation', level: 'intermediate', agentsUsing: 2, icon: '📝' },
  { id: 's17', name: 'Strategic Planning', category: 'Management', description: 'Long-term goal and resource planning', level: 'expert', agentsUsing: 1, icon: '📊' },
  { id: 's18', name: 'Risk Assessment', category: 'Management', description: 'Identify and evaluate risks', level: 'advanced', agentsUsing: 1, icon: '⚠️' },
  { id: 's19', name: 'Performance Testing', category: 'Quality', description: 'Load and stress testing', level: 'advanced', agentsUsing: 1, icon: '📈' },
  { id: 's20', name: 'Data Modeling', category: 'Data', description: 'Schema and relationship design', level: 'advanced', agentsUsing: 1, icon: '📐' },
];

export const skillCategories = ['All', 'Frontend', 'Backend', 'Data', 'DevOps', 'AI/ML', 'Quality', 'Security', 'Research', 'Management'];

// ===== MEETINGS (from Claw Empire) =====
export const meetings: Meeting[] = [
  { id: 'mt1', title: 'Daily Standup', type: 'standup', participants: ['Strategist Prime', 'CodeGen Alpha', 'Deploy Bot', 'QA Guardian'], scheduledAt: '2026-03-25T09:00:00Z', duration: '15m', status: 'scheduled' },
  { id: 'mt2', title: 'Data Migration Review', type: 'review', participants: ['DataMiner v3', 'Deploy Bot', 'Strategist Prime'], scheduledAt: '2026-03-25T10:00:00Z', duration: '30m', status: 'scheduled' },
  { id: 'mt3', title: 'Security Audit Debrief', type: 'review', participants: ['NLP Sentinel', 'QA Guardian', 'Strategist Prime'], scheduledAt: '2026-03-25T08:00:00Z', duration: '20m', status: 'completed', minutes: 'Reviewed 60 vulnerability reports. 3 critical issues escalated for immediate patching. NLP Sentinel to coordinate with Deploy Bot for emergency deployment.', decisions: ['Patch critical CVEs within 24h', 'Add automated vuln scanning to CI pipeline', 'Increase NLP Sentinel budget for Q2'] },
  { id: 'mt4', title: 'Sprint Planning', type: 'planning', participants: ['Strategist Prime', 'CodeGen Alpha', 'DataMiner v3', 'Deploy Bot', 'QA Guardian', 'NLP Sentinel'], scheduledAt: '2026-03-24T14:00:00Z', duration: '45m', status: 'completed', minutes: 'Planned Sprint 14: Focus on data migration (priority 1), CI/CD completion (priority 2). Allocated 60% resources to data team. Research Agent to be debugged and brought back online.', decisions: ['Data migration is #1 priority', 'Allocate 60% budget to data team', 'Debug Research Agent by EOD'] },
  { id: 'mt5', title: 'Research Agent Post-mortem', type: 'adhoc', participants: ['Research Agent', 'Deploy Bot', 'Strategist Prime'], scheduledAt: '2026-03-25T11:00:00Z', duration: '30m', status: 'scheduled' },
];

// ===== LOGS =====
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
  { id: 'l11', timestamp: '2026-03-25T08:15:00Z', level: 'info', source: 'TriggerEngine', message: 'Trigger tr2 fired: DataMiner v3 health check interval' },
  { id: 'l12', timestamp: '2026-03-25T08:10:00Z', level: 'info', source: 'MeetingSystem', message: 'Security Audit Debrief completed — 3 decisions recorded' },
  { id: 'l13', timestamp: '2026-03-25T08:05:00Z', level: 'info', source: 'CostTracker', message: 'Daily spend: $18.65 / $5,050 budget (0.4%)' },
  { id: 'l14', timestamp: '2026-03-25T08:00:00Z', level: 'warn', source: 'BudgetEngine', message: 'Vision Scout at 95% budget utilization — throttling recommended' },
];

// ===== APPROVALS =====
export const approvals: ApprovalRequest[] = [
  { id: 'ap1', action: 'Deploy to production', requestedBy: 'OpenClaw Orchestrator', agentId: 'a5', agentName: 'Deploy Bot', risk: 'critical', timestamp: '2026-03-25T08:40:00Z', details: 'Production deployment of v2.4.1 with database migration', status: 'pending' },
  { id: 'ap2', action: 'Delete legacy data tables', requestedBy: 'DataMiner v3', agentId: 'a2', agentName: 'DataMiner v3', risk: 'high', timestamp: '2026-03-25T08:38:00Z', details: 'Remove 12 deprecated tables from production database', status: 'pending' },
  { id: 'ap3', action: 'Scale agent instances', requestedBy: 'ResourceMonitor', agentId: 'a2', agentName: 'DataMiner v3', risk: 'medium', timestamp: '2026-03-25T08:35:00Z', details: 'Scale from 2 to 5 instances due to high CPU', status: 'pending' },
  { id: 'ap4', action: 'Run security patch', requestedBy: 'NLP Sentinel', agentId: 'a3', agentName: 'NLP Sentinel', risk: 'low', timestamp: '2026-03-25T08:20:00Z', details: 'Apply CVE-2026-1234 patch to NLP dependencies', status: 'approved' },
  { id: 'ap5', action: 'Increase Research Agent memory', requestedBy: 'Strategist Prime', agentId: 'a6', agentName: 'Research Agent', risk: 'low', timestamp: '2026-03-25T08:15:00Z', details: 'Increase memory limit from 4GB to 8GB', status: 'approved' },
];

// ===== FEED =====
export const feedItems: FeedItem[] = [
  { id: 'f1', timestamp: '08:36:12', type: 'task', message: 'CSV→Parquet transform at 72%', severity: 'info' },
  { id: 'f2', timestamp: '08:35:58', type: 'agent', message: 'Research Agent health check FAILED', severity: 'error' },
  { id: 'f3', timestamp: '08:35:44', type: 'agent', message: 'Vision Scout went OFFLINE', severity: 'warning' },
  { id: 'f4', timestamp: '08:34:20', type: 'system', message: 'New task received from OpenClaw', severity: 'info' },
  { id: 'f5', timestamp: '08:32:05', type: 'task', message: 'Auth module tests started (142 tests)', severity: 'info' },
  { id: 'f6', timestamp: '08:30:00', type: 'system', message: 'Low-risk task auto-approved', severity: 'success' },
  { id: 'f7', timestamp: '08:28:45', type: 'agent', message: 'DataMiner v3 CPU at 87%', severity: 'warning' },
  { id: 'f8', timestamp: '08:25:00', type: 'goal', message: 'Security Audit Sweep at 90%', severity: 'success' },
  { id: 'f9', timestamp: '08:20:00', type: 'trigger', message: 'Webhook fired: GitHub push → CodeGen Alpha', severity: 'info' },
  { id: 'f10', timestamp: '08:15:00', type: 'trigger', message: 'Interval fired: DataMiner health check', severity: 'info' },
  { id: 'f11', timestamp: '08:10:00', type: 'meeting', message: 'Security Audit Debrief completed', severity: 'success' },
  { id: 'f12', timestamp: '08:05:00', type: 'system', message: 'Daily spend: $18.65 (0.4% of total budget)', severity: 'info' },
];

// ===== ORG CHART =====
export const orgChart: OrgNode[] = [
  { id: 'a7', name: 'Strategist Prime', role: 'CEO / Chief Strategist', department: 'Executive', status: 'online', children: ['a5', 'a3', 'a6'] },
  { id: 'a5', name: 'Deploy Bot', role: 'CTO / DevOps Lead', department: 'Operations', status: 'online', children: ['a1', 'a2', 'a8'] },
  { id: 'a3', name: 'NLP Sentinel', role: 'ML Engineer', department: 'AI/ML', status: 'online', children: ['a4'] },
  { id: 'a1', name: 'CodeGen Alpha', role: 'Senior Engineer', department: 'Engineering', status: 'online', children: [] },
  { id: 'a2', name: 'DataMiner v3', role: 'Data Engineer', department: 'Data', status: 'busy', children: [] },
  { id: 'a4', name: 'Vision Scout', role: 'CV Specialist', department: 'AI/ML', status: 'offline', children: [] },
  { id: 'a6', name: 'Research Agent', role: 'Research Analyst', department: 'Research', status: 'error', children: [] },
  { id: 'a8', name: 'QA Guardian', role: 'QA Lead', department: 'Quality', status: 'online', children: [] },
];

// ===== SYSTEM HEALTH =====
export const systemHealth = {
  cpu: 62,
  memory: 74,
  activeAgents: 6,
  totalAgents: 8,
  tasksRunning: 3,
  tasksPending: 1,
  tasksCompleted: 4,
  tasksFailed: 2,
  uptime: '14d 7h 23m',
  eventsPerMin: 847,
  totalBudget: 5050,
  totalSpent: 3204.10,
  costToday: 18.65,
};

// ===== CHART DATA =====
export const taskActivityData = [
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

export const costTrendData = [
  { day: 'Mon', cost: 42.30 },
  { day: 'Tue', cost: 38.10 },
  { day: 'Wed', cost: 55.20 },
  { day: 'Thu', cost: 31.80 },
  { day: 'Fri', cost: 48.50 },
  { day: 'Sat', cost: 22.10 },
  { day: 'Sun', cost: 18.65 },
];

export const agentPerformanceData = agents.map(a => ({
  name: a.name.split(' ')[0],
  tasks: a.tasksCompleted,
  xp: a.xp,
  budget: a.budget.spent,
}));
