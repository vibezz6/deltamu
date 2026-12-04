-- 0041_deltamu_mastery.sql
-- DeltaMu adaptive mastery state: per-node FSRS/FIRe state & study event log.
-- Strictly owner-scoped with RLS (TO authenticated, (select auth.uid()) = user_id).

create table if not exists public.dm_node_mastery (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  node_id          text not null,
  status           text not null default 'learning'
                     check (status in ('available', 'learning', 'mastered')),
  mastery_score    integer not null default 0 check (mastery_score >= 0 and mastery_score <= 100),
  stability_days   numeric(8, 2) not null default 1.00,
  reps             integer not null default 0,
  lapses           integer not null default 0,
  last_reviewed_at timestamptz,
  due_at           timestamptz,
  avg_response_ms  integer,
  updated_at       timestamptz not null default now(),
  unique (user_id, node_id)
);

create index if not exists idx_dm_node_mastery_user_due
  on public.dm_node_mastery (user_id, due_at);

drop trigger if exists trg_dm_node_mastery_updated_at on public.dm_node_mastery;
create trigger trg_dm_node_mastery_updated_at
  before update on public.dm_node_mastery
  for each row execute function public.set_updated_at();

create table if not exists public.dm_study_events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  event_id    text not null,
  node_id     text not null,
  kind        text not null check (kind in ('lesson', 'review', 'diagnostic', 'quiz')),
  is_correct  boolean not null,
  response_ms integer not null default 0,
  fluency     text not null default 'steady' check (fluency in ('fast', 'steady', 'slow')),
  xp_earned   integer not null default 0,
  created_at  timestamptz not null default now(),
  unique (user_id, event_id)
);

create index if not exists idx_dm_study_events_user_created
  on public.dm_study_events (user_id, created_at desc);

alter table public.dm_node_mastery enable row level security;
alter table public.dm_study_events enable row level security;

grant select, insert, update, delete on public.dm_node_mastery to authenticated;
grant select, insert, update, delete on public.dm_study_events to authenticated;

create policy "dm_node_mastery: select own" on public.dm_node_mastery
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "dm_node_mastery: insert own" on public.dm_node_mastery
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "dm_node_mastery: update own" on public.dm_node_mastery
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "dm_node_mastery: delete own" on public.dm_node_mastery
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "dm_study_events: select own" on public.dm_study_events
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "dm_study_events: insert own" on public.dm_study_events
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "dm_study_events: update own" on public.dm_study_events
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "dm_study_events: delete own" on public.dm_study_events
  for delete to authenticated
  using ((select auth.uid()) = user_id);
