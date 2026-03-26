/**
 * System Monitor — Health metrics, feed aggregation, and unified data access
 * 
 * Aggregates data from the agent registry, task router, and event bus
 * to provide a unified system health view for the dashboard.
 * 
 * This is the SINGLE ACCESS POINT for the UI layer. Pages should
 * consume all integration data through this service, not directly
 * from individual services.
 * 
 * NO orchestration logic — purely observability + data proxying.
 */

import { agentRegistry } from './agent-registry';
import { taskRouter } from './task-router';
import { governanceService } from './governance';
import { eventBus } from './event-bus';
import type { FeedItem, LogEntry, Trigger, Skill, Meeting, OrgNode, Task, Agent, Goal, TaskStatus } from '@/types';
import {
  feedItems as mockFeedItems,
  logs as mockLogs,
  triggers as mockTriggers,
  skills as mockSkills,
  skillCategories as mockSkillCategories,
  meetings as mockMeetings,
  orgChart as mockOrgChart,
  taskActivityData as mockTaskActivityData,
  costTrendData as mockCostTrendData,
  systemHealth as mockSystemHealth,
} from '@/data/mock';

class SystemMonitor {
  // =============================================
  // UNIFIED DATA PROXY (UI should use these)
  // =============================================

  /**
   * Get all registered agents (proxied from AgentRegistry).
   */
  listAgents(): Agent[] {
    return agentRegistry.listAgents();
  }

  /**
   * Get agent stats (proxied from AgentRegistry).
   */
  getAgentStats() {
    return agentRegistry.getStats();
  }

  /**
   * Get all goals (proxied from TaskRouter).
   */
  listGoals(): Goal[] {
    return taskRouter.listGoals();
  }

  /**
   * Get all tasks, optionally filtered (proxied from TaskRouter).
   */
  listTasks(filter?: { status?: TaskStatus; goalId?: string; agentId?: string }): Task[] {
    return taskRouter.listTasks(filter);
  }

  /**
   * Get tasks for a specific goal (proxied from TaskRouter).
   */
  getGoalTasks(goalId: string): Task[] {
    return taskRouter.getGoalTasks(goalId);
  }

  /**
   * Get task stats (proxied from TaskRouter).
   */
  getTaskStats() {
    return taskRouter.getStats();
  }

  // =============================================
  // SYSTEM HEALTH
  // =============================================

  /**
   * Get system health dashboard data.
   * Combines agent stats + task stats + static metrics.
   */
  getSystemHealth() {
    const agentStats = agentRegistry.getStats();
    const taskStats = taskRouter.getStats();

    return {
      cpu: mockSystemHealth.cpu,
      memory: mockSystemHealth.memory,
      activeAgents: agentStats.online + agentStats.busy,
      totalAgents: agentStats.total,
      tasksRunning: taskStats.running,
      tasksPending: taskStats.pending,
      tasksCompleted: taskStats.completed,
      tasksFailed: taskStats.failed,
      uptime: mockSystemHealth.uptime,
      eventsPerMin: mockSystemHealth.eventsPerMin,
      totalBudget: agentStats.totalBudgetAllocated,
      totalSpent: agentStats.totalBudgetSpent,
      costToday: mockSystemHealth.costToday,
    };
  }

  // =============================================
  // OBSERVABILITY DATA
  // =============================================

  /**
   * Get live feed items.
   * In production, these would come from the event bus / WebSocket.
   */
  getFeedItems(): FeedItem[] {
    return mockFeedItems;
  }

  /**
   * Get system logs.
   * In production: GET /integration/logs
   */
  getLogs(): LogEntry[] {
    return mockLogs;
  }

  /**
   * Get triggers.
   */
  getTriggers(): Trigger[] {
    return mockTriggers;
  }

  /**
   * Get skills library.
   */
  getSkills(): Skill[] {
    return mockSkills;
  }

  getSkillCategories(): string[] {
    return mockSkillCategories;
  }

  /**
   * Get meetings.
   */
  getMeetings(): Meeting[] {
    return mockMeetings;
  }

  /**
   * Get org chart.
   */
  getOrgChart(): OrgNode[] {
    return mockOrgChart;
  }

  /**
   * Get chart data.
   */
  getTaskActivityData() {
    return mockTaskActivityData;
  }

  getCostTrendData() {
    return mockCostTrendData;
  }

  /**
   * Get agent performance data for charts.
   */
  getAgentPerformanceData() {
    return agentRegistry.listAgents().map(a => ({
      name: a.name.split(' ')[0],
      tasks: a.tasksCompleted,
      xp: a.xp,
      budget: a.budget.spent,
    }));
  }
}

// Singleton instance
export const systemMonitor = new SystemMonitor();
