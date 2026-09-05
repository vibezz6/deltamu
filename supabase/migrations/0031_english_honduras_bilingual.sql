-- 0031: teach English sittings in English + Honduran Spanish (voseo).
-- Samples win on these slugs; this keeps the live/snapshot rows in lockstep.

update public.subjects
set description = 'English from zero for speakers of Honduran Spanish — taught in English and español.'
where slug = 'english';

update public.topics
set description = 'Sonidos, cognados, falsos amigos e I am. English and español de Honduras.'
where slug = 'first-steps'
  and subject_id = md5('sw:subject:english')::uuid;

update public.lessons
set
  title = 'Sounds Spanish does not have / Sonidos que el español no tiene',
  summary = 'ship vs sheep, th, and the quiet vowel in about. English and español de Honduras.',
  content = $json${
    "hook": "English has a few sounds Spanish does not. Hear them. Say them.\nEl inglés tiene sonidos que el español de Honduras no usa. Escuchalos. Decilos.",
    "concept": "Three contrasts: ship vs sheep (short i vs ee), think (th), about (schwa).\nTres contrastes: ship / sheep (i corta / ee), think (th), about (vocal suave).",
    "teach": [{
      "title": "Three new sounds / Tres sonidos nuevos",
      "body": "ship has a short i. sheep has a long ee. think starts with the tongue between the teeth (th). about starts with a quiet uh — the schwa. Say each pair out loud.\n\nEn Honduras decimos “ship” y “sheep” casi igual, con la i del español. En inglés no: ship es corto (como un golpe), sheep es largo (chiiip). En think, la lengua va entre los dientes — no es t ni s. En about, la a no es “a” de papá: es un uh suave. Mirá el par. Decilo en voz alta.",
      "example": { "problem": "ship / sheep", "result": "short i / i corta · long ee / ee larga" },
      "takeaway": "Spanish from Honduras has no short i and no th. Say it out loud.\nEl español de Honduras no tiene esa i corta ni la th. Decilo en voz alta."
    }],
    "workedExamples": [{
      "problem": "Which word has the long ee: ship, cheap, or bit?\n¿Cuál tiene el ee largo: ship, cheap o bit?",
      "solution": "cheap",
      "explanation": "cheap = cheep (long ee). ship and bit use the short i.\ncheap suena “chiip”. ship y bit llevan la i corta. Si las tres te suenan igual, estás usando la i del español en todas."
    }],
    "tryIt": [{
      "prompt": "On paper, write ship and sheep. Underline the vowel. Say both.\nEn el papel, escribí ship y sheep. Subrayá la vocal. Decí las dos en voz alta.",
      "solution": "ship = short i / i corta; sheep = ee",
      "explanation": "If they sound the same, you used Spanish i both times. Make ship shorter.\nSi te suenan igual, usaste la i del español. Acortá ship. Alargá sheep."
    }],
    "practice": [],
    "pitfalls": [
      "Same Spanish i for ship and sheep. / La misma i del español para las dos.",
      "t or s instead of th in think. / Decir t o s en vez de th."
    ],
    "reflectPrompt": "Which pair is harder: ship/sheep or think/sink?\n¿Cuál par se te hace más difícil: ship/sheep o think/sink?"
  }$json$::jsonb
where slug = 'english-sounds-spanish-misses';

update public.lessons
set
  title = 'Words you already know / Palabras que ya sabés',
  summary = 'familia, hospital, important — cousins. English and español de Honduras.',
  content = $json${
    "hook": "You already know hundreds of English words. They look like Spanish.\nYa conocés cientos de palabras en inglés. Se parecen al español.",
    "concept": "Cognates are cousins: familia → family, hospital → hospital, importante → important.\nLos cognados son primos: familia → family, hospital → hospital, importante → important.",
    "teach": [{
      "title": "Cousins, not copies / Primos, no copias",
      "body": "family, hospital, animal, color, important. Drop the Spanish ending. Keep the root.\n\nEn Honduras ya decís familia, hospital, animal, color, importante. En inglés casi no cambia: family, hospital, animal, color, important. Quitá la cola del español. Dejá la raíz. No escribas importante ni familia.",
      "example": { "problem": "familia", "result": "family" },
      "takeaway": "Same root. Change the tail: -ia → -y, -nte → -nt.\nLa raíz es la misma. Cambiá la cola: -ia → -y, -nte → -nt."
    }],
    "workedExamples": [{
      "problem": "Write the English cousin of importante.\nEscribí el primo en inglés de importante.",
      "solution": "important",
      "explanation": "Drop the last e. Not importante and not importate.\nQuitá la e final. No es importante ni importate."
    }],
    "tryIt": [{
      "prompt": "On paper: familia, hospital, animal → English.\nEn el papel: familia, hospital, animal → inglés.",
      "solution": "family, hospital, animal",
      "explanation": "hospital and animal stay. familia becomes family.\nhospital y animal se quedan. familia pasa a family."
    }],
    "practice": [],
    "pitfalls": [
      "Keeping the Spanish ending. / Dejar la cola del español (familia, importante).",
      "Guessing a false friend. / Adivinar un falso amigo — eso es la próxima sentada."
    ],
    "reflectPrompt": "Name three more Spanish words that look like English.\nNombrá tres palabras más del español que se parezcan al inglés."
  }$json$::jsonb
