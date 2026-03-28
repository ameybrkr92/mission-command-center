/**
 * Skill Service — Domain service for skills, packs, and marketplace
 * 
 * Inspired by OpenClaw MC's skills_marketplace (48KB) and
 * Claw Empire's learn-core (15KB).
 */

import { supabase } from '@/lib/supabase';
import type { Skill, SkillPack } from '@/types';

// ─── DB Row Transformers ───────────────────────────────────────────

function dbSkillToSkill(row: any): Skill {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    level: row.level,
    agentsUsing: row.agents_using,
    icon: row.icon,
    pack_id: row.pack_id,
    is_marketplace: row.is_marketplace,
    install_count: row.install_count,
    content_md: row.content_md,
  };
}

// ─── Skill Queries ─────────────────────────────────────────────────

export async function fetchSkills(): Promise<Skill[]> {
  const { data, error } = await supabase.from('skills').select('*');
  if (error) throw error;
  return data.map(dbSkillToSkill);
}

export async function fetchSkillCategories(): Promise<string[]> {
  const { data, error } = await supabase.from('skills').select('category');
  if (error) throw error;
  const cats = [...new Set(data.map((r: any) => r.category))];
  return ['All', ...cats.sort()];
}

export async function fetchSkillsByAgent(agentId: string): Promise<Skill[]> {
  const { data, error } = await supabase
    .from('agent_skills')
    .select('skill_id, skills(*)')
    .eq('agent_id', agentId);
  if (error) throw error;
  return (data ?? []).map((r: any) => dbSkillToSkill(r.skills));
}

// ─── Skill Packs (OpenClaw MC pattern) ─────────────────────────────

export async function fetchSkillPacks(): Promise<SkillPack[]> {
  const { data, error } = await supabase
    .from('skill_packs')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}
