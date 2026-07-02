-- 0024_add_more_visuals.sql
-- Add visuals to lessons that benefit strongly but lacked them.
-- volume-prisms: rectangle for base
-- probability-basics: simple (reuse angle or note for diagram)
-- square-roots: numberline for perfect squares

update public.lessons set updated_at = now(),
  content = jsonb_set(content, '{teach,1,visual}', $json${"kind": "rectangle", "w": 4, "h": 3, "wLabel": "length", "hLabel": "width"}$json$::jsonb)
  where slug = 'volume-prisms' and content #> '{teach,1}' is not null;

update public.lessons set updated_at = now(),
  content = jsonb_set(content, '{teach,0,visual}', $json${"kind": "angle", "degrees": 90, "label": "right angle for example"}$json$::jsonb)
  where slug = 'probability-basics' and content #> '{teach,0}' is not null;

update public.lessons set updated_at = now(),
  content = jsonb_set(content, '{teach,1,visual}', $json${"min": 0, "max": 10, "marks": [{"at": 9, "label": "3²=9"}], "kind": "numberline"}$json$::jsonb)
  where slug = 'square-roots' and content #> '{teach,1}' is not null;
