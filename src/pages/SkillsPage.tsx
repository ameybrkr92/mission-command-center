import { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Search } from 'lucide-react';
import { systemMonitor } from '@/integration';
import { cn } from '@/lib/utils';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.03 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

const levelColor: Record<string, string> = {
  beginner: 'text-muted-foreground bg-muted',
  intermediate: 'text-accent bg-accent/10',
  advanced: 'text-warning bg-warning/10',
  expert: 'text-primary bg-primary/10',
};

export default function SkillsPage() {
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const skills = systemMonitor.getSkills();
  const skillCategories = systemMonitor.getSkillCategories();

  const filtered = skills
    .filter(s => category === 'All' || s.category === category)
    .filter(s => !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.description.toLowerCase().includes(search.toLowerCase()));

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Skills Library</h1>
        <p className="text-sm text-muted-foreground font-mono">{skills.length} skills across {skillCategories.length - 1} categories</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search skills..."
            className="w-full pl-10 pr-4 py-2 rounded-md bg-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <div className="flex gap-1 flex-wrap">
          {skillCategories.map(c => (
            <button key={c} onClick={() => setCategory(c)} className={cn('px-3 py-1.5 rounded text-xs font-mono transition-colors', category === c ? 'bg-primary/15 text-primary border border-primary/30' : 'text-muted-foreground hover:text-foreground hover:bg-secondary')}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {filtered.map(skill => (
          <motion.div key={skill.id} variants={item} className="glass rounded-lg border border-border p-4 hover:border-primary/30 transition-colors">
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-lg">{skill.icon}</span>
                <h3 className="text-sm font-bold text-foreground">{skill.name}</h3>
              </div>
              <span className={cn('text-[10px] font-mono px-2 py-0.5 rounded-full', levelColor[skill.level])}>
                {skill.level}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">{skill.description}</p>
            <div className="flex items-center justify-between text-[10px] text-muted-foreground border-t border-border/50 pt-2">
              <span className="font-mono px-2 py-0.5 rounded bg-secondary">{skill.category}</span>
              <span>{skill.agentsUsing} agents</span>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}
