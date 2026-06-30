-- 0013_angle_visual.sql
-- Add an angle visual to the "Angles & Lines" lesson's first teach beat — a
-- right angle (90°) for "angles are measured in degrees". Surgical jsonb_set
-- leaves the 0009 beats intact.
update public.lessons set updated_at = now(),
  content = jsonb_set(content, '{teach,0,visual}', $json${"kind": "angle", "degrees": 90}$json$::jsonb)
  where slug = 'angles-lines' and content #> '{teach,0}' is not null;