where slug = 'english-cognates-you-know';

update public.lessons
set
  title = 'False friends / Falsos amigos',
  summary = 'embarrassed, actually, library — traps. English and español de Honduras.',
  content = $json${
    "hook": "Some cousins lie. The letters look Spanish. The meaning does not.\nAlgunos primos mienten. Las letras se ven en español. El sentido no.",
    "concept": "embarrassed ≠ embarazada. actually ≠ actualmente. library ≠ librería.\nembarrassed no es embarazada. actually no es actualmente. library no es librería.",
    "teach": [{
      "title": "Three traps / Tres trampas",
      "body": "embarrassed = you feel shy or foolish, not pregnant. actually = in fact, not right now. library = a place to borrow books, not a shop that sells them.\n\nEn Honduras, si alguien está embarazada, en inglés es pregnant — no embarrassed. embarrassed es pena o vergüenza (te pusiste rojo). actually es “en realidad / de hecho”, no “ahorita”. currently / right now es ahorita. library es donde prestás libros (biblioteca). librería, donde los comprás, es bookshop o bookstore.",
      "example": { "problem": "I am embarrassed", "result": "I feel shy — not pregnant / siento pena — no estoy embarazada" },
      "takeaway": "If it looks the same and the meaning is weird, stop. False friend.\nSi se ve igual y el sentido es raro, pará. Es un falso amigo."
    }],
    "workedExamples": [{
      "problem": "She is embarrassed. What happened?\nShe is embarrassed. ¿Qué pasó?",
      "solution": "She feels shy or foolish. / Siente pena o vergüenza.",
      "explanation": "Not pregnant. Pregnant is embarazada.\nNo está embarazada. Embarazada en inglés es pregnant."
    }],
    "tryIt": [{
      "prompt": "On paper, write the English for: embarazada, actualmente, librería.\nEn el papel, escribí el inglés de: embarazada, actualmente, librería.",
      "solution": "pregnant; currently / right now; bookshop / bookstore",
      "explanation": "embarrassed / actually / library are the traps, not the translations.\nembarrassed, actually y library son las trampas, no las traducciones."
    }],
    "practice": [],
    "pitfalls": [
      "Translating letter by letter. / Traducir letra por letra.",
      "Using library for a shop that sells books. / Usar library para una librería."
    ],
    "reflectPrompt": "Which false friend have you used in real life?\n¿Cuál falso amigo has usado en la vida real?"
  }$json$::jsonb
where slug = 'english-false-friends';

update public.lessons
set
  title = 'I am / Yo soy y yo estoy',
  summary = 'Soy and estoy are both I am. English and español de Honduras.',
  content = $json${
    "hook": "Spanish splits soy and estoy. English does not. Both are I am.\nEn español de Honduras separás soy y estoy. En inglés no. Las dos son I am.",
    "concept": "I am a teacher (soy). I am tired (estoy). Same verb. Use a before a job: I am a teacher.\nI am a teacher (soy maestro). I am tired (estoy cansado). El mismo verbo. Llevá a antes del trabajo: I am a teacher.",
    "teach": [{
      "title": "One verb for both / Un verbo para las dos",
      "body": "I am + noun (a teacher, a student). I am + adjective (tired, happy, ready). English does not switch verbs the way ser/estar do.\n\nEn Honduras decís: yo soy maestro, yo estoy cansado. En inglés las dos empiezan igual: I am a teacher. I am tired. No hay soy y estoy. Sí hay una a delante del oficio: I am a teacher, no I am teacher. Delante del adjetivo no va a: I am tired, no I am a tired.",
      "example": { "problem": "Soy profesora / Estoy cansada", "result": "I am a teacher / I am tired" },
      "takeaway": "I am covers soy and estoy. Do not forget a before the job.\nI am sirve para soy y para estoy. No te olvidés de a delante del oficio."
    }],
    "workedExamples": [{
      "problem": "Say “Soy estudiante” in English.\nDecí “Soy estudiante” en inglés.",
      "solution": "I am a student.",
      "explanation": "Need a before student. Not I am student.\nLleva a antes de student. No es I am student."
    }],
    "tryIt": [{
      "prompt": "On paper: Soy profesor. Estoy listo. → two English sentences.\nEn el papel: Soy profesor. Estoy listo. → dos oraciones en inglés.",
      "solution": "I am a teacher. I am ready.",
      "explanation": "a teacher (job). ready (how you feel). Both I am.\na teacher (oficio). ready (cómo te sentís). Las dos con I am."
    }],
    "practice": [],
    "pitfalls": [
      "I am teacher — missing a. / I am teacher — falta la a.",
      "I am a tired — extra a. / I am a tired — sobra la a."
    ],
    "reflectPrompt": "Write one soy sentence and one estoy sentence with I am.\nEscribí una de soy y una de estoy con I am."
  }$json$::jsonb
