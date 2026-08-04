-- Lightweight usage log for AI-powered features that don't already persist a
-- row per request (currently just Resume Polish). Used together with
-- mentor_messages, opportunity_searches, project_ideas, and goals to enforce
-- a combined daily AI request limit per user (see src/utils/ai-rate-limit.ts).
create table if not exists public.ai_usage_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  feature text not null,
  created_at timestamptz not null default now()
);

create index if not exists ai_usage_log_user_id_created_at_idx
  on public.ai_usage_log (user_id, created_at);

alter table public.ai_usage_log enable row level security;

create policy "Users can view their own AI usage log"
  on public.ai_usage_log
  for select
  using (auth.uid() = user_id);

create policy "Users can insert their own AI usage log"
  on public.ai_usage_log
  for insert
  with check (auth.uid() = user_id);
