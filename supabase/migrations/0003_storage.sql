-- 0003_storage.sql
-- Private Storage bucket for user uploads (handwritten work, note images).
--
-- Layout convention: every object lives under a top-level folder named after
-- the owner's id, i.e. "<auth.uid()>/...". The policies below enforce that a
-- signed-in user can only touch objects inside their own folder. RLS on
-- storage.objects is already enabled by Supabase, so we only add policies.

-- Private bucket (public = false => no anonymous URLs; access via signed URLs).
insert into storage.buckets (id, name, public)
values ('work-uploads', 'work-uploads', false)
on conflict (id) do nothing;

create policy "work-uploads: read own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'work-uploads'
    and name like (auth.uid()::text || '/%')
  );

create policy "work-uploads: insert own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'work-uploads'
    and name like (auth.uid()::text || '/%')
  );

create policy "work-uploads: update own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'work-uploads'
    and name like (auth.uid()::text || '/%')
  )
  with check (
    bucket_id = 'work-uploads'
    and name like (auth.uid()::text || '/%')
  );

create policy "work-uploads: delete own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'work-uploads'
    and name like (auth.uid()::text || '/%')
  );
