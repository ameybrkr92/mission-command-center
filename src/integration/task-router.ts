/**
 * Task Router — Receives tasks and routes to agents
 * 
 * IMPORTANT: This module does NOT make decisions about which agent to use
 * or how to break down goals. That is the orchestrator's job (OpenClaw).
 * 
 * This module ONLY:
 * 1. Receives task assignments from the external orchestrator
 * 2. Resolves agent endpoints via the registry
 * 3. Forwards tasks to agents
 * 4. Tracks task state transitions
 * 5. Emits events for the UI to consume
 */

import type { Task, TaskStatus, Goal } from '@/types';
import type { TaskInput, TaskOutput, AgentCallback } from './contracts';
import { eventBus } from './event-bus';
import { agentRegistry } from './agent-registry';
import { tasks as mockTasks, goals as mockGoals } from '@/data/mock';

class TaskRouter {
  private tasks: Map<string, Task> = new Map();
  private goals: Map<string, Goal> = new Map();

  constructor() {
    // Initialize from mock data (simulates DB load)
    mockTasks.forEach(task => this.tasks.set(task.id, { ...task }));
    mockGoals.forEach(goal => this.goals.set(goal.id, { ...goal }));
  }

  /**
   * Receive a task from the external orchestrator (OpenClaw).
   * In production: POST /integration/tasks
   * 
   * This does NOT decide what to do — it only routes.
   */
  receiveTask(input: TaskInput): Task {
    const agent = agentRegistry.getAgent(input.agent) ??
      agentRegistry.listAgents().find(a => a.name === input.agent);

    const task: Task = {
      id: input.task_id,
      title: input.input.task,
      goalId: input.goal_id,
      agentId: agent?.id ?? input.agent,
      agentName: agent?.name ?? input.agent,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      cost: 0,
    };

    this.tasks.set(task.id, task);

    eventBus.publish({
      id: `evt-${Date.now()}`,
      type: 'TASK_CREATED',
      timestamp: task.createdAt,
      source: 'TaskRouter',
      payload: { taskId: task.id, title: task.title, agent: task.agentName },
    });

    // In production, this would forward the task to the agent's endpoint.
    // The endpoint is provided by the orchestrator (OpenClaw) or resolved via registry.
    // const targetEndpoint = input.endpoint || agentRegistry.resolveEndpoint(input.agent);
    // await fetch(targetEndpoint, { method: 'POST', body: JSON.stringify(input) })
    // The agent then processes asynchronously and calls back to POST /integration/callback

    return task;
  }

  /**
   * Handle a callback from an agent.
   * In production: POST /integration/callback
   * 
   * Agents do NOT return blocking responses. Instead, they call this
   * endpoint when they have results.
   */
  handleCallback(callback: AgentCallback): void {
    const task = this.tasks.get(callback.task_id);
    if (!task) {
      console.warn(`[TaskRouter] Callback for unknown task: ${callback.task_id}`);
      return;
    }

    const previousStatus = task.status;

    if (callback.status === 'progress') {
      task.status = 'running';
      task.updatedAt = callback.timestamp;

      if (previousStatus !== 'running') {
        eventBus.publish({
          id: `evt-${Date.now()}`,
          type: 'TASK_STARTED',
          timestamp: callback.timestamp,
          source: 'TaskRouter',
          payload: { taskId: task.id, title: task.title, agent: task.agentName },
        });
      }
    } else if (callback.status === 'success') {
      task.status = 'completed';
      task.updatedAt = callback.timestamp;
      task.output = JSON.stringify(callback.result);

      eventBus.publish({
        id: `evt-${Date.now()}`,
        type: 'TASK_COMPLETED',
        timestamp: callback.timestamp,
        source: 'TaskRouter',
        payload: { taskId: task.id, title: task.title, agent: task.agentName, result: callback.result },
      });
    } else if (callback.status === 'failure') {
      task.status = 'failed';
      task.updatedAt = callback.timestamp;
      task.output = callback.logs.map(l => l.message).join('\n');

      eventBus.publish({
        id: `evt-${Date.now()}`,
        type: 'TASK_FAILED',
        timestamp: callback.timestamp,
        source: 'TaskRouter',
        payload: { taskId: task.id, title: task.title, agent: task.agentName, logs: callback.logs },
      });
    }
  }

  /**
   * Get all tasks, optionally filtered.
   * In production: GET /integration/tasks/history
   */
  listTasks(filter?: { status?: TaskStatus; goalId?: string; agentId?: string }): Task[] {
    let result = Array.from(this.tasks.values());
    if (filter?.status) result = result.filter(t => t.status === filter.status);
    if (filter?.goalId) result = result.filter(t => t.goalId === filter.goalId);
    if (filter?.agentId) result = result.filter(t => t.agentId === filter.agentId);
    return result;
  }

  /**
   * Get a single task.
   */
  getTask(id: string): Task | undefined {
    return this.tasks.get(id);
  }

  /**
   * Get all goals.
   */
  listGoals(): Goal[] {
    return Array.from(this.goals.values());
  }

  /**
   * Get tasks for a specific goal.
   */
  getGoalTasks(goalId: string): Task[] {
    return this.listTasks({ goalId });
  }

  /**
   * Get aggregate task statistics.
   */
  getStats() {
    const all = this.listTasks();
    return {
      total: all.length,
      running: all.filter(t => t.status === 'running').length,
      pending: all.filter(t => t.status === 'pending').length,
      completed: all.filter(t => t.status === 'completed').length,
      failed: all.filter(t => t.status === 'failed').length,
      totalCost: all.reduce((s, t) => s + (t.cost ?? 0), 0),
    };
  }
}

// Singleton instance
export const taskRouter = new TaskRouter();
