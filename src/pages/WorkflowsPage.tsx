import { motion } from 'framer-motion';
import { GitBranch, ArrowRight, CheckCircle2, Clock, XCircle, Loader2 } from 'lucide-react';
import { goals, tasks } from '@/data/mock';
import StatusBadge from '@/components/shared/StatusBadge';
import { Progress } from '@/components/ui/progress';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

const statusIcon: Record<string, React.ReactNode> = {
  pending: <Clock className="h-4 w-4 text-muted-foreground" />,
  running: <Loader2 className="h-4 w-4 text-accent animate-spin" />,
  completed: <CheckCircle2 className="h-4 w-4 text-success" />,
  failed: <XCircle className="h-4 w-4 text-destructive" />,
};

export default function WorkflowsPage() {
  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Workflows</h1>
        <p className="text-sm text-muted-foreground font-mono">Goal → Tasks → Agents → Results</p>
      </div>

      {goals.map(goal => {
        const goalTasks = tasks.filter(t => t.goalId === goal.id);
        return (
          <motion.div key={goal.id} variants={item} className="glass rounded-lg border border-border p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <GitBranch className="h-5 w-5 text-primary" />
                <div>
                  <h2 className="text-base font-bold text-foreground">{goal.title}</h2>
                  <p className="text-xs text-muted-foreground">{goal.description}</p>
                </div>
              </div>
              <StatusBadge status={goal.status} />
            </div>

            <div className="flex items-center gap-2 mb-4">
              <Progress value={goal.progress} className="h-1.5 flex-1" />
              <span className="text-xs font-mono text-primary">{goal.progress}%</span>
            </div>

            {/* Pipeline */}
            <div className="space-y-2">
              {goalTasks.map(t => (
                <div key={t.id} className="flex items-center gap-3 p-2.5 rounded-md bg-secondary/30 border border-border/30">
                  {statusIcon[t.status]}
                  <span className="text-sm text-foreground flex-1">{t.title}</span>
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs font-mono text-muted-foreground">{t.agentName}</span>
                  <StatusBadge status={t.status} pulse={t.status === 'running'} />
                  {t.duration && <span className="text-xs font-mono text-muted-foreground">{t.duration}</span>}
                </div>
              ))}
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
