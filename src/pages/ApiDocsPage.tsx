import { useState } from 'react';
import { motion } from 'framer-motion';
import { FileCode2, ChevronDown, ChevronRight, ArrowRightLeft } from 'lucide-react';
import { apiDocumentation } from '@/integration/api-docs';
import { cn } from '@/lib/utils';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

const methodColor: Record<string, string> = {
  GET: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  POST: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  PUT: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  DELETE: 'bg-red-500/15 text-red-400 border-red-500/30',
};

export default function ApiDocsPage() {
  const [expandedGroup, setExpandedGroup] = useState<string | null>(apiDocumentation[0]?.name || null);
  const [expandedEndpoint, setExpandedEndpoint] = useState<string | null>(null);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">API Contract Reference</h1>
        <p className="text-sm text-muted-foreground font-mono">Integration Layer endpoints for OpenClaw & external agents</p>
      </div>

      {/* Design Principles Banner */}
      <motion.div variants={item} className="glass rounded-lg border border-primary/20 p-4">
        <div className="flex items-center gap-2 mb-2">
          <ArrowRightLeft className="h-4 w-4 text-primary" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-primary">Architecture Principles</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px]">
          <div className="p-2 rounded bg-secondary/30 border border-border/30">
            <p className="font-bold text-foreground mb-0.5">Integration Layer</p>
            <p className="text-muted-foreground">NO intelligence — routes only</p>
          </div>
          <div className="p-2 rounded bg-secondary/30 border border-border/30">
            <p className="font-bold text-foreground mb-0.5">Mission Control</p>
            <p className="text-muted-foreground">NO execution — UI + visibility</p>
          </div>
          <div className="p-2 rounded bg-secondary/30 border border-border/30">
            <p className="font-bold text-foreground mb-0.5">Agents</p>
            <p className="text-muted-foreground">External only — async callbacks</p>
          </div>
          <div className="p-2 rounded bg-secondary/30 border border-border/30">
            <p className="font-bold text-foreground mb-0.5">Orchestrator</p>
            <p className="text-muted-foreground">External only (OpenClaw)</p>
          </div>
        </div>
      </motion.div>

      {/* API Groups */}
      {apiDocumentation.map(group => {
        const isGroupExpanded = expandedGroup === group.name;
        return (
          <motion.div key={group.name} variants={item} className="glass rounded-lg border border-border overflow-hidden">
            <button
              onClick={() => setExpandedGroup(isGroupExpanded ? null : group.name)}
              className="w-full flex items-center gap-3 p-4 hover:bg-secondary/30 transition-colors text-left"
            >
              {isGroupExpanded ? <ChevronDown className="h-4 w-4 text-primary" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
              <div className="flex-1">
                <h2 className="text-sm font-bold text-foreground">{group.name}</h2>
                <p className="text-xs text-muted-foreground">{group.description}</p>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">{group.endpoints.length} endpoint{group.endpoints.length !== 1 ? 's' : ''}</span>
            </button>

            {isGroupExpanded && (
              <div className="border-t border-border divide-y divide-border/30">
                {group.endpoints.map(endpoint => {
                  const endpointKey = `${endpoint.method}-${endpoint.path}`;
                  const isEndpointExpanded = expandedEndpoint === endpointKey;
                  return (
                    <div key={endpointKey}>
                      <button
                        onClick={() => setExpandedEndpoint(isEndpointExpanded ? null : endpointKey)}
                        className="w-full flex items-center gap-3 px-6 py-3 hover:bg-secondary/20 transition-colors text-left"
                      >
                        <span className={cn('px-2 py-0.5 rounded text-[10px] font-mono font-bold border', methodColor[endpoint.method])}>
                          {endpoint.method}
                        </span>
                        <span className="text-xs font-mono text-accent flex-1">{endpoint.path}</span>
                        {(endpoint.requestBody || endpoint.responseBody) && (
                          isEndpointExpanded ? <ChevronDown className="h-3 w-3 text-muted-foreground" /> : <ChevronRight className="h-3 w-3 text-muted-foreground" />
                        )}
                      </button>

                      {isEndpointExpanded && (
                        <div className="px-6 pb-4 space-y-3">
                          <p className="text-xs text-muted-foreground">{endpoint.description}</p>
                          {endpoint.requestBody && (
                            <div>
                              <p className="text-[10px] font-mono text-muted-foreground uppercase mb-1">Request Body</p>
                              <pre className="text-[11px] font-mono text-foreground p-3 rounded bg-secondary/50 border border-border/30 overflow-x-auto">
                                {endpoint.requestBody}
                              </pre>
                            </div>
                          )}
                          {endpoint.responseBody && (
                            <div>
                              <p className="text-[10px] font-mono text-muted-foreground uppercase mb-1">Response Body</p>
                              <pre className="text-[11px] font-mono text-foreground p-3 rounded bg-secondary/50 border border-border/30 overflow-x-auto">
                                {endpoint.responseBody}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        );
      })}
    </motion.div>
  );
}
