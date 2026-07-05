-- 0029_unique_review_items.sql
-- Keep the review queue owner/problem-idempotent.
--
-- Lesson completion can schedule the same missed problem more than once under
-- fast retries or double submits. Deduplicate historical rows, then enforce the
-- invariant at the database layer so app writes can use upsert on
-- (user_id, problem_id).

with ranked as (
  select
    id,
    row_number() over (
      partition by user_id, problem_id
      order by due_at asc nulls last, last_reviewed_at desc nulls last, id
    ) as rn
  from public.review_items
)
delete from public.review_items r
using ranked d
where r.id = d.id
  and d.rn > 1;

create unique index if not exists idx_review_items_user_problem_unique
  on public.review_items (user_id, problem_id);
