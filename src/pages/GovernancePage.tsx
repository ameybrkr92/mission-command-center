import { motion } from 'framer-motion';
import { ShieldCheck, ShieldAlert, CheckCircle, XCircle } from 'lucide-react';
import { approvals } from '@/data/mock';
import StatusBadge from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

export default function GovernancePage() {
  const pending = approvals.filter(a => a.status === 'pending');
  const resolved = approvals.filter(a => a.status !== 'pending');

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Governance & Control</h1>
        <p className="text-sm text-muted-foreground font-mono">{pending.length} actions awaiting approval</p>
      </div>

      {/* Pending Approvals */}
      <motion.div variants={item} className="glass rounded-lg border border-border p-5">
        <div className="flex items-center gap-2 mb-4">
          <ShieldAlert className="h-4 w-4 text-warning" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Pending Approvals</h2>
        </div>
        <div className="space-y-3">
          {pending.map(ap => (
            <div key={ap.id} className="p-4 rounded-md bg-secondary/30 border border-border/50">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="text-sm font-bold text-foreground">{ap.action}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">by {ap.requestedBy} → {ap.agentName}</p>
                </div>
                <StatusBadge status={ap.risk} />
              </div>
              <p className="text-xs text-muted-foreground mb-3">{ap.details}</p>
              <div className="flex items-center gap-2">
                <Button size="sm" className="gap-1.5 h-7 text-xs">
                  <CheckCircle className="h-3 w-3" /> Approve
                </Button>
                <Button size="sm" variant="outline" className="gap-1.5 h-7 text-xs text-destructive hover:text-destructive">
                  <XCircle className="h-3 w-3" /> Reject
                </Button>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Audit Log */}
      <motion.div variants={item} className="glass rounded-lg border border-border p-5">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="h-4 w-4 text-success" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Audit Trail</h2>
        </div>
        <div className="space-y-2">
          {resolved.map(ap => (
            <div key={ap.id} className="flex items-center gap-4 p-3 rounded-md bg-secondary/20 border border-border/30">
              <StatusBadge status={ap.status} />
              <span className="text-sm text-foreground flex-1">{ap.action}</span>
              <span className="text-xs font-mono text-muted-foreground">{ap.agentName}</span>
              <span className="text-xs font-mono text-muted-foreground">{new Date(ap.timestamp).toLocaleTimeString()}</span>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
