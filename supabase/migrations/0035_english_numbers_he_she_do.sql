-- 0035: numbers 1–10, he/she is, do-support.
-- A0 contrastive for Honduran Spanish. Samples win on these slugs.

insert into public.topics (id, subject_id, slug, title, description, difficulty, sort_order)
values
  (
    md5('sw:topic:english/numbers')::uuid,
    md5('sw:subject:english')::uuid,
    'numbers',
    '6 · Numbers / Los números',
    'One to ten. Say three with th.',
    1,
    6
  ),
  (
    md5('sw:topic:english/he-and-she')::uuid,
    md5('sw:subject:english')::uuid,
    'he-and-she',
    '7 · He and she / Él y ella',
    'He is. She is. The who stays.',
    1,
    7
  ),
  (
    md5('sw:topic:english/ask-and-no')::uuid,
    md5('sw:subject:english')::uuid,
    'ask-and-no',
    '8 · Ask and no / Preguntá y no',
    'Do you. Does he. I don’t.',
    1,
    8
  )
on conflict (subject_id, slug) do nothing;

insert into public.lessons
  (id, topic_id, slug, title, summary, difficulty, content, est_minutes, sort_order, is_published)
values
  (
    md5('sw:lesson:english-numbers-1-10')::uuid,
    md5('sw:topic:english/numbers')::uuid,
    'english-numbers-1-10',
    '13 · One to ten / Uno a diez',
    'Say the ten. three is not tree. Number, then the noun.',
    1,
    $json${
      "hook": "Say the ten. Point and count.\nDecí los diez. Señalá y contá.",
      "concept": "one two three four five six seven eight nine ten. three is not tree.\nuno dos tres cuatro cinco seis siete ocho nueve diez. three no es tree.",
      "teach": [{
        "title": "Say them / Decilos",
        "body": "one two three four five six seven eight nine ten. Say them slow. three has th — tongue between the teeth. Not tree. Count what you can point at: one baleada. two carros. five lempiras.\n\nDecí conmigo: one. two. three — lengua entre los dientes. No es tree. Contá: one baleada. two carros. ten lempiras.",
        "example": { "problem": "cinco lempiras / tres baleadas", "result": "five lempiras / three baleadas" },
        "takeaway": "Say three with th. Number, then the noun.\nDecí three con th. Número, luego el noun."
      }],
      "workedExamples": [{
        "problem": "How do you say cinco?\n¿Cómo se dice cinco?",
        "solution": "five",
        "explanation": "cinco = five. Say it. Not tree."
      }],
      "tryIt": [{
        "prompt": "On paper, write one to ten. Circle three. Say it with th.\nEn el papel, escribí one to ten. Circulá three. Decilo con th.",
        "solution": "one two three four five six seven eight nine ten",
        "explanation": "three is the number. tree is the plant."
      }],
      "practice": [],
      "pitfalls": ["three = tree. Different mouth.", "baleadas three — number goes in front."],
      "reflectPrompt": "Count five things you can see. Number, then the noun."
    }$json$::jsonb,
    10, 1, true
  ),
  (
    md5('sw:lesson:english-he-she-is')::uuid,
    md5('sw:topic:english/he-and-she')::uuid,
    'english-he-she-is',
    '14 · He is, she is / Él es, ella es',
    'he = él. she = ella. They take is. The pronoun stays.',
    1,
    $json${
      "hook": "I am. You are. He is. She is.\nI am. You are. He is. She is.",
      "concept": "he = él. she = ella. They take is, not are. The pronoun stays.\nhe = él. she = ella. Llevan is, no are.",
      "teach": [{
        "title": "He and she / Él y ella",
        "body": "I am tired. You are tired. He is tired. She is tired. he = él. she = ella. For he and she the verb is is — not are. Él es maestro → He is a teacher. Ella está cansada → She is tired.\n\nEn Honduras podés decir “está cansada” y se cae ella. En inglés no. She stays. He stays. Decí: he is ready. Decí: she is a teacher.",
        "example": { "problem": "Él es maestro / Ella está lista", "result": "He is a teacher / She is ready" },
        "takeaway": "he / she + is. The who stays.\nhe / she + is. El quién se queda."
      }],
      "workedExamples": [{
        "problem": "Say “Ella es estudiante” in English.\nDecí “Ella es estudiante” en inglés.",
        "solution": "She is a student.",
        "explanation": "She stays. is, not are. student is a noun, so a."
      }],
      "tryIt": [{
        "prompt": "On paper: Él está listo. Ella es maestra. → two English sentences.",
        "solution": "He is ready. She is a teacher.",
        "explanation": "ready = adjective, no a. teacher = noun, a."
      }],
      "practice": [],
      "pitfalls": ["He are / She are. Es he is, she is.", "Is tired — dropped he or she."],
      "reflectPrompt": "One he is and one she is about people you know."
    }$json$::jsonb,
    10, 1, true
  ),
  (
    md5('sw:lesson:english-do-support')::uuid,
    md5('sw:topic:english/ask-and-no')::uuid,
    'english-do-support',
    '15 · Do you / Does he',
    'do / does is a helper. I you we they → do. he she → does.',
    1,
    $json${
      "hook": "Spanish asks with the voice. English brings do.\nEn español preguntás con la voz. En inglés entra do.",
      "concept": "Do you eat? I don’t eat. Does he eat? He doesn’t. do / does is a helper.\n¿Comés? No como. ¿Come él? do / does ayuda.",
      "teach": [{
        "title": "The helper / El ayudante",
        "body": "You eat baleadas. Do you eat baleadas? do is not the eating. eat is the verb. I don’t eat = I do not eat. He and she take does. Does he eat? He doesn’t eat.\n\nEn Honduras: ¿Comés baleadas? No comés. No hay un do. En inglés el do entra para preguntar y para el no. Decí: Do you eat baleadas? Decí: Does he eat?",
        "example": { "problem": "¿Comés baleadas? / Él no come.", "result": "Do you eat baleadas? / He doesn’t eat." },
        "takeaway": "do / does = helper. I you we they → do. he she → does."
      }],
      "workedExamples": [{
        "problem": "Make a question: You like coffee.\nHacé la pregunta: You like coffee.",
        "solution": "Do you like coffee?",
        "explanation": "do in front. you stays. like stays."
      }],
      "tryIt": [{
        "prompt": "On paper: (1) You eat. → question. (2) He likes coffee. → no.",
        "solution": "Do you eat? He doesn’t like coffee.",
        "explanation": "you → do. he → does / doesn’t."
      }],
      "practice": [],
      "pitfalls": ["Do he eat? He takes does.", "I no eat. English wants don’t."],
      "reflectPrompt": "Ask a friend one Do you … ? Say one I don’t."
    }$json$::jsonb,
    10, 1, true
  )
