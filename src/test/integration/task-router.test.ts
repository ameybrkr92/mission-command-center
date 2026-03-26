import { describe, it, expect, beforeEach } from 'vitest';
import type { TaskInput, AgentCallback } from '../../integration/contracts';

// Inline task router for isolated testing (no singleton side effects)
function createTaskRouter() {
  const tasks = new Map<string, any>();
  const goals = new Map<string, any>();
  const events: any[] = [];

  return {
    _tasks: tasks,
    _goals: goals,
    _events: events,

    receiveTask(input: TaskInput) {
      const task = {
        id: input.task_id,
        title: input.input.task,
        goalId: input.goal_id,
        agentId: input.agent,
        agentName: input.agent,
        status: 'pending' as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        cost: 0,
      };
      tasks.set(task.id, task);
      events.push({ type: 'TASK_CREATED', taskId: task.id });
      return task;
    },

    handleCallback(callback: AgentCallback) {
      const task = tasks.get(callback.task_id);
      if (!task) return;

      if (callback.status === 'progress') {
        task.status = 'running';
        events.push({ type: 'TASK_STARTED', taskId: task.id });
      } else if (callback.status === 'success') {
        task.status = 'completed';
        task.output = JSON.stringify(callback.result);
        events.push({ type: 'TASK_COMPLETED', taskId: task.id });
      } else if (callback.status === 'failure') {
        task.status = 'failed';
        events.push({ type: 'TASK_FAILED', taskId: task.id });
      }
    },

    listTasks(filter?: { status?: string; goalId?: string }) {
      let result = Array.from(tasks.values());
      if (filter?.status) result = result.filter(t => t.status === filter.status);
      if (filter?.goalId) result = result.filter(t => t.goalId === filter.goalId);
      return result;
    },

    getTask(id: string) { return tasks.get(id); },

    getStats() {
      const all = Array.from(tasks.values());
      return {
        total: all.length,
        running: all.filter(t => t.status === 'running').length,
        pending: all.filter(t => t.status === 'pending').length,
        completed: all.filter(t => t.status === 'completed').length,
        failed: all.filter(t => t.status === 'failed').length,
      };
    },
  };
}

describe('TaskRouter', () => {
  let router: ReturnType<typeof createTaskRouter>;

  beforeEach(() => {
    router = createTaskRouter();
  });

  it('should receive and store a task', () => {
    const task = router.receiveTask({
      task_id: 't-100',
      goal_id: 'g-1',
      agent: 'test-agent',
      endpoint: 'https://agents.ai/test',
      input: { task: 'Run tests', context: {} },
    });

    expect(task.id).toBe('t-100');
    expect(task.status).toBe('pending');
    expect(task.title).toBe('Run tests');
    expect(router.getTask('t-100')).toBeDefined();
  });

  it('should emit TASK_CREATED event on receive', () => {
    router.receiveTask({
      task_id: 't-100',
      goal_id: 'g-1',
      agent: 'test-agent',
      endpoint: 'https://agents.ai/test',
      input: { task: 'Run tests', context: {} },
    });

    expect(router._events).toContainEqual(
      expect.objectContaining({ type: 'TASK_CREATED', taskId: 't-100' })
    );
  });

  it('should transition task to running on progress callback', () => {
    router.receiveTask({
      task_id: 't-100',
      goal_id: 'g-1',
      agent: 'test-agent',
      endpoint: 'https://agents.ai/test',
      input: { task: 'Run tests', context: {} },
    });

    router.handleCallback({
      task_id: 't-100',
      agent_id: 'test-agent',
      status: 'progress',
      progress: 50,
      logs: [],
      timestamp: new Date().toISOString(),
    });

    expect(router.getTask('t-100')?.status).toBe('running');
  });

  it('should transition task to completed on success callback', () => {
    router.receiveTask({
      task_id: 't-100',
      goal_id: 'g-1',
      agent: 'test-agent',
      endpoint: 'https://agents.ai/test',
      input: { task: 'Run tests', context: {} },
    });

    router.handleCallback({
      task_id: 't-100',
      agent_id: 'test-agent',
      status: 'success',
      result: { output: 'done' },
      logs: [],
      timestamp: new Date().toISOString(),
    });

    expect(router.getTask('t-100')?.status).toBe('completed');
  });

  it('should transition task to failed on failure callback', () => {
    router.receiveTask({
      task_id: 't-100',
      goal_id: 'g-1',
      agent: 'test-agent',
      endpoint: 'https://agents.ai/test',
      input: { task: 'Run tests', context: {} },
    });

    router.handleCallback({
      task_id: 't-100',
      agent_id: 'test-agent',
      status: 'failure',
      logs: [{ timestamp: '', level: 'error', message: 'OOM' }],
      timestamp: new Date().toISOString(),
    });

    expect(router.getTask('t-100')?.status).toBe('failed');
  });

  it('should filter tasks by status', () => {
    router.receiveTask({ task_id: 't-1', goal_id: 'g-1', agent: 'a', endpoint: '', input: { task: 'A', context: {} } });
    router.receiveTask({ task_id: 't-2', goal_id: 'g-1', agent: 'b', endpoint: '', input: { task: 'B', context: {} } });

    router.handleCallback({ task_id: 't-1', agent_id: 'a', status: 'success', logs: [], timestamp: '', result: {} });

    expect(router.listTasks({ status: 'completed' })).toHaveLength(1);
    expect(router.listTasks({ status: 'pending' })).toHaveLength(1);
  });

  it('should compute correct statistics', () => {
    router.receiveTask({ task_id: 't-1', goal_id: 'g-1', agent: 'a', endpoint: '', input: { task: 'A', context: {} } });
    router.receiveTask({ task_id: 't-2', goal_id: 'g-1', agent: 'b', endpoint: '', input: { task: 'B', context: {} } });
    router.receiveTask({ task_id: 't-3', goal_id: 'g-1', agent: 'c', endpoint: '', input: { task: 'C', context: {} } });

    router.handleCallback({ task_id: 't-1', agent_id: 'a', status: 'success', logs: [], timestamp: '', result: {} });
    router.handleCallback({ task_id: 't-2', agent_id: 'b', status: 'failure', logs: [{ timestamp: '', level: 'error', message: 'err' }], timestamp: '' });

    const stats = router.getStats();
    expect(stats.total).toBe(3);
    expect(stats.completed).toBe(1);
    expect(stats.failed).toBe(1);
    expect(stats.pending).toBe(1);
  });

  it('should silently ignore callbacks for unknown tasks', () => {
    router.handleCallback({
      task_id: 'nonexistent',
      agent_id: 'a',
      status: 'success',
      logs: [],
      timestamp: '',
      result: {},
    });

    expect(router.getStats().total).toBe(0);
  });
});
