import { NavLink, useLocation } from 'react-router-dom';
import { 
  Network, LayoutDashboard, BrainCircuit, Activity, 
  Settings, Bot, Webhook, FileText, Users, Code, BookOpen, ShieldCheck, ScrollText, Cpu, GitBranch, Zap, FileCode2, Timer, Lightbulb, Building2,
  MessageSquare, Search
} from 'lucide-react';
import { cn } from '@/lib/utils';
import StatusBadge from '../shared/StatusBadge';
import { useAppStore } from '@/stores';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/agents', icon: Bot, label: 'Agents' },
  { to: '/workflows', icon: GitBranch, label: 'Workflows' },
  { to: '/triggers', icon: Timer, label: 'Basic Triggers' },
  { to: '/autonomous', icon: Cpu, label: 'Autonomous Agents' },
  { to: '/skills', icon: BookOpen, label: 'Skills' },
  { to: '/org-chart', icon: Network, label: 'Org Chart' },
  { to: '/meetings', icon: Users, label: 'Meetings' },
  { to: '/communication', icon: MessageSquare, label: 'Communication' },
  { to: '/activity', icon: Activity, label: 'Activity Feed' },
  { to: '/logs', icon: ScrollText, label: 'Logs' },
  { to: '/governance', icon: ShieldCheck, label: 'Governance' },
  { to: '/api-docs', icon: FileCode2, label: 'API Docs' },
  { to: '/insights', icon: Lightbulb, label: 'Insights Hub' },
  { to: '/organization', icon: Building2, label: 'Company Simulation' }
];

export default function Sidebar() {
  const location = useLocation();
  const { setCommandPaletteOpen } = useAppStore();

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-border bg-sidebar flex flex-col">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-border">
        <div className="h-9 w-9 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center glow-primary">
          <Zap className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-wide text-foreground">MISSION CTRL</h1>
          <p className="text-[10px] font-mono text-muted-foreground tracking-widest">AI COMMAND CENTER</p>
        </div>
      </div>

      {/* ⌘K Search */}
      <div className="px-3 pt-4 pb-2">
        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary/50 border border-border/50 text-muted-foreground text-sm hover:bg-secondary hover:text-foreground transition-all"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="flex-1 text-left text-xs">Search...</span>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
            ⌘K
          </kbd>
        </button>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => {
          const isActive = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-primary/10 text-primary border border-primary/20 glow-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-border">
        <div className="flex items-center gap-2 mb-2">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse-glow" />
          <span className="text-xs font-mono text-muted-foreground">SYSTEM ONLINE</span>
        </div>
        <p className="text-[10px] font-mono text-muted-foreground">OpenClaw Connected • 8 Agents</p>
      </div>
    </aside>
  );
}
