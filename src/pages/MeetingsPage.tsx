import { motion } from 'framer-motion';
import { Users, FileText, CheckCircle } from 'lucide-react';
import { meetings } from '@/data/mock';
import StatusBadge from '@/components/shared/StatusBadge';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

const typeColor: Record<string, string> = {
  standup: 'border-l-primary',
  review: 'border-l-accent',
  planning: 'border-l-warning',
  adhoc: 'border-l-muted-foreground',
};

export default function MeetingsPage() {
  const scheduled = meetings.filter(m => m.status === 'scheduled' || m.status === 'in_progress');
  const completed = meetings.filter(m => m.status === 'completed');

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Meeting System</h1>
        <p className="text-sm text-muted-foreground font-mono">{scheduled.length} upcoming • {completed.length} completed</p>
      </div>

      {/* Upcoming */}
      <motion.div variants={item} className="glass rounded-lg border border-border p-5">
        <div className="flex items-center gap-2 mb-4">
          <Users className="h-4 w-4 text-accent" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Upcoming Meetings</h2>
        </div>
        <div className="space-y-3">
          {scheduled.map(m => (
            <div key={m.id} className={`p-4 rounded-md bg-secondary/30 border border-border/50 border-l-4 ${typeColor[m.type]}`}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-foreground">{m.title}</h3>
                <div className="flex items-center gap-2">
                  <StatusBadge status={m.type} />
                  <span className="text-xs font-mono text-muted-foreground">{m.duration}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1 mb-2">
                {m.participants.map(p => (
                  <span key={p} className="text-[10px] font-mono bg-secondary px-2 py-0.5 rounded text-secondary-foreground">{p}</span>
                ))}
              </div>
              <p className="text-[10px] font-mono text-muted-foreground">
                {new Date(m.scheduledAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Completed with Minutes */}
      <motion.div variants={item} className="glass rounded-lg border border-border p-5">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="h-4 w-4 text-primary" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Meeting Minutes</h2>
        </div>
        <div className="space-y-4">
          {completed.map(m => (
            <div key={m.id} className={`p-4 rounded-md bg-secondary/20 border border-border/30 border-l-4 ${typeColor[m.type]}`}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-foreground">{m.title}</h3>
                <StatusBadge status="completed" />
              </div>
              <div className="flex flex-wrap gap-1 mb-3">
                {m.participants.map(p => (
                  <span key={p} className="text-[10px] font-mono bg-secondary px-2 py-0.5 rounded text-secondary-foreground">{p}</span>
                ))}
              </div>
              {m.minutes && (
                <div className="p-3 rounded bg-background/50 border border-border/30 mb-3">
                  <p className="text-xs text-foreground">{m.minutes}</p>
                </div>
              )}
              {m.decisions && m.decisions.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Decisions</h4>
                  <div className="space-y-1">
                    {m.decisions.map((d, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs">
                        <CheckCircle className="h-3 w-3 text-success mt-0.5 shrink-0" />
                        <span className="text-foreground">{d}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-[10px] font-mono text-muted-foreground mt-2">
                {new Date(m.scheduledAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} • {m.duration}
              </p>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
