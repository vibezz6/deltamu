-- 0032: nouns / verbs / adjectives first, street + sound, Honduran Spanish.
-- Then the original four sittings. Samples win on these slugs.

update public.lessons set sort_order = 4
where slug = 'english-sounds-spanish-misses';
update public.lessons set sort_order = 5
where slug = 'english-cognates-you-know';
update public.lessons set sort_order = 6
where slug = 'english-false-friends';
update public.lessons set sort_order = 7
where slug = 'english-i-am';

insert into public.lessons
  (id, topic_id, slug, title, summary, difficulty, content, est_minutes, sort_order, is_published)
values
  (
    md5('sw:lesson:english-nouns-names')::uuid,
    md5('sw:topic:english/first-steps')::uuid,
    'english-nouns-names',
    'Nouns / Sustantivos — names you can say',
    'A noun is a name. Un sustantivo es un nombre. Decilo. Señalalo.',
    1,
    $json${
      "hook": "A noun is a name. Person, place, thing. Say it. Point at it.\nUn noun, un sustantivo, es un nombre. Persona, lugar, cosa. Decilo. Señalalo.",
      "concept": "Noun = name. Sustantivo = nombre. car / carro. kid / cipote. shop / pulpería.\nSi lo podés nombrar o señalar, es un noun.",
      "teach": [{
        "title": "Say the name / Decí el nombre",
        "body": "NOUN. Sustantivo. Same job. It is the name of a person, a place, or a thing. Teacher. Car. Baleada. Tegucigalpa. Pulpería.\n\nDecí conmigo: noun. Now: sustantivo. Mirá alrededor. Carro — noun. Cipote — noun. Mesa — noun. Vos no sos el noun. El nombre de la cosa es el noun. If you can point at it or say the name, that’s a noun. Si lo podés señalar o nombrarlo, es un sustantivo.",
        "example": { "problem": "baleada / carro / Tegucigalpa", "result": "noun / sustantivo / noun" },
        "takeaway": "Name it out loud. That’s a noun.\nNombralo en voz alta. Eso es un sustantivo."
      }],
      "workedExamples": [{
        "problem": "Is pulpería a noun? / ¿Pulpería es un noun?",
        "solution": "Yes. / Sí.",
        "explanation": "You can point at the shop. You can say the name. Noun.\nLa podés señalar. Podés decir el nombre. Sustantivo."
      }],
      "tryIt": [{
        "prompt": "On paper, write three nouns from your block. Say each one.\nEn el papel, escribí tres nouns de tu barrio. Decí cada uno.",
        "solution": "Examples: car, shop, kid / carro, pulpería, cipote",
        "explanation": "If you named a person, place, or thing — those are nouns.\nSi nombraste persona, lugar o cosa — esos son sustantivos."
      }],
      "practice": [],
      "pitfalls": [
        "Calling eat a noun. Eat is a verb — next sitting. / Comer no es noun. Es verb.",
        "Thinking noun is only English. Same idea as sustantivo. / Es lo mismo."
      ],
      "reflectPrompt": "Walk outside. Name five things. Those are nouns.\nSalí. Nombrá cinco cosas. Esos son nouns."
    }$json$::jsonb,
    10, 1, true
  ),
  (
    md5('sw:lesson:english-verbs-do')::uuid,
    md5('sw:topic:english/first-steps')::uuid,
    'english-verbs-do',
    'Verbs / Verbos — what you do',
    'A verb is the do. Un verbo es el hacer. Eat. Go. I am.',
    1,
    $json${
      "hook": "A verb is the do. Eat. Go. Talk. I am.\nUn verb, un verbo, es el hacer. Comer. Ir. Platicar. Yo soy.",
      "concept": "Verb = do. Verbo = hacer. If you can do it, it’s a verb.\nSi lo podés hacer, es un verb.",
      "teach": [{
        "title": "Do it. Say it. / Hacelo. Decilo.",
        "body": "VERB. Verbo. Same job. The word for what happens. Eat. Go. Run. Talk. Sleep. I am. Vos sos. Yo estoy.\n\nDecí conmigo: verb. Now: verbo. Stand up — that’s a verb. Sit — verb. Eat a baleada — eat is the verb, baleada is the noun. Comer es el verbo. La baleada es el noun. I am tired: am is the verb. Soy / estoy — that’s the do. If you can do it with your body or with “I am”, that’s a verb.",
        "example": { "problem": "eat a baleada", "result": "eat = verb · baleada = noun" },
        "takeaway": "The do is the verb. The name is the noun.\nEl hacer es el verbo. El nombre es el noun."
      }],
      "workedExamples": [{
        "problem": "In “I eat”, which word is the verb?\nEn “I eat”, ¿cuál es el verb?",
        "solution": "eat",
        "explanation": "I is the person. eat is the do.\nI es la persona. eat es el hacer. Verbo."
      }],
      "tryIt": [{
        "prompt": "On paper, write three verbs you did today. Say them.\nEn el papel, escribí tres verbs que hiciste hoy. Decilos.",
        "solution": "Examples: eat, walk, talk / comer, caminar, platicar",
        "explanation": "If you did it, it’s a verb.\nSi lo hiciste, es un verbo."
      }],
      "practice": [],
      "pitfalls": [
        "Calling car a verb. Car is a noun. / Carro es noun, no verb.",
        "Forgetting I am is a verb. / I am también es verbo (ser / estar)."
      ],
      "reflectPrompt": "Say three things you do every day. Those are verbs.\nDecí tres cosas que hacés todos los días. Esos son verbs."
    }$json$::jsonb,
    10, 2, true
  ),
  (
    md5('sw:lesson:english-adjectives-how')::uuid,
    md5('sw:topic:english/first-steps')::uuid,
    'english-adjectives-how',
    'Adjectives / Adjetivos — how it is',
    'An adjective tells how. Un adjetivo dice cómo. Tired. Hot. Big.',
    1,
    $json${
      "hook": "An adjective tells how. Tired. Hot. Big. Happy.\nUn adjective, un adjetivo, dice cómo. Cansado. Caliente. Grande. Feliz.",
      "concept": "Adjective = how it is. Adjetivo = cómo es o cómo está.\nNot the name. Not the do. The flavor.",
      "teach": [{
        "title": "How, not what / Cómo, no qué",
        "body": "ADJECTIVE. Adjetivo. Same job. It tells how the noun is. Hot coffee. Tired kid. Big carro. I’m tired.\n\nDecí: adjective. Now: adjetivo. The baleada is hot — hot is the adjective, baleada is the noun. La baleada está caliente. caliente / hot = adjective. Vos estás cansado — tired is the adjective. I am is the verb. You are not “a tired”. You are tired. No es I am a tired. El adjective no lleva a.",
        "example": { "problem": "hot baleada / tired", "result": "hot, tired = adjective / adjetivo" },
        "takeaway": "Noun = name. Verb = do. Adjective = how.\nNoun = nombre. Verb = hacer. Adjective = cómo."
      }],
      "workedExamples": [{
        "problem": "In “I am tired”, which word is the adjective?\nEn “I am tired”, ¿cuál es el adjective?",
        "solution": "tired",
        "explanation": "I = who. am = verb. tired = how you are.\nI = quién. am = verbo. tired = cómo estás. Adjetivo."
      }],
      "tryIt": [{
        "prompt": "On paper: one noun + one adjective from the street. Say it.\nEn el papel: un noun + un adjective de la calle. Decilo.",
        "solution": "Examples: hot coffee, big car / café caliente, carro grande",
        "explanation": "The name is the noun. How it is is the adjective.\nEl nombre es el noun. El cómo es el adjective."
      }],
      "practice": [],
      "pitfalls": [
        "I am a tired — extra a. / Sobra la a delante del adjetivo.",
        "Calling tired a noun. Tired is how. / Tired no es cosa. Es cómo."
      ],
      "reflectPrompt": "How are you right now? That word is an adjective.\n¿Cómo estás ahorita? Esa palabra es un adjective."
    }$json$::jsonb,
    10, 3, true
  )
