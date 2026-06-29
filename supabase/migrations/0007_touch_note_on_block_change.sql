-- 0007_touch_note_on_block_change.sql
-- Keep notes.updated_at honest when a note's BODY (its blocks) changes.
--
-- The notes list sorts by — and now shows ("edited X ago") — notes.updated_at.
-- Each table already has a BEFORE UPDATE set_updated_at trigger that bumps its
-- OWN updated_at, but editing a note's blocks only touched note_blocks; the
-- parent note stayed stale, so a body-only edit neither reordered the list nor
-- refreshed its timestamp.
--
-- Fix: a row-level AFTER trigger on note_blocks bumps the owning note's
-- updated_at on insert / update / delete. Updating notes fires its own BEFORE
-- trigger (no recursion back to note_blocks). On a cascade delete of the note
-- itself the parent row is already gone, so the UPDATE matches nothing — a safe
-- no-op. Owner-only by construction: a block and its note share user_id, so the
-- caller's RLS UPDATE policy on notes (auth.uid() = user_id) permits the touch.

create or replace function public.touch_note_on_block_change()
returns trigger
language plpgsql
as $$
begin
  update public.notes
     set updated_at = now()
   where id = coalesce(new.note_id, old.note_id);
  return null;
end;
$$;

drop trigger if exists note_blocks_touch_note on public.note_blocks;
create trigger note_blocks_touch_note
  after insert or update or delete on public.note_blocks
  for each row execute function public.touch_note_on_block_change();
