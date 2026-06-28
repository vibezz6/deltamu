-- 0002_rls.sql
-- Default-deny row-level security for every table, plus the new-user trigger.
--
-- Model:
--   * Enabling RLS with no policy = deny. We then open the minimum needed.
--   * CONTENT tables: SELECT for anon + authenticated; no write policy, so only
--     the service role (which bypasses RLS) can insert/update/delete.
--   * PER-USER tables: four policies each (select/insert/update/delete) scoped to
--     the owner via `auth.uid() = user_id` (profiles keys on `id`).
--   * Privilege grants are intentionally narrow: anon never gets write on any
--     table, and never gets any privilege on per-user tables. RLS gates rows;
--     grants gate which verbs a role may even attempt.

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere (no policy => deny by default)
-- ---------------------------------------------------------------------------
alter table public.subjects            enable row level security;
alter table public.topics              enable row level security;
alter table public.lessons             enable row level security;
alter table public.problems            enable row level security;
alter table public.profiles            enable row level security;
alter table public.user_progress       enable row level security;
alter table public.lesson_attempts     enable row level security;
alter table public.review_items        enable row level security;
alter table public.placement_sessions  enable row level security;
alter table public.placement_responses enable row level security;
alter table public.plans               enable row level security;
alter table public.plan_items          enable row level security;
alter table public.notebooks           enable row level security;
alter table public.notes               enable row level security;
alter table public.uploads             enable row level security;
alter table public.note_blocks         enable row level security;
alter table public.activity_days       enable row level security;

-- ---------------------------------------------------------------------------
-- Privilege grants (RLS still gates every row; these gate the verbs per role)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

-- Content: read-only for everyone; writes only via service role.
grant select on public.subjects to anon, authenticated;
grant select on public.topics   to anon, authenticated;
grant select on public.lessons  to anon, authenticated;
grant select on public.problems to anon, authenticated;

-- Per-user: full CRUD for signed-in users (RLS narrows to their own rows).
grant select, insert, update, delete on public.profiles            to authenticated;
grant select, insert, update, delete on public.user_progress       to authenticated;
grant select, insert, update, delete on public.lesson_attempts     to authenticated;
grant select, insert, update, delete on public.review_items        to authenticated;
grant select, insert, update, delete on public.placement_sessions  to authenticated;
grant select, insert, update, delete on public.placement_responses to authenticated;
grant select, insert, update, delete on public.plans               to authenticated;
grant select, insert, update, delete on public.plan_items          to authenticated;
grant select, insert, update, delete on public.notebooks           to authenticated;
grant select, insert, update, delete on public.notes               to authenticated;
grant select, insert, update, delete on public.uploads             to authenticated;
grant select, insert, update, delete on public.note_blocks         to authenticated;
grant select, insert, update, delete on public.activity_days       to authenticated;

-- ===========================================================================
-- CONTENT — world-readable, no write policies (service role bypasses RLS)
-- ===========================================================================
create policy "subjects: read for all" on public.subjects
  for select to anon, authenticated using (true);

create policy "topics: read for all" on public.topics
  for select to anon, authenticated using (true);

create policy "lessons: read for all" on public.lessons
  for select to anon, authenticated using (true);

create policy "problems: read for all" on public.problems
  for select to anon, authenticated using (true);

-- ===========================================================================
-- PER-USER — owner-only CRUD
-- ===========================================================================

-- profiles (keyed on id == auth.uid())
create policy "profiles: select own" on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy "profiles: insert own" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy "profiles: update own" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles: delete own" on public.profiles
  for delete to authenticated using (auth.uid() = id);

-- user_progress
create policy "user_progress: select own" on public.user_progress
  for select to authenticated using (auth.uid() = user_id);
create policy "user_progress: insert own" on public.user_progress
  for insert to authenticated with check (auth.uid() = user_id);
create policy "user_progress: update own" on public.user_progress
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "user_progress: delete own" on public.user_progress
  for delete to authenticated using (auth.uid() = user_id);

-- lesson_attempts
create policy "lesson_attempts: select own" on public.lesson_attempts
  for select to authenticated using (auth.uid() = user_id);
create policy "lesson_attempts: insert own" on public.lesson_attempts
  for insert to authenticated with check (auth.uid() = user_id);