on conflict (topic_id, slug) do nothing;

insert into public.problems
  (id, lesson_id, kind, prompt, choices, answer, explanation, sort_order)
values
  (md5('sw:problem:english-nouns-names#1')::uuid, md5('sw:lesson:english-nouns-names')::uuid, 'multiple_choice',
    $s$A noun / un sustantivo is / es$s$,
    $json$["a name of a person, place, or thing / un nombre", "an action / una acción", "how something feels / cómo se siente", "a sound only / solo un sonido"]$json$::jsonb,
    jsonb_build_object('correct_index', 0),
    $s$Noun = name. Sustantivo = nombre.$s$, 1),
  (md5('sw:problem:english-nouns-names#2')::uuid, md5('sw:lesson:english-nouns-names')::uuid, 'multiple_choice',
    $s$Which one is a noun? / ¿Cuál es un noun?$s$,
    $json$["eat / comer", "run / correr", "baleada", "tired / cansado"]$json$::jsonb,
    jsonb_build_object('correct_index', 2),
    $s$baleada is a thing you can name.$s$, 2),
  (md5('sw:problem:english-nouns-names#3')::uuid, md5('sw:lesson:english-nouns-names')::uuid, 'multiple_choice',
    $s$car and carro are / car y carro son$s$,
    $json$["verbs / verbos", "the same noun, two languages / el mismo noun, dos idiomas", "adjectives / adjetivos", "not words / no son palabras"]$json$::jsonb,
    jsonb_build_object('correct_index', 1),
    $s$Same thing. Two names. Still a noun.$s$, 3),
  (md5('sw:problem:english-verbs-do#1')::uuid, md5('sw:lesson:english-verbs-do')::uuid, 'multiple_choice',
    $s$A verb / un verbo is / es$s$,
    $json$["a name / un nombre", "the do / el hacer", "how it looks / cómo se ve", "a place / un lugar"]$json$::jsonb,
    jsonb_build_object('correct_index', 1),
    $s$Verb = do. Verbo = hacer.$s$, 1),
  (md5('sw:problem:english-verbs-do#2')::uuid, md5('sw:lesson:english-verbs-do')::uuid, 'multiple_choice',
    $s$Which one is a verb? / ¿Cuál es un verb?$s$,
    $json$["carro / car", "pulpería", "eat / comer", "Tegucigalpa"]$json$::jsonb,
    jsonb_build_object('correct_index', 2),
    $s$eat is the do. The others are nouns.$s$, 2),
  (md5('sw:problem:english-verbs-do#3')::uuid, md5('sw:lesson:english-verbs-do')::uuid, 'multiple_choice',
    $s$In “I am a teacher”, the verb is / En “I am a teacher”, el verb es$s$,
    $json$["I", "am", "a", "teacher"]$json$::jsonb,
    jsonb_build_object('correct_index', 1),
    $s$am is the do. teacher is the noun.$s$, 3),
  (md5('sw:problem:english-adjectives-how#1')::uuid, md5('sw:lesson:english-adjectives-how')::uuid, 'multiple_choice',
    $s$An adjective / un adjetivo tells / dice$s$,
    $json$["the name / el nombre", "the do / el hacer", "how it is / cómo es o está", "the place / el lugar"]$json$::jsonb,
    jsonb_build_object('correct_index', 2),
    $s$Adjective = how. Adjetivo = cómo.$s$, 1),
  (md5('sw:problem:english-adjectives-how#2')::uuid, md5('sw:lesson:english-adjectives-how')::uuid, 'multiple_choice',
    $s$Which one is an adjective? / ¿Cuál es un adjective?$s$,
    $json$["eat", "car", "tired / cansado", "Tegucigalpa"]$json$::jsonb,
    jsonb_build_object('correct_index', 2),
    $s$tired is how you are.$s$, 2),
  (md5('sw:problem:english-adjectives-how#3')::uuid, md5('sw:lesson:english-adjectives-how')::uuid, 'multiple_choice',
    $s$In “hot baleada”, hot is / En “hot baleada”, hot es$s$,
    $json$["a noun / un noun", "a verb / un verb", "an adjective / un adjective", "a person / una persona"]$json$::jsonb,
    jsonb_build_object('correct_index', 2),
    $s$baleada = noun. hot = how = adjective.$s$, 3)
on conflict (id) do nothing;

update public.topics
set description = 'Noun, verb, adjective — then sounds, cognates, false friends, I am. English and español de Honduras, de oído.'
where slug = 'first-steps'
  and subject_id = md5('sw:subject:english')::uuid;
