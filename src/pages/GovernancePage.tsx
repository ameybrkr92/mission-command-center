/**
 * Governance Page — Approvals, budget incidents, and audit trail
 * 
 * Enhanced with OpenClaw MC approval-task linking pattern,
 * Paperclip budget incident monitoring, and stats overview.
 */

import { motion } from 'framer-motion';
import { ShieldCheck, ShieldAlert, CheckCircle, XCircle, AlertTriangle, DollarSign, Link2, TrendingDown } from 'lucide-react';
import { useApprovals, useResolveApproval } from '@/hooks/useSupabaseData';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { LoadingSpinner, ErrorDisplay } from '@/components/shared/LoadingState';
import StatusBadge from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { BudgetIncident } from '@/types';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

const riskColors: Record<string, string> = {
  low: 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20',
  medium: 'bg-amber-400/10 text-amber-400 border-amber-400/20',
  high: 'bg-orange-400/10 text-orange-400 border-orange-400/20',
  critical: 'bg-red-400/10 text-red-400 border-red-400/20',
};

function useBudgetIncidents() {
  return useQuery({
    queryKey: ['budget_incidents'],
    queryFn: async (): Promise<BudgetIncident[]> => {
      const { data, error } = await supabase
        .from('budget_incidents')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export default function GovernancePage() {
  const { toast } = useToast();
  const { data: allApprovals, isLoading, error } = useApprovals();
  const { data: incidents = [] } = useBudgetIncidents();
  const resolveApproval = useResolveApproval();

  if (isLoading) return <LoadingSpinner label="Loading approvals..." />;
  if (error) return <ErrorDisplay message={error.message} />;

  const approvals = allApprovals ?? [];
  const pending = approvals.filter(a => a.status === 'pending');
  const resolved = approvals.filter(a => a.status !== 'pending');
  const unresolvedIncidents = incidents.filter(i => !i.resolved);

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
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center">
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>
          Governance & Control
        </h1>
        <p className="text-muted-foreground mt-1">Approval workflows, budget guardrails, and audit trail</p>
      </div>

      {/* Stats Row */}
      <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-card/50 border border-border/50">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Pending</p>
          <p className="text-2xl font-bold text-amber-400 mt-1">{pending.length}</p>
        </div>
        <div className="p-4 rounded-xl bg-card/50 border border-border/50">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Approved</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">{resolved.filter(a => a.status === 'approved').length}</p>
        </div>
        <div className="p-4 rounded-xl bg-card/50 border border-border/50">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Rejected</p>
          <p className="text-2xl font-bold text-red-400 mt-1">{resolved.filter(a => a.status === 'rejected').length}</p>
        </div>
        <div className="p-4 rounded-xl bg-card/50 border border-border/50">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Budget Alerts</p>
          <p className="text-2xl font-bold text-orange-400 mt-1">{unresolvedIncidents.length}</p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pending Approvals */}
        <motion.div variants={item} className="lg:col-span-2 glass rounded-lg border border-border p-5">
          <div className="flex items-center gap-2 mb-4">
            <ShieldAlert className="h-4 w-4 text-warning" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Pending Approvals</h2>
            <span className="ml-auto text-xs font-mono text-muted-foreground">{pending.length} awaiting</span>
          </div>
          <div className="space-y-3">
            {pending.length === 0 && (
              <p className="text-sm text-muted-foreground py-8 text-center">All clear — no pending approvals</p>
            )}
            {pending.map(ap => (
              <div key={ap.id} className="p-4 rounded-lg bg-secondary/30 border border-border/50">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">{ap.action}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">by {ap.requestedBy} → {ap.agentName}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium uppercase border ${riskColors[ap.risk]}`}>
                    {ap.risk}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mb-2">{ap.details}</p>
                {/* Linked Tasks (OpenClaw MC pattern) */}
                {ap.linked_task_ids && ap.linked_task_ids.length > 0 && (
                  <div className="flex items-center gap-1.5 mb-3">
                    <Link2 className="h-3 w-3 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground">
                      Linked to {ap.linked_task_ids.length} task{ap.linked_task_ids.length > 1 ? 's' : ''}
                    </span>
                  </div>
                )}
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

        {/* Budget Incidents (Paperclip pattern) */}
        <motion.div variants={item} className="glass rounded-lg border border-border p-5">
          <div className="flex items-center gap-2 mb-4">
            <DollarSign className="h-4 w-4 text-orange-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Budget Alerts</h2>
          </div>
          <div className="space-y-3">
            {unresolvedIncidents.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">No budget incidents</p>
            )}
            {unresolvedIncidents.map(inc => (
              <div key={inc.id} className="p-3 rounded-lg bg-orange-400/5 border border-orange-400/20">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 text-orange-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-foreground">{inc.description}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      ${inc.amount.toFixed(2)} • {inc.type.replace(/_/g, ' ')}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Audit Trail */}
      <motion.div variants={item} className="glass rounded-lg border border-border p-5">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="h-4 w-4 text-success" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Audit Trail</h2>
          <span className="ml-auto text-xs font-mono text-muted-foreground">{resolved.length} resolved</span>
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
