import { useState } from 'react';
import { motion } from 'framer-motion';
import { ScrollText, Filter } from 'lucide-react';
import { useLogs } from '@/hooks/useSupabaseData';
import { LoadingSpinner, ErrorDisplay } from '@/components/shared/LoadingState';
import { cn } from '@/lib/utils';

const levelColor: Record<string, string> = {
  info: 'text-accent',
  warn: 'text-warning',
  error: 'text-destructive',
  debug: 'text-muted-foreground',
};

const levelBg: Record<string, string> = {
  info: 'border-l-accent',
  warn: 'border-l-warning',
  error: 'border-l-destructive',
  debug: 'border-l-muted-foreground',
};

const levels = ['all', 'error', 'warn', 'info', 'debug'] as const;

export default function LogsPage() {
  const [filter, setFilter] = useState<string>('all');
  const { data: logs, isLoading, error } = useLogs();

  if (isLoading) return <LoadingSpinner label="Loading logs..." />;
  if (error) return <ErrorDisplay message={error.message} />;

  const logList = logs ?? [];
  const filtered = filter === 'all' ? logList : logList.filter(l => l.level === filter);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">System Logs</h1>
          <p className="text-sm text-muted-foreground font-mono">{logList.length} entries</p>
        </div>
        <div className="flex items-center gap-1">
          <Filter className="h-4 w-4 text-muted-foreground mr-2" />
          {levels.map(l => (
            <button
              key={l}
              onClick={() => setFilter(l)}
              className={cn(
                'px-3 py-1.5 rounded text-xs font-mono transition-colors',
                filter === l ? 'bg-primary/15 text-primary border border-primary/30' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              )}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="glass rounded-lg border border-border overflow-hidden">
        <div className="divide-y divide-border/30">
          {filtered.map(log => (
            <div key={log.id} className={cn('flex gap-4 px-4 py-3 border-l-2 hover:bg-secondary/30 transition-colors', levelBg[log.level])}>
              <span className="text-xs font-mono text-muted-foreground whitespace-nowrap w-44">{log.timestamp.replace('T', ' ').replace('Z', '')}</span>
              <span className={cn('text-xs font-mono uppercase w-12', levelColor[log.level])}>{log.level}</span>
              <span className="text-xs font-mono text-accent w-36 truncate">{log.source}</span>
              <div className="flex-1">
                <span className="text-sm text-foreground">{log.message}</span>
                {log.details && <p className="text-xs text-muted-foreground mt-1 font-mono">{log.details}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
