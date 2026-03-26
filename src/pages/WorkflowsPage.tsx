import { motion } from 'framer-motion';
import { GitBranch, ArrowRight, CheckCircle2, Clock, XCircle, Loader2, DollarSign } from 'lucide-react';
import { useGoals, useTasks } from '@/hooks/useSupabaseData';
import { LoadingSpinner, ErrorDisplay } from '@/components/shared/LoadingState';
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
  const { data: goals, isLoading: goalsLoading, error: goalsError } = useGoals();
  const { data: allTasks, isLoading: tasksLoading } = useTasks();

  if (goalsLoading || tasksLoading) return <LoadingSpinner label="Loading workflows..." />;
  if (goalsError) return <ErrorDisplay message={goalsError.message} />;

  const goalList = goals ?? [];
  const taskList = allTasks ?? [];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Workflows</h1>
        <p className="text-sm text-muted-foreground font-mono">Goal → Tasks → Agents → Results</p>
      </div>

      {goalList.map(goal => {
        const goalTasks = taskList.filter(t => t.goalId === goal.id);
        const totalCost = goalTasks.reduce((s, t) => s + (t.cost || 0), 0);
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
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-warning flex items-center gap-1">
                  <DollarSign className="h-3 w-3" />{totalCost.toFixed(2)}
                </span>
                <StatusBadge status={goal.status} />
              </div>
            </div>

            <div className="flex items-center gap-2 mb-4">
              <Progress value={goal.progress} className="h-1.5 flex-1" />
              <span className="text-xs font-mono text-primary">{goal.progress}%</span>
            </div>

            <div className="space-y-2">
              {goalTasks.map(t => (
                <div key={t.id} className="flex items-center gap-3 p-2.5 rounded-md bg-secondary/30 border border-border/30">
                  {statusIcon[t.status]}
                  <span className="text-sm text-foreground flex-1">{t.title}</span>
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs font-mono text-muted-foreground">{t.agentName}</span>
                  <StatusBadge status={t.status} pulse={t.status === 'running'} />
                  {t.cost ? <span className="text-[10px] font-mono text-warning">${t.cost.toFixed(2)}</span> : null}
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
