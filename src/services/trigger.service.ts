/**
 * Trigger Service — Domain service for triggers and routines
 * 
 * Inspired by Clawith's trigger_daemon (707 lines) and
 * Paperclip's routines service (49KB).
 */

import { supabase } from '@/lib/supabase';
import type { Trigger, Routine, TriggerConfig } from '@/types';

// ─── DB Row Transformers ───────────────────────────────────────────

function dbTriggerToTrigger(row: any): Trigger {
  return {
    id: row.id,
    name: row.name ?? '',
    agentId: row.agent_id,
    agentName: row.agent_name,
    type: row.type,
    config: row.config ?? {},
    reason: row.reason,
    focusRef: row.focus_ref,
    status: row.status,
    lastFired: row.last_fired ?? undefined,
    nextFire: row.next_fire ?? undefined,
    createdAt: row.created_at,
    fireCount: row.fire_count ?? 0,
    maxFires: row.max_fires,
    cooldownSeconds: row.cooldown_seconds,
    expiresAt: row.expires_at,
    isEnabled: row.is_enabled ?? true,
  };
}

// ─── Trigger Queries ───────────────────────────────────────────────

export async function fetchTriggers(): Promise<Trigger[]> {
  const { data, error } = await supabase
    .from('triggers')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map(dbTriggerToTrigger);
}

export async function fetchTriggersByAgent(agentId: string): Promise<Trigger[]> {
  const { data, error } = await supabase
    .from('triggers')
    .select('*')
    .eq('agent_id', agentId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map(dbTriggerToTrigger);
}

// ─── Trigger Mutations ─────────────────────────────────────────────

export async function toggleTrigger(id: string, isEnabled: boolean): Promise<void> {
  const { error } = await supabase
    .from('triggers')
    .update({ is_enabled: isEnabled, status: isEnabled ? 'active' : 'paused' })
    .eq('id', id);
  if (error) throw error;
}

export async function createTrigger(trigger: {
  name: string;
  agent_id: string;
  agent_name: string;
  type: Trigger['type'];
  config: TriggerConfig;
  reason?: string;
  max_fires?: number;
  cooldown_seconds?: number;
  expires_at?: string;
}): Promise<Trigger> {
  const { data, error } = await supabase
    .from('triggers')
    .insert({
      ...trigger,
      status: 'active',
      is_enabled: true,
      fire_count: 0,
      created_at: new Date().toISOString(),
    })
    .select()
    .single();
  if (error) throw error;
  return dbTriggerToTrigger(data);
}

// ─── Routine Queries (Paperclip pattern) ───────────────────────────

export async function fetchRoutines(): Promise<Routine[]> {
  const { data, error } = await supabase
    .from('routines')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function toggleRoutine(id: string, isEnabled: boolean): Promise<void> {
  const { error } = await supabase
    .from('routines')
    .update({ is_enabled: isEnabled })
    .eq('id', id);
  if (error) throw error;
}
