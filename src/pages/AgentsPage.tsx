import { motion } from 'framer-motion';
import { Bot, Plus, Wifi, WifiOff } from 'lucide-react';
import { agents } from '@/data/mock';
import StatusBadge from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

export default function AgentsPage() {
  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Agent Registry</h1>
          <p className="text-sm text-muted-foreground font-mono">{agents.filter(a => a.status === 'online' || a.status === 'busy').length} of {agents.length} agents active</p>
        </div>
        <Button size="sm" className="gap-2">
          <Plus className="h-4 w-4" /> Register Agent
        </Button>
      </div>

      <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {agents.map(agent => (
          <motion.div
            key={agent.id}
            variants={item}
            className="glass rounded-lg border border-border p-5 hover:border-primary/30 transition-colors"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-secondary flex items-center justify-center">
                  <Bot className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">{agent.name}</h3>
                  <p className="text-[10px] font-mono text-muted-foreground">{agent.id}</p>
                </div>
              </div>
              <StatusBadge status={agent.status} pulse={agent.status === 'online' || agent.status === 'busy'} />
            </div>

            <div className="space-y-2 mb-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {agent.status === 'offline' || agent.status === 'error' ? <WifiOff className="h-3 w-3" /> : <Wifi className="h-3 w-3" />}
                <span className="font-mono truncate">{agent.endpoint}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1 mb-3">
              {agent.capabilities.map(cap => (
                <span key={cap} className="px-2 py-0.5 rounded text-[10px] font-mono bg-secondary text-secondary-foreground">
                  {cap}
                </span>
              ))}
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-border/50 pt-3">
              <span>{agent.tasksCompleted} tasks done</span>
              <span>Uptime: {agent.uptime}</span>
              <span>Last: {agent.lastSeen}</span>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}
