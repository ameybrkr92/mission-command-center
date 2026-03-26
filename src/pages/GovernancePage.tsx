import { motion } from 'framer-motion';
import { ShieldCheck, ShieldAlert, CheckCircle, XCircle } from 'lucide-react';
import { useApprovals, useResolveApproval } from '@/hooks/useSupabaseData';
import { LoadingSpinner, ErrorDisplay } from '@/components/shared/LoadingState';
import StatusBadge from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

export default function GovernancePage() {
  const { toast } = useToast();
  const { data: allApprovals, isLoading, error } = useApprovals();
  const resolveApproval = useResolveApproval();

  if (isLoading) return <LoadingSpinner label="Loading approvals..." />;
  if (error) return <ErrorDisplay message={error.message} />;

  const approvals = allApprovals ?? [];
  const pending = approvals.filter(a => a.status === 'pending');
  const resolved = approvals.filter(a => a.status !== 'pending');

  const handleResolve = (approvalId: string, action: 'approve' | 'reject') => {
    resolveApproval.mutate(
      { approvalId, action },
      {
        onSuccess: (result) => {
          toast({
            title: action === 'approve' ? '✅ Approved' : '❌ Rejected',
            description: `${result.action} has been ${action === 'approve' ? 'approved' : 'rejected'}.`,
          });
        },
        onError: () => {
          toast({
            title: 'Error',
            description: 'Could not resolve this approval. It may have already been processed.',
            variant: 'destructive',
          });
        },
      }
    );
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Governance & Control</h1>
        <p className="text-sm text-muted-foreground font-mono">{pending.length} actions awaiting approval</p>
      </div>

      <motion.div variants={item} className="glass rounded-lg border border-border p-5">
        <div className="flex items-center gap-2 mb-4">
          <ShieldAlert className="h-4 w-4 text-warning" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Pending Approvals</h2>
        </div>
        <div className="space-y-3">
          {pending.length === 0 && (
            <p className="text-sm text-muted-foreground py-4 text-center">No pending approvals</p>
          )}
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
                <Button size="sm" className="gap-1.5 h-7 text-xs" onClick={() => handleResolve(ap.id, 'approve')} disabled={resolveApproval.isPending}>
                  <CheckCircle className="h-3 w-3" /> Approve
                </Button>
                <Button size="sm" variant="outline" className="gap-1.5 h-7 text-xs text-destructive hover:text-destructive" onClick={() => handleResolve(ap.id, 'reject')} disabled={resolveApproval.isPending}>
                  <XCircle className="h-3 w-3" /> Reject
                </Button>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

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
