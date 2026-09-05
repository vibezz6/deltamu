-- 0004_seed_math.sql
-- PLACEHOLDER content seed — Math only.
--
-- Seeds one subject (Math), six topics, a handful of published lessons per
-- topic, and a few problems per lesson. The lesson titles are realistic so the
-- /learn navigation reads naturally, but the *bodies* are intentional
-- placeholders: each lesson's `content` jsonb is a single "idea" block and the
-- problems are generic stand-ins. The real curriculum + content schema arrive
-- in a later phase (the lesson-player port), which may add a follow-up
-- migration — that is expected.
--
-- NO Computer-Science or Science content is seeded here: this product ships
-- math-only for now, and /learn only surfaces *active* subjects.
--
-- Idempotency: every row uses a DETERMINISTIC id derived from its stable slug
-- (md5(...)::uuid), so re-running this migration is a no-op. Inserts use
-- `on conflict ... do nothing` and resolve every foreign key from the same
-- deterministic derivation (no lookups, no duplicates).
--
--   subject  id = md5('sw:subject:math')
--   topic    id = md5('sw:topic:math/<topic-slug>')
--   lesson   id = md5('sw:lesson:<lesson-slug>')          (lesson slugs are unique)
--   problem  id = md5('sw:problem:<lesson-slug>#<sort>')

-- ---------------------------------------------------------------------------
-- Subject — Math (the only active subject)
-- ---------------------------------------------------------------------------
insert into public.subjects (id, slug, title, description, icon, sort_order, is_active)
values (
  md5('sw:subject:math')::uuid,
  'math',
  'Math',
  'Number sense through the first steps of algebra and geometry — one idea at a time.',
  'sigma',
  1,
  true
)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Topics under Math (>= 6)
-- ---------------------------------------------------------------------------
insert into public.topics (id, subject_id, slug, title, description, difficulty, sort_order)
select
  md5('sw:topic:math/' || v.slug)::uuid,
  md5('sw:subject:math')::uuid,
  v.slug,
  v.title,
  v.description,
  v.difficulty,
  v.sort_order
from (values
  ('number-sense',   'Number Sense',     'Integers, the number line, factors and multiples.',          1, 1),
  ('fractions',      'Fractions',        'Reading, comparing and operating on fractions.',             1, 2),
  ('percents',       'Percents',         'Decimals, rounding, percents, ratios and proportions.',      2, 3),
  ('pre-algebra',    'Pre-Algebra',      'Order of operations, exponents and powers.',                 2, 4),
  ('algebra-basics', 'Algebra Basics',   'Expressions, variables and solving simple equations.',       3, 5),
  ('geometry-basics','Geometry Basics',  'Perimeter, area, angles and lines.',                         2, 6)
) as v(slug, title, description, difficulty, sort_order)
on conflict (subject_id, slug) do nothing;

-- ---------------------------------------------------------------------------
-- Lessons (2-3 per topic, all published). PLACEHOLDER bodies.
-- `content` is the same minimal placeholder block for every lesson — the real
-- content schema lands with the lesson-player port.
-- ---------------------------------------------------------------------------
insert into public.lessons
  (id, topic_id, slug, title, summary, difficulty, content, est_minutes, sort_order, is_published)
select
  md5('sw:lesson:' || v.slug)::uuid,
  md5('sw:topic:math/' || v.topic_slug)::uuid,
  v.slug,
  v.title,
  v.summary,
  v.difficulty,
  '{"blocks":[{"type":"idea","text":"Placeholder lesson body — real content lands in a later phase."}]}'::jsonb,
  v.est_minutes,
  v.sort_order,
  true
from (values
  -- number-sense
  ('number-sense',    'integers-absolute-value',   'Integers & Absolute Value',                       'Whole numbers, their opposites, and distance from zero.',        1, 12, 1),
  ('number-sense',    'number-line-negatives',     'Negative Numbers & the Number Line',              'Placing and comparing values left and right of zero.',           1, 10, 2),
  ('number-sense',    'factors-multiples',         'Factors, Multiples & Divisibility',               'Building numbers up from their factors and multiples.',          2, 14, 3),
  -- fractions
  ('fractions',       'fractions-basics',          'Fractions Basics',                                'Numerators, denominators, and equivalent fractions.',            1, 12, 1),
  ('fractions',       'fraction-operations',       'Fraction Operations: Multiply, Divide & Combine', 'Adding, subtracting, multiplying and dividing fractions.',       2, 16, 2),
  -- percents
  ('percents',        'decimals-rounding',         'Decimals & Rounding',                             'Place value, rounding, and reading decimals.',                   1, 10, 1),
  ('percents',        'percents-ratios',           'Percents, Ratios & Proportions',                  'Moving between fractions, decimals and percents.',               2, 15, 2),
  -- pre-algebra
  ('pre-algebra',     'order-of-operations',       'Order of Operations (PEMDAS)',                    'The agreed order for evaluating an expression.',                 2, 11, 1),
  ('pre-algebra',     'exponents-powers',          'Exponents & Powers',                              'Repeated multiplication and the rules of exponents.',            2, 13, 2),
  -- algebra-basics
  ('algebra-basics',  'expressions-variables',     'Intro to Expressions & Variables',                'Letters that stand in for numbers, and how to read them.',       3, 14, 1),
  ('algebra-basics',  'solving-equations',         'Intro to Solving Equations',                      'Keeping both sides balanced to isolate the unknown.',            3, 16, 2),
  -- geometry-basics
  ('geometry-basics', 'perimeter-area',            'Perimeter & Area Basics',                         'Measuring the edge and the surface of simple shapes.',           2, 12, 1),
  ('geometry-basics', 'angles-lines',              'Angles & Lines',                                  'Naming angles and the lines that form them.',                    2, 11, 2)
) as v(topic_slug, slug, title, summary, difficulty, est_minutes, sort_order)
on conflict (topic_id, slug) do nothing;

-- ---------------------------------------------------------------------------
-- Problems (3 per lesson). PLACEHOLDER prompts/choices/answers.
-- Two multiple-choice + one numeric per lesson, generated from the seeded math
-- lessons so the structure is realistic without being authored curriculum.
-- ---------------------------------------------------------------------------
insert into public.problems
  (id, lesson_id, kind, prompt, choices, answer, explanation, sort_order)
select
  md5('sw:problem:' || l.slug || '#' || g.n)::uuid,
  l.id,
  case when g.n = 3 then 'numeric' else 'multiple_choice' end,
  'Placeholder problem ' || g.n || ' for "' || l.title
    || '" — real practice items arrive with the lesson player.',
  case when g.n = 3 then null
       else '["Option A","Option B","Option C","Option D"]'::jsonb end,
  case when g.n = 3 then '{"value": 0}'::jsonb
       else jsonb_build_object('correct_index', 0) end,
  'Placeholder explanation — worked solutions land in a later phase.',
  g.n
from public.lessons l
join public.topics t   on t.id = l.topic_id
join public.subjects s on s.id = t.subject_id and s.slug = 'math'
cross join generate_series(1, 3) as g(n)
on conflict (id) do nothing;