create policy "lesson_attempts: update own" on public.lesson_attempts
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "lesson_attempts: delete own" on public.lesson_attempts
  for delete to authenticated using (auth.uid() = user_id);

-- review_items
create policy "review_items: select own" on public.review_items
  for select to authenticated using (auth.uid() = user_id);
create policy "review_items: insert own" on public.review_items
  for insert to authenticated with check (auth.uid() = user_id);
create policy "review_items: update own" on public.review_items
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "review_items: delete own" on public.review_items
  for delete to authenticated using (auth.uid() = user_id);

-- placement_sessions
create policy "placement_sessions: select own" on public.placement_sessions
  for select to authenticated using (auth.uid() = user_id);
create policy "placement_sessions: insert own" on public.placement_sessions
  for insert to authenticated with check (auth.uid() = user_id);
create policy "placement_sessions: update own" on public.placement_sessions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "placement_sessions: delete own" on public.placement_sessions
  for delete to authenticated using (auth.uid() = user_id);

-- placement_responses
create policy "placement_responses: select own" on public.placement_responses
  for select to authenticated using (auth.uid() = user_id);
create policy "placement_responses: insert own" on public.placement_responses
  for insert to authenticated with check (auth.uid() = user_id);
create policy "placement_responses: update own" on public.placement_responses
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "placement_responses: delete own" on public.placement_responses
  for delete to authenticated using (auth.uid() = user_id);

-- plans
create policy "plans: select own" on public.plans
  for select to authenticated using (auth.uid() = user_id);
create policy "plans: insert own" on public.plans
  for insert to authenticated with check (auth.uid() = user_id);
create policy "plans: update own" on public.plans
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "plans: delete own" on public.plans
  for delete to authenticated using (auth.uid() = user_id);

-- plan_items
create policy "plan_items: select own" on public.plan_items
  for select to authenticated using (auth.uid() = user_id);
create policy "plan_items: insert own" on public.plan_items
  for insert to authenticated with check (auth.uid() = user_id);
create policy "plan_items: update own" on public.plan_items
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "plan_items: delete own" on public.plan_items
  for delete to authenticated using (auth.uid() = user_id);

-- notebooks
create policy "notebooks: select own" on public.notebooks
  for select to authenticated using (auth.uid() = user_id);
create policy "notebooks: insert own" on public.notebooks
  for insert to authenticated with check (auth.uid() = user_id);
create policy "notebooks: update own" on public.notebooks
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notebooks: delete own" on public.notebooks
  for delete to authenticated using (auth.uid() = user_id);

-- notes
create policy "notes: select own" on public.notes
  for select to authenticated using (auth.uid() = user_id);
create policy "notes: insert own" on public.notes
  for insert to authenticated with check (auth.uid() = user_id);
create policy "notes: update own" on public.notes
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notes: delete own" on public.notes
  for delete to authenticated using (auth.uid() = user_id);

-- uploads
create policy "uploads: select own" on public.uploads
  for select to authenticated using (auth.uid() = user_id);
create policy "uploads: insert own" on public.uploads
  for insert to authenticated with check (auth.uid() = user_id);
create policy "uploads: update own" on public.uploads
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "uploads: delete own" on public.uploads
  for delete to authenticated using (auth.uid() = user_id);

-- note_blocks
create policy "note_blocks: select own" on public.note_blocks
  for select to authenticated using (auth.uid() = user_id);
create policy "note_blocks: insert own" on public.note_blocks
  for insert to authenticated with check (auth.uid() = user_id);
create policy "note_blocks: update own" on public.note_blocks
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "note_blocks: delete own" on public.note_blocks
  for delete to authenticated using (auth.uid() = user_id);

-- activity_days
create policy "activity_days: select own" on public.activity_days
  for select to authenticated using (auth.uid() = user_id);
create policy "activity_days: insert own" on public.activity_days
  for insert to authenticated with check (auth.uid() = user_id);
create policy "activity_days: update own" on public.activity_days
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "activity_days: delete own" on public.activity_days
  for delete to authenticated using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- New-user bootstrap: create a profile row for every new auth user.
-- SECURITY DEFINER so it runs with the function owner's rights (the trigger
-- fires as the auth system inserts the user, before any session exists).
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
