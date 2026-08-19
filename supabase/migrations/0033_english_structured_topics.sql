-- 0033: split English into four topics from zero, add letters sitting.
-- Keep it away from math in the catalog (separate topics, numbered path).

update public.topics
set
  slug = 'the-pieces',
  title = '1 · The pieces / Las piezas',
  description = 'Noun, verb, adjective — what a word is. De oído.',
  sort_order = 1
where slug = 'first-steps'
  and subject_id = md5('sw:subject:english')::uuid;

insert into public.topics (id, subject_id, slug, title, description, difficulty, sort_order)
values
  (
    md5('sw:topic:english/sound')::uuid,
    md5('sw:subject:english')::uuid,
    'sound',
    '2 · Sound / El oído',
    'Letters you know, then sounds Spanish does not have.',
    1,
    2
  ),
  (
    md5('sw:topic:english/words-you-have')::uuid,
    md5('sw:subject:english')::uuid,
    'words-you-have',
    '3 · Words you have / Palabras que ya tenés',
    'Cognates and false friends.',
    1,
    3
  ),
  (
    md5('sw:topic:english/first-sentence')::uuid,
    md5('sw:subject:english')::uuid,
    'first-sentence',
    '4 · First sentence / La primera oración',
    'I am — soy and estoy.',
    1,
    4
  )
on conflict (subject_id, slug) do nothing;

update public.lessons
set topic_id = md5('sw:topic:english/sound')::uuid, sort_order = 2
where slug = 'english-sounds-spanish-misses';

update public.lessons
set topic_id = md5('sw:topic:english/words-you-have')::uuid, sort_order = 1
where slug = 'english-cognates-you-know';

update public.lessons
set topic_id = md5('sw:topic:english/words-you-have')::uuid, sort_order = 2
where slug = 'english-false-friends';

update public.lessons
set topic_id = md5('sw:topic:english/first-sentence')::uuid, sort_order = 1
where slug = 'english-i-am';

update public.lessons set sort_order = 1 where slug = 'english-nouns-names';
update public.lessons set sort_order = 2 where slug = 'english-verbs-do';
update public.lessons set sort_order = 3 where slug = 'english-adjectives-how';

update public.lessons
set
  title = '1 · Nouns / Sustantivos — names you can say'
where slug = 'english-nouns-names';
update public.lessons
set title = '2 · Verbs / Verbos — what you do'
where slug = 'english-verbs-do';
update public.lessons
set title = '3 · Adjectives / Adjetivos — how it is'
where slug = 'english-adjectives-how';
update public.lessons
set title = '5 · Sounds Spanish does not have / Sonidos que el español no tiene'
where slug = 'english-sounds-spanish-misses';
update public.lessons
set title = '6 · Words you already know / Palabras que ya sabés'
where slug = 'english-cognates-you-know';
update public.lessons
set title = '7 · False friends / Falsos amigos'
where slug = 'english-false-friends';
update public.lessons
set title = '8 · I am / Yo soy y yo estoy'
where slug = 'english-i-am';

insert into public.lessons
  (id, topic_id, slug, title, summary, difficulty, content, est_minutes, sort_order, is_published)
values
  (
    md5('sw:lesson:english-letters-you-know')::uuid,
    md5('sw:topic:english/sound')::uuid,
    'english-letters-you-know',
    '4 · Letters you know / Letras que ya sabés',
    'Most letters you already know. H, J, and I sometimes lie.',
    1,
    $json${
      "hook": "Most letters you already know. A few lie.\nCasi todas las letras ya las sabés. Unas cuantas mienten.",
      "concept": "Same shape, sometimes a different sound. H is said in English. J is not jota. I is not always ee.\nMisma forma, a veces otro sonido.",
      "teach": [{
        "title": "Say the ones that change / Decí las que cambian",
        "body": "A, E, O, M, S — you already have these. Say them. Now the liars: H in Honduras is silent (hola). In English hat, the H is a breath. J in Spanish is jota (jugo). In English jam, it is “j”. I in Spanish is ee. In English it can be the short i from ship.\n\nDecí: H-hat. No es muda. Decí: J-jam. No es jota. Decí: I-ship. Corta. These are letters, not nouns. Sound first.",
        "example": { "problem": "hola vs hat", "result": "H silent / H muda · H said / H se oye" },
        "takeaway": "Same letter, sometimes a new sound. Say it.\nMisma letra, a veces sonido nuevo. Decila."
      }],
      "workedExamples": [{
        "problem": "Does English say the H in hat? / ¿En hat se oye la H?",
        "solution": "Yes. A breath. / Sí. Un aire.",
        "explanation": "hola hides the H. hat does not.\nen hola la H no se oye. en hat sí."
      }],
      "tryIt": [{
        "prompt": "On paper: write H, J, I. Say hat, jam, ship.\nEn el papel: escribí H, J, I. Decí hat, jam, ship.",
        "solution": "H = breath. J = “j”. I in ship = short i.",
        "explanation": "Not hola, not jota, not the Spanish i.\nNo es hola, no es jota, no es la i del español."
      }],
      "practice": [],
      "pitfalls": [
        "Silent H like hola. / Dejar la H muda como en hola.",
        "Reading J as jota. / Leer J como jota."
      ],
      "reflectPrompt": "Say hat, jam, ship. Which one felt weird?\nDecí hat, jam, ship. ¿Cuál se te hizo raro?"
    }$json$::jsonb,
    10,
    1,
    true
  )
on conflict (topic_id, slug) do nothing;

insert into public.problems
  (id, lesson_id, kind, prompt, choices, answer, explanation, sort_order)
values
  (md5('sw:problem:english-letters-you-know#1')::uuid, md5('sw:lesson:english-letters-you-know')::uuid, 'multiple_choice',
    $s$The H in hat is / La H en hat$s$,
    $json$["silent like hola / muda como hola", "a breath you say / un aire que se oye", "like jota", "like F"]$json$::jsonb,
    jsonb_build_object('correct_index', 1),
    $s$English says H. Spanish hola does not.$s$, 1),
  (md5('sw:problem:english-letters-you-know#2')::uuid, md5('sw:lesson:english-letters-you-know')::uuid, 'multiple_choice',
    $s$English J in jam is / La J de jam es$s$,
    $json$["jota like jugo", "the “j” sound / el sonido j inglés", "silent / muda", "like H"]$json$::jsonb,
    jsonb_build_object('correct_index', 1),
    $s$Not jota. Jam starts with English j.$s$, 2),
  (md5('sw:problem:english-letters-you-know#3')::uuid, md5('sw:lesson:english-letters-you-know')::uuid, 'multiple_choice',
    $s$The I in ship is / La I de ship es$s$,
    $json$["the Spanish ee / la i del español", "the short i / la i corta", "silent / muda", "like ay in day"]$json$::jsonb,
    jsonb_build_object('correct_index', 1),
    $s$Short i. Not the Spanish i.$s$, 3)
on conflict (id) do nothing;

update public.subjects
set description = 'From zero. By ear. English and español de Honduras. Not math.'
where slug = 'english';