where slug = 'english-i-am';

update public.problems set
  prompt = $s$Which word has the long ee sound? / ¿Cuál tiene el sonido ee largo?$s$,
  explanation = $s$sheep = ee. ship / bit / sit are short i.
sheep es el largo. Las otras tres llevan i corta.$s$
where id = md5('sw:problem:english-sounds-spanish-misses#1')::uuid;

update public.problems set
  prompt = $s$think starts with which sound? / think empieza con ¿cuál sonido?$s$,
  choices = $json$["t as in tin / t como en tin", "s as in sink / s como en sink", "th — tongue between the teeth / lengua entre los dientes", "f as in fin / f como en fin"]$json$::jsonb,
  explanation = $s$th is not t or s. Tongue between the teeth.
No es t ni s. La lengua va entre los dientes.$s$
where id = md5('sw:problem:english-sounds-spanish-misses#2')::uuid;

update public.problems set
  prompt = $s$The first sound in about is / El primer sonido de about es$s$,
  choices = $json$["ah as in father / a de papá", "ay as in day / ei de day", "a quiet uh (schwa) / un uh suave (schwa)", "o as in go / o de go"]$json$::jsonb,
  explanation = $s$Unstressed a in about is schwa — a quiet uh.
La a átona de about no es la a de Honduras. Es un uh suave.$s$
where id = md5('sw:problem:english-sounds-spanish-misses#3')::uuid;

update public.problems set
  prompt = $s$Which English word matches familia? / ¿Cuál palabra en inglés es familia?$s$,
  explanation = $s$familia → family. familiar is a different word.
familia es family. familiar es otra palabra.$s$
where id = md5('sw:problem:english-cognates-you-know#1')::uuid;

update public.problems set
  prompt = $s$importante in English is / importante en inglés es$s$,
  explanation = $s$Drop the last e: important.
Quitá la e: important.$s$
where id = md5('sw:problem:english-cognates-you-know#2')::uuid;

update public.problems set
  prompt = $s$hospital in English is / hospital en inglés es$s$,
  explanation = $s$Same word. Same meaning.
Misma palabra. Mismo sentido. (No es hostal.)$s$
where id = md5('sw:problem:english-cognates-you-know#3')::uuid;

update public.problems set
  prompt = $s$“I am embarrassed” means / “I am embarrassed” significa$s$,
  choices = $json$["I am pregnant / Estoy embarazada", "I feel shy or foolish / Siento pena o vergüenza", "I am busy / Estoy ocupado", "I am late / Voy tarde"]$json$::jsonb,
  explanation = $s$embarrassed = shy/foolish. Pregnant = embarazada.
embarrassed es pena. Embarazada es pregnant.$s$
where id = md5('sw:problem:english-false-friends#1')::uuid;

update public.problems set
  prompt = $s$actually means / actually significa$s$,
  choices = $json$["currently / ahorita", "in fact / de hecho", "actuallymente", "right now / ahora mismo"]$json$::jsonb,
  explanation = $s$actually = in fact. currently = ahorita / actualmente.
actually es de hecho. Ahorita es currently o right now.$s$
where id = md5('sw:problem:english-false-friends#2')::uuid;

update public.problems set
  prompt = $s$A library is / Una library es$s$,
  choices = $json$["a shop that sells books / una librería", "a place to borrow books / una biblioteca", "a school desk / un pupitre", "a notebook / un cuaderno"]$json$::jsonb,
  explanation = $s$library = borrow (biblioteca). bookshop / bookstore = buy (librería).
library es biblioteca. librería es bookshop o bookstore.$s$
where id = md5('sw:problem:english-false-friends#3')::uuid;

update public.problems set
  prompt = $s$“Soy profesora” in English is / “Soy profesora” en inglés es$s$,
  explanation = $s$I am a teacher. The a is required.
I am a teacher. La a es obligatoria.$s$
where id = md5('sw:problem:english-i-am#1')::uuid;

update public.problems set
  prompt = $s$“Estoy cansado” in English is / “Estoy cansado” en inglés es$s$,
  explanation = $s$I am tired. No a before an adjective.
I am tired. Sin a delante del adjetivo.$s$
where id = md5('sw:problem:english-i-am#2')::uuid;

update public.problems set
  prompt = $s$Which sentence is correct? / ¿Cuál oración está bien?$s$,
  explanation = $s$I am a student. Job/type needs a.
I am a student. El oficio lleva a.$s$
where id = md5('sw:problem:english-i-am#3')::uuid;
