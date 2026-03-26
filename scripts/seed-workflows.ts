import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://mhirywxsszdccsdnvgds.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function seed() {
  console.log('Seeding workflows...');

  // Workflow 1: Market Analysis
  const { data: wf1, error: err1 } = await supabase.from('workflows').insert({
    name: 'Market Analysis Pipeline',
    description: 'Fetch market data, analyze trends, generate strategy, backtest, and report.'
  }).select().single();

  if (err1) throw err1;

  await supabase.from('workflow_steps').insert([
    { workflow_id: wf1.id, name: 'Fetch Data', step_key: 'fetch_data', description: 'Scrape latest tickers', depends_on: [] },
    { workflow_id: wf1.id, name: 'Analyze Trends', step_key: 'analyze', description: 'Run technical analysis', depends_on: ['fetch_data'] },
    { workflow_id: wf1.id, name: 'Generate Strategy', step_key: 'strategy', description: 'AI evaluates indicators', depends_on: ['analyze'] },
    { workflow_id: wf1.id, name: 'Backtest', step_key: 'backtest', description: 'Simulate trades', depends_on: ['strategy'] },
    { workflow_id: wf1.id, name: 'Publish Report', step_key: 'report', description: 'Send to stakeholder', depends_on: ['backtest'] }
  ]);

  // Workflow 2: Daily Ops
  const { data: wf2, error: err2 } = await supabase.from('workflows').insert({
    name: 'Daily Report Workflow',
    description: 'Generates parallel sub-reports and aggregates them into a final daily summary.'
  }).select().single();

  if (err2) throw err2;

  await supabase.from('workflow_steps').insert([
    { workflow_id: wf2.id, name: 'Fetch Sales', step_key: 'sales', description: 'Get sales data', depends_on: [] },
    { workflow_id: wf2.id, name: 'Fetch Analytics', step_key: 'analytics', description: 'Get web traffic', depends_on: [] },
    { workflow_id: wf2.id, name: 'Fetch System Health', step_key: 'health', description: 'Get uptime metrics', depends_on: [] },
    { workflow_id: wf2.id, name: 'Aggregate', step_key: 'aggregate', description: 'Merge into one report', depends_on: ['sales', 'analytics', 'health'] },
    { workflow_id: wf2.id, name: 'Email Team', step_key: 'email', description: 'Send out digest', depends_on: ['aggregate'] }
  ]);

  console.log('Workflows seeded!');
}

seed().catch(console.error);
