import { motion } from 'framer-motion';
import { Activity, Bot, Target, Cpu, MemoryStick, Zap, Clock, AlertTriangle } from 'lucide-react';
import MetricCard from '@/components/shared/MetricCard';
import StatusBadge from '@/components/shared/StatusBadge';
import { Progress } from '@/components/ui/progress';
import { systemHealth, goals, tasks, feedItems } from '@/data/mock';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

const severityIcon: Record<string, string> = {
  info: '○',
  success: '●',
  warning: '▲',
  error: '✕',
};

const severityColor: Record<string, string> = {
  info: 'text-muted-foreground',
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-destructive',
};

export default function DashboardPage() {
  const runningTasks = tasks.filter(t => t.status === 'running');
  const activeGoals = goals.filter(g => g.status === 'active');

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Mission Control</h1>
          <p className="text-sm text-muted-foreground font-mono">Uptime: {systemHealth.uptime} • {systemHealth.eventsPerMin} events/min</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse-glow" />
          <span className="text-xs font-mono text-primary">LIVE</span>
        </div>
      </div>

      {/* Metrics */}
      <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Active Agents" value={`${systemHealth.activeAgents}/${systemHealth.totalAgents}`} icon={Bot} variant="primary" trend="2 agents busy" />
        <MetricCard label="Running Tasks" value={systemHealth.tasksRunning} icon={Activity} variant="accent" trend={`${systemHealth.tasksPending} pending`} />
        <MetricCard label="CPU Usage" value={`${systemHealth.cpu}%`} icon={Cpu} variant={systemHealth.cpu > 80 ? 'danger' : 'default'} />
        <MetricCard label="Memory" value={`${systemHealth.memory}%`} icon={MemoryStick} variant={systemHealth.memory > 85 ? 'warning' : 'default'} />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Goals */}
        <motion.div variants={item} className="lg:col-span-2 glass rounded-lg border border-border p-5">
          <div className="flex items-center gap-2 mb-4">
            <Target className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Active Goals</h2>
          </div>
          <div className="space-y-4">
            {activeGoals.map(goal => (
              <div key={goal.id} className="p-3 rounded-md bg-secondary/50 border border-border/50">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-foreground">{goal.title}</h3>
                  <span className="text-xs font-mono text-primary">{goal.progress}%</span>
                </div>
                <Progress value={goal.progress} className="h-1.5 mb-2" />
                <p className="text-xs text-muted-foreground">
                  {goal.completedTasks}/{goal.tasks} tasks • {goal.description}
                </p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Live Feed */}
        <motion.div variants={item} className="glass rounded-lg border border-border p-5">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Live Feed</h2>
          </div>
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {feedItems.map(f => (
              <div key={f.id} className="flex gap-2 text-xs">
                <span className="font-mono text-muted-foreground whitespace-nowrap">{f.timestamp}</span>
                <span className={severityColor[f.severity]}>{severityIcon[f.severity]}</span>
                <span className="text-secondary-foreground">{f.message}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Running Tasks */}
      <motion.div variants={item} className="glass rounded-lg border border-border p-5">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Running Tasks</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="pb-2 text-xs font-mono text-muted-foreground uppercase">Task</th>
                <th className="pb-2 text-xs font-mono text-muted-foreground uppercase">Agent</th>
                <th className="pb-2 text-xs font-mono text-muted-foreground uppercase">Status</th>
                <th className="pb-2 text-xs font-mono text-muted-foreground uppercase">Duration</th>
              </tr>
            </thead>
            <tbody>
              {runningTasks.map(t => (
                <tr key={t.id} className="border-b border-border/30">
                  <td className="py-2.5 text-foreground">{t.title}</td>
                  <td className="py-2.5 font-mono text-xs text-muted-foreground">{t.agentName}</td>
                  <td className="py-2.5"><StatusBadge status={t.status} pulse /></td>
                  <td className="py-2.5 font-mono text-xs text-muted-foreground">{t.duration || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  );
}
