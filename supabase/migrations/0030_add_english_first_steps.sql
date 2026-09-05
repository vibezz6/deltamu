-- 0030_add_english_first_steps.sql
-- English A0 for Spanish speakers. Same Claude content shape as math.
-- Desk plays teach[0] + worked[0] + tryIt[0] + problems[0].
-- Deterministic md5 ids. on conflict do nothing.

insert into public.subjects (id, slug, title, description, icon, sort_order, is_active)
values (
  md5('sw:subject:english')::uuid,
  'english',
  'English',
  'English from zero for Spanish speakers — one idea, on paper.',
  'type',
  0,
  true
)
on conflict (slug) do nothing;

insert into public.topics (id, subject_id, slug, title, description, difficulty, sort_order)
values (
  md5('sw:topic:english/first-steps')::uuid,
  md5('sw:subject:english')::uuid,
  'first-steps',
  'First steps',
  'Sounds Spanish does not have, cognates, false friends, and I am.',
  1,
  1
)
on conflict (subject_id, slug) do nothing;

insert into public.lessons
  (id, topic_id, slug, title, summary, difficulty, content, est_minutes, sort_order, is_published)
values
  (
    md5('sw:lesson:english-sounds-spanish-misses')::uuid,
    md5('sw:topic:english/first-steps')::uuid,
    'english-sounds-spanish-misses',
    'Sounds Spanish does not have',
    'ship vs sheep, th, and the quiet vowel in about.',
    1,
    $json${
      "hook": "English has a few sounds Spanish does not. Hear them. Say them. That is the whole sitting.",
      "concept": "Three contrasts: ship vs sheep (short i vs ee), think (the th sound), and the quiet vowel in a-bout (schwa).",
      "teach": [
        {
          "title": "Three new sounds",
          "body": "ship has a short i. sheep has a long ee. think starts with the tongue between the teeth (th). about starts with a quiet uh — the schwa. Say each pair out loud.",
          "example": { "problem": "ship / sheep", "result": "short i / long ee" },
          "takeaway": "En español no hay esta i corta ni la th. Dilo en voz alta."
        }
      ],
      "workedExamples": [
        {
          "problem": "Which word has the long ee: ship, cheap, or bit?",
          "solution": "cheap",
          "explanation": "cheap = cheep. ship and bit use the short i. En español, cheap suena más como “chiip”."
        }
      ],
      "tryIt": [
        {
          "prompt": "On paper, write ship and sheep. Underline the vowel. Say both.",
          "solution": "ship = short i; sheep = ee",
          "explanation": "If they sound the same, you used Spanish i both times. Make ship shorter."
        }
      ],
      "practice": [],
      "pitfalls": [
        "Using the same Spanish i for ship and sheep.",
        "Saying t or s instead of th in think."
      ],
      "reflectPrompt": "Which pair is hardest for you: ship/sheep or think/sink?"
    }$json$::jsonb,
    10,
    1,
    true
  ),
  (
    md5('sw:lesson:english-cognates-you-know')::uuid,
    md5('sw:topic:english/first-steps')::uuid,
    'english-cognates-you-know',
    'Words you already know',
    'familia, hospital, important — cousins you can use today.',
    1,
    $json${
      "hook": "You already know hundreds of English words. They look like Spanish.",
      "concept": "Cognates are cousins: familia → family, hospital → hospital, importante → important. Use them. Do not invent extra letters.",
      "teach": [
        {
          "title": "Cousins, not copies",
          "body": "family, hospital, animal, color, important. Drop the Spanish ending. Keep the root.",
          "example": { "problem": "familia", "result": "family" },
          "takeaway": "La raíz es la misma. Cambia la cola: -ia → -y, -nte → -nt."
        }
      ],
      "workedExamples": [
        {
          "problem": "Write the English cousin of importante.",
          "solution": "important",
          "explanation": "Drop -e. Not importante and not importate."
        }
      ],
      "tryIt": [
        {
          "prompt": "On paper: familia, hospital, animal → English.",
          "solution": "family, hospital, animal",
          "explanation": "hospital and animal stay. familia becomes family."
        }
      ],
      "practice": [],
      "pitfalls": [
        "Keeping the Spanish ending (familia, importante).",
        "Guessing a false friend — that is the next sitting."
      ],
      "reflectPrompt": "Name three more Spanish words that look like English."
    }$json$::jsonb,
    10,
    2,
    true
  ),
  (
    md5('sw:lesson:english-false-friends')::uuid,
    md5('sw:topic:english/first-steps')::uuid,
    'english-false-friends',
    'False friends',
    'embarrassed, actually, library — they do not mean what they look like.',
    1,
    $json${
      "hook": "Some cousins lie. The letters look Spanish. The meaning does not.",
      "concept": "embarrassed ≠ embarazada. actually ≠ actualmente. library ≠ librería. Learn the trap, then the real English word.",
      "teach": [
        {
          "title": "Three traps",
          "body": "embarrassed = you feel shy or foolish, not pregnant (embarazada). actually = in fact, not currently (actualmente). library = a place with books to borrow, not a bookshop (librería).",
          "example": { "problem": "I am embarrassed", "result": "I feel shy — not pregnant" },
          "takeaway": "Si se ve igual y el sentido es raro, para. Es un false friend."
        }
      ],
      "workedExamples": [
        {
          "problem": "She is embarrassed. What happened?",
          "solution": "She feels shy or foolish.",
          "explanation": "Not pregnant. Pregnant is embarazada. En inglés: pregnant."
        }
      ],
      "tryIt": [
        {
          "prompt": "On paper: write the English for embarazada, actualmente, librería.",
          "solution": "pregnant; currently / right now; bookshop / bookstore",
          "explanation": "embarrassed / actually / library are the traps, not the translations."
        }
      ],
      "practice": [],
      "pitfalls": [
        "Translating letter by letter.",
        "Using library for a shop that sells books."
      ],
      "reflectPrompt": "Which false friend have you used in real life?"
    }$json$::jsonb,
    10,
    3,
    true
  ),
  (
    md5('sw:lesson:english-i-am')::uuid,
    md5('sw:topic:english/first-steps')::uuid,
    'english-i-am',
    'I am',
    'Soy and estoy are both I am. Use a before a job.',
    1,
    $json${
      "hook": "Spanish splits soy and estoy. English does not. Both are I am.",
      "concept": "I am a teacher (soy). I am tired (estoy). Same verb. Use a before a job or type: I am a teacher, not I am teacher.",
      "teach": [
        {
          "title": "One verb for both",
          "body": "I am + noun (a teacher, a student). I am + adjective (tired, happy, ready). English does not switch verbs the way ser/estar do.",
          "example": { "problem": "Soy profesora / Estoy cansada", "result": "I am a teacher / I am tired" },
          "takeaway": "I am sirve para soy y para estoy. No olvides a delante de la profesión."
        }
      ],
      "workedExamples": [
        {
          "problem": "Say “Soy estudiante” in English.",
          "solution": "I am a student.",
          "explanation": "Need a before student. Not I am student. Not I am studenting."
        }
      ],
      "tryIt": [
        {
          "prompt": "On paper: Soy profesor. Estoy listo. → two English sentences.",
          "solution": "I am a teacher. I am ready.",
          "explanation": "a teacher (job). ready (how you feel). Both I am."
        }
      ],
      "practice": [],
      "pitfalls": [
        "I am teacher — missing a.",
        "Using I am being for a simple state."
      ],
      "reflectPrompt": "Write one soy sentence and one estoy sentence with I am."
    }$json$::jsonb,
    10,
    4,
    true
  )
