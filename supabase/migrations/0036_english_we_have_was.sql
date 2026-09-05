-- 0036: we/they are, have/has, was/were.
-- A0 contrastive for Honduran Spanish. Samples win on these slugs.

insert into public.topics (id, subject_id, slug, title, description, difficulty, sort_order)
values
  (
    md5('sw:topic:english/we-and-they')::uuid,
    md5('sw:subject:english')::uuid,
    'we-and-they',
    '9 · We and they / Nosotros y ellos',
    'We are. They are. One they for ellos and ellas.',
    1,
    9
  ),
  (
    md5('sw:topic:english/have-and-has')::uuid,
    md5('sw:subject:english')::uuid,
    'have-and-has',
    '10 · Have / Tener',
    'have / has = hold. Age is I am, not I have.',
    1,
    10
  ),
  (
    md5('sw:topic:english/yesterday')::uuid,
    md5('sw:subject:english')::uuid,
    'yesterday',
    '11 · Yesterday / Ayer',
    'I he she was. you we they were.',
    1,
    11
  )
on conflict (subject_id, slug) do nothing;

insert into public.lessons
  (id, topic_id, slug, title, summary, difficulty, content, est_minutes, sort_order, is_published)
values
  (
    md5('sw:lesson:english-we-they-are')::uuid,
    md5('sw:topic:english/we-and-they')::uuid,
    'english-we-they-are',
    '16 · We are, they are / Nosotros somos',
    'we / they + are. One they for ellos and ellas.',
    1,
    $json${
      "hook": "I am. You are. He is. We are. They are.\nI am. You are. He is. We are. They are.",
      "concept": "we = nosotros. they = ellos / ellas. Both take are, like you.\nwe = nosotros. they = ellos / ellas. Los dos llevan are.",
      "teach": [{
        "title": "More than one / Más de uno",
        "body": "we = you and I. they = those people. We are tired. They are ready. Same are as you are. Not we is. Nosotros somos estudiantes → We are students. One they for ellos and ellas.\n\nDecí: we are ready. Decí: they are teachers. The who stays.",
        "example": { "problem": "Nosotros somos estudiantes / Ellos están listos", "result": "We are students / They are ready" },
        "takeaway": "we / they + are. One they for ellos and ellas."
      }],
      "workedExamples": [{
        "problem": "Say “Nosotros estamos cansados” in English.",
        "solution": "We are tired.",
        "explanation": "We stays. are, not is. tired is an adjective."
      }],
      "tryIt": [{
        "prompt": "On paper: Nosotros somos maestros. Ellas están listas. → two English sentences.",
        "solution": "We are teachers. They are ready.",
        "explanation": "teachers = plural, no a. they = ellas too."
      }],
      "practice": [],
      "pitfalls": ["We is / They is.", "We are a teachers — a is for one."],
      "reflectPrompt": "One we are about you and a friend. One they are about two people."
    }$json$::jsonb,
    10, 1, true
  ),
  (
    md5('sw:lesson:english-have-has')::uuid,
    md5('sw:topic:english/have-and-has')::uuid,
    'english-have-has',
    '17 · Have / Has — what you hold',
    'I you we they have. he she has. Age is I am 20.',
    1,
    $json${
      "hook": "Have is hold. I have a car. He has a baleada.\nHave es tener. I have a car. He has a baleada.",
      "concept": "I you we they have. he she has. Age is not have — I am 20.\nI you we they have. he she has. La edad no es have.",
      "teach": [{
        "title": "Hold it / Tenelo",
        "body": "have / has = you hold it. I have a carro. He has a baleada. I you we they → have. he she → has. Tengo 20 años is not I have 20 years. English: I am 20.\n\nDecí: I have a car. Decí: she has a baleada. Decí: I am 20.",
        "example": { "problem": "Tengo un carro / Él tiene una baleada / Tengo 20 años", "result": "I have a car / He has a baleada / I am 20" },
        "takeaway": "have / has = hold. Age uses am / is / are."
      }],
      "workedExamples": [{
        "problem": "Say “Ella tiene un carro.” Then say your age, not with have.",
        "solution": "She has a car. I am ___ .",
        "explanation": "she → has. Age → I am, not I have."
      }],
      "tryIt": [{
        "prompt": "On paper: (1) Yo tengo cinco lempiras. (2) Él tiene una baleada. (3) Tengo 18 años.",
        "solution": "I have five lempiras. He has a baleada. I am 18.",
        "explanation": "I → have. he → has. Age is I am."
      }],
      "practice": [],
      "pitfalls": ["He have / I has.", "I have 20 years. Age is I am 20."],
      "reflectPrompt": "Say one thing you have and your age with I am."
    }$json$::jsonb,
    10, 1, true
  ),
  (
    md5('sw:lesson:english-was-were')::uuid,
    md5('sw:topic:english/yesterday')::uuid,
    'english-was-were',
    '18 · Was / Were — yesterday / ayer',
    'I he she was. you we they were. era and estaba both land here.',
    1,
    $json${
      "hook": "am / is → was. are → were. Yesterday.\nam / is → was. are → were. Ayer.",
      "concept": "I he she was. you we they were. era and estaba both become was / were.\nI he she was. you we they were. era y estaba las dos van a was / were.",
      "teach": [{
        "title": "Yesterday / Ayer",
        "body": "Today: I am tired. Yesterday: I was tired. I he she → was. you we they → were. Ayer estaba cansado → I was tired. era and estaba both land here.\n\nDecí: I was tired. Decí: you were ready. Not I were. Not they was.",
        "example": { "problem": "Ayer yo estaba cansado / Ayer ustedes estaban listos", "result": "I was tired / You were ready" },
        "takeaway": "I he she → was. you we they → were. Ayer."
      }],
      "workedExamples": [{
        "problem": "Say “Ayer ella era maestra.”",
        "solution": "She was a teacher.",
        "explanation": "she → was. teacher is a noun, so a."
      }],
      "tryIt": [{
        "prompt": "On paper: Ayer yo estaba listo. Ayer nosotros éramos estudiantes.",
        "solution": "I was ready. We were students.",
        "explanation": "I → was. we → were."
      }],
      "practice": [],
      "pitfalls": ["I were / They was.", "I was yesterday tired — yesterday first or last."],
      "reflectPrompt": "One I was from yesterday. One they were about two people."
    }$json$::jsonb,
    10, 1, true
  )
