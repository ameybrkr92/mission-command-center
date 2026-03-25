import { cn } from '@/lib/utils';

const statusConfig: Record<string, { color: string; dot: string }> = {
  online: { color: 'bg-success/15 text-success', dot: 'bg-success' },
  offline: { color: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' },
  busy: { color: 'bg-warning/15 text-warning', dot: 'bg-warning' },
  error: { color: 'bg-destructive/15 text-destructive', dot: 'bg-destructive' },
  pending: { color: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' },
  running: { color: 'bg-accent/15 text-accent', dot: 'bg-accent' },
  completed: { color: 'bg-success/15 text-success', dot: 'bg-success' },
  failed: { color: 'bg-destructive/15 text-destructive', dot: 'bg-destructive' },
  active: { color: 'bg-primary/15 text-primary', dot: 'bg-primary' },
  paused: { color: 'bg-warning/15 text-warning', dot: 'bg-warning' },
  fired: { color: 'bg-accent/15 text-accent', dot: 'bg-accent' },
  expired: { color: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' },
  approved: { color: 'bg-success/15 text-success', dot: 'bg-success' },
  rejected: { color: 'bg-destructive/15 text-destructive', dot: 'bg-destructive' },
  low: { color: 'bg-success/15 text-success', dot: 'bg-success' },
  medium: { color: 'bg-warning/15 text-warning', dot: 'bg-warning' },
  high: { color: 'bg-destructive/15 text-destructive', dot: 'bg-destructive' },
  critical: { color: 'bg-destructive/20 text-destructive border border-destructive/30', dot: 'bg-destructive' },
  // Meeting types
  standup: { color: 'bg-primary/15 text-primary', dot: 'bg-primary' },
  review: { color: 'bg-accent/15 text-accent', dot: 'bg-accent' },
  planning: { color: 'bg-warning/15 text-warning', dot: 'bg-warning' },
  adhoc: { color: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' },
  scheduled: { color: 'bg-accent/15 text-accent', dot: 'bg-accent' },
  in_progress: { color: 'bg-primary/15 text-primary', dot: 'bg-primary' },
  // Memory types
  task_output: { color: 'bg-success/15 text-success', dot: 'bg-success' },
  decision: { color: 'bg-warning/15 text-warning', dot: 'bg-warning' },
  learning: { color: 'bg-primary/15 text-primary', dot: 'bg-primary' },
  context: { color: 'bg-accent/15 text-accent', dot: 'bg-accent' },
};

const fallback = { color: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' };

export default function StatusBadge({ status, pulse }: { status: string; pulse?: boolean }) {
  const config = statusConfig[status] || fallback;
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap', config.color)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', config.dot, pulse && 'animate-pulse-glow')} />
      {status.replace('_', ' ')}
    </span>
  );
}
