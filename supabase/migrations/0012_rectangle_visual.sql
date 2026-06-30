-- 0012_rectangle_visual.sql
-- Add a labeled-rectangle visual to the "Perimeter & Area" lesson's first teach
-- beat — the shape that shows perimeter (the border) and area (the fill) at once.
-- Surgical jsonb_set leaves the 0009 beats intact.
update public.lessons set updated_at = now(),
  content = jsonb_set(content, '{teach,0,visual}', $json${"kind": "rectangle", "w": 5, "h": 3}$json$::jsonb)
  where slug = 'perimeter-area' and content #> '{teach,0}' is not null;
