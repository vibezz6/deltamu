-- 0025_add_prime_factorization.sql
-- New lesson: Prime Factorization (Number Sense). Follows exact Claude style:
-- 3 teach beats, 3 worked, tryIt, practice, pitfalls, reflect, 3 MC problems.
-- Uses md5 ids, on conflict do nothing.

insert into public.lessons
  (id, topic_id, slug, title, summary, difficulty, content, est_minutes, sort_order, is_published)
values
  (md5('sw:lesson:prime-factorization')::uuid, md5('sw:topic:math/number-sense')::uuid, $s$prime-factorization$s$, $s$Prime Factorization$s$, $s$Break numbers into their prime 'DNA' with factor trees.$s$, 3, $json${"hook": "Every composite number has a unique 'fingerprint' of prime factors. Factor trees reveal it for simplifying fractions and finding GCF.", "concept": "Prime factorization writes a number as product of primes only. Use factor trees: divide by smallest primes until all prime.", "teach": [{"title": "What is a prime factor", "body": "A prime factor is a prime that divides the number. 12 = 2 x 2 x 3.", "example": {"problem": "12", "result": "2,2,3"}}, {"title": "Build the tree", "body": "Start with the number, branch to factors, continue until primes.", "example": {"problem": "36", "result": "2 x 2 x 3 x 3"}, "takeaway": "The leaves are the prime factors."}, {"title": "Use for GCF", "body": "Common primes with lowest power give GCF.", "example": {"problem": "GCF(12,18)", "result": "6"}}], "workedExamples": [{"problem": "Factorize 24.", "solution": "2 x 2 x 2 x 3", "explanation": "24/2=12,12/2=6,6/2=3,3 is prime."}, {"problem": "Factorize 18.", "solution": "2 x 3 x 3", "explanation": "Divide by 2 then 3 twice."}, {"problem": "GCF of 24 and 18 using factors.", "solution": "6", "explanation": "Common 2 and 3, min powers."}], "tryIt": [{"prompt": "Factorize 30.", "solution": "2 x 3 x 5", "explanation": "30/2=15,15/3=5."}, {"prompt": "Find GCF(24,36) with factors.", "solution": "12", "explanation": "2^3 x 3 common min."}], "practice": ["Factorize 16.", "Factorize 45.", "GCF(12,30)?"], "pitfalls": ["Stopping at composite factors.", "Using addition instead of division.", "Forgetting to list all primes."], "reflectPrompt": "Factorize your age or a house number. What primes appear?"} $json$::jsonb, 12, 6, true)
on conflict (topic_id, slug) do nothing;

insert into public.problems
  (id, lesson_id, kind, prompt, choices, answer, explanation, sort_order)
values
  (md5('sw:problem:prime-factorization#1')::uuid, md5('sw:lesson:prime-factorization')::uuid, 'multiple_choice', $s$Prime factors of 12?$s$, $json$["2,3", "2,2,3", "3,4", "1,12"]$json$::jsonb, jsonb_build_object('correct_index', 1), $s$12=2x2x3.$s$, 1),
  (md5('sw:problem:prime-factorization#2')::uuid, md5('sw:lesson:prime-factorization')::uuid, 'multiple_choice', $s$Factor tree for 18 ends with?$s$, $json$["2,9", "3,3,2", "1,18", "2,3,3"]$json$::jsonb, jsonb_build_object('correct_index', 3), $s$18/2=9/3=3.$s$, 2),
  (md5('sw:problem:prime-factorization#3')::uuid, md5('sw:lesson:prime-factorization')::uuid, 'multiple_choice', $s$GCF(12,18) using primes?$s$, $json$["2", "3", "6", "9"]$json$::jsonb, jsonb_build_object('correct_index', 2), $s$Min powers 2 and 3.$s$, 3)
on conflict (id) do nothing;
