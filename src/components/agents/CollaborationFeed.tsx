import { motion } from 'framer-motion';
import { useAgentMessages, useAgents } from '@/hooks/useSupabaseData';
import { LoadingSpinner, ErrorDisplay } from '@/components/shared/LoadingState';
import { MessageSquare, ArrowRight, Clock, Bot, CheckCircle } from 'lucide-react';
import StatusBadge from '@/components/shared/StatusBadge';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, x: -10 }, show: { opacity: 1, x: 0 } };

export default function CollaborationFeed() {
  const { data: messages, isLoading: mLoading, error: mError } = useAgentMessages();
  const { data: agents, isLoading: aLoading } = useAgents();

  if (mLoading || aLoading) return <LoadingSpinner label="Loading communications..." />;
  if (mError) return <ErrorDisplay message={mError.message} />;

  const msgs = messages || [];

  const getAgentName = (id: string) => {
    return agents?.find(a => a.id === id)?.name || id;
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-4">
      <div className="flex items-center gap-2 mb-6">
        <MessageSquare className="h-5 w-5 text-primary" />
        <h2 className="text-xl font-bold text-foreground">Collaboration Feed</h2>
      </div>

      <div className="grid grid-cols-1 gap-3">
         {msgs.length === 0 ? (
           <div className="p-8 text-center border border-border border-dashed rounded-lg bg-secondary/10">
             <Bot className="h-8 w-8 text-muted-foreground opacity-50 mx-auto mb-3" />
             <p className="text-muted-foreground text-sm">No agent communications recorded yet.</p>
           </div>
         ) : msgs.map((msg) => (
           <motion.div key={msg.id} variants={item} className="p-4 rounded-lg bg-card border border-border hover:border-primary/40 transition-colors">
              <div className="flex items-start justify-between mb-2">
                 <div className="flex items-center gap-3 text-sm font-bold">
                    <span className="text-primary glow-primary-text">{getAgentName(msg.from_agent)}</span>
                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                    <span className="text-accent glow-accent-text">{getAgentName(msg.to_agent)}</span>
                 </div>
                 <div className="flex items-center gap-2">
                    {msg.task_id && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-secondary text-secondary-foreground border border-border/50">
                        Task: {msg.task_id.split('-').pop()}
                      </span>
                    )}
                    <StatusBadge status={msg.status} />
                 </div>
              </div>
              <div className="bg-black/30 rounded p-3 font-mono text-xs text-muted-foreground mb-3 break-words whitespace-pre-wrap">
                 {typeof msg.payload === 'object' ? JSON.stringify(msg.payload, null, 2) : String(msg.payload)}
              </div>
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground opacity-70">
                 <Clock className="h-3 w-3" />
                 {new Date(msg.created_at).toLocaleString()}
              </div>
           </motion.div>
         ))}
      </div>
    </motion.div>
  );
}
