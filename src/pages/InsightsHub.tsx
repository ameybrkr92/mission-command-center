import { motion } from 'framer-motion';
import { Lightbulb, TrendingUp, AlertTriangle, CheckCircle, XCircle, Clock, Zap } from 'lucide-react';
import { useInsights, useExecutionLogs, usePerformanceMetrics } from '@/hooks/useSupabaseData';
import { LoadingSpinner, ErrorDisplay } from '@/components/shared/LoadingState';
import StatusBadge from '@/components/shared/StatusBadge';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

export default function InsightsHub() {
  const { data: insights, isLoading: iLoading, error: iError } = useInsights();
  const { data: logs, isLoading: lLoading } = useExecutionLogs();
  const { data: metrics, isLoading: mLoading } = usePerformanceMetrics();

  if (iLoading || lLoading || mLoading) return <LoadingSpinner label="Loading AI insights..." />;
  if (iError) return <ErrorDisplay message={iError.message} />;

  const iList = insights || [];
  const logList = logs || [];
  const metricList = metrics || [];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Lightbulb className="h-6 w-6 text-warning" />
            Learning Layer
          </h1>
          <p className="text-sm text-muted-foreground font-mono mt-1">Autonomous self-improvement analytics</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
         {/* Top Insights */}
         {iList.slice(0, 3).map(insight => (
            <motion.div key={insight.id} variants={item} className={`p-4 rounded-lg border backdrop-blur-md ${
              insight.type === 'anomaly' ? 'bg-destructive/10 border-destructive/30' :
              insight.type === 'recommendation' ? 'bg-success/10 border-success/30' :
              'bg-primary/10 border-primary/30'
            }`}>
               <div className="flex items-center gap-2 mb-2">
                 {insight.type === 'anomaly' && <AlertTriangle className="h-4 w-4 text-destructive" />}
                 {insight.type === 'recommendation' && <Zap className="h-4 w-4 text-success" />}
                 {insight.type === 'performance' && <TrendingUp className="h-4 w-4 text-primary" />}
                 <span className="text-xs font-bold uppercase tracking-wider">{insight.type}</span>
               </div>
               <p className="text-sm text-foreground">{insight.description}</p>
               <p className="text-[10px] text-muted-foreground mt-2 font-mono">{new Date(insight.created_at).toLocaleString()}</p>
            </motion.div>
         ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
         {/* Performance Metrics */}
         <motion.div variants={item} className="glass rounded-lg border border-border p-5">
            <h2 className="text-lg font-bold mb-4">Agent Performance Metrics</h2>
             <div className="space-y-3">
               {metricList.length === 0 ? <p className="text-sm text-muted-foreground">Not enough data to generate metrics.</p> :
                metricList.map(m => (
                 <div key={m.id} className="flex items-center justify-between p-3 rounded bg-secondary/30 border border-border/50">
                    <div>
                      <p className="text-sm font-bold">{m.agent_id || 'Global'}</p>
                      <p className="text-xs text-muted-foreground">Success: {Number(m.success_rate).toFixed(1)}%</p>
                    </div>
                    <div className="text-right">
                       <p className="text-xs font-mono text-warning">${Number(m.avg_cost).toFixed(4)} avg cost</p>
                       <p className="text-xs font-mono text-muted-foreground">{Number(m.avg_duration).toFixed(0)}ms avg duration</p>
                    </div>
                 </div>
               ))}
             </div>
         </motion.div>

         {/* Execution Logs */}
         <motion.div variants={item} className="glass rounded-lg border border-border flex flex-col h-[400px]">
            <div className="p-4 border-b border-border/50">
               <h2 className="text-lg font-bold">Execution Archive</h2>
            </div>
            <div className="flex-1 overflow-auto p-4 space-y-2">
               {logList.length === 0 ? <p className="text-sm text-muted-foreground">No executions recorded yet.</p> :
                logList.map(log => (
                 <div key={log.id} className="flex items-center gap-3 p-2 rounded bg-black/20 border border-border/30">
                    {log.status === 'completed' ? <CheckCircle className="h-4 w-4 text-success" /> :
                     log.status === 'failed' ? <XCircle className="h-4 w-4 text-destructive" /> :
                     <Clock className="h-4 w-4 text-muted-foreground" />}
                    <div className="flex-1 min-w-0">
                       <p className="text-xs font-mono truncate">{log.task_id}</p>
                       <p className="text-[10px] text-muted-foreground truncate">{log.agent_id || 'System'}</p>
                    </div>
                    <StatusBadge status={log.status} />
                    <div className="text-right hidden sm:block">
                      <p className="text-xs font-mono text-warning">${Number(log.cost).toFixed(3)}</p>
                      <p className="text-[10px] font-mono text-muted-foreground">{log.duration}ms</p>
                    </div>
                 </div>
               ))}
            </div>
         </motion.div>
      </div>
    </motion.div>
  );
}
