/**
 * Triggers Page — All 6 trigger types with Clawith controls
 * 
 * Enhanced with: max_fires, cooldown, expiry display,
 * per-type config rendering, toggle control, and stats row.
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Timer, Plus, Play, Pause, Clock, Webhook, MessageSquare, Radio, CalendarClock, Repeat, Zap, Shield, Hash } from 'lucide-react';
import { useTriggers } from '@/hooks/useSupabaseData';
import { LoadingSpinner, ErrorDisplay } from '@/components/shared/LoadingState';
import StatusBadge from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { TriggerType, Trigger } from '@/types';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

const typeIcon: Record<TriggerType, React.ReactNode> = {
  cron: <Clock className="h-4 w-4 text-accent" />,
  once: <CalendarClock className="h-4 w-4 text-warning" />,
  interval: <Repeat className="h-4 w-4 text-primary" />,
  poll: <Radio className="h-4 w-4 text-success" />,
  on_message: <MessageSquare className="h-4 w-4 text-accent" />,
  webhook: <Webhook className="h-4 w-4 text-warning" />,
};

const typeLabel: Record<TriggerType, string> = {
  cron: 'Cron Schedule',
  once: 'One-Time',
  interval: 'Interval',
  poll: 'HTTP Poll',
  on_message: 'On Message',
  webhook: 'Webhook',
};

const typeFilters: TriggerType[] = ['cron', 'once', 'interval', 'poll', 'on_message', 'webhook'];

function renderConfig(trigger: Trigger) {
  const cfg = trigger.config;
  if (!cfg || typeof cfg === 'string') return <span className="text-xs font-mono text-accent">{String(cfg || '—')}</span>;

  switch (trigger.type) {
    case 'cron':
      return (
        <div className="space-y-1">
          <p className="text-xs font-mono text-accent">{cfg.expr || '—'}</p>
          {cfg.timezone && <p className="text-[10px] text-muted-foreground">TZ: {cfg.timezone}</p>}
        </div>
      );
    case 'once':
      return <p className="text-xs font-mono text-accent">{cfg.at ? new Date(cfg.at).toLocaleString() : '—'}</p>;
    case 'interval':
      return <p className="text-xs font-mono text-accent">Every {cfg.minutes ?? '?'} min</p>;
    case 'poll':
      return (
        <div className="space-y-1">
          <p className="text-xs font-mono text-accent truncate">{cfg.method || 'GET'} {cfg.url || '—'}</p>
          {cfg.json_path && <p className="text-[10px] text-muted-foreground">JSONPath: {cfg.json_path}</p>}
          {cfg.fire_on && <p className="text-[10px] text-muted-foreground">Fire on: {cfg.fire_on}</p>}
        </div>
      );
    case 'on_message':
      return (
        <p className="text-xs font-mono text-accent">
          {cfg.from_agent_name ? `Agent: ${cfg.from_agent_name}` : cfg.from_user_name ? `User: ${cfg.from_user_name}` : 'Any message'}
        </p>
      );
    case 'webhook':
      return <p className="text-xs font-mono text-accent">Token: {cfg.webhook_token ? `${cfg.webhook_token.slice(0, 8)}...` : '—'}</p>;
    default:
      return <p className="text-xs font-mono text-accent">{JSON.stringify(cfg)}</p>;
  }
}

export default function TriggersPage() {
  const [filter, setFilter] = useState<string>('all');
  const { data: triggers, isLoading, error } = useTriggers();

  if (isLoading) return <LoadingSpinner label="Loading triggers..." />;
  if (error) return <ErrorDisplay message={error.message} />;

  const triggerList = triggers ?? [];
  const filtered = filter === 'all' ? triggerList : triggerList.filter(t => t.type === filter);

  const activeTriggers = triggerList.filter(t => t.status === 'active').length;
  const totalFires = triggerList.reduce((s, t) => s + t.fireCount, 0);
  const typeCounts = typeFilters.reduce((acc, t) => {
    acc[t] = triggerList.filter(tr => tr.type === t).length;
    return acc;
  }, {} as Record<string, number>);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center">
              <Zap className="h-5 w-5 text-primary" />
            </div>
            Triggers & Automation
          </h1>
          <p className="text-muted-foreground mt-1">{activeTriggers} active triggers • {totalFires.toLocaleString()} total fires</p>
        </div>
        <Button size="sm" className="gap-2"><Plus className="h-4 w-4" /> Create Trigger</Button>
      </div>

      {/* Type Filter Chips */}
      <div className="flex items-center gap-1 flex-wrap">
        <button onClick={() => setFilter('all')} className={cn('px-3 py-1.5 rounded-full text-xs font-medium transition-all', filter === 'all' ? 'bg-primary/15 text-primary border border-primary/30' : 'text-muted-foreground hover:text-foreground bg-secondary')}>
          ALL ({triggerList.length})
        </button>
        {typeFilters.map(tf => (
          <button key={tf} onClick={() => setFilter(tf)} className={cn('px-3 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-1.5', filter === tf ? 'bg-primary/15 text-primary border border-primary/30' : 'text-muted-foreground hover:text-foreground bg-secondary')}>
            {typeIcon[tf]} {tf.toUpperCase()} ({typeCounts[tf]})
          </button>
        ))}
      </div>

      {/* Trigger Cards */}
      <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-16 text-muted-foreground">
            <Timer className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">No triggers found</p>
            <p className="text-sm mt-1">Create a trigger to automate agent actions</p>
          </div>
        )}
        {filtered.map(trigger => (
          <motion.div key={trigger.id} variants={item} className="glass rounded-lg border border-border p-5 hover:border-primary/30 transition-colors">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-secondary flex items-center justify-center">
                  {typeIcon[trigger.type]}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-foreground">{trigger.name || typeLabel[trigger.type]}</h3>
                    <StatusBadge status={trigger.status} pulse={trigger.status === 'active'} />
                  </div>
                  <p className="text-[10px] font-mono text-muted-foreground">{trigger.agentName} • {trigger.id.slice(0, 8)}</p>
                </div>
              </div>
              <button className="h-7 w-7 rounded bg-secondary/60 flex items-center justify-center hover:bg-secondary transition-colors">
                {trigger.isEnabled ? <Pause className="h-3 w-3 text-muted-foreground" /> : <Play className="h-3 w-3 text-primary" />}
              </button>
            </div>

            {/* Config Display */}
            <div className="p-2.5 rounded bg-secondary/30 border border-border/30 mb-3">
              {renderConfig(trigger)}
            </div>

            {trigger.reason && <p className="text-xs text-foreground mb-3">📌 {trigger.reason}</p>}

            {/* Clawith Controls: max_fires, cooldown, expiry */}
            {(trigger.maxFires || trigger.cooldownSeconds || trigger.expiresAt) && (
              <div className="flex items-center gap-3 mb-3 flex-wrap">
                {trigger.maxFires && (
                  <span className="flex items-center gap-1 text-[10px] text-muted-foreground bg-secondary/60 px-2 py-0.5 rounded">
                    <Hash className="h-2.5 w-2.5" /> max: {trigger.maxFires}
                  </span>
                )}
                {trigger.cooldownSeconds && (
                  <span className="flex items-center gap-1 text-[10px] text-muted-foreground bg-secondary/60 px-2 py-0.5 rounded">
                    <Shield className="h-2.5 w-2.5" /> cooldown: {trigger.cooldownSeconds}s
                  </span>
                )}
                {trigger.expiresAt && (
                  <span className="flex items-center gap-1 text-[10px] text-muted-foreground bg-secondary/60 px-2 py-0.5 rounded">
                    <Clock className="h-2.5 w-2.5" /> expires: {new Date(trigger.expiresAt).toLocaleDateString()}
                  </span>
                )}
              </div>
            )}

            {/* Stats Footer */}
            <div className="grid grid-cols-3 gap-2 text-[10px] text-muted-foreground border-t border-border/50 pt-3">
              <div>
                <p className="font-mono uppercase text-[8px] mb-0.5">Fires</p>
                <p className="font-bold text-foreground">{trigger.fireCount}{trigger.maxFires ? ` / ${trigger.maxFires}` : ''}</p>
              </div>
              <div>
                <p className="font-mono uppercase text-[8px] mb-0.5">Last Fired</p>
                <p className="font-mono">{trigger.lastFired ? new Date(trigger.lastFired).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</p>
              </div>
              <div>
                <p className="font-mono uppercase text-[8px] mb-0.5">Next Fire</p>
                <p className="font-mono text-primary">{trigger.nextFire ? new Date(trigger.nextFire).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}
