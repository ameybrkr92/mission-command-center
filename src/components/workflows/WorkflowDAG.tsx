import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { WorkflowStep, WorkflowTask } from '@/types';
import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WorkflowDAGProps {
  steps: WorkflowStep[];
  tasks?: WorkflowTask[]; // From the active run
}

export default function WorkflowDAG({ steps, tasks = [] }: WorkflowDAGProps) {
  // 1. Calculate Layers (Topological Sort)
  const layers = useMemo(() => {
    const stepMap = new Map(steps.map(s => [s.step_key, s]));
    const layerMap = new Map<string, parseInt>();
    
    let remaining = [...steps];
    let currentLayer = 0;

    while (remaining.length > 0) {
      const nextLayerSteps = remaining.filter(s => {
        // A step is ready for current layer if all dependencies are in previous layers
        const deps = s.depends_on || [];
        return deps.every(d => layerMap.has(d));
      });

      if (nextLayerSteps.length === 0) {
        // Circular dependency or missing dep fallback: dump the rest
        remaining.forEach(s => layerMap.set(s.step_key, currentLayer));
        break;
      }

      nextLayerSteps.forEach(s => layerMap.set(s.step_key, currentLayer));
      remaining = remaining.filter(s => !nextLayerSteps.includes(s));
      currentLayer++;
    }

    // Group into arrays per layer
    const result: WorkflowStep[][] = [];
    for (let i = 0; i < currentLayer; i++) {
        const layerSteps = steps.filter(s => layerMap.get(s.step_key) === i);
        if (layerSteps.length > 0) result.push(layerSteps);
    }
    return result.length > 0 ? result : [steps];
  }, [steps]);

  // Task map
  const taskMap = new Map(tasks.map(t => [t.step_key, t]));

  // Calculate positions
  const ROW_HEIGHT = 120;
  const COL_WIDTH = 280;
  
  const width = layers.length * COL_WIDTH;
  const height = Math.max(...layers.map(l => l.length)) * ROW_HEIGHT;

  // Compute node coordinates
  const nodes = useMemo(() => {
    const coords = new Map<string, { x: number, y: number, step: WorkflowStep }>();
    layers.forEach((layer, colIndex) => {
      const x = colIndex * COL_WIDTH + 50;
      const startY = (height - layer.length * ROW_HEIGHT) / 2 + 60; // Center vertically

      layer.forEach((step, rowIndex) => {
        const y = startY + rowIndex * ROW_HEIGHT;
        coords.set(step.step_key, { x, y, step });
      });
    });
    return coords;
  }, [layers, height]);

  // Compute edges
  const edges = useMemo(() => {
    const links: { x1: number, y1: number, x2: number, y2: number, id: string }[] = [];
    nodes.forEach((node, key) => {
      const deps = node.step.depends_on || [];
      deps.forEach(dep => {
        const source = nodes.get(dep);
        if (source) {
          links.push({
            x1: source.x + 180, // Right edge of source card
            y1: source.y,
            x2: node.x, // Left edge of target card
            y2: node.y,
            id: `${source.step.step_key}->${key}`
          });
        }
      });
    });
    return links;
  }, [nodes]);

  const statusColors = {
    pending: 'border-border bg-secondary/30 text-muted-foreground',
    running: 'border-accent bg-accent/10 text-accent ring-1 ring-accent/30',
    completed: 'border-success bg-success/10 text-success',
    failed: 'border-destructive bg-destructive/10 text-destructive',
  };

  const statusIcons = {
    pending: <Clock className="h-4 w-4" />,
    running: <Loader2 className="h-4 w-4 animate-spin" />,
    completed: <CheckCircle2 className="h-4 w-4" />,
    failed: <XCircle className="h-4 w-4" />
  };

  return (
    <div className="relative w-full overflow-x-auto bg-black/40 rounded-lg border border-border/50 p-4" style={{ minHeight: height + 100 }}>
       <div style={{ width: Math.max(width, 800), height: height, position: 'relative' }}>
         
         {/* Edges */}
         <svg className="absolute top-0 left-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
           <defs>
              <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                <polygon points="0 0, 10 3.5, 0 7" fill="rgba(255,255,255,0.2)" />
              </marker>
           </defs>
           {edges.map(edge => {
             // Calculate a nice curve
             const mx = (edge.x1 + edge.x2) / 2;
             const path = `M ${edge.x1} ${edge.y1} C ${mx} ${edge.y1}, ${mx} ${edge.y2}, ${edge.x2 - 5} ${edge.y2}`;
             return (
               <path 
                 key={edge.id} 
                 d={path} 
                 fill="none" 
                 stroke="rgba(255,255,255,0.15)" 
                 strokeWidth="2"
                 markerEnd="url(#arrowhead)"
               />
             );
           })}
         </svg>

         {/* Nodes */}
         {Array.from(nodes.values()).map(({ x, y, step }) => {
            const task = taskMap.get(step.step_key);
            const status = task ? task.status : 'pending';
            
            return (
              <motion.div
                key={step.step_key}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className={cn(
                  "absolute flex flex-col p-3 rounded-md border backdrop-blur-md shadow-xl transition-all duration-300",
                  statusColors[status]
                )}
                style={{ 
                  left: x, 
                  top: y - 40, // offset center
                  width: 180,
                  zIndex: 10
                }}
              >
                 <div className="flex items-center gap-2 mb-1">
                   {statusIcons[status]}
                   <h4 className="text-xs font-bold truncate">{step.name}</h4>
                 </div>
                 <p className="text-[10px] opacity-70 truncate" title={step.description}>{step.description || 'No description'}</p>
                 <div className="mt-2 text-[9px] font-mono opacity-50 uppercase tracking-wider">
                   {status}
                 </div>
                 {task?.goal_id && (
                    <div className="mt-1 text-[9px] font-mono text-primary/70 truncate" title={task.goal_id}>
                      {task.goal_id.split('_')[0]}_{task.goal_id.split('_').pop()}
                    </div>
                 )}
              </motion.div>
            )
         })}
       </div>
    </div>
  );
}
