-- 0034: topic 5 — you are, a/the, adjective order, this/that.
-- Contrastive A0 for Spanish speakers (Honduras). Samples win on these slugs.

insert into public.topics (id, subject_id, slug, title, description, difficulty, sort_order)
values (
  md5('sw:topic:english/build-the-sentence')::uuid,
  md5('sw:subject:english')::uuid,
  'build-the-sentence',
  '5 · Build the sentence / Armá la oración',
  'You are, a/the, how-then-name, this/that.',
  1,
  5
)
on conflict (subject_id, slug) do nothing;

insert into public.lessons
  (id, topic_id, slug, title, summary, difficulty, content, est_minutes, sort_order, is_published)
values
  (
    md5('sw:lesson:english-you-are')::uuid,
    md5('sw:topic:english/build-the-sentence')::uuid,
    'english-you-are',
    '9 · You are / Vos sos',
    'I and you stay. You are, not you is.',
    1,
    $json${
      "hook": "I am. You are. The person stays in the sentence.\nI am. You are. La persona no se cae.",
      "concept": "I / you are pronouns — little nouns for who. English needs them. Spanish often drops yo / vos.\nI y you son pronouns. En inglés van siempre.",
      "teach": [{
        "title": "Keep the who / Dejá el quién",
        "body": "I am tired. You are tired. I and you are pronouns — words for the person. In Honduras you can say “estoy cansado” and skip yo. In English you cannot skip I. You cannot skip you. Vos sos = you are. Not you is.\n\nDecí: I am ready. Decí: you are ready. I = yo. you = vos / usted.",
        "example": { "problem": "Vos sos maestro", "result": "You are a teacher" },
        "takeaway": "I and you stay. You are, not you is.\nI y you se quedan. You are, no you is."
      }],
      "workedExamples": [{
        "problem": "Say “Estás listo” to a friend.\nDecí “Estás listo” a un compa.",
        "solution": "You are ready.",
        "explanation": "You = vos. are = the verb. ready = adjective."
      }],
      "tryIt": [{
        "prompt": "On paper: Yo estoy cansado. Vos sos estudiante. → two English sentences.",
        "solution": "I am tired. You are a student.",
        "explanation": "I stays. You stays. student is a noun, so a."
      }],
      "practice": [],
      "pitfalls": ["Am tired — dropped I.", "You is / You sos. Es you are."],
      "reflectPrompt": "Say one I am and one you are about you and a friend."
    }$json$::jsonb,
    10, 1, true
  ),
  (
    md5('sw:lesson:english-a-an-the')::uuid,
    md5('sw:topic:english/build-the-sentence')::uuid,
    'english-a-an-the',
    '10 · A / the — one vs the one / uno vs el que ya sabés',
    'a = one. the = the one we both know. an before a vowel sound.',
    1,
    $json${
      "hook": "A teacher is one of many. The teacher is the one we both know.\nA teacher es uno de tantos. The teacher es el que ya conocemos.",
      "concept": "a / an = one, not special yet. the = that one. an before a vowel sound.\na / an = uno. the = ese.",
      "teach": [{
        "title": "One vs the one / Uno vs ese",
        "body": "a and the are articles — tiny words in front of a noun. a car = one car. the car = the car we both mean. an is a before a vowel sound: an apple, an hour.\n\nEn Honduras decís el carro, la baleada casi siempre. En inglés no siempre va the. I like coffee — no the. Decí: a teacher. Decí: the teacher.",
        "example": { "problem": "a baleada / the baleada", "result": "one / the one we mean" },
        "takeaway": "a = one. the = the one we know. an before a vowel sound."
      }],
      "workedExamples": [{
        "problem": "I am ___ teacher. a or the?",
        "solution": "a teacher",
        "explanation": "One job, first time. a + noun."
      }],
      "tryIt": [{
        "prompt": "On paper: a or the — (1) I want ___ baleada. (2) ___ sun is hot.",
        "solution": "a baleada; the sun",
        "explanation": "One baleada. The sun — only one we both know."
      }],
      "practice": [],
      "pitfalls": ["The coffee when you mean coffee in general.", "A apple. Use an."],
      "reflectPrompt": "Point at one thing: a ___. The one you both know: the ___."
    }$json$::jsonb,
    10, 2, true
  ),
  (
    md5('sw:lesson:english-adjective-before')::uuid,
    md5('sw:topic:english/build-the-sentence')::uuid,
    'english-adjective-before',
    '11 · Hot coffee / Café caliente',
    'English: how + name. Spanish: name + how.',
    1,
    $json${
      "hook": "In English the how comes first. Hot coffee. Not coffee hot.\nEn inglés el cómo va primero. Hot coffee. No coffee hot.",
      "concept": "Adjective + noun. How + name. hot coffee. big car.\nAl revés que café caliente.",
      "teach": [{
        "title": "How, then name / Cómo, luego nombre",
        "body": "In Honduras: café caliente — name then how. In English: hot coffee — how then name. Decí: hot coffee. Decí: café caliente. Feel the flip. Same two pieces. New seat.",
        "example": { "problem": "café caliente / carro grande", "result": "hot coffee / big car" },
        "takeaway": "English: how + name. Spanish: name + how."
      }],
      "workedExamples": [{
        "problem": "Say “baleada caliente” in English.",
        "solution": "hot baleada",
        "explanation": "hot = adjective first. baleada = noun second."
      }],
      "tryIt": [{
        "prompt": "On paper: café caliente, cipote cansado, carro grande → English.",
        "solution": "hot coffee, tired kid, big car",
        "explanation": "How first. Name second."
      }],
      "practice": [],
      "pitfalls": ["Coffee hot — Spanish order.", "I am a tired is still wrong."],
      "reflectPrompt": "Name one thing with how + name. Say it."
    }$json$::jsonb,
    10, 3, true
  ),
  (
    md5('sw:lesson:english-this-that')::uuid,
    md5('sw:topic:english/build-the-sentence')::uuid,
    'english-this-that',
    '12 · This / that — here vs there / aquí vs allá',
    'this = close. that = over there. Then the noun.',
    1,
    $json${
      "hook": "This is close. That is over there. Point.\nThis es aquí. That es allá. Señalá.",
      "concept": "this / that are pointing words in front of a noun. this baleada. that car.\nthis = cerca. that = lejos.",
      "teach": [{
        "title": "Point and say / Señalá y decí",
        "body": "this = in your hand, here. that = over there. this coffee. that pulpería. English does not change for gender. One this. One that. Decí: this. Tocá la mesa. Decí: that. Señalá la puerta.",
        "example": { "problem": "esta baleada / ese carro", "result": "this baleada / that car" },
        "takeaway": "this = here. that = there. Then the noun."
      }],
      "workedExamples": [{
        "problem": "The baleada in your hand. this or that?",
        "solution": "this baleada",
        "explanation": "Close = this."
      }],
      "tryIt": [{
        "prompt": "On paper: (1) the car across the street (2) the coffee you are holding.",
        "solution": "that car; this coffee",
        "explanation": "Far = that. In your hand = this."
      }],
      "practice": [],
      "pitfalls": ["This/that do not change for gender.", "baleada this — this goes in front."],
      "reflectPrompt": "Point here: this ___. Point there: that ___."
    }$json$::jsonb,
    10, 4, true
  )
