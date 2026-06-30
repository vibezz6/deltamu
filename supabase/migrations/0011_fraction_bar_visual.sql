-- 0011_fraction_bar_visual.sql
-- Add a fraction-bar visual to the "Fractions: The Basics" lesson's first teach
-- beat — the picture for "3/4 = 3 of 4 equal pieces". Surgical jsonb_set leaves
-- the 0009 beats intact.
update public.lessons set updated_at = now(),
  content = jsonb_set(content, '{teach,0,visual}', $json${"kind": "fractionbar", "parts": 4, "filled": 3}$json$::jsonb)
  where slug = 'fractions-basics' and content #> '{teach,0}' is not null;
