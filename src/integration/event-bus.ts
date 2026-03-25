/**
 * Event Bus — Client-side pub/sub system
 * 
 * Simulates Redis pub/sub for the UI layer.
 * In production, this would connect to a WebSocket endpoint
 * at /integration/events that relays Redis pub/sub events.
 * 
 * This module contains NO orchestration logic — it only
 * routes events between producers and consumers.
 */

import type { SystemEvent, EventType } from './contracts';

type EventHandler<T = unknown> = (event: SystemEvent<T>) => void;

class EventBus {
  private handlers: Map<EventType | '*', Set<EventHandler>> = new Map();
  private eventLog: SystemEvent[] = [];
  private maxLogSize = 500;

  /**
   * Subscribe to a specific event type or '*' for all events.
   * Returns an unsubscribe function.
   */
  subscribe(type: EventType | '*', handler: EventHandler): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);

    return () => {
      this.handlers.get(type)?.delete(handler);
    };
  }

  /**
   * Publish an event to all subscribers.
   * This is called by the integration layer services, NOT by UI components.
   */
  publish<T>(event: SystemEvent<T>): void {
    // Log the event
    this.eventLog.unshift(event as SystemEvent);
    if (this.eventLog.length > this.maxLogSize) {
      this.eventLog = this.eventLog.slice(0, this.maxLogSize);
    }

    // Notify specific handlers
    this.handlers.get(event.type)?.forEach(handler => {
      try {
        handler(event as SystemEvent);
      } catch (err) {
        console.error(`[EventBus] Handler error for ${event.type}:`, err);
      }
    });

    // Notify wildcard handlers
    this.handlers.get('*')?.forEach(handler => {
      try {
        handler(event as SystemEvent);
      } catch (err) {
        console.error(`[EventBus] Wildcard handler error:`, err);
      }
    });
  }

  /**
   * Get recent events, optionally filtered by type.
   */
  getRecentEvents(type?: EventType, limit = 50): SystemEvent[] {
    const events = type
      ? this.eventLog.filter(e => e.type === type)
      : this.eventLog;
    return events.slice(0, limit);
  }

  /**
   * Clear all subscriptions (for cleanup).
   */
  clear(): void {
    this.handlers.clear();
  }
}

// Singleton instance
export const eventBus = new EventBus();
