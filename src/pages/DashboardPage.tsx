import { motion } from 'framer-motion';
import { Activity, Bot, Target, Cpu, MemoryStick, Zap, Clock, DollarSign, Calendar, TrendingUp } from 'lucide-react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import MetricCard from '@/components/shared/MetricCard';
import StatusBadge from '@/components/shared/StatusBadge';
import { LoadingSpinner, ErrorDisplay } from '@/components/shared/LoadingState';
import { Progress } from '@/components/ui/progress';
import { useAgents, useTasks, useGoals, useFeedItems, useMeetings, SYSTEM_CONFIG, TASK_ACTIVITY_DATA, COST_TREND_DATA } from '@/hooks/useSupabaseData';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

const severityIcon: Record<string, string> = { info: '○', success: '●', warning: '▲', error: '✕' };
const severityColor: Record<string, string> = { info: 'text-muted-foreground', success: 'text-success', warning: 'text-warning', error: 'text-destructive' };

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload) return null;
  return (
    <div className="glass rounded-md p-2 border border-border text-xs">
      <p className="font-mono text-muted-foreground mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

export default function DashboardPage() {
  const { data: agents, isLoading: agentsLoading, error: agentsError } = useAgents();
  const { data: allTasks, isLoading: tasksLoading } = useTasks();
  const { data: goals, isLoading: goalsLoading } = useGoals();
  const { data: feedItems, isLoading: feedLoading } = useFeedItems();
  const { data: meetings, isLoading: meetingsLoading } = useMeetings();

  const isLoading = agentsLoading || tasksLoading || goalsLoading || feedLoading || meetingsLoading;
  if (isLoading) return <LoadingSpinner label="Loading dashboard..." />;
  if (agentsError) return <ErrorDisplay message={agentsError.message} />;

  const agentList = agents ?? [];
  const taskList = allTasks ?? [];
  const goalList = goals ?? [];
  const feedList = feedItems ?? [];
  const meetingList = meetings ?? [];

  const runningTasks = taskList.filter(t => t.status === 'running');
  const activeGoals = goalList.filter(g => g.status === 'active');
  const upcomingMeetings = meetingList.filter(m => m.status === 'scheduled');

  const activeAgents = agentList.filter(a => a.status === 'online' || a.status === 'busy').length;
  const totalBudgetAllocated = agentList.reduce((s, a) => s + a.budget.allocated, 0);
  const totalBudgetSpent = agentList.reduce((s, a) => s + a.budget.spent, 0);
  const tasksRunning = taskList.filter(t => t.status === 'running').length;
  const tasksCompleted = taskList.filter(t => t.status === 'completed').length;

  const health = {
    ...SYSTEM_CONFIG,
    activeAgents,
    totalAgents: agentList.length,
    tasksRunning,
    tasksCompleted,
    totalBudget: totalBudgetAllocated,
    totalSpent: totalBudgetSpent,
  };

  const budgetPct = health.totalBudget > 0 ? Math.round((health.totalSpent / health.totalBudget) * 100) : 0;

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Mission Control</h1>
          <p className="text-sm text-muted-foreground font-mono">Uptime: {health.uptime} • {health.eventsPerMin} events/min</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse-glow" />
          <span className="text-xs font-mono text-primary">LIVE</span>
        </div>
      </div>

      {/* Top Metrics */}
      <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <MetricCard label="Agents" value={`${health.activeAgents}/${health.totalAgents}`} icon={Bot} variant="primary" />
        <MetricCard label="Running" value={health.tasksRunning} icon={Activity} variant="accent" />
        <MetricCard label="Completed" value={health.tasksCompleted} icon={TrendingUp} variant="default" />
        <MetricCard label="CPU" value={`${health.cpu}%`} icon={Cpu} variant={health.cpu > 80 ? 'danger' : 'default'} />
        <MetricCard label="Memory" value={`${health.memory}%`} icon={MemoryStick} variant={health.memory > 85 ? 'warning' : 'default'} />
        <MetricCard label="Cost Today" value={`$${health.costToday}`} icon={DollarSign} variant="warning" />
      </motion.div>

      {/* Charts Row */}
      <motion.div variants={item} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass rounded-lg border border-border p-4">
          <div className="flex items-center gap-2 mb-3">
            <Activity className="h-4 w-4 text-accent" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Task Activity (24h)</h2>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={TASK_ACTIVITY_DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 14% 18%)" />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'hsl(215 12% 50%)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'hsl(215 12% 50%)' }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="completed" stackId="1" stroke="hsl(160 100% 45%)" fill="hsl(160 100% 45% / 0.2)" />
              <Area type="monotone" dataKey="running" stackId="1" stroke="hsl(200 80% 50%)" fill="hsl(200 80% 50% / 0.2)" />
              <Area type="monotone" dataKey="failed" stackId="1" stroke="hsl(0 72% 55%)" fill="hsl(0 72% 55% / 0.2)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="glass rounded-lg border border-border p-4">
          <div className="flex items-center gap-2 mb-3">
            <DollarSign className="h-4 w-4 text-warning" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Weekly Cost Trend</h2>
            <span className="ml-auto text-xs font-mono text-muted-foreground">${health.totalSpent.toFixed(0)} / ${health.totalBudget}</span>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={COST_TREND_DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 14% 18%)" />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'hsl(215 12% 50%)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'hsl(215 12% 50%)' }} tickFormatter={v => `$${v}`} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="cost" fill="hsl(38 92% 55%)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Budget Bar */}
      <motion.div variants={item} className="glass rounded-lg border border-border p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-foreground">Total Budget Utilization</span>
          <span className="text-xs font-mono text-primary">{budgetPct}%</span>
        </div>
        <Progress value={budgetPct} className="h-2 mb-2" />
        <div className="flex gap-4 text-xs text-muted-foreground">
          {agentList.slice(0, 5).map(a => (
            <span key={a.id} className="font-mono">
              {a.name.split(' ')[0]}: ${a.budget.spent.toFixed(0)}
            </span>
          ))}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Goals */}
        <motion.div variants={item} className="lg:col-span-1 glass rounded-lg border border-border p-5">
          <div className="flex items-center gap-2 mb-4">
            <Target className="h-4 w-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Active Goals</h2>
          </div>
          <div className="space-y-3">
            {activeGoals.map(goal => (
              <div key={goal.id} className="p-3 rounded-md bg-secondary/50 border border-border/50">
                <div className="flex items-center justify-between mb-1.5">
                  <h3 className="text-xs font-semibold text-foreground">{goal.title}</h3>
                  <span className="text-[10px] font-mono text-primary">{goal.progress}%</span>
                </div>
                <Progress value={goal.progress} className="h-1 mb-1.5" />
                <p className="text-[10px] text-muted-foreground">{goal.completedTasks}/{goal.tasks} tasks</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Live Feed */}
        <motion.div variants={item} className="glass rounded-lg border border-border p-5">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="h-4 w-4 text-accent" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Live Feed</h2>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {feedList.map(f => (
              <div key={f.id} className="flex gap-2 text-[11px]">
                <span className="font-mono text-muted-foreground whitespace-nowrap">{f.timestamp}</span>
                <span className={severityColor[f.severity]}>{severityIcon[f.severity]}</span>
                <span className="text-secondary-foreground">{f.message}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Upcoming Meetings */}
        <motion.div variants={item} className="glass rounded-lg border border-border p-5">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="h-4 w-4 text-warning" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Meetings</h2>
          </div>
          <div className="space-y-3">
            {upcomingMeetings.map(m => (
              <div key={m.id} className="p-2.5 rounded-md bg-secondary/30 border border-border/50">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-xs font-semibold text-foreground">{m.title}</h3>
                  <StatusBadge status={m.type} />
                </div>
                <p className="text-[10px] text-muted-foreground">{m.participants.length} participants • {m.duration}</p>
                <p className="text-[10px] font-mono text-muted-foreground mt-1">{new Date(m.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Running Tasks */}
      <motion.div variants={item} className="glass rounded-lg border border-border p-5">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="h-4 w-4 text-accent" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Running Tasks</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="pb-2 text-[10px] font-mono text-muted-foreground uppercase">Task</th>
                <th className="pb-2 text-[10px] font-mono text-muted-foreground uppercase">Agent</th>
                <th className="pb-2 text-[10px] font-mono text-muted-foreground uppercase">Status</th>
                <th className="pb-2 text-[10px] font-mono text-muted-foreground uppercase">Duration</th>
                <th className="pb-2 text-[10px] font-mono text-muted-foreground uppercase">Cost</th>
              </tr>
            </thead>
            <tbody>
              {runningTasks.map(t => (
                <tr key={t.id} className="border-b border-border/30">
                  <td className="py-2.5 text-xs text-foreground">{t.title}</td>
                  <td className="py-2.5 font-mono text-[10px] text-muted-foreground">{t.agentName}</td>
                  <td className="py-2.5"><StatusBadge status={t.status} pulse /></td>
                  <td className="py-2.5 font-mono text-[10px] text-muted-foreground">{t.duration || '—'}</td>
                  <td className="py-2.5 font-mono text-[10px] text-warning">${t.cost?.toFixed(2) || '0.00'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  );
}
