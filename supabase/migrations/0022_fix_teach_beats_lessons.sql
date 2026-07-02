-- 0022_fix_teach_beats_lessons.sql
-- Ensure all lessons have exactly 3 progressive teach beats (some early ones had 2).
-- Adds a 3rd beat with micro-example and takeaway where missing.
-- Surgical jsonb updates.

-- order-of-operations: add exponent beat
update public.lessons set updated_at = now(),
  content = content || $json${"teach": [
    {"title":"PEMDAS order","body":"Work in this order: Parentheses, Exponents, then Multiplication/Division, then Addition/Subtraction.","example":{"result":"14","problem":"2 + 3 × 4"}},
    {"title":"Same rank, left to right","body":"Multiplication and division share one rank — do whichever comes first left to right. Addition and subtraction work the same way.","example":{"result":"4","problem":"8 ÷ 4 × 2"},"takeaway":"It is not M before D — it is left to right."},
    {"title":"Exponents first","body":"Exponents (powers) come right after parentheses. Calculate 2^3 as 2×2×2 before any multiply.","example":{"result":"8 + 6 = 14","problem":"2^3 + 6 ÷ 2"},"takeaway":"Exponents are 'super multiply' — do them early."}
  ]}$json$::jsonb
  where slug = 'order-of-operations';

-- perimeter-area: add composite or triangle beat
update public.lessons set updated_at = now(),
  content = content || $json${"teach": [
    {"title":"Perimeter = around","body":"Perimeter is the distance around a shape — add up every side.","visual":{"h":3,"w":5,"kind":"rectangle"},"example":{"result":"P = 16","problem":"rectangle 5 by 3"}},
    {"title":"Area = surface","body":"Area is the space inside, in square units. Rectangle = length × width; triangle = ½ × base × height.","example":{"result":"A = 15","problem":"rectangle 5 by 3"},"takeaway":"Perimeter is a length; area is in squared units."},
    {"title":"Composite shapes","body":"Break complex shapes into simple rectangles or triangles, calculate each piece, then add the areas.","example":{"result":"10 + 6 = 16","problem":"L-shape from two rectangles"},"takeaway":"Always decompose before you calculate."}
  ]}$json$::jsonb
  where slug = 'perimeter-area';

-- solving-equations: add check step
update public.lessons set updated_at = now(),
  content = content || $json${"teach": [
    {"title":"Opposite operations","body":"To solve x + 5 = 12, subtract 5 from both sides to isolate x.","example":{"result":"x = 7","problem":"x + 5 = 12"}},
    {"title":"Check your answer","body":"Plug the solution back into the original equation. If both sides match, it is correct.","example":{"result":"7 + 5 = 12 ✓","problem":"check x=7"},"takeaway":"Checking catches arithmetic mistakes."},
    {"title":"Two-step equations","body":"For 2x + 3 = 11, first subtract 3, then divide by 2. Undo in reverse order of operations.","example":{"result":"x = 4","problem":"2x + 3 = 11"},"takeaway":"Undo addition before multiplication."}
  ]}$json$::jsonb
  where slug = 'solving-equations';
