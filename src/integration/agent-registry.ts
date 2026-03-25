/**
 * Agent Registry — Dynamic registration and status tracking
 * 
 * This service manages the registry of external agents.
 * Agents are treated as EXTERNAL microservices — this layer only
 * tracks their endpoints and capabilities, it does NOT execute them.
 * 
 * In production, this would be backed by a database + the
 * /integration/agents/* API endpoints.
 */

import type { Agent, AgentStatus, MemoryEntry } from '@/data/mock';
import type { AgentRegistration, AgentHeartbeat } from './contracts';
import { eventBus } from './event-bus';
import { agents as mockAgents } from '@/data/mock';

class AgentRegistry {
  private agents: Map<string, Agent> = new Map();

  constructor() {
    // Initialize from mock data (simulates DB load)
    mockAgents.forEach(agent => this.agents.set(agent.id, { ...agent }));
  }

  /**
   * Register a new external agent service.
   * In production: POST /integration/agents/register
   */
  register(registration: AgentRegistration): Agent {
    const id = `a${Date.now()}`;
    const agent: Agent = {
      id,
      name: registration.name,
      endpoint: registration.endpoint,
      capabilities: registration.capabilities,
      skills: registration.skills,
      status: 'offline',
      lastSeen: 'never',
      tasksCompleted: 0,
      uptime: '0%',
      role: registration.role,
      department: registration.department,
      reportsTo: registration.reportsTo,
      budget: { ...registration.budget, spent: 0 },
      xp: 0,
      level: 1,
      memory: [],
    };

    this.agents.set(id, agent);

    eventBus.publish({
      id: `evt-${Date.now()}`,
      type: 'AGENT_REGISTERED',
      timestamp: new Date().toISOString(),
      source: 'AgentRegistry',
      payload: { agentId: id, name: agent.name, endpoint: agent.endpoint },
    });

    return agent;
  }

  /**
   * Remove an agent from the registry.
   * In production: DELETE /integration/agents/:id
   */
  deregister(agentId: string): boolean {
    const agent = this.agents.get(agentId);
    if (!agent) return false;

    this.agents.delete(agentId);

    eventBus.publish({
      id: `evt-${Date.now()}`,
      type: 'AGENT_DEREGISTERED',
      timestamp: new Date().toISOString(),
      source: 'AgentRegistry',
      payload: { agentId, name: agent.name },
    });

    return true;
  }

  /**
   * Process a heartbeat from an agent.
   * In production: POST /integration/agents/:id/heartbeat
   */
  heartbeat(hb: AgentHeartbeat): void {
    const agent = this.agents.get(hb.agent_id);
    if (!agent) return;

    const previousStatus = agent.status;
    agent.status = hb.status;
    agent.lastSeen = 'now';

    if (previousStatus !== hb.status) {
      eventBus.publish({
        id: `evt-${Date.now()}`,
        type: 'AGENT_STATUS_CHANGED',
        timestamp: hb.timestamp,
        source: 'AgentRegistry',
        payload: {
          agentId: hb.agent_id,
          name: agent.name,
          previousStatus,
          newStatus: hb.status,
        },
      });
    }
  }

  /**
   * Get all registered agents.
   * In production: GET /integration/agents
   */
  listAgents(): Agent[] {
    return Array.from(this.agents.values());
  }

  /**
   * Get a single agent by ID.
   */
  getAgent(id: string): Agent | undefined {
    return this.agents.get(id);
  }

  /**
   * Resolve an agent endpoint by name or ID.
   * Used by the task router to dynamically find where to send tasks.
   */
  resolveEndpoint(agentIdentifier: string): string | null {
    // Try by ID first
    const byId = this.agents.get(agentIdentifier);
    if (byId) return byId.endpoint;

    // Try by name
    for (const agent of this.agents.values()) {
      if (agent.name === agentIdentifier) return agent.endpoint;
    }

    return null;
  }

  /**
   * Find agents by capability.
   */
  findByCapability(capability: string): Agent[] {
    return this.listAgents().filter(a => a.capabilities.includes(capability));
  }

  /**
   * Update agent status (used for UI-driven changes).
   */
  updateStatus(agentId: string, status: AgentStatus): void {
    const agent = this.agents.get(agentId);
    if (!agent) return;
    agent.status = status;
  }

  /**
   * Get aggregate statistics.
   */
  getStats() {
    const all = this.listAgents();
    return {
      total: all.length,
      online: all.filter(a => a.status === 'online').length,
      busy: all.filter(a => a.status === 'busy').length,
      offline: all.filter(a => a.status === 'offline').length,
      error: all.filter(a => a.status === 'error').length,
      totalBudgetAllocated: all.reduce((s, a) => s + a.budget.allocated, 0),
      totalBudgetSpent: all.reduce((s, a) => s + a.budget.spent, 0),
      totalXp: all.reduce((s, a) => s + a.xp, 0),
    };
  }
}

// Singleton instance
export const agentRegistry = new AgentRegistry();
