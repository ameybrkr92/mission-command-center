import { describe, it, expect, beforeEach } from 'vitest';
import type { AgentRegistration, AgentHeartbeat } from '../../integration/contracts';

// Inline agent registry for isolated testing
function createAgentRegistry() {
  const agents = new Map<string, any>();
  let nextId = 1;

  return {
    _agents: agents,

    register(reg: AgentRegistration) {
      const id = `a-test-${nextId++}`;
      const agent = {
        id,
        name: reg.name,
        endpoint: reg.endpoint,
        capabilities: reg.capabilities,
        skills: reg.skills,
        status: 'offline' as const,
        lastSeen: 'never',
        tasksCompleted: 0,
        uptime: '0%',
        role: reg.role,
        department: reg.department,
        reportsTo: reg.reportsTo,
        budget: { ...reg.budget, spent: 0 },
        xp: 0,
        level: 1,
        memory: [],
      };
      agents.set(id, agent);
      return agent;
    },

    deregister(agentId: string) {
      return agents.delete(agentId);
    },

    heartbeat(hb: AgentHeartbeat) {
      const agent = agents.get(hb.agent_id);
      if (!agent) return;
      agent.status = hb.status;
      agent.lastSeen = 'now';
    },

    listAgents() { return Array.from(agents.values()); },

    getAgent(id: string) { return agents.get(id); },

    resolveEndpoint(identifier: string) {
      const byId = agents.get(identifier);
      if (byId) return byId.endpoint;
      for (const agent of agents.values()) {
        if (agent.name === identifier) return agent.endpoint;
      }
      return null;
    },

    findByCapability(capability: string) {
      return this.listAgents().filter((a: any) => a.capabilities.includes(capability));
    },

    getStats() {
      const all = this.listAgents();
      return {
        total: all.length,
        online: all.filter((a: any) => a.status === 'online').length,
        busy: all.filter((a: any) => a.status === 'busy').length,
        offline: all.filter((a: any) => a.status === 'offline').length,
        error: all.filter((a: any) => a.status === 'error').length,
      };
    },
  };
}

const sampleRegistration: AgentRegistration = {
  name: 'Test Agent',
  endpoint: 'https://agents.ai/test',
  capabilities: ['code-generation', 'testing'],
  skills: ['TypeScript', 'React'],
  role: 'Engineer',
  department: 'Engineering',
  reportsTo: null,
  budget: { allocated: 500, currency: 'USD' },
};

describe('AgentRegistry', () => {
  let registry: ReturnType<typeof createAgentRegistry>;

  beforeEach(() => {
    registry = createAgentRegistry();
  });

  it('should register a new agent', () => {
    const agent = registry.register(sampleRegistration);

    expect(agent.name).toBe('Test Agent');
    expect(agent.endpoint).toBe('https://agents.ai/test');
    expect(agent.status).toBe('offline');
    expect(agent.budget.spent).toBe(0);
    expect(registry.listAgents()).toHaveLength(1);
  });

  it('should deregister an agent', () => {
    const agent = registry.register(sampleRegistration);
    expect(registry.deregister(agent.id)).toBe(true);
    expect(registry.listAgents()).toHaveLength(0);
  });

  it('should return false for deregistering unknown agent', () => {
    expect(registry.deregister('unknown')).toBe(false);
  });

  it('should update status on heartbeat', () => {
    const agent = registry.register(sampleRegistration);

    registry.heartbeat({
      agent_id: agent.id,
      status: 'online',
      timestamp: new Date().toISOString(),
    });

    expect(registry.getAgent(agent.id)?.status).toBe('online');
    expect(registry.getAgent(agent.id)?.lastSeen).toBe('now');
  });

  it('should silently ignore heartbeats for unknown agents', () => {
    registry.heartbeat({
      agent_id: 'nonexistent',
      status: 'online',
      timestamp: new Date().toISOString(),
    });

    expect(registry.listAgents()).toHaveLength(0);
  });

  it('should resolve endpoint by ID', () => {
    const agent = registry.register(sampleRegistration);
    expect(registry.resolveEndpoint(agent.id)).toBe('https://agents.ai/test');
  });

  it('should resolve endpoint by name', () => {
    registry.register(sampleRegistration);
    expect(registry.resolveEndpoint('Test Agent')).toBe('https://agents.ai/test');
  });

  it('should return null for unknown endpoint', () => {
    expect(registry.resolveEndpoint('nonexistent')).toBeNull();
  });

  it('should find agents by capability', () => {
    registry.register(sampleRegistration);
    registry.register({ ...sampleRegistration, name: 'Other', capabilities: ['data-extraction'] });

    expect(registry.findByCapability('code-generation')).toHaveLength(1);
    expect(registry.findByCapability('data-extraction')).toHaveLength(1);
    expect(registry.findByCapability('unknown')).toHaveLength(0);
  });

  it('should compute correct statistics', () => {
    const a1 = registry.register(sampleRegistration);
    const a2 = registry.register({ ...sampleRegistration, name: 'Agent 2' });

    registry.heartbeat({ agent_id: a1.id, status: 'online', timestamp: '' });
    registry.heartbeat({ agent_id: a2.id, status: 'busy', timestamp: '' });

    const stats = registry.getStats();
    expect(stats.total).toBe(2);
    expect(stats.online).toBe(1);
    expect(stats.busy).toBe(1);
    expect(stats.offline).toBe(0);
  });
});
