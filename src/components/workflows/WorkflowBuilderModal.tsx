import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Trash2, GitBranch, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

interface StepForm {
  id: string; // temp id for form
  name: string;
  step_key: string;
  description: string;
  depends_on: string[];
}

interface WorkflowBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function WorkflowBuilderModal({ isOpen, onClose, onSuccess }: WorkflowBuilderModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [maxRetries, setMaxRetries] = useState(0);
  const [steps, setSteps] = useState<StepForm[]>([
     { id: Date.now().toString(), name: '', step_key: '', description: '', depends_on: [] }
  ]);
  const [isSaving, setIsSaving] = useState(false);

  const handleAddStep = () => {
     setSteps([
       ...steps,
       { id: Date.now().toString(), name: '', step_key: '', description: '', depends_on: [] }
     ]);
  };

  const handleRemoveStep = (id: string) => {
     setSteps(steps.filter(s => s.id !== id));
  };

  const handleChangeStep = (id: string, field: keyof StepForm, value: any) => {
     setSteps(steps.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const handleToggleDependency = (stepId: string, depKey: string) => {
     setSteps(steps.map(s => {
       if (s.id !== stepId) return s;
       const deps = s.depends_on.includes(depKey) 
          ? s.depends_on.filter(d => d !== depKey)
          : [...s.depends_on, depKey];
       return { ...s, depends_on: deps };
     }));
  };

  const handleSave = async () => {
    if (!name.trim()) return toast.error('Workflow name is required.');
    
    // Validate steps
    for (const step of steps) {
       if (!step.name || !step.step_key) {
         return toast.error('All steps must have a name and unique step key.');
       }
       if (steps.filter(s => s.step_key === step.step_key).length > 1) {
         return toast.error(`Duplicate step key detected: ${step.step_key}`);
       }
    }

    setIsSaving(true);
    toast.loading('Saving workflow...');

    try {
      // 1. Insert Workflow
      const { data: wf, error: wfError } = await supabase.from('workflows').insert({
        name,
        description,
        max_retries: maxRetries
      }).select().single();

      if (wfError) throw wfError;

      // 2. Insert Steps
      const stepRows = steps.map(s => ({
        workflow_id: wf.id,
        name: s.name,
        step_key: s.step_key,
        description: s.description,
        depends_on: s.depends_on
      }));

      const { error: stepsError } = await supabase.from('workflow_steps').insert(stepRows);
      
      if (stepsError) throw stepsError;

      toast.success('Workflow created successfully!');
      
      // Reset form
      setName('');
      setDescription('');
      setMaxRetries(0);
      setSteps([{ id: Date.now().toString(), name: '', step_key: '', description: '', depends_on: [] }]);
      
      onSuccess();
      onClose();
    } catch (err: any) {
       toast.error(err.message || 'Failed to save workflow.');
       console.error(err);
    } finally {
       setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-4xl bg-card border border-border shadow-2xl rounded-xl overflow-hidden flex flex-col max-h-[90vh]"
        >
          <div className="flex items-center justify-between p-4 border-b border-border bg-sidebar/50">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                <GitBranch className="h-4 w-4 text-primary" />
              </div>
              <h2 className="text-lg font-bold">New Workflow Builder</h2>
            </div>
            <button onClick={onClose} className="p-2 rounded-md hover:bg-secondary text-muted-foreground transition-colors">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
             <div className="grid grid-cols-2 gap-4">
               <div className="space-y-1">
                 <label className="text-xs font-bold text-muted-foreground ml-1">WORKFLOW NAME</label>
                 <input 
                   type="text" 
                   value={name}
                   onChange={e => setName(e.target.value)}
                   className="w-full bg-secondary/30 border border-border rounded-md px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                   placeholder="e.g. Content Generation Pipeline"
                 />
               </div>
               <div className="space-y-1">
                 <label className="text-xs font-bold text-muted-foreground ml-1">MAX RETRIES (SAFETY)</label>
                 <input 
                   type="number" 
                   min="0"
                   max="10"
                   value={maxRetries}
                   onChange={e => setMaxRetries(Number(e.target.value))}
                   className="w-full bg-secondary/30 border border-border rounded-md px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                 />
               </div>
               <div className="col-span-2 space-y-1">
                 <label className="text-xs font-bold text-muted-foreground ml-1">DESCRIPTION</label>
                 <textarea 
                   value={description}
                   onChange={e => setDescription(e.target.value)}
                   className="w-full bg-secondary/30 border border-border rounded-md px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary h-20 resize-none"
                   placeholder="Brief description of this DAG..."
                 />
               </div>
             </div>

             <div className="space-y-4">
                <div className="flex items-center justify-between">
                   <h3 className="text-md font-bold flex items-center gap-2">
                     <GitBranch className="h-4 w-4 text-muted-foreground" />
                     Pipeline Steps
                   </h3>
                   <Button onClick={handleAddStep} size="sm" variant="outline" className="gap-2">
                     <Plus className="h-4 w-4" /> Add Step
                   </Button>
                </div>
                
                <div className="space-y-4">
                   {steps.map((step, index) => {
                     // Get all other available steps to depend on (to prevent self dependency)
                     const otherSteps = steps.filter(s => s.id !== step.id && s.step_key.trim() !== '');

                     return (
                       <div key={step.id} className="p-4 rounded-lg border border-border/50 bg-secondary/10 relative">
                         <div className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-primary/20 border border-primary text-primary flex items-center justify-center text-xs font-bold">
                           {index + 1}
                         </div>
                         <div className="absolute right-2 top-2">
                           <button onClick={() => handleRemoveStep(step.id)} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors">
                             <Trash2 className="h-4 w-4" />
                           </button>
                         </div>
                         
                         <div className="grid grid-cols-2 gap-4 mt-2">
                           <div className="space-y-1">
                             <label className="text-[10px] uppercase font-bold text-muted-foreground">Step Name</label>
                             <input 
                               type="text" 
                               value={step.name}
                               onChange={e => handleChangeStep(step.id, 'name', e.target.value)}
                               className="w-full bg-background border border-border rounded-md px-3 py-1.5 text-sm"
                               placeholder="e.g. Fetch Analytics"
                             />
                           </div>
                           <div className="space-y-1">
                             <label className="text-[10px] uppercase font-bold text-muted-foreground">Unique Step Key</label>
                             <input 
                               type="text" 
                               value={step.step_key}
                               onChange={e => handleChangeStep(step.id, 'step_key', e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                               className="w-full bg-background border border-border rounded-md px-3 py-1.5 text-sm font-mono"
                               placeholder="fetch_analytics"
                             />
                           </div>
                           <div className="col-span-2 space-y-1">
                             <label className="text-[10px] uppercase font-bold text-muted-foreground">Dependencies</label>
                             <div className="flex flex-wrap gap-2 min-h-8 p-1">
                               {otherSteps.length === 0 ? <span className="text-xs text-muted-foreground italic">No other steps defined yet.</span> : 
                                otherSteps.map(oS => (
                                 <button
                                   key={oS.id}
                                   onClick={() => handleToggleDependency(step.id, oS.step_key)}
                                   className={`px-3 py-1 rounded-full text-xs font-mono transition-colors border ${
                                     step.depends_on.includes(oS.step_key)
                                     ? 'bg-primary/20 border-primary text-primary'
                                     : 'bg-background border-border text-muted-foreground hover:border-primary/50'
                                   }`}
                                 >
                                   {oS.step_key}
                                 </button>
                               ))}
                             </div>
                           </div>
                         </div>
                       </div>
                     );
                   })}
                </div>
             </div>
          </div>

          <div className="p-4 border-t border-border bg-sidebar/50 flex justify-end gap-3">
             <Button variant="ghost" onClick={onClose}>Cancel</Button>
             <Button onClick={handleSave} disabled={isSaving} className="gap-2 shadow-[0_0_15px_rgba(var(--primary),0.3)]">
                {isSaving ? <span className="animate-spin text-lg">⚙</span> : <Save className="h-4 w-4" />}
                Save Workflow
             </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
