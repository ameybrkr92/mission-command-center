import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MetricCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  variant?: 'default' | 'primary' | 'accent' | 'warning' | 'danger';
}

const variants = {
  default: 'border-border',
  primary: 'border-primary/30 glow-primary',
  accent: 'border-accent/30 glow-accent',
  warning: 'border-warning/30',
  danger: 'border-destructive/30 glow-danger',
};

const iconVariants = {
  default: 'text-muted-foreground bg-secondary',
  primary: 'text-primary bg-primary/10',
  accent: 'text-accent bg-accent/10',
  warning: 'text-warning bg-warning/10',
  danger: 'text-destructive bg-destructive/10',
};

export default function MetricCard({ label, value, icon: Icon, trend, variant = 'default' }: MetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('glass rounded-lg p-4 border', variants[variant])}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{label}</p>
          <p className="text-2xl font-bold mt-1 text-foreground">{value}</p>
          {trend && <p className="text-xs text-muted-foreground mt-1">{trend}</p>}
        </div>
        <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center', iconVariants[variant])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </motion.div>
  );
}
