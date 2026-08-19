import type { PureLesson } from "@/features/stem/sampleLessons";

export const ENGLISH_SAMPLE_SLUGS = [
  "english-sounds-spanish-misses",
  "english-cognates-you-know",
  "english-false-friends",
  "english-i-am",
] as const;

/**
 * Four A0 sittings. Taught in English and Honduran Spanish (voseo: vos sos,
 * tenés, mirá). LatAm words (librería, ahorita) — not Spain (vosotros, vale).
 * The desk plays teach[0] + worked[0] + tryIt[0] + quiz[0].
 */
export const ENGLISH_SAMPLE_LESSONS: PureLesson[] = [
  {
    id: "stem-english-e1",
    slug: "english-sounds-spanish-misses",
    focus: "english",
    title: "Sounds Spanish does not have / Sonidos que el español no tiene",
    hook: "English has a few sounds Spanish does not. Hear them. Say them.\nEl inglés tiene sonidos que el español de Honduras no usa. Escuchalos. Decilos.",
    concept:
      "Three contrasts: ship vs sheep (short i vs ee), think (th), about (schwa).\nTres contrastes: ship / sheep (i corta / ee), think (th), about (vocal suave).",
    teach: [
      {
        title: "Three new sounds / Tres sonidos nuevos",
        body: "ship has a short i. sheep has a long ee. think starts with the tongue between the teeth (th). about starts with a quiet uh — the schwa. Say each pair out loud.\n\nEn Honduras decimos “ship” y “sheep” casi igual, con la i del español. En inglés no: ship es corto (como un golpe), sheep es largo (chiiip). En think, la lengua va entre los dientes — no es t ni s. En about, la a no es “a” de papá: es un uh suave. Mirá el par. Decilo en voz alta.",
        example: { problem: "ship / sheep", result: "short i / i corta · long ee / ee larga" },
        takeaway:
          "Spanish from Honduras has no short i and no th. Say it out loud.\nEl español de Honduras no tiene esa i corta ni la th. Decilo en voz alta.",
      },
    ],
    workedExamples: [
      {
        problem:
          "Which word has the long ee: ship, cheap, or bit?\n¿Cuál tiene el ee largo: ship, cheap o bit?",
        solution: "cheap",
        explanation:
          "cheap = cheep (long ee). ship and bit use the short i.\ncheap suena “chiip”. ship y bit llevan la i corta. Si las tres te suenan igual, estás usando la i del español en todas.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper, write ship and sheep. Underline the vowel. Say both.\nEn el papel, escribí ship y sheep. Subrayá la vocal. Decí las dos en voz alta.",
        solution: "ship = short i / i corta; sheep = ee",
        explanation:
          "If they sound the same, you used Spanish i both times. Make ship shorter.\nSi te suenan igual, usaste la i del español. Acortá ship. Alargá sheep.",
      },
    ],
    practice: [],
    pitfalls: [
      "Same Spanish i for ship and sheep. / La misma i del español para las dos.",
      "t or s instead of th in think. / Decir t o s en vez de th.",
    ],
    reflectPrompt:
      "Which pair is harder: ship/sheep or think/sink?\n¿Cuál par se te hace más difícil: ship/sheep o think/sink?",
    quiz: [
      {
        q: "Which word has the long ee sound? / ¿Cuál tiene el sonido ee largo?",
        options: ["ship", "bit", "sheep", "sit"],
        correct: 2,
        explain:
          "sheep = ee. ship / bit / sit are short i.\nsheep es el largo. Las otras tres llevan i corta.",
      },
      {
        q: "think starts with which sound? / think empieza con ¿cuál sonido?",
        options: [
          "t as in tin / t como en tin",
          "s as in sink / s como en sink",
          "th — tongue between the teeth / lengua entre los dientes",
          "f as in fin / f como en fin",
        ],
        correct: 2,
        explain:
          "th is not t or s. Tongue between the teeth.\nNo es t ni s. La lengua va entre los dientes.",
      },
      {
        q: "The first sound in about is / El primer sonido de about es",
        options: [
          "ah as in father / a de papá",
          "ay as in day / ei de day",
          "a quiet uh (schwa) / un uh suave (schwa)",
          "o as in go / o de go",
        ],
        correct: 2,
        explain:
          "Unstressed a in about is schwa — a quiet uh.\nLa a átona de about no es la a de Honduras. Es un uh suave.",
      },
    ],
  },
  {
    id: "stem-english-e2",
    slug: "english-cognates-you-know",
    focus: "english",
    title: "Words you already know / Palabras que ya sabés",
    hook: "You already know hundreds of English words. They look like Spanish.\nYa conocés cientos de palabras en inglés. Se parecen al español.",
    concept:
      "Cognates are cousins: familia → family, hospital → hospital, importante → important.\nLos cognados son primos: familia → family, hospital → hospital, importante → important.",
    teach: [
      {
        title: "Cousins, not copies / Primos, no copias",
        body: "family, hospital, animal, color, important. Drop the Spanish ending. Keep the root.\n\nEn Honduras ya decís familia, hospital, animal, color, importante. En inglés casi no cambia: family, hospital, animal, color, important. Quitá la cola del español. Dejá la raíz. No escribas importante ni familia.",
        example: { problem: "familia", result: "family" },
        takeaway:
          "Same root. Change the tail: -ia → -y, -nte → -nt.\nLa raíz es la misma. Cambiá la cola: -ia → -y, -nte → -nt.",
      },
    ],
    workedExamples: [
      {
        problem:
          "Write the English cousin of importante.\nEscribí el primo en inglés de importante.",
        solution: "important",
        explanation:
          "Drop the last e. Not importante and not importate.\nQuitá la e final. No es importante ni importate.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: familia, hospital, animal → English.\nEn el papel: familia, hospital, animal → inglés.",
        solution: "family, hospital, animal",
        explanation:
          "hospital and animal stay. familia becomes family.\nhospital y animal se quedan. familia pasa a family.",
      },
    ],
    practice: [],
    pitfalls: [
      "Keeping the Spanish ending. / Dejar la cola del español (familia, importante).",
      "Guessing a false friend. / Adivinar un falso amigo — eso es la próxima sentada.",
    ],
    reflectPrompt:
      "Name three more Spanish words that look like English.\nNombrá tres palabras más del español que se parezcan al inglés.",
    quiz: [
      {
        q: "Which English word matches familia? / ¿Cuál palabra en inglés es familia?",
        options: ["familiar", "famous", "family", "farmer"],
        correct: 2,
        explain:
          "familia → family. familiar is a different word.\nfamilia es family. familiar es otra palabra.",
      },
      {
        q: "importante in English is / importante en inglés es",
        options: ["importante", "importate", "important", "imported"],
        correct: 2,
        explain: "Drop the last e: important.\nQuitá la e: important.",
      },
      {
        q: "hospital in English is / hospital en inglés es",
        options: ["hostel", "hospital", "hospice", "hostal"],
        correct: 1,
        explain:
          "Same word. Same meaning.\nMisma palabra. Mismo sentido. (No es hostal.)",
      },
    ],
  },
  {
    id: "stem-english-e3",
    slug: "english-false-friends",
    focus: "english",
    title: "False friends / Falsos amigos",
    hook: "Some cousins lie. The letters look Spanish. The meaning does not.\nAlgunos primos mienten. Las letras se ven en español. El sentido no.",
    concept:
      "embarrassed ≠ embarazada. actually ≠ actualmente. library ≠ librería.\nembarrassed no es embarazada. actually no es actualmente. library no es librería.",
    teach: [
      {
        title: "Three traps / Tres trampas",
        body: "embarrassed = you feel shy or foolish, not pregnant. actually = in fact, not right now. library = a place to borrow books, not a shop that sells them.\n\nEn Honduras, si alguien está embarazada, en inglés es pregnant — no embarrassed. embarrassed es pena o vergüenza (te pusiste rojo). actually es “en realidad / de hecho”, no “ahorita”. currently / right now es ahorita. library es donde prestás libros (biblioteca). librería, donde los comprás, es bookshop o bookstore.",
        example: {
          problem: "I am embarrassed",
          result: "I feel shy — not pregnant / siento pena — no estoy embarazada",
        },
        takeaway:
          "If it looks the same and the meaning is weird, stop. False friend.\nSi se ve igual y el sentido es raro, pará. Es un falso amigo.",
      },
    ],
    workedExamples: [
      {
        problem:
          "She is embarrassed. What happened?\nShe is embarrassed. ¿Qué pasó?",
        solution: "She feels shy or foolish. / Siente pena o vergüenza.",
        explanation:
          "Not pregnant. Pregnant is embarazada.\nNo está embarazada. Embarazada en inglés es pregnant.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper, write the English for: embarazada, actualmente, librería.\nEn el papel, escribí el inglés de: embarazada, actualmente, librería.",
        solution: "pregnant; currently / right now; bookshop / bookstore",
        explanation:
          "embarrassed / actually / library are the traps, not the translations.\nembarrassed, actually y library son las trampas, no las traducciones.",
      },
    ],
    practice: [],
    pitfalls: [
      "Translating letter by letter. / Traducir letra por letra.",
      "Using library for a shop that sells books. / Usar library para una librería.",
    ],
    reflectPrompt:
      "Which false friend have you used in real life?\n¿Cuál falso amigo has usado en la vida real?",
    quiz: [
      {
        q: "“I am embarrassed” means / “I am embarrassed” significa",
        options: [
          "I am pregnant / Estoy embarazada",
          "I feel shy or foolish / Siento pena o vergüenza",
          "I am busy / Estoy ocupado",
          "I am late / Voy tarde",
        ],
        correct: 1,
        explain:
          "embarrassed = shy/foolish. Pregnant = embarazada.\nembarrassed es pena. Embarazada es pregnant.",
      },
      {
        q: "actually means / actually significa",
        options: [
          "currently / ahorita",
          "in fact / de hecho",
          "actuallymente",
          "right now / ahora mismo",
        ],
        correct: 1,
        explain:
          "actually = in fact. currently = ahorita / actualmente.\nactually es de hecho. Ahorita es currently o right now.",
      },
      {
        q: "A library is / Una library es",
        options: [
          "a shop that sells books / una librería",
          "a place to borrow books / una biblioteca",
          "a school desk / un pupitre",
          "a notebook / un cuaderno",
        ],
        correct: 1,
        explain:
          "library = borrow (biblioteca). bookshop / bookstore = buy (librería).\nlibrary es biblioteca. librería es bookshop o bookstore.",
      },
    ],
  },
  {
    id: "stem-english-e4",
    slug: "english-i-am",
    focus: "english",
    title: "I am / Yo soy y yo estoy",
    hook: "Spanish splits soy and estoy. English does not. Both are I am.\nEn español de Honduras separás soy y estoy. En inglés no. Las dos son I am.",
    concept:
      "I am a teacher (soy). I am tired (estoy). Same verb. Use a before a job: I am a teacher.\nI am a teacher (soy maestro). I am tired (estoy cansado). El mismo verbo. Llevá a antes del trabajo: I am a teacher.",
    teach: [
      {
        title: "One verb for both / Un verbo para las dos",
        body: "I am + noun (a teacher, a student). I am + adjective (tired, happy, ready). English does not switch verbs the way ser/estar do.\n\nEn Honduras decís: yo soy maestro, yo estoy cansado. En inglés las dos empiezan igual: I am a teacher. I am tired. No hay soy y estoy. Sí hay una a delante del oficio: I am a teacher, no I am teacher. Delante del adjetivo no va a: I am tired, no I am a tired.",
        example: {
          problem: "Soy profesora / Estoy cansada",
          result: "I am a teacher / I am tired",
        },
        takeaway:
          "I am covers soy and estoy. Do not forget a before the job.\nI am sirve para soy y para estoy. No te olvidés de a delante del oficio.",
      },
    ],
    workedExamples: [
      {
        problem: "Say “Soy estudiante” in English.\nDecí “Soy estudiante” en inglés.",
        solution: "I am a student.",
        explanation:
          "Need a before student. Not I am student.\nLleva a antes de student. No es I am student.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: Soy profesor. Estoy listo. → two English sentences.\nEn el papel: Soy profesor. Estoy listo. → dos oraciones en inglés.",
        solution: "I am a teacher. I am ready.",
        explanation:
          "a teacher (job). ready (how you feel). Both I am.\na teacher (oficio). ready (cómo te sentís). Las dos con I am.",
      },
    ],
    practice: [],
    pitfalls: [
      "I am teacher — missing a. / I am teacher — falta la a.",
      "I am a tired — extra a. / I am a tired — sobra la a.",
    ],
    reflectPrompt:
      "Write one soy sentence and one estoy sentence with I am.\nEscribí una de soy y una de estoy con I am.",
    quiz: [
      {
        q: "“Soy profesora” in English is / “Soy profesora” en inglés es",
        options: ["I am teacher", "I am a teacher", "I am teaching", "I am the teach"],
        correct: 1,
        explain:
          "I am a teacher. The a is required.\nI am a teacher. La a es obligatoria.",
      },
      {
        q: "“Estoy cansado” in English is / “Estoy cansado” en inglés es",
        options: ["I am a tired", "I have tired", "I am tired", "I stay tired"],
        correct: 2,
        explain:
          "I am tired. No a before an adjective.\nI am tired. Sin a delante del adjetivo.",
      },
      {
        q: "Which sentence is correct? / ¿Cuál oración está bien?",
        options: [
          "I am student",
          "I am a student",
          "I am the student always",
          "I soy a student",
        ],
        correct: 1,
        explain:
          "I am a student. Job/type needs a.\nI am a student. El oficio lleva a.",
      },
    ],
  },
];
