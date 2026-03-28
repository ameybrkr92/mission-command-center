/**
 * Realtime Event Manager — Enhanced Supabase Realtime subscriptions
 * 
 * Inspired by Paperclip's LiveUpdatesProvider (27KB).
 * Manages reconnection, company-scoped events, and table-to-query mappings.
 */

import { supabase } from '@/lib/supabase';
import type { QueryClient } from '@tanstack/react-query';
import type { RealtimeChannel } from '@supabase/supabase-js';

// Complete table → query key mapping (all tables in the system)
const TABLE_QUERY_MAP: Record<string, string[]> = {
  // Core entities
  agents: ['agents', 'org_chart'],
  agent_memory: ['agents'],
  tasks: ['tasks'],
  goals: ['goals'],
  // Governance
  approvals: ['approvals'],
  activity_events: ['activity_events'],
  budget_policies: ['budget_policies'],
  budget_incidents: ['budget_incidents'],
  // Triggers
  triggers: ['triggers'],
  autonomous_triggers: ['autonomous_triggers'],
  trigger_logs: ['trigger_logs'],
  routines: ['routines'],
  // Workflows
  workflows: ['workflows'],
  workflow_steps: ['workflow_steps'],
  workflow_runs: ['workflow_runs'],
  workflow_tasks: ['workflow_tasks'],
  // Communication
  agent_messages: ['agent_messages'],
  agent_relationships: ['agent_relationships'],
  // Skills
  skills: ['skills', 'skill_categories'],
  skill_packs: ['skill_packs'],
  // Meetings
  meetings: ['meetings'],
  // Webhooks
  webhooks: ['webhooks'],
  // Learning
  execution_logs: ['execution_logs'],
  performance_metrics: ['performance_metrics'],
  insights: ['insights'],
  // Org
  organizations: ['organizations'],
  departments: ['departments'],
  roles: ['roles'],
  objectives: ['objectives'],
  // Feed
  feed_items: ['feed_items'],
  logs: ['logs'],
};

let channel: RealtimeChannel | null = null;

/**
 * Start listening to all table changes and invalidate React Query caches.
 * Call this once at app startup.
 */
export function startRealtimeSync(queryClient: QueryClient): () => void {
  channel = supabase
    .channel('unified-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public' },
      (payload) => {
        const keysToInvalidate = TABLE_QUERY_MAP[payload.table];
        if (keysToInvalidate) {
          keysToInvalidate.forEach((key) => {
            queryClient.invalidateQueries({ queryKey: [key] });
          });
        }
      }
    )
    .subscribe((status) => {
      if (status === 'CHANNEL_ERROR') {
        // Auto-reconnect with backoff (Paperclip pattern)
        setTimeout(() => {
          stopRealtimeSync();
          startRealtimeSync(queryClient);
        }, 5000);
      }
    });

  return () => stopRealtimeSync();
}

/**
 * Stop all realtime subscriptions.
 */
export function stopRealtimeSync(): void {
  if (channel) {
    supabase.removeChannel(channel);
    channel = null;
  }
}

/**
 * Subscribe to a specific table's changes.
 * Returns an unsubscribe function.
 */
export function subscribeToTable(
  table: string,
  callback: (payload: any) => void
): () => void {
  const tableChannel = supabase
    .channel(`table-${table}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table },
      callback
    )
    .subscribe();

  return () => supabase.removeChannel(tableChannel);
}
