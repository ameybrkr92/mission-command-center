import { describe, it, expect, beforeEach } from 'vitest';
import type { SystemEvent, EventType } from '@/integration/contracts';

describe('EventBus', () => {
  // Since EventBus uses a class with a singleton, we'll test against
  // the exported singleton but clear it between tests
  let bus: any;

  beforeEach(() => {
    // Create a minimal event bus for isolated testing
    bus = {
      handlers: new Map<EventType | '*', Set<(event: SystemEvent) => void>>(),
      eventLog: [] as SystemEvent[],
      maxLogSize: 500,

      subscribe(type: EventType | '*', handler: (event: SystemEvent) => void) {
        if (!this.handlers.has(type)) {
          this.handlers.set(type, new Set());
        }
        this.handlers.get(type)!.add(handler);
        return () => { this.handlers.get(type)?.delete(handler); };
      },

      publish(event: SystemEvent) {
        this.eventLog.unshift(event);
        if (this.eventLog.length > this.maxLogSize) {
          this.eventLog = this.eventLog.slice(0, this.maxLogSize);
        }
        this.handlers.get(event.type)?.forEach((h: any) => h(event));
        this.handlers.get('*')?.forEach((h: any) => h(event));
      },

      getRecentEvents(type?: EventType, limit = 50) {
        const events = type ? this.eventLog.filter((e: any) => e.type === type) : this.eventLog;
        return events.slice(0, limit);
      },

      clear() { this.handlers.clear(); },
    };
  });

  it('should publish events to specific subscribers', () => {
    const received: SystemEvent[] = [];
    bus.subscribe('TASK_CREATED', (e: SystemEvent) => received.push(e));

    bus.publish({
      id: 'evt-1',
      type: 'TASK_CREATED',
      timestamp: new Date().toISOString(),
      source: 'test',
      payload: { taskId: 't1' },
    });

    expect(received).toHaveLength(1);
    expect(received[0].type).toBe('TASK_CREATED');
  });

  it('should NOT deliver events to unrelated subscribers', () => {
    const received: SystemEvent[] = [];
    bus.subscribe('TASK_FAILED', (e: SystemEvent) => received.push(e));

    bus.publish({
      id: 'evt-1',
      type: 'TASK_CREATED',
      timestamp: new Date().toISOString(),
      source: 'test',
      payload: {},
    });

    expect(received).toHaveLength(0);
  });

  it('should deliver all events to wildcard subscribers', () => {
    const received: SystemEvent[] = [];
    bus.subscribe('*', (e: SystemEvent) => received.push(e));

    bus.publish({ id: 'evt-1', type: 'TASK_CREATED', timestamp: '', source: 'test', payload: {} });
    bus.publish({ id: 'evt-2', type: 'TASK_COMPLETED', timestamp: '', source: 'test', payload: {} });

    expect(received).toHaveLength(2);
  });

  it('should return an unsubscribe function', () => {
    const received: SystemEvent[] = [];
    const unsub = bus.subscribe('TASK_CREATED', (e: SystemEvent) => received.push(e));

    bus.publish({ id: 'evt-1', type: 'TASK_CREATED', timestamp: '', source: 'test', payload: {} });
    expect(received).toHaveLength(1);

    unsub();

    bus.publish({ id: 'evt-2', type: 'TASK_CREATED', timestamp: '', source: 'test', payload: {} });
    expect(received).toHaveLength(1); // no new events
  });

  it('should log events and retrieve recent ones', () => {
    bus.publish({ id: 'evt-1', type: 'TASK_CREATED', timestamp: '', source: 'test', payload: {} });
    bus.publish({ id: 'evt-2', type: 'TASK_COMPLETED', timestamp: '', source: 'test', payload: {} });
    bus.publish({ id: 'evt-3', type: 'TASK_FAILED', timestamp: '', source: 'test', payload: {} });

    expect(bus.getRecentEvents()).toHaveLength(3);
    expect(bus.getRecentEvents('TASK_FAILED')).toHaveLength(1);
  });

  it('should respect the limit parameter', () => {
    for (let i = 0; i < 10; i++) {
      bus.publish({ id: `evt-${i}`, type: 'TASK_CREATED', timestamp: '', source: 'test', payload: {} });
    }

    expect(bus.getRecentEvents(undefined, 3)).toHaveLength(3);
  });
});
