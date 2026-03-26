import { motion } from 'framer-motion';
import { Bot, Plus, Wifi, WifiOff, DollarSign, Brain, Star, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { useAgents } from '@/hooks/useSupabaseData';
import { LoadingSpinner, ErrorDisplay } from '@/components/shared/LoadingState';
import StatusBadge from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import CollaborationFeed from '@/components/agents/CollaborationFeed';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

export default function AgentsPage() {
  const [view, setView] = useState<'registry' | 'comms'>('registry');
  const [expandedAgent, setExpandedAgent] = useState<string | null>(null);
  const { data: agents, isLoading, error } = useAgents();

  if (isLoading) return <LoadingSpinner label="Loading agents..." />;
  if (error) return <ErrorDisplay message={error.message} />;

  const agentList = agents ?? [];
  const stats = {
    total: agentList.length,
    online: agentList.filter(a => a.status === 'online').length,
    busy: agentList.filter(a => a.status === 'busy').length,
    totalXp: agentList.reduce((s, a) => s + a.xp, 0),
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Agent Hub</h1>
          <p className="text-sm text-muted-foreground font-mono">{stats.online + stats.busy} of {stats.total} agents active • Total XP: {stats.totalXp.toLocaleString()}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex p-1 bg-secondary/30 rounded-lg border border-border">
            <button 
              onClick={() => setView('registry')} 
              className={`px-4 py-1.5 text-xs font-bold rounded-md transition-colors ${view === 'registry' ? 'bg-primary text-primary-foreground shadow glow-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Registry
            </button>
            <button 
              onClick={() => setView('comms')} 
              className={`px-4 py-1.5 text-xs font-bold rounded-md transition-colors ${view === 'comms' ? 'bg-primary text-primary-foreground shadow glow-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Collaboration Feed
            </button>
          </div>
          <Button size="sm" className="gap-2"><Plus className="h-4 w-4" /> Register Agent</Button>
        </div>
      </div>

      {view === 'registry' ? (
        <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {agentList.map(agent => {
          const budgetPct = Math.round((agent.budget.spent / agent.budget.allocated) * 100);
          const isExpanded = expandedAgent === agent.id;
          return (
            <motion.div key={agent.id} variants={item} className="glass rounded-lg border border-border hover:border-primary/30 transition-colors overflow-hidden">
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-secondary flex items-center justify-center relative">
                      <Bot className="h-5 w-5 text-muted-foreground" />
                      <span className="absolute -top-1 -right-1 text-[8px] font-mono bg-primary text-primary-foreground px-1 rounded">L{agent.level}</span>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-foreground">{agent.name}</h3>
                      <p className="text-[10px] font-mono text-muted-foreground">{agent.role} • {agent.department}</p>
                    </div>
                  </div>
                  <StatusBadge status={agent.status} pulse={agent.status === 'online' || agent.status === 'busy'} />
                </div>

                <div className="flex items-center gap-2 mb-3">
                  <Star className="h-3 w-3 text-warning" />
                  <div className="flex-1">
                    <Progress value={(agent.xp % 2000) / 20} className="h-1" />
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground">{agent.xp.toLocaleString()} XP</span>
                </div>

                <div className="flex items-center gap-2 mb-3">
                  <DollarSign className="h-3 w-3 text-warning" />
                  <div className="flex-1">
                    <Progress value={budgetPct} className="h-1" />
                  </div>
                  <span className={cn('text-[10px] font-mono', budgetPct > 90 ? 'text-destructive' : 'text-muted-foreground')}>
                    ${agent.budget.spent.toFixed(0)} / ${agent.budget.allocated}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                  {agent.status === 'offline' || agent.status === 'error' ? <WifiOff className="h-3 w-3" /> : <Wifi className="h-3 w-3" />}
                  <span className="font-mono truncate text-[10px]">{agent.endpoint}</span>
                </div>

                <div className="flex flex-wrap gap-1 mb-3">
                  {agent.skills.map(s => (
                    <span key={s} className="px-2 py-0.5 rounded text-[10px] font-mono bg-secondary text-secondary-foreground">{s}</span>
                  ))}
                </div>

                <div className="flex items-center justify-between text-[10px] text-muted-foreground border-t border-border/50 pt-3">
                  <span>{agent.tasksCompleted} tasks</span>
                  <span>Up: {agent.uptime}</span>
                  <button onClick={() => setExpandedAgent(isExpanded ? null : agent.id)} className="flex items-center gap-1 text-accent hover:text-foreground transition-colors">
                    <Brain className="h-3 w-3" /> Memory {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} className="border-t border-border bg-secondary/20 p-4">
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Agent Memory ({agent.memory.length} entries)</h4>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {agent.memory.map(m => (
                      <div key={m.id} className="text-[10px] p-2 rounded bg-background/50 border border-border/30">
                        <div className="flex items-center gap-2 mb-1">
                          <StatusBadge status={m.type === 'task_output' ? 'completed' : m.type === 'decision' ? 'active' : m.type === 'learning' ? 'online' : 'pending'} />
                          <span className="font-mono text-muted-foreground">{new Date(m.timestamp).toLocaleString()}</span>
                        </div>
                        <p className="text-secondary-foreground">{m.content}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </motion.div>
      ) : (
        <CollaborationFeed />
      )}
    </motion.div>
  );
}
