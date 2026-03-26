import { motion } from 'framer-motion';
import { useOrganizations, useDepartments, useRoles, useObjectives, useAgents } from '@/hooks/useSupabaseData';
import { LoadingSpinner, ErrorDisplay } from '@/components/shared/LoadingState';
import { Building2, Users, Target, Shield, ArrowRight, DollarSign } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import StatusBadge from '@/components/shared/StatusBadge';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 15 }, show: { opacity: 1, y: 0 } };

export default function OrgDashboardPage() {
  const { data: orgs, isLoading: oLoad, error: oErr } = useOrganizations();
  const { data: depts, isLoading: dLoad } = useDepartments();
  const { data: roles, isLoading: rLoad } = useRoles();
  const { data: objectives, isLoading: objLoad } = useObjectives();
  const { data: agents, isLoading: aLoad } = useAgents();

  const isLoading = oLoad || dLoad || rLoad || objLoad || aLoad;

  if (isLoading) return <LoadingSpinner label="Loading company simulation..." />;
  if (oErr) return <ErrorDisplay message={oErr.message} />;

  const primaryOrg = orgs?.[0]; // Assume single tenant root org for Mission Control demo
  if (!primaryOrg) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground text-center">
        <Building2 className="h-12 w-12 opacity-30 mb-4" />
        <h2>No Organization Provisioned</h2>
        <p className="text-sm">Run a Supabase seeder to spawn Company Simulation roots.</p>
      </div>
    );
  }

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Building2 className="text-primary h-6 w-6" />
            {primaryOrg.name} Overview
          </h1>
          <p className="text-sm text-muted-foreground font-mono mt-1">Multi-Agent Organization Topology</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* DEPARTMENTS COLUMN */}
         <div className="lg:col-span-2 space-y-6">
           <div className="flex items-center gap-2">
             <Users className="h-5 w-5 text-accent" />
             <h2 className="text-xl font-bold">Departments & Roles</h2>
           </div>
           
           <motion.div variants={container} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {depts?.map(dept => {
                const deptRoles = roles?.filter(r => r.department_id === dept.id) || [];
                const budgetPct = dept.budget_allocated > 0 ? (dept.budget_spent / dept.budget_allocated) * 100 : 0;
                
                return (
                  <motion.div key={dept.id} variants={item} className="p-5 rounded-lg glass border border-border border-l-4 border-l-primary hover:border-l-accent transition-colors">
                     <div className="flex justify-between items-start mb-4">
                        <h3 className="font-bold text-lg">{dept.name}</h3>
                        <div className="text-right">
                           <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground font-mono">
                             <DollarSign className="w-3 h-3 text-warning" />
                             ${dept.budget_spent.toFixed(0)} / ${dept.budget_allocated.toFixed(0)}
                           </div>
                           <Progress value={budgetPct} className="h-1 mt-1 w-24 ml-auto" />
                        </div>
                     </div>
                     
                     <div className="space-y-3">
                       {deptRoles.length === 0 ? (
                         <p className="text-xs text-muted-foreground italic">No formal roles defined.</p>
                       ) : deptRoles.map(role => {
                         const assignedAgents = agents?.filter(a => a.role_id === role.id) || [];
                         return (
                           <div key={role.id} className="p-3 rounded-md bg-secondary/20 border border-border">
                             <div className="flex justify-between items-center mb-1">
                                <div className="flex items-center gap-1.5 font-semibold text-sm">
                                   <Shield className="w-3.5 h-3.5 text-primary" />
                                   {role.title}
                                </div>
                                <span className="text-[10px] bg-secondary px-1.5 py-0.5 rounded font-mono text-muted-foreground">
                                   {assignedAgents.length} Agents
                                </span>
                             </div>
                             {assignedAgents.length > 0 && (
                               <div className="flex flex-wrap gap-1 mt-2">
                                  {assignedAgents.map(a => (
                                    <span key={a.id} className="text-[10px] inline-flex items-center px-1.5 py-0.5 rounded-sm bg-background border border-border text-foreground">
                                      {a.name}
                                    </span>
                                  ))}
                               </div>
                             )}
                           </div>
                         )
                       })}
                     </div>
                  </motion.div>
                )
              })}
           </motion.div>
         </div>

         {/* OBJECTIVES COLUMN */}
         <div className="space-y-6">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-warning" />
              <h2 className="text-xl font-bold">Strategic Objectives</h2>
            </div>
            
            <div className="p-5 rounded-lg bg-card border border-border h-full max-h-[70vh] overflow-y-auto space-y-4">
               {objectives?.length === 0 ? (
                 <p className="text-xs text-muted-foreground text-center py-6">No active objectives.</p>
               ) : objectives?.map(obj => {
                  const dept = depts?.find(d => d.id === obj.department_id);
                  return (
                     <motion.div key={obj.id} variants={item} className="p-4 rounded border border-border/50 bg-secondary/10">
                        <div className="flex justify-between items-start mb-2">
                           <div>
                             <h4 className="font-bold text-sm text-foreground">{obj.title}</h4>
                             <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-0.5">
                               {dept?.name || 'Cross-Functional'}
                             </p>
                           </div>
                           <StatusBadge status={obj.status} />
                        </div>
                        <div className="mt-3">
                           <div className="flex justify-between text-[10px] font-mono mb-1 text-muted-foreground">
                              <span>Progress Mapping</span>
                              <span>{obj.progress}%</span>
                           </div>
                           <Progress value={obj.progress} className="h-1.5" />
                        </div>
                        {obj.workflow_id && (
                           <div className="mt-3 flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground bg-background px-2 py-1 rounded border border-border">
                              <span>DAG:</span>
                              <span className="truncate flex-1">{obj.workflow_id}</span>
                           </div>
                        )}
                     </motion.div>
                  )
               })}
            </div>
         </div>
      </div>
    </motion.div>
  );
}
