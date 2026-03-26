import { motion } from 'framer-motion';
import { Network, ChevronRight } from 'lucide-react';
import { useAgents, useOrgChart } from '@/hooks/useSupabaseData';
import { LoadingSpinner, ErrorDisplay } from '@/components/shared/LoadingState';
import StatusBadge from '@/components/shared/StatusBadge';
import { cn } from '@/lib/utils';
import type { OrgNode, Agent } from '@/types';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

const deptColor: Record<string, string> = {
  Executive: 'border-l-primary',
  Operations: 'border-l-accent',
  Engineering: 'border-l-accent',
  Data: 'border-l-warning',
  'AI/ML': 'border-l-success',
  Quality: 'border-l-primary',
  Research: 'border-l-muted-foreground',
};

function OrgNodeCard({ nodeId, depth = 0, orgChart, agents }: { nodeId: string; depth?: number; orgChart: OrgNode[]; agents: Agent[] }) {
  const node = orgChart.find(n => n.id === nodeId);
  const agent = agents.find(a => a.id === nodeId);
  if (!node || !agent) return null;

  return (
    <motion.div variants={item} className="space-y-2">
      <div className={cn(
        'glass rounded-lg border border-border p-4 border-l-4 hover:border-primary/30 transition-colors',
        deptColor[node.department] || 'border-l-border'
      )} style={{ marginLeft: depth * 32 }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-foreground">
              {node.name.split(' ').map(w => w[0]).join('')}
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">{node.name}</h3>
              <p className="text-[10px] text-muted-foreground">{node.role}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-secondary text-secondary-foreground">{node.department}</span>
            <StatusBadge status={node.status} pulse={node.status === 'online'} />
          </div>
        </div>

        <div className="flex gap-4 mt-2 text-[10px] text-muted-foreground">
          <span>Level {agent.level}</span>
          <span>{agent.tasksCompleted} tasks</span>
          <span>${agent.budget.spent.toFixed(0)} spent</span>
          <span>{agent.skills.slice(0, 3).join(', ')}</span>
        </div>
      </div>

      {node.children.length > 0 && (
        <div className="relative">
          <div className="absolute left-6 top-0 w-px bg-border" style={{ height: '100%', marginLeft: depth * 32 + 16 }} />
          <div className="space-y-2">
            {node.children.map(childId => (
              <div key={childId} className="flex items-start">
                <div className="flex items-center" style={{ paddingLeft: depth * 32 + 16 }}>
                  <ChevronRight className="h-3 w-3 text-muted-foreground mr-1" />
                </div>
                <div className="flex-1">
                  <OrgNodeCard nodeId={childId} depth={depth + 1} orgChart={orgChart} agents={agents} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default function OrgChartPage() {
  const { data: agents, isLoading: agentsLoading, error: agentsError } = useAgents();
  const { data: orgChart, isLoading: orgLoading } = useOrgChart();

  if (agentsLoading || orgLoading) return <LoadingSpinner label="Loading org chart..." />;
  if (agentsError) return <ErrorDisplay message={agentsError.message} />;

  const agentList = agents ?? [];
  const orgList = orgChart ?? [];

  const rootNodes = orgList.filter(n => {
    const agent = agentList.find(a => a.id === n.id);
    return agent && agent.reportsTo === null;
  });

  const totalBudgetAllocated = agentList.reduce((s, a) => s + a.budget.allocated, 0);
  const totalBudgetSpent = agentList.reduce((s, a) => s + a.budget.spent, 0);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Organization Chart</h1>
        <p className="text-sm text-muted-foreground font-mono">{agentList.length} agents • {new Set(agentList.map(a => a.department)).size} departments • Budget: ${totalBudgetSpent.toFixed(0)} / ${totalBudgetAllocated}</p>
      </div>

      <motion.div variants={item} className="flex flex-wrap gap-2">
        {Array.from(new Set(agentList.map(a => a.department))).map(dept => {
          const deptAgents = agentList.filter(a => a.department === dept);
          const online = deptAgents.filter(a => a.status === 'online' || a.status === 'busy').length;
          return (
            <div key={dept} className="glass rounded-md border border-border px-3 py-2 text-xs">
              <span className="font-bold text-foreground">{dept}</span>
              <span className="text-muted-foreground ml-2">{online}/{deptAgents.length} online</span>
            </div>
          );
        })}
      </motion.div>

      <div className="space-y-4">
        {rootNodes.map(node => (
          <OrgNodeCard key={node.id} nodeId={node.id} orgChart={orgList} agents={agentList} />
        ))}
      </div>
    </motion.div>
  );
}
