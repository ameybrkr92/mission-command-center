import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GitBranch, Play, Plus, ServerCrash, GitCommit, CheckCircle, Clock, Loader2 } from 'lucide-react';
import { useWorkflows, useWorkflowSteps, useWorkflowRuns, useWorkflowTasks } from '@/hooks/useSupabaseData';
import { LoadingSpinner, ErrorDisplay } from '@/components/shared/LoadingState';
import StatusBadge from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import WorkflowDAG from '@/components/workflows/WorkflowDAG';
import WorkflowBuilderModal from '@/components/workflows/WorkflowBuilderModal';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, x: -10 }, show: { opacity: 1, x: 0 } };

export default function WorkflowsPage() {
  const { data: workflows, isLoading: wLoading, error: wError, refetch: refetchWorkflows } = useWorkflows();
  const [selectedWfId, setSelectedWfId] = useState<string | null>(null);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);

  const activeId = selectedWfId || workflows?.[0]?.id;

  const { data: steps, isLoading: sLoading } = useWorkflowSteps(activeId);
  const { data: runs, isLoading: rLoading } = useWorkflowRuns(activeId);
  
  // Get active tasks for the MOST RECENT run
  const activeRun = runs?.[0];
  const { data: tasks, isLoading: tLoading } = useWorkflowTasks(activeRun?.id);

  const handleStartWorkflow = async () => {
    if (!activeId) return;
    try {
       const { data: session } = await supabase.auth.getSession();
       const token = session.session?.access_token || import.meta.env.VITE_SUPABASE_ANON_KEY;

       toast.loading('Starting Workflow Run...');
       
       const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/workflow-runner`, {
         method: 'POST',
         headers: {
           'Content-Type': 'application/json',
           'Authorization': `Bearer ${token}`
         },
         body: JSON.stringify({ action: 'start', workflow_id: activeId })
       });
       
       const result = await res.json();
       if (!result.success) throw new Error(result.error || 'Failed to start');
       
       toast.success('Workflow Started & Emitted Initial Goals');
    } catch (err: any) {
       toast.error(err.message);
    }
  };

  if (wLoading) return <LoadingSpinner label="Loading workflows engine..." />;
  if (wError) return <ErrorDisplay message={wError.message} />;
  if (!workflows || workflows.length === 0) return (
     <div className="flex flex-col items-center justify-center py-20">
       <ServerCrash className="h-12 w-12 text-muted-foreground opacity-50 mb-4" />
       <h3 className="text-xl font-bold">No Workflows Configured</h3>
       <p className="text-muted-foreground text-sm mt-2">Run the seed script or define workflows in database.</p>
     </div>
  );

  const activeWf = workflows.find(w => w.id === activeId);

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-6 overflow-hidden">
      
      {/* LEFT COMPANION: WORKFLOW LIST */}
      <motion.div 
        variants={container} 
        initial="hidden" 
        animate="show" 
        className="w-80 flex-shrink-0 flex flex-col gap-4 overflow-y-auto pr-2"
      >
         <div className="flex items-center justify-between">
           <h2 className="text-lg font-bold text-foreground">Definitions</h2>
           <Button onClick={() => setIsBuilderOpen(true)} variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/20 hover:text-primary transition-colors">
             <Plus className="h-4 w-4" />
           </Button>
         </div>

         <div className="space-y-3">
           {workflows.map(wf => (
             <motion.button
               key={wf.id}
               variants={item}
               onClick={() => setSelectedWfId(wf.id)}
               className={`w-full text-left p-4 rounded-lg border transition-all ${
                 activeId === wf.id 
                 ? 'bg-primary/20 border-primary shadow-[0_0_15px_rgba(var(--primary),0.2)]' 
                 : 'bg-secondary/20 border-border hover:bg-secondary/40'
               }`}
             >
               <div className="flex items-center gap-2 mb-2">
                 <GitBranch className={`h-4 w-4 ${activeId === wf.id ? 'text-primary' : 'text-muted-foreground'}`} />
                 <h3 className="font-bold text-sm truncate">{wf.name}</h3>
               </div>
               <p className="text-xs text-muted-foreground line-clamp-2">{wf.description}</p>
             </motion.button>
           ))}
         </div>
      </motion.div>

      {/* RIGHT COMPANION: DAG & RUNS */}
      <div className="flex-1 flex flex-col gap-6 overflow-hidden">
        
        {/* HEADER */}
        <div className="flex items-center justify-between glass p-4 rounded-lg border border-border">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{activeWf?.name}</h1>
            <p className="text-sm text-muted-foreground">{activeWf?.description}</p>
          </div>
          <Button onClick={handleStartWorkflow} className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_rgba(var(--primary),0.3)]">
            <Play className="h-4 w-4 fill-current" /> Execute Run
          </Button>
        </div>

        {/* DAG VIEWER */}
        <div className="flex-1 overflow-auto rounded-lg border border-border bg-black/20">
          {(sLoading || tLoading) ? (
             <div className="h-full w-full flex items-center justify-center">
               <Loader2 className="h-8 w-8 animate-spin text-primary" />
             </div>
          ) : (
            steps && <WorkflowDAG steps={steps} tasks={tasks || []} />
          )}
        </div>

        {/* EXECUTION HISTORY */}
        <div className="h-48 flex-shrink-0 glass rounded-lg border border-border flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-border/50 bg-secondary/20 flex items-center gap-2">
             <GitCommit className="h-4 w-4 text-muted-foreground" />
             <h3 className="text-sm font-bold">Execution History</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
             {rLoading ? <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" /> :
              (!runs || runs.length === 0) ? (
                <p className="text-xs text-muted-foreground text-center mt-4">No runs recorded.</p>
              ) : (
                runs.map(run => (
                  <div key={run.id} className="flex items-center justify-between p-3 rounded bg-secondary/30 border border-border/50 hover:bg-secondary/50 transition-colors">
                     <div className="flex items-center gap-3">
                       {run.status === 'completed' ? <CheckCircle className="h-4 w-4 text-success" /> :
                        run.status === 'failed' ? <ServerCrash className="h-4 w-4 text-destructive" /> :
                        run.status === 'running' ? <Loader2 className="h-4 w-4 text-accent animate-spin" /> :
                        <Clock className="h-4 w-4 text-muted-foreground" />}
                       
                       <div>
                         <p className="text-xs font-mono font-bold">RUN: {run.id.split('-').pop()}</p>
                         <p className="text-[10px] text-muted-foreground">{new Date(run.started_at || '').toLocaleString()}</p>
                       </div>
                     </div>
                     <StatusBadge status={run.status} pulse={run.status === 'running'} />
                  </div>
                ))
              )}
          </div>
        </div>

      </div>
      
      <WorkflowBuilderModal 
         isOpen={isBuilderOpen} 
         onClose={() => setIsBuilderOpen(false)} 
         onSuccess={() => refetchWorkflows()} 
      />
    </div>
  );
}
