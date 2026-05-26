create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  line_user_id text unique not null,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  raw_text text not null,
  transcript_text text,
  ai_reply text,
  analysis jsonb,
  source text not null check (source in ('text', 'audio')),
  created_at timestamptz not null default now()
);

create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  week_start date not null,
  week_end date not null,
  report_text text,
  analysis jsonb,
  created_at timestamptz not null default now()
);

create index if not exists daily_logs_user_created_at_idx
  on public.daily_logs (user_id, created_at desc);

create index if not exists weekly_reports_user_created_at_idx
  on public.weekly_reports (user_id, created_at desc);

create index if not exists weekly_reports_user_week_idx
  on public.weekly_reports (user_id, week_start, week_end);
