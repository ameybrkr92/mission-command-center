import { useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, Zap, Clock, Webhook, Play, Pause, Activity, RefreshCw } from 'lucide-react';
import { useAutonomousTriggers, useTriggerLogs, useToggleAutonomousTrigger } from '@/hooks/useSupabaseData';
import { LoadingSpinner, ErrorDisplay } from '@/components/shared/LoadingState';
import StatusBadge from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { AutonomousTriggerType } from '@/types';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

const typeIcon: Record<AutonomousTriggerType, React.ReactNode> = {
  cron: <Clock className="h-4 w-4 text-accent" />,
  interval: <RefreshCw className="h-4 w-4 text-primary" />,
  event: <Zap className="h-4 w-4 text-warning" />,
};

const typeLabel: Record<AutonomousTriggerType, string> = {
  cron: 'Cron Schedule',
  interval: 'Interval',
  event: 'Event-Based',
};

export default function AutonomousAgentsPage() {
  const { data: triggers, isLoading: triggersLoading, error: triggersError } = useAutonomousTriggers();
  const { data: logs, isLoading: logsLoading } = useTriggerLogs();
  const toggleTrigger = useToggleAutonomousTrigger();

  if (triggersLoading) return <LoadingSpinner label="Loading Autonomous Engine..." />;
  if (triggersError) return <ErrorDisplay message={triggersError.message} />;

  const triggerList = triggers ?? [];
  const logList = logs ?? [];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Autonomous Agents</h1>
          <p className="text-sm text-muted-foreground font-mono">
            {triggerList.filter(t => t.status === 'active').length} active triggers running globally
          </p>
        </div>
        <Button size="sm" className="gap-2">
          <Cpu className="h-4 w-4" /> New Trigger
        </Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Left Column: Triggers List */}
        <motion.div variants={item} className="xl:col-span-2 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">Configured Triggers</h2>
          {triggerList.map(trigger => (
            <motion.div key={trigger.id} className="glass rounded-lg border border-border p-5">
              <div className="flex items-start justify-between">
                <div className="flex gap-4">
                  <div className="h-10 w-10 rounded-lg bg-secondary flex items-center justify-center">
                    {typeIcon[trigger.trigger_type]}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                      {trigger.name}
                      <StatusBadge status={trigger.status} pulse={trigger.status === 'active'} />
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1">{trigger.description}</p>
                    
                    <div className="flex gap-4 mt-3">
                      <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                        <Webhook className="h-3 w-3" />
                        <span className="text-accent">{trigger.agent}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                        <Activity className="h-3 w-3" />
                        <span>Type: {typeLabel[trigger.trigger_type]}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => toggleTrigger.mutate({ id: trigger.id, status: trigger.status === 'active' ? 'paused' : 'active' })}
                  disabled={toggleTrigger.isPending}
                  className="h-8 w-8 rounded bg-secondary/60 flex items-center justify-center hover:bg-secondary transition-colors"
                >
                  {trigger.status === 'active' ? <Pause className="h-4 w-4 text-warning" /> : <Play className="h-4 w-4 text-success" />}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-border/30">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Configuration</p>
                  <p className="text-xs font-mono text-foreground p-1.5 rounded bg-secondary/30">
                    {JSON.stringify(trigger.trigger_config)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Last Run</p>
                  <p className="text-xs font-mono text-muted-foreground">
                    {trigger.last_run_at ? new Date(trigger.last_run_at).toLocaleString() : 'Never'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Next Expected Run</p>
                  <p className="text-xs font-mono text-primary">
                    {trigger.next_run_at ? new Date(trigger.next_run_at).toLocaleString() : 'Pending calculation'}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
          
          {triggerList.length === 0 && (
            <div className="text-center p-8 glass rounded-lg border border-border">
              <p className="text-muted-foreground text-sm">No autonomous triggers configured.</p>
            </div>
          )}
        </motion.div>

        {/* Right Column: Execution Logs */}
        <motion.div variants={item} className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4" /> Execution Stream
          </h2>
          
          <div className="glass rounded-lg border border-border overflow-hidden h-[600px] flex flex-col">
            {logsLoading ? (
              <div className="p-4"><LoadingSpinner label="Loading logs..." /></div>
            ) : (
              <div className="overflow-y-auto p-4 space-y-3">
                {logList.map(log => {
                  const trigger = triggerList.find(t => t.id === log.trigger_id);
                  return (
                    <div key={log.id} className={cn(
                      'p-3 rounded-md border-l-2 border border-border/50 bg-secondary/20',
                      log.status === 'success' ? 'border-l-success' : 'border-l-destructive'
                    )}>
                      <div className="flex items-start justify-between mb-1">
                        <h4 className="text-xs font-bold text-foreground">
                          {trigger?.name || 'Unknown Trigger'}
                        </h4>
                        <span className="text-[10px] font-mono text-muted-foreground">
                          {new Date(log.execution_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                      </div>
                      <p className={cn(
                        'text-[10px] font-mono break-all',
                        log.status === 'success' ? 'text-success' : 'text-destructive'
                      )}>
                        {log.result}
                      </p>
                      {log.task_id && (
                        <p className="text-[10px] font-mono text-muted-foreground mt-1">
                          Task ID: {log.task_id.substring(0, 8)}...
                        </p>
                      )}
                    </div>
                  );
                })}
                {logList.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-4">No executions yet.</p>
                )}
              </div>
            )}
          </div>
        </motion.div>

      </div>
    </motion.div>
  );
}
