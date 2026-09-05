-- 0010_number_line_visual.sql
-- Add a number-line visual to the "Number Line & Negatives" lesson's first teach
-- beat — the diagram that makes "left is less" obvious (-2 sits right of -5, so
-- it is greater). Surgical jsonb_set so the authored beats from 0009 stay intact.
update public.lessons set updated_at = now(),
  content = jsonb_set(content, '{teach,0,visual}', $json${"kind": "numberline", "min": -7, "max": 2, "marks": [{"at": -5, "label": "-5"}, {"at": -2, "label": "-2", "tone": "accent"}]}$json$::jsonb)
  where slug = 'number-line-negatives' and content #> '{teach,0}' is not null;
