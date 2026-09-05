-- 0001_schema.sql
-- Simplework — core schema for the Supabase foundation.
--
-- Two families of tables:
--   * CONTENT (subjects/topics/lessons/problems) — the shared curriculum.
--     World-readable; only the service role may write (see 0002_rls.sql).
--   * PER-USER — owner-scoped rows. `user_id` is denormalised onto every
--     per-user table (including children) so a single owner-only RLS policy
--     can gate each table without recursive joins.
--
-- Row-level security and storage policies are applied in 0002_rls.sql and
-- 0003_storage.sql. Targets PostgreSQL 15+ on Supabase, where `auth.users`,
-- `auth.uid()` and the `anon` / `authenticated` roles already exist.

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

-- Stamp updated_at on every UPDATE for tables that track it.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ===========================================================================
-- CONTENT — world-readable curriculum (service-role writable only)
-- ===========================================================================

create table public.subjects (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  title       text not null,
  description text,
  icon        text,
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.topics (
  id          uuid primary key default gen_random_uuid(),
  subject_id  uuid not null references public.subjects(id) on delete cascade,
  slug        text not null,
  title       text not null,
  description text,
  difficulty  smallint,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  unique (subject_id, slug)
);

create table public.lessons (
  id           uuid primary key default gen_random_uuid(),
  topic_id     uuid not null references public.topics(id) on delete cascade,
  slug         text not null,
  title        text not null,
  summary      text,
  difficulty   smallint,
  content      jsonb not null default '{}'::jsonb,
  est_minutes  integer,
  sort_order   integer not null default 0,
  is_published boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (topic_id, slug)
);

create table public.problems (
  id          uuid primary key default gen_random_uuid(),
  lesson_id   uuid not null references public.lessons(id) on delete cascade,
  kind        text not null check (kind in ('multiple_choice', 'numeric', 'short')),
  prompt      text not null,
  choices     jsonb,
  answer      jsonb,
  explanation text,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

-- ===========================================================================
-- PER-USER — owner-scoped (user_id denormalised on every table, incl. children)
-- ===========================================================================

-- Mirrors auth.users 1:1 (keyed on id, not a separate user_id column).
create table public.profiles (
  id                      uuid primary key references auth.users(id) on delete cascade,
  display_name            text,
  terms_accepted_at       timestamptz,
  onboarding_completed_at timestamptz,
  active_plan_id          uuid,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create table public.user_progress (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users(id) on delete cascade,
  lesson_id          uuid not null references public.lessons(id) on delete cascade,
  status             text not null default 'not_started'
                       check (status in ('not_started', 'started', 'completed')),
  self_check         text,
  score              numeric,
  time_spent_seconds integer not null default 0,
  started_at         timestamptz,
  completed_at       timestamptz,
  updated_at         timestamptz not null default now(),
  unique (user_id, lesson_id)
);

create table public.lesson_attempts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  lesson_id    uuid not null references public.lessons(id) on delete cascade,
  problem_id   uuid not null references public.problems(id) on delete cascade,
  is_correct   boolean,
  selected     jsonb,
  attempt_no   integer,
  mistake_type text,
  created_at   timestamptz not null default now()
);

create table public.review_items (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  problem_id       uuid not null references public.problems(id) on delete cascade,
  due_at           timestamptz,
  interval_days    integer not null default 1,
  streak           integer not null default 0,
  last_reviewed_at timestamptz
);

create table public.placement_sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  status       text not null default 'in_progress',
  result       jsonb,
  started_at   timestamptz not null default now(),
  completed_at timestamptz
);

create table public.placement_responses (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.placement_sessions(id) on delete cascade,
  problem_id uuid references public.problems(id) on delete cascade,
  is_correct boolean,
  selected   jsonb,
  created_at timestamptz not null default now()
);

create table public.plans (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  subject_id     uuid references public.subjects(id) on delete cascade,
  generated_from uuid,
  created_at     timestamptz not null default now()
);

create table public.plan_items (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  plan_id    uuid not null references public.plans(id) on delete cascade,
  topic_id   uuid references public.topics(id) on delete cascade,
  state      text not null default 'locked'
               check (state in ('locked', 'available', 'in_progress', 'done', 'skipped')),
  sort_order integer not null default 0
);

create table public.notebooks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  title      text,
  color      text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notes (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  notebook_id    uuid references public.notebooks(id) on delete set null,
  parent_note_id uuid references public.notes(id) on delete cascade,
  lesson_id      uuid references public.lessons(id) on delete set null,
  title          text,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table public.uploads (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  lesson_id    uuid references public.lessons(id) on delete set null,
  note_id      uuid,
  storage_path text,
  mime         text,
  size_bytes   integer,
  width        integer,
  height       integer,
  created_at   timestamptz not null default now()
);

create table public.note_blocks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  note_id    uuid not null references public.notes(id) on delete cascade,
  type       text not null check (type in ('text', 'heading', 'checklist', 'image', 'divider')),
  content    jsonb,
  upload_id  uuid references public.uploads(id) on delete set null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.activity_days (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day     date not null,
  studied boolean not null default true,
  minutes integer not null default 0,
  unique (user_id, day)
);

-- ---------------------------------------------------------------------------
-- Indexes — every foreign key, plus owner-scoped access paths.
-- (Composite UNIQUE constraints already index their leading user_id column,
--  so those tables get no redundant standalone user_id index.)
-- ---------------------------------------------------------------------------

-- content
create index idx_topics_subject_id   on public.topics (subject_id);
create index idx_lessons_topic_id    on public.lessons (topic_id);
create index idx_problems_lesson_id  on public.problems (lesson_id);

-- user_progress (user_id covered by unique(user_id, lesson_id))
create index idx_user_progress_lesson_id on public.user_progress (lesson_id);

create index idx_lesson_attempts_user_id     on public.lesson_attempts (user_id);
create index idx_lesson_attempts_lesson_id   on public.lesson_attempts (lesson_id);
create index idx_lesson_attempts_problem_id  on public.lesson_attempts (problem_id);
create index idx_lesson_attempts_user_lesson on public.lesson_attempts (user_id, lesson_id);

create index idx_review_items_user_id    on public.review_items (user_id);
create index idx_review_items_problem_id on public.review_items (problem_id);
create index idx_review_items_user_due   on public.review_items (user_id, due_at);

create index idx_placement_sessions_user_id on public.placement_sessions (user_id);

create index idx_placement_responses_user_id    on public.placement_responses (user_id);
create index idx_placement_responses_session_id on public.placement_responses (session_id);
create index idx_placement_responses_problem_id on public.placement_responses (problem_id);

create index idx_plans_user_id    on public.plans (user_id);
create index idx_plans_subject_id on public.plans (subject_id);

create index idx_plan_items_user_id  on public.plan_items (user_id);
create index idx_plan_items_plan_id  on public.plan_items (plan_id);
create index idx_plan_items_topic_id on public.plan_items (topic_id);

create index idx_notebooks_user_id on public.notebooks (user_id);

create index idx_notes_user_id        on public.notes (user_id);
create index idx_notes_notebook_id    on public.notes (notebook_id);
create index idx_notes_parent_note_id on public.notes (parent_note_id);
create index idx_notes_lesson_id      on public.notes (lesson_id);

create index idx_uploads_user_id   on public.uploads (user_id);
create index idx_uploads_lesson_id on public.uploads (lesson_id);

create index idx_note_blocks_user_id   on public.note_blocks (user_id);
create index idx_note_blocks_note_id   on public.note_blocks (note_id);
create index idx_note_blocks_upload_id on public.note_blocks (upload_id);

-- activity_days (user_id covered by unique(user_id, day))

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create trigger set_lessons_updated_at
  before update on public.lessons
  for each row execute function public.set_updated_at();

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger set_user_progress_updated_at
  before update on public.user_progress
  for each row execute function public.set_updated_at();

create trigger set_notebooks_updated_at
  before update on public.notebooks
  for each row execute function public.set_updated_at();

create trigger set_notes_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

create trigger set_note_blocks_updated_at
  before update on public.note_blocks
  for each row execute function public.set_updated_at();
