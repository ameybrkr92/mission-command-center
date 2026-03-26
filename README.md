# Mission Command Center

**Mission Command Center** is a real-time, autonomous AI orchestration and monitoring dashboard. It combines a modern React + Vite frontend with a powerful Supabase and OpenClaw backend, enabling you to track, govern, and execute tasks across a fleet of AI agents.

## 🚀 Features

- **Live Dashboard**: Real-time metrics tracking agent operations, tasks, and system costs.
- **Autonomous Agents Layer**: Build interval, cron, or event-based triggers that spawn autonomous tasks through Supabase Edge Functions.
- **Real-Time Database Sync**: The UI instantly reacts to Supabase DB updates, meaning zero polling.
- **Data Governance**: Monitor and approve high-risk agent workflows securely.

## 🛠 Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Radix UI (shadcn/ui), Framer Motion, Recharts
- **State Management**: TanStack React Query + Supabase Realtime
- **Backend / Database**: Supabase (PostgreSQL), Edge Functions (Deno), pg_cron
- **Integration**: OpenClaw

## ⚙️ Setup Instructions

### 1. Supabase Initialization
Create a Supabase project and apply the included database schema and Edge Functions:
1. Ensure your Supabase instance has `pg_cron` and `pg_net` extensions enabled.
2. The schema creates tables for `agents`, `tasks`, `approvals`, `autonomous_triggers`, etc.

### 2. Environment Variables
Duplicate `.env.example` and rename it to `.env`:
```bash
cp .env.example .env
```
Fill in your Supabase details:
- `VITE_SUPABASE_URL`: Your Supabase Project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase Anon Key (Make sure to rotate this key periodically!)

### 3. Local Development

Install dependencies and start the development server using **npm**:

```bash
npm install
npm run dev
```

Build for production:
```bash
npm run build
```

## 🚨 Security Notice
You must keep your Supabase Row Level Security (RLS) policies strict when deploying to production. Your `VITE_SUPABASE_ANON_KEY` is exposed to the browser, so robust database-level security policies are essential. Do not commit your `.env` file to version control. If you have leaked your keys, immediately rotate them via the Supabase dashboard (`Project Settings` > `API`).
