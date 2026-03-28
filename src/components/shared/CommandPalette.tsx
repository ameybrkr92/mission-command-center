/**
 * CommandPalette — Global ⌘K search and navigation
 * 
 * Inspired by Paperclip's CommandPalette (8KB).
 * Uses `cmdk` which is already installed in the project.
 */

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import {
  LayoutDashboard, Bot, GitBranch, Timer, BookOpen, Network,
  Users, ScrollText, ShieldCheck, FileCode2, Lightbulb, Building2,
  Cpu, Activity, MessageSquare, Zap, Search
} from 'lucide-react';
import { useAppStore } from '@/stores';

const navCommands = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', keywords: 'home overview' },
  { to: '/agents', icon: Bot, label: 'Agents', keywords: 'ai bots workers' },
  { to: '/workflows', icon: GitBranch, label: 'Workflows', keywords: 'dag pipeline' },
  { to: '/triggers', icon: Timer, label: 'Triggers', keywords: 'cron schedule automation' },
  { to: '/autonomous', icon: Cpu, label: 'Autonomous Agents', keywords: 'heartbeat pulse' },
  { to: '/skills', icon: BookOpen, label: 'Skills', keywords: 'capabilities tools' },
  { to: '/org-chart', icon: Network, label: 'Org Chart', keywords: 'hierarchy team' },
  { to: '/meetings', icon: Users, label: 'Meetings', keywords: 'standup review planning' },
  { to: '/logs', icon: ScrollText, label: 'Logs', keywords: 'debug output' },
  { to: '/governance', icon: ShieldCheck, label: 'Governance', keywords: 'approvals policy' },
  { to: '/activity', icon: Activity, label: 'Activity Feed', keywords: 'audit events timeline' },
  { to: '/communication', icon: MessageSquare, label: 'Communication', keywords: 'messages a2a chat' },
  { to: '/api-docs', icon: FileCode2, label: 'API Docs', keywords: 'endpoints contracts' },
  { to: '/insights', icon: Lightbulb, label: 'Insights Hub', keywords: 'analytics performance' },
  { to: '/organization', icon: Building2, label: 'Company Simulation', keywords: 'org departments' },
];

const actionCommands = [
  { action: 'search-agents', icon: Search, label: 'Search Agents...', keywords: 'find agent' },
  { action: 'new-trigger', icon: Zap, label: 'Create New Trigger', keywords: 'add trigger' },
];

export default function CommandPalette() {
  const navigate = useNavigate();
  const { commandPaletteOpen, setCommandPaletteOpen } = useAppStore();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  const handleNav = (to: string) => {
    navigate(to);
    setCommandPaletteOpen(false);
  };

  return (
    <CommandDialog open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen}>
      <CommandInput placeholder="Type a command or search..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Navigation">
          {navCommands.map(({ to, icon: Icon, label }) => (
            <CommandItem key={to} onSelect={() => handleNav(to)}>
              <Icon className="mr-2 h-4 w-4 text-muted-foreground" />
              <span>{label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Actions">
          {actionCommands.map(({ action, icon: Icon, label }) => (
            <CommandItem key={action} onSelect={() => setCommandPaletteOpen(false)}>
              <Icon className="mr-2 h-4 w-4 text-muted-foreground" />
              <span>{label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
