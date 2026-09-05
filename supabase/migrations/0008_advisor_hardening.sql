-- 0008_advisor_hardening.sql
-- Two advisor-driven fixes (both behaviour-preserving):
--
-- (1) SECURITY — pin search_path on touch_note_on_block_change (0007). A
--     function with a mutable search_path is a hardening risk; set it to '' and
--     rely on the already fully-qualified `public.notes` (now()/coalesce live in
--     pg_catalog, which is always searched).
--
-- (2) PERFORMANCE — auth_rls_initplan. Every per-user RLS policy called bare
--     `auth.uid()`, which Postgres re-evaluates once PER ROW. Wrapping it as
--     `(select auth.uid())` makes the planner evaluate it once per query
--     (InitPlan) — identical semantics, much better at scale. Policy names,
--     roles, and predicates are otherwise unchanged. profiles keys on `id`; all
--     other per-user tables key on `user_id`.

-- (1) -------------------------------------------------------------------------
create or replace function public.touch_note_on_block_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.notes
     set updated_at = now()
   where id = coalesce(new.note_id, old.note_id);
  return null;
end;
$$;

-- (2) -------------------------------------------------------------------------
do $$
declare
  t text;
  user_tables text[] := array[
    'user_progress', 'lesson_attempts', 'review_items', 'placement_sessions',
    'placement_responses', 'plans', 'plan_items', 'notebooks', 'notes',
    'uploads', 'note_blocks', 'activity_days'
  ];
begin
  -- profiles — owner column is `id`
  drop policy if exists "profiles: select own" on public.profiles;
  create policy "profiles: select own" on public.profiles
    for select to authenticated using ((select auth.uid()) = id);
  drop policy if exists "profiles: insert own" on public.profiles;
  create policy "profiles: insert own" on public.profiles
    for insert to authenticated with check ((select auth.uid()) = id);
  drop policy if exists "profiles: update own" on public.profiles;
  create policy "profiles: update own" on public.profiles
    for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
  drop policy if exists "profiles: delete own" on public.profiles;
  create policy "profiles: delete own" on public.profiles
    for delete to authenticated using ((select auth.uid()) = id);

  -- every other per-user table — owner column is `user_id`
  foreach t in array user_tables loop
    execute format('drop policy if exists %I on public.%I', t || ': select own', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id)',
      t || ': select own', t);

    execute format('drop policy if exists %I on public.%I', t || ': insert own', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)',
      t || ': insert own', t);

    execute format('drop policy if exists %I on public.%I', t || ': update own', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      t || ': update own', t);

    execute format('drop policy if exists %I on public.%I', t || ': delete own', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id)',
      t || ': delete own', t);
  end loop;
end $$;