on conflict (topic_id, slug) do nothing;

insert into public.problems
  (id, lesson_id, kind, prompt, choices, answer, explanation, sort_order)
values
  (md5('sw:problem:english-we-they-are#1')::uuid, md5('sw:lesson:english-we-they-are')::uuid, 'multiple_choice',
    $s$“Nosotros somos estudiantes” in English is$s$,
    $json$["We is students", "We are students", "We are a students", "Are students"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$We are students. We stays. are, not is.$s$, 1),
  (md5('sw:problem:english-we-they-are#2')::uuid, md5('sw:lesson:english-we-they-are')::uuid, 'multiple_choice',
    $s$“Ellas están listas” in English is$s$,
    $json$["They is ready", "She are ready", "They are ready", "Are ready"]$json$::jsonb,
    jsonb_build_object('correct_index', 2), $s$they = ellos or ellas. They are ready.$s$, 2),
  (md5('sw:problem:english-we-they-are#3')::uuid, md5('sw:lesson:english-we-they-are')::uuid, 'multiple_choice',
    $s$we and they take$s$,
    $json$["am", "is", "are", "does"]$json$::jsonb,
    jsonb_build_object('correct_index', 2), $s$you / we / they take are.$s$, 3),
  (md5('sw:problem:english-have-has#1')::uuid, md5('sw:lesson:english-have-has')::uuid, 'multiple_choice',
    $s$“Él tiene una baleada” in English is$s$,
    $json$["He have a baleada", "He has a baleada", "He is a baleada", "He have baleada"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$He has a baleada. he / she take has.$s$, 1),
  (md5('sw:problem:english-have-has#2')::uuid, md5('sw:lesson:english-have-has')::uuid, 'multiple_choice',
    $s$“Tengo 20 años” in English is$s$,
    $json$["I have 20 years", "I have 20", "I am 20", "I has 20 years"]$json$::jsonb,
    jsonb_build_object('correct_index', 2), $s$Age is I am 20. Not I have 20 years.$s$, 2),
  (md5('sw:problem:english-have-has#3')::uuid, md5('sw:lesson:english-have-has')::uuid, 'multiple_choice',
    $s$I you we they take$s$,
    $json$["has", "have", "is", "does"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$have with I you we they. has with he she.$s$, 3),
  (md5('sw:problem:english-was-were#1')::uuid, md5('sw:lesson:english-was-were')::uuid, 'multiple_choice',
    $s$“Ayer yo estaba cansado” in English is$s$,
    $json$["I were tired", "I was tired", "I am tired yesterday", "I was a tired"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$I was tired. I takes was.$s$, 1),
  (md5('sw:problem:english-was-were#2')::uuid, md5('sw:lesson:english-was-were')::uuid, 'multiple_choice',
    $s$“Ayer ustedes estaban listos” in English is$s$,
    $json$["You was ready", "You were ready", "You are ready", "They was ready"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$you → were.$s$, 2),
  (md5('sw:problem:english-was-were#3')::uuid, md5('sw:lesson:english-was-were')::uuid, 'multiple_choice',
    $s$he and she in the past take$s$,
    $json$["were", "are", "was", "have"]$json$::jsonb,
    jsonb_build_object('correct_index', 2), $s$I he she → was. you we they → were.$s$, 3)
on conflict (id) do nothing;
