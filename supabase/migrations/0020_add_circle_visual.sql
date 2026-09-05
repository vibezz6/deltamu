-- 0020_add_circle_visual.sql
-- Add circle visual to the "Circles" lesson's area teach beat for better
-- illustration of "pi r squared". Uses the new CircleSpec added in code.
-- Surgical update to preserve existing content.
update public.lessons set updated_at = now(),
  content = jsonb_set(
    content,
    '{teach,2,visual}',
    $json${"kind": "circle", "radius": 5, "label": "area = πr²", "highlight": "arc"}$json$::jsonb
  )
  where slug = 'circles' and content #> '{teach,2}' is not null;
