-- 0029_progress_cursor.sql
-- Additive in-session Problem Desk cursor on user_progress.
-- Null = no in-progress item (never started, or completed).
-- Existing rows stay valid; RLS on user_progress already covers the column.

alter table public.user_progress
  add column if not exists cursor jsonb;

comment on column public.user_progress.cursor is
  'In-session Problem Desk cursor (item index + revealed/verdicts). Null when none.';