on conflict (topic_id, slug) do nothing;

insert into public.problems
  (id, lesson_id, kind, prompt, choices, answer, explanation, sort_order)
values
  (md5('sw:problem:english-you-are#1')::uuid, md5('sw:lesson:english-you-are')::uuid, 'multiple_choice',
    $s$“Vos sos maestro” in English is$s$,
    $json$["You is a teacher", "You are a teacher", "Are teacher", "You teacher"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$You are a teacher. You stays. are, not is.$s$, 1),
  (md5('sw:problem:english-you-are#2')::uuid, md5('sw:lesson:english-you-are')::uuid, 'multiple_choice',
    $s$Which sentence is missing the pronoun?$s$,
    $json$["I am tired", "You are ready", "Am a student", "You are a teacher"]$json$::jsonb,
    jsonb_build_object('correct_index', 2), $s$Am a student dropped I.$s$, 2),
  (md5('sw:problem:english-you-are#3')::uuid, md5('sw:lesson:english-you-are')::uuid, 'multiple_choice',
    $s$I and you are$s$,
    $json$["verbs / verbos", "adjectives / adjetivos", "pronouns — little words for who", "sounds only"]$json$::jsonb,
    jsonb_build_object('correct_index', 2), $s$Pronouns stand in for the person.$s$, 3),
  (md5('sw:problem:english-a-an-the#1')::uuid, md5('sw:lesson:english-a-an-the')::uuid, 'multiple_choice',
    $s$I am ___ student.$s$,
    $json$["the", "a", "an", "— (nothing)"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$a student — one job, first mention.$s$, 1),
  (md5('sw:problem:english-a-an-the#2')::uuid, md5('sw:lesson:english-a-an-the')::uuid, 'multiple_choice',
    $s$___ sun is hot.$s$,
    $json$["A", "An", "The", "— (nothing)"]$json$::jsonb,
    jsonb_build_object('correct_index', 2), $s$the sun — the one we both know.$s$, 2),
  (md5('sw:problem:english-a-an-the#3')::uuid, md5('sw:lesson:english-a-an-the')::uuid, 'multiple_choice',
    $s$___ apple.$s$,
    $json$["A", "An", "The always", "— (nothing)"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$an before a vowel sound.$s$, 3),
  (md5('sw:problem:english-adjective-before#1')::uuid, md5('sw:lesson:english-adjective-before')::uuid, 'multiple_choice',
    $s$café caliente in English is$s$,
    $json$["coffee hot", "hot coffee", "hot the coffee", "coffee is hot only"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$how + name: hot coffee.$s$, 1),
  (md5('sw:problem:english-adjective-before#2')::uuid, md5('sw:lesson:english-adjective-before')::uuid, 'multiple_choice',
    $s$Which order is English?$s$,
    $json$["noun + adjective", "adjective + noun", "verb + verb", "the + the"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$Adjective first. Noun second.$s$, 2),
  (md5('sw:problem:english-adjective-before#3')::uuid, md5('sw:lesson:english-adjective-before')::uuid, 'multiple_choice',
    $s$carro grande is$s$,
    $json$["car big", "big car", "the big", "car is big only"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$big car. how + name.$s$, 3),
  (md5('sw:problem:english-this-that#1')::uuid, md5('sw:lesson:english-this-that')::uuid, 'multiple_choice',
    $s$The car far away is$s$,
    $json$["this car", "that car", "a car only", "the car this"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$Far = that car.$s$, 1),
  (md5('sw:problem:english-this-that#2')::uuid, md5('sw:lesson:english-this-that')::uuid, 'multiple_choice',
    $s$The coffee in your hand is$s$,
    $json$["that coffee", "this coffee", "coffee this", "the that coffee"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$Close = this coffee.$s$, 2),
  (md5('sw:problem:english-this-that#3')::uuid, md5('sw:lesson:english-this-that')::uuid, 'multiple_choice',
    $s$this and that go$s$,
    $json$["after the noun", "before the noun", "instead of the verb", "only in Spanish"]$json$::jsonb,
    jsonb_build_object('correct_index', 1), $s$Like a and the: in front of the noun.$s$, 3)
on conflict (id) do nothing;
