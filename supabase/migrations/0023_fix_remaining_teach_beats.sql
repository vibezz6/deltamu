-- 0023_fix_remaining_teach_beats.sql
-- Fix last 2-beat lesson to 3 beats.
update public.lessons set updated_at = now(),
  content = content || $json${"teach": [
    {"title":"Negatives on the line","body":"Negatives are to the left of zero. The further left, the smaller the number.","visual":{"min":-10,"max":2,"marks":[{"at":-5,"label":"-5"}],"kind":"numberline"},"example":{"result":"-5 < -2","problem":"-5 vs -2"}},
    {"title":"Adding negatives moves left","body":"Adding a negative is the same as subtracting. Move left on the line.","example":{"result":"-3","problem":"5 + (-8)"},"takeaway":"Two negatives in a row (subtract negative) turns around and moves right."},
    {"title":"Subtracting negatives flips direction","body":"Subtracting a negative is adding. The sign flip reverses the move.","example":{"result":"7","problem":"3 - (-4)"},"takeaway":"Minus a minus becomes plus."}
  ]}$json$::jsonb
  where slug = 'number-line-negatives';
