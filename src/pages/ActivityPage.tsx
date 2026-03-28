/**
 * Activity Page — Immutable audit trail & event timeline
 * 
 * Inspired by OpenClaw MC's activity_events + Claw Empire's security-audit.
 * Shows a chronological feed of all system events.
 */

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Activity, Bot, Target, Zap, ShieldCheck, GitBranch, Users,
  BookOpen, Filter, RefreshCw, ChevronDown
} from 'lucide-react';
import { useState } from 'react';
import type { ActivityEvent } from '@/types';
import { supabase } from '@/lib/supabase';

const entityIcons: Record<string, any> = {
  task: Target,
  agent: Bot,
  goal: Target,
  trigger: Zap,
  approval: ShieldCheck,
  workflow: GitBranch,
  meeting: Users,
  skill: BookOpen,
};

const severityColors: Record<string, string> = {
  info: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  success: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  warning: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  error: 'text-red-400 bg-red-400/10 border-red-400/20',
};

function useActivityEvents(filter?: { entity_type?: string; limit?: number }) {
  return useQuery({
    queryKey: ['activity_events', filter],
    queryFn: async (): Promise<ActivityEvent[]> => {
      let query = supabase
        .from('activity_events')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(filter?.limit ?? 100);
      if (filter?.entity_type && filter.entity_type !== 'all') {
        query = query.eq('entity_type', filter.entity_type);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
  });
}

function formatTimeAgo(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

const entityTypes = ['all', 'task', 'agent', 'goal', 'trigger', 'approval', 'workflow', 'meeting', 'skill'];

export default function ActivityPage() {
  const [entityFilter, setEntityFilter] = useState('all');
  const { data: events = [], isLoading, refetch } = useActivityEvents({ entity_type: entityFilter });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center">
              <Activity className="h-5 w-5 text-primary" />
            </div>
            Activity Feed
          </h1>
          <p className="text-muted-foreground mt-1">Immutable audit trail of all system events</p>
        </div>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary text-foreground text-sm hover:bg-secondary/80 transition-colors"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="h-4 w-4 text-muted-foreground" />
        {entityTypes.map((type) => (
          <button
            key={type}
            onClick={() => setEntityFilter(type)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              entityFilter === type
                ? 'bg-primary/20 text-primary border border-primary/30'
                : 'bg-secondary text-muted-foreground hover:text-foreground'
            }`}
          >
            {type === 'all' ? 'All Events' : type.charAt(0).toUpperCase() + type.slice(1) + 's'}
          </button>
        ))}
      </div>

      {/* Timeline */}
      <div className="space-y-1">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 rounded-lg bg-card/50 animate-pulse" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Activity className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">No activity events yet</p>
            <p className="text-sm mt-1">Events will appear here as agents perform actions</p>
          </div>
        ) : (
          events.map((event, index) => {
            const Icon = entityIcons[event.entity_type] || Activity;
            const colors = severityColors[event.severity] || severityColors.info;
            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.02 }}
                className="flex items-start gap-4 p-4 rounded-lg bg-card/50 border border-border/50 hover:border-border transition-colors group"
              >
                {/* Icon */}
                <div className={`h-9 w-9 rounded-lg border flex items-center justify-center shrink-0 ${colors}`}>
                  <Icon className="h-4 w-4" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground">{event.action}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-muted-foreground">
                      by <span className="text-foreground/70">{event.actor}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      on <span className="text-foreground/70">{event.entity_type}/{event.entity_id?.slice(0, 8)}</span>
                    </span>
                  </div>
                </div>

                {/* Timestamp */}
                <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                  {formatTimeAgo(event.timestamp)}
                </span>

                {/* Severity badge */}
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider border ${colors}`}>
                  {event.severity}
                </span>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