on conflict (topic_id, slug) do nothing;

insert into public.problems
  (id, lesson_id, kind, prompt, choices, answer, explanation, sort_order)
values
  (md5('sw:problem:english-sounds-spanish-misses#1')::uuid, md5('sw:lesson:english-sounds-spanish-misses')::uuid, 'multiple_choice', $s$Which word has the long ee sound?$s$, $json$["ship", "bit", "sheep", "sit"]$json$::jsonb, jsonb_build_object('correct_index', 2), $s$sheep = ee. ship / bit / sit are short i. En español: sheep suena más largo.$s$, 1),
  (md5('sw:problem:english-sounds-spanish-misses#2')::uuid, md5('sw:lesson:english-sounds-spanish-misses')::uuid, 'multiple_choice', $s$think starts with which sound?$s$, $json$["t as in tin", "s as in sink", "th — tongue between the teeth", "f as in fin"]$json$::jsonb, jsonb_build_object('correct_index', 2), $s$th is not t or s. Tongue between the teeth.$s$, 2),
  (md5('sw:problem:english-sounds-spanish-misses#3')::uuid, md5('sw:lesson:english-sounds-spanish-misses')::uuid, 'multiple_choice', $s$The first sound in about is$s$, $json$["ah as in father", "ay as in day", "a quiet uh (schwa)", "o as in go"]$json$::jsonb, jsonb_build_object('correct_index', 2), $s$Unstressed a in about is schwa — a quiet uh.$s$, 3),
  (md5('sw:problem:english-cognates-you-know#1')::uuid, md5('sw:lesson:english-cognates-you-know')::uuid, 'multiple_choice', $s$Which English word matches familia?$s$, $json$["familiar", "famous", "family", "farmer"]$json$::jsonb, jsonb_build_object('correct_index', 2), $s$familia → family. familiar is a different word.$s$, 1),
  (md5('sw:problem:english-cognates-you-know#2')::uuid, md5('sw:lesson:english-cognates-you-know')::uuid, 'multiple_choice', $s$importante in English is$s$, $json$["importante", "importate", "important", "imported"]$json$::jsonb, jsonb_build_object('correct_index', 2), $s$Drop the last e: important.$s$, 2),
  (md5('sw:problem:english-cognates-you-know#3')::uuid, md5('sw:lesson:english-cognates-you-know')::uuid, 'multiple_choice', $s$hospital in English is$s$, $json$["hostel", "hospital", "hospice", "hostal"]$json$::jsonb, jsonb_build_object('correct_index', 1), $s$Same word. Same meaning.$s$, 3),
  (md5('sw:problem:english-false-friends#1')::uuid, md5('sw:lesson:english-false-friends')::uuid, 'multiple_choice', $s$“I am embarrassed” means$s$, $json$["I am pregnant", "I feel shy or foolish", "I am busy", "I am late"]$json$::jsonb, jsonb_build_object('correct_index', 1), $s$embarrassed = shy/foolish. Pregnant = embarazada.$s$, 1),
  (md5('sw:problem:english-false-friends#2')::uuid, md5('sw:lesson:english-false-friends')::uuid, 'multiple_choice', $s$actually means$s$, $json$["currently", "in fact", "actuallymente", "right now"]$json$::jsonb, jsonb_build_object('correct_index', 1), $s$actually = in fact. currently = ahora / actualmente.$s$, 2),
  (md5('sw:problem:english-false-friends#3')::uuid, md5('sw:lesson:english-false-friends')::uuid, 'multiple_choice', $s$A library is$s$, $json$["a shop that sells books", "a place to borrow books", "a school desk", "a notebook"]$json$::jsonb, jsonb_build_object('correct_index', 1), $s$library = borrow. bookshop / bookstore = buy (librería).$s$, 3),
  (md5('sw:problem:english-i-am#1')::uuid, md5('sw:lesson:english-i-am')::uuid, 'multiple_choice', $s$“Soy profesora” in English is$s$, $json$["I am teacher", "I am a teacher", "I am teaching", "I am the teach"]$json$::jsonb, jsonb_build_object('correct_index', 1), $s$I am a teacher. The a is required. En español: soy profesora.$s$, 1),
  (md5('sw:problem:english-i-am#2')::uuid, md5('sw:lesson:english-i-am')::uuid, 'multiple_choice', $s$“Estoy cansado” in English is$s$, $json$["I am a tired", "I have tired", "I am tired", "I stay tired"]$json$::jsonb, jsonb_build_object('correct_index', 2), $s$I am tired. No a before an adjective.$s$, 2),
  (md5('sw:problem:english-i-am#3')::uuid, md5('sw:lesson:english-i-am')::uuid, 'multiple_choice', $s$Which sentence is correct?$s$, $json$["I am student", "I am a student", "I am the student always", "I soy a student"]$json$::jsonb, jsonb_build_object('correct_index', 1), $s$I am a student. Job/type needs a.$s$, 3)
on conflict (id) do nothing;
