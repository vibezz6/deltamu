-- 0021_polish_visuals_lessons.sql
-- Add missing visuals to key lessons for better teaching (Batch C / polish follow-up).
-- Circles gets circle visual on area beat (builds on 0020).
-- Coordinate plane gets coordinate visual on the plot beat.
-- Updates preserve existing authored content.

-- Circles (area beat)
update public.lessons set updated_at = now(),
  content = jsonb_set(
    content,
    '{teach,2,visual}',
    $json${"kind": "circle", "radius": 5, "label": "area = π r²", "highlight": "arc"}$json$::jsonb
  )
  where slug = 'circles' and content #> '{teach,2}' is not null;

-- Coordinate plane (assume 3rd teach beat for plotting)
update public.lessons set updated_at = now(),
  content = jsonb_set(
    content,
    '{teach,2,visual}',
    $json${"kind": "coordinate", "points": [{"x": 2, "y": 3, "label": "(2,3)"}], "label": "plot points"} $json$::jsonb
  )
  where slug = 'coordinate-plane' and content #> '{teach,2}' is not null;