on conflict (topic_id, slug) do nothing;

insert into public.problems
  (id, lesson_id, kind, prompt, choices, answer, explanation, sort_order)
values
  (md5('sw:problem:english-numbers-1-10#1')::uuid, md5('sw:lesson:english-numbers-1-10')::uuid, 'multiple_choice',
    $s$cinco in English is$s$,
    $json$["four / cuatro", "five / cinco", "six / seis", "nine / nueve"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$cinco = five.$s$, 1),
  (md5('sw:problem:english-numbers-1-10#2')::uuid, md5('sw:lesson:english-numbers-1-10')::uuid, 'multiple_choice',
    $s$three is not$s$,
    $json$["a number / un número", "tree / el árbol", "3", "th + ree"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$three = 3. tree = the plant.$s$, 2),
  (md5('sw:problem:english-numbers-1-10#3')::uuid, md5('sw:lesson:english-numbers-1-10')::uuid, 'multiple_choice',
    $s$ten lempiras is$s$,
    $json$["lempiras ten", "diez lempiras", "one lempira", "three trees"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$Number first: ten lempiras = diez lempiras.$s$, 3),
  (md5('sw:problem:english-he-she-is#1')::uuid, md5('sw:lesson:english-he-she-is')::uuid, 'multiple_choice',
    $s$“Él es maestro” in English is$s$,
    $json$["He are a teacher", "He is a teacher", "Is teacher", "He teacher"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$He is a teacher. He stays. is, not are.$s$, 1),
  (md5('sw:problem:english-he-she-is#2')::uuid, md5('sw:lesson:english-he-she-is')::uuid, 'multiple_choice',
    $s$“Ella está cansada” in English is$s$,
    $json$["She is a tired", "She are tired", "She is tired", "Is tired"]$json$::jsonb,
    jsonb_build_object('correct_index', 2), $s$She is tired. tired is an adjective. No a.$s$, 2),
  (md5('sw:problem:english-he-she-is#3')::uuid, md5('sw:lesson:english-he-she-is')::uuid, 'multiple_choice',
    $s$he and she take$s$,
    $json$["am", "are", "is", "do"]$json$::jsonb,
    jsonb_build_object('correct_index', 2), $s$I am. You are. He is. She is.$s$, 3),
  (md5('sw:problem:english-do-support#1')::uuid, md5('sw:lesson:english-do-support')::uuid, 'multiple_choice',
    $s$“¿Comés baleadas?” in English is$s$,
    $json$["You eat baleadas?", "Do you eat baleadas?", "Eat you baleadas?", "You do baleadas?"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$Do you eat baleadas? do is the helper.$s$, 1),
  (md5('sw:problem:english-do-support#2')::uuid, md5('sw:lesson:english-do-support')::uuid, 'multiple_choice',
    $s$He ___ like coffee?$s$,
    $json$["do", "does", "is", "are"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$Does he like coffee? he takes does.$s$, 2),
  (md5('sw:problem:english-do-support#3')::uuid, md5('sw:lesson:english-do-support')::uuid, 'multiple_choice',
    $s$I ___ eat that. (no)$s$,
    $json$["no", "not", "don’t", "doesn’t"]$json$::jsonb,
    jsonb_build_object('correct_index', 2), $s$I don’t eat. I / you take don’t.$s$, 3)
on conflict (id) do nothing;
