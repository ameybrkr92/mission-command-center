import { useState } from 'react';
import { motion } from 'framer-motion';
import { Timer, Plus, Play, Pause, Clock, Webhook, MessageSquare, Radio, CalendarClock, Repeat } from 'lucide-react';
import { useTriggers } from '@/hooks/useSupabaseData';
import { LoadingSpinner, ErrorDisplay } from '@/components/shared/LoadingState';
import StatusBadge from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { TriggerType } from '@/types';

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

export default function TriggersPage() {
  const [filter, setFilter] = useState<string>('all');
  const { data: triggers, isLoading, error } = useTriggers();

  if (isLoading) return <LoadingSpinner label="Loading triggers..." />;
  if (error) return <ErrorDisplay message={error.message} />;

  const triggerList = triggers ?? [];
  const filtered = filter === 'all' ? triggerList : triggerList.filter(t => t.type === filter);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Triggers & Automation</h1>
          <p className="text-sm text-muted-foreground font-mono">{triggerList.filter(t => t.status === 'active').length} active triggers • {triggerList.reduce((s, t) => s + t.fireCount, 0).toLocaleString()} total fires</p>
        </div>
        <Button size="sm" className="gap-2"><Plus className="h-4 w-4" /> Create Trigger</Button>
      </div>

      <div className="flex items-center gap-1 flex-wrap">
        <button onClick={() => setFilter('all')} className={cn('px-3 py-1.5 rounded text-xs font-mono transition-colors', filter === 'all' ? 'bg-primary/15 text-primary border border-primary/30' : 'text-muted-foreground hover:text-foreground hover:bg-secondary')}>ALL</button>
        {typeFilters.map(tf => (
          <button key={tf} onClick={() => setFilter(tf)} className={cn('px-3 py-1.5 rounded text-xs font-mono transition-colors flex items-center gap-1.5', filter === tf ? 'bg-primary/15 text-primary border border-primary/30' : 'text-muted-foreground hover:text-foreground hover:bg-secondary')}>
            {typeIcon[tf]} {tf.toUpperCase()}
          </button>
        ))}
      </div>

      <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map(trigger => (
          <motion.div key={trigger.id} variants={item} className="glass rounded-lg border border-border p-5 hover:border-primary/30 transition-colors">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-secondary flex items-center justify-center">
                  {typeIcon[trigger.type]}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-foreground">{typeLabel[trigger.type]}</h3>
                    <StatusBadge status={trigger.status} pulse={trigger.status === 'active'} />
                  </div>
                  <p className="text-[10px] font-mono text-muted-foreground">{trigger.agentName} • {trigger.id}</p>
                </div>
              </div>
              <div className="flex gap-1">
                <button className="h-7 w-7 rounded bg-secondary/60 flex items-center justify-center hover:bg-secondary transition-colors">
                  {trigger.status === 'active' ? <Pause className="h-3 w-3 text-muted-foreground" /> : <Play className="h-3 w-3 text-primary" />}
                </button>
              </div>
            </div>

            <div className="p-2.5 rounded bg-secondary/30 border border-border/30 mb-3">
              <p className="text-xs font-mono text-accent">{trigger.config}</p>
            </div>

            <p className="text-xs text-foreground mb-3">📌 {trigger.focusRef}</p>

            <div className="grid grid-cols-3 gap-2 text-[10px] text-muted-foreground border-t border-border/50 pt-3">
              <div>
                <p className="font-mono uppercase text-[8px] mb-0.5">Fires</p>
                <p className="font-bold text-foreground">{trigger.fireCount}</p>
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
