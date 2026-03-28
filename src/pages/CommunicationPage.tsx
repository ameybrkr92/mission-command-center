/**
 * Communication Page — Agent-to-Agent messaging
 * 
 * Inspired by Clawith's A2A communication + Claw Empire's ChatPanel.
 * Shows message threads between agents.
 */

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  MessageSquare, Bot, Send, Filter, ArrowRight
} from 'lucide-react';
import { useState } from 'react';
import type { AgentMessage } from '@/types';
import { supabase } from '@/lib/supabase';

function useMessages(agentId?: string) {
  return useQuery({
    queryKey: ['agent_messages', agentId],
    queryFn: async (): Promise<AgentMessage[]> => {
      let query = supabase
        .from('agent_messages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (agentId) {
        query = query.or(`from_agent.eq.${agentId},to_agent.eq.${agentId}`);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
  });
}

function formatTime(ts: string): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const messageTypeColors: Record<string, string> = {
  direct: 'border-blue-400/20 bg-blue-400/5',
  broadcast: 'border-amber-400/20 bg-amber-400/5',
  trigger_notification: 'border-purple-400/20 bg-purple-400/5',
  status_update: 'border-emerald-400/20 bg-emerald-400/5',
};

export default function CommunicationPage() {
  const { data: messages = [], isLoading } = useMessages();
  const [filter, setFilter] = useState<string>('all');

  const filteredMessages = filter === 'all'
    ? messages
    : messages.filter(m => m.message_type === filter || m.status === filter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center">
            <MessageSquare className="h-5 w-5 text-primary" />
          </div>
          Agent Communication
        </h1>
        <p className="text-muted-foreground mt-1">Agent-to-agent messaging with relationship access control</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Messages', value: messages.length, color: 'text-blue-400' },
          { label: 'Direct', value: messages.filter(m => m.message_type === 'direct').length, color: 'text-emerald-400' },
          { label: 'Broadcasts', value: messages.filter(m => m.message_type === 'broadcast').length, color: 'text-amber-400' },
          { label: 'Unread', value: messages.filter(m => m.status === 'sent').length, color: 'text-purple-400' },
        ].map((stat) => (
          <div key={stat.label} className="p-4 rounded-xl bg-card/50 border border-border/50">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">{stat.label}</p>
            <p className={`text-2xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        {['all', 'direct', 'broadcast', 'trigger_notification', 'status_update'].map((type) => (
          <button
            key={type}
            onClick={() => setFilter(type)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              filter === type
                ? 'bg-primary/20 text-primary border border-primary/30'
                : 'bg-secondary text-muted-foreground hover:text-foreground'
            }`}
          >
            {type === 'all' ? 'All' : type.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {/* Messages List */}
      <div className="space-y-2">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 rounded-lg bg-card/50 animate-pulse" />
            ))}
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">No messages yet</p>
            <p className="text-sm mt-1">Agent communication will appear here</p>
          </div>
        ) : (
          filteredMessages.map((msg, index) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.02 }}
              className={`p-4 rounded-lg border transition-colors ${
                messageTypeColors[msg.message_type || 'direct'] || 'border-border/50 bg-card/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Bot className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <span className="text-sm font-medium text-foreground truncate">{msg.from_agent}</span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <div className="flex items-center gap-2 min-w-0">
                  <div className="h-7 w-7 rounded-full bg-secondary flex items-center justify-center shrink-0">
                    <Bot className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                  <span className="text-sm font-medium text-foreground truncate">{msg.to_agent}</span>
                </div>
                <span className="text-xs text-muted-foreground ml-auto shrink-0">{formatTime(msg.created_at)}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                {msg.content || (typeof msg.payload === 'string' ? msg.payload : JSON.stringify(msg.payload))}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                  msg.status === 'read' ? 'bg-emerald-400/10 text-emerald-400' :
                  msg.status === 'delivered' ? 'bg-blue-400/10 text-blue-400' :
                  'bg-amber-400/10 text-amber-400'
                }`}>
                  {msg.status}
                </span>
                {msg.message_type && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-secondary text-muted-foreground">
                    {msg.message_type.replace(/_/g, ' ')}
                  </span>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
