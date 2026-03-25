import { cn } from '@/lib/utils';

const statusConfig = {
  online: { color: 'bg-success text-success-foreground', dot: 'bg-success' },
  offline: { color: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' },
  busy: { color: 'bg-warning/15 text-warning', dot: 'bg-warning' },
  error: { color: 'bg-destructive/15 text-destructive', dot: 'bg-destructive' },
  pending: { color: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' },
  running: { color: 'bg-accent/15 text-accent', dot: 'bg-accent' },
  completed: { color: 'bg-success/15 text-success', dot: 'bg-success' },
  failed: { color: 'bg-destructive/15 text-destructive', dot: 'bg-destructive' },
  active: { color: 'bg-primary/15 text-primary', dot: 'bg-primary' },
  paused: { color: 'bg-warning/15 text-warning', dot: 'bg-warning' },
  approved: { color: 'bg-success/15 text-success', dot: 'bg-success' },
  rejected: { color: 'bg-destructive/15 text-destructive', dot: 'bg-destructive' },
  low: { color: 'bg-success/15 text-success', dot: 'bg-success' },
  medium: { color: 'bg-warning/15 text-warning', dot: 'bg-warning' },
  high: { color: 'bg-destructive/15 text-destructive', dot: 'bg-destructive' },
  critical: { color: 'bg-destructive/20 text-destructive border border-destructive/30', dot: 'bg-destructive' },
};

export default function StatusBadge({ status, pulse }: { status: string; pulse?: boolean }) {
  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.offline;
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium', config.color)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', config.dot, pulse && 'animate-pulse-glow')} />
      {status}
    </span>
  );
}
