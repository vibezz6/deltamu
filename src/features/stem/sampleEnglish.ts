import type { PureLesson } from "@/features/stem/sampleLessons";

export const ENGLISH_SAMPLE_SLUGS = [
  "english-sounds-spanish-misses",
  "english-cognates-you-know",
  "english-false-friends",
  "english-i-am",
] as const;

/**
 * Four A0 sittings for Spanish speakers. Same PureLesson shape as math.
 * The desk plays teach[0] + worked[0] + tryIt[0] + quiz[0].
 */
export const ENGLISH_SAMPLE_LESSONS: PureLesson[] = [
  {
    id: "stem-english-e1",
    slug: "english-sounds-spanish-misses",
    focus: "english",
    title: "Sounds Spanish does not have",
    hook: "English has a few sounds Spanish does not. Hear them. Say them. That is the whole sitting.",
    concept:
      "Three contrasts: ship vs sheep (short i vs ee), think (the th sound), and the quiet vowel in a-bout (schwa).",
    teach: [
      {
        title: "Three new sounds",
        body: "ship has a short i. sheep has a long ee. think starts with the tongue between the teeth (th). about starts with a quiet uh — the schwa. Say each pair out loud.",
        example: { problem: "ship / sheep", result: "short i / long ee" },
        takeaway: "En español no hay esta i corta ni la th. Dilo en voz alta.",
      },
    ],
    workedExamples: [
      {
        problem: "Which word has the long ee: ship, cheap, or bit?",
        solution: "cheap",
        explanation:
          "cheap = cheep. ship and bit use the short i. En español, cheap suena más como “chiip”.",
      },
    ],
    tryIt: [
      {
        prompt: "On paper, write ship and sheep. Underline the vowel. Say both.",
        solution: "ship = short i; sheep = ee",
        explanation: "If they sound the same, you used Spanish i both times. Make ship shorter.",
      },
    ],
    practice: [],
    pitfalls: [
      "Using the same Spanish i for ship and sheep.",
      "Saying t or s instead of th in think.",
    ],
    reflectPrompt: "Which pair is hardest for you: ship/sheep or think/sink?",
    quiz: [
      {
        q: "Which word has the long ee sound?",
        options: ["ship", "bit", "sheep", "sit"],
        correct: 2,
        explain: "sheep = ee. ship / bit / sit are short i. En español: sheep suena más largo.",
      },
      {
        q: "think starts with which sound?",
        options: ["t as in tin", "s as in sink", "th — tongue between the teeth", "f as in fin"],
        correct: 2,
        explain: "th is not t or s. Tongue between the teeth.",
      },
      {
        q: "The first sound in about is",
        options: ["ah as in father", "ay as in day", "a quiet uh (schwa)", "o as in go"],
        correct: 2,
        explain: "Unstressed a in about is schwa — a quiet uh.",
      },
    ],
  },
  {
    id: "stem-english-e2",
    slug: "english-cognates-you-know",
    focus: "english",
    title: "Words you already know",
    hook: "You already know hundreds of English words. They look like Spanish.",
    concept:
      "Cognates are cousins: familia → family, hospital → hospital, importante → important. Use them. Do not invent extra letters.",
    teach: [
      {
        title: "Cousins, not copies",
        body: "family, hospital, animal, color, important. Drop the Spanish ending. Keep the root.",
        example: { problem: "familia", result: "family" },
        takeaway: "La raíz es la misma. Cambia la cola: -ia → -y, -nte → -nt.",
      },
    ],
    workedExamples: [
      {
        problem: "Write the English cousin of importante.",
        solution: "important",
        explanation: "Drop -e. Not importante and not importate.",
      },
    ],
    tryIt: [
      {
        prompt: "On paper: familia, hospital, animal → English.",
        solution: "family, hospital, animal",
        explanation: "hospital and animal stay. familia becomes family.",
      },
    ],
    practice: [],
    pitfalls: ["Keeping the Spanish ending (familia, importante).", "Guessing a false friend — that is the next sitting."],
    reflectPrompt: "Name three more Spanish words that look like English.",
    quiz: [
      {
        q: "Which English word matches familia?",
        options: ["familiar", "famous", "family", "farmer"],
        correct: 2,
        explain: "familia → family. familiar is a different word.",
      },
      {
        q: "importante in English is",
        options: ["importante", "importate", "important", "imported"],
        correct: 2,
        explain: "Drop the last e: important.",
      },
      {
        q: "hospital in English is",
        options: ["hostel", "hospital", "hospice", "hostal"],
        correct: 1,
        explain: "Same word. Same meaning.",
      },
    ],
  },
  {
    id: "stem-english-e3",
    slug: "english-false-friends",
    focus: "english",
    title: "False friends",
    hook: "Some cousins lie. The letters look Spanish. The meaning does not.",
    concept:
      "embarrassed ≠ embarazada. actually ≠ actualmente. library ≠ librería. Learn the trap, then the real English word.",
    teach: [
      {
        title: "Three traps",
        body: "embarrassed = you feel shy or foolish, not pregnant (embarazada). actually = in fact, not currently (actualmente). library = a place with books to borrow, not a bookshop (librería).",
        example: { problem: "I am embarrassed", result: "I feel shy — not pregnant" },
        takeaway: "Si se ve igual y el sentido es raro, para. Es un false friend.",
      },
    ],
    workedExamples: [
      {
        problem: "She is embarrassed. What happened?",
        solution: "She feels shy or foolish.",
        explanation:
          "Not pregnant. Pregnant is embarazada. En inglés: pregnant.",
      },
    ],
    tryIt: [
      {
        prompt: "On paper: write the English for embarazada, actualmente, librería.",
        solution: "pregnant; currently / right now; bookshop / bookstore",
        explanation: "embarrassed / actually / library are the traps, not the translations.",
      },
    ],
    practice: [],
    pitfalls: ["Translating letter by letter.", "Using library for a shop that sells books."],
    reflectPrompt: "Which false friend have you used in real life?",
    quiz: [
      {
        q: "“I am embarrassed” means",
        options: [
          "I am pregnant",
          "I feel shy or foolish",
          "I am busy",
          "I am late",
        ],
        correct: 1,
        explain: "embarrassed = shy/foolish. Pregnant = embarazada.",
      },
      {
        q: "actually means",
        options: ["currently", "in fact", "actuallymente", "right now"],
        correct: 1,
        explain: "actually = in fact. currently = ahora / actualmente.",
      },
      {
        q: "A library is",
        options: [
          "a shop that sells books",
          "a place to borrow books",
          "a school desk",
          "a notebook",
        ],
        correct: 1,
        explain: "library = borrow. bookshop / bookstore = buy (librería).",
      },
    ],
  },
  {
    id: "stem-english-e4",
    slug: "english-i-am",
    focus: "english",
    title: "I am",
    hook: "Spanish splits soy and estoy. English does not. Both are I am.",
    concept:
      "I am a teacher (soy). I am tired (estoy). Same verb. Use a before a job or type: I am a teacher, not I am teacher.",
    teach: [
      {
        title: "One verb for both",
        body: "I am + noun (a teacher, a student). I am + adjective (tired, happy, ready). English does not switch verbs the way ser/estar do.",
        example: { problem: "Soy profesora / Estoy cansada", result: "I am a teacher / I am tired" },
        takeaway: "I am sirve para soy y para estoy. No olvides a delante de la profesión.",
      },
    ],
    workedExamples: [
      {
        problem: "Say “Soy estudiante” in English.",
        solution: "I am a student.",
        explanation: "Need a before student. Not I am student. Not I am studenting.",
      },
    ],
    tryIt: [
      {
        prompt: "On paper: Soy profesor. Estoy listo. → two English sentences.",
        solution: "I am a teacher. I am ready.",
        explanation: "a teacher (job). ready (how you feel). Both I am.",
      },
    ],
    practice: [],
    pitfalls: ["I am teacher — missing a.", "Using I am being for a simple state."],
    reflectPrompt: "Write one soy sentence and one estoy sentence with I am.",
    quiz: [
      {
        q: "“Soy profesora” in English is",
        options: ["I am teacher", "I am a teacher", "I am teaching", "I am the teach"],
        correct: 1,
        explain: "I am a teacher. The a is required. En español: soy profesora.",
      },
      {
        q: "“Estoy cansado” in English is",
        options: ["I am a tired", "I have tired", "I am tired", "I stay tired"],
        correct: 2,
        explain: "I am tired. No a before an adjective.",
      },
      {
        q: "Which sentence is correct?",
        options: [
          "I am student",
          "I am a student",
          "I am the student always",
          "I soy a student",
        ],
        correct: 1,
        explain: "I am a student. Job/type needs a.",
      },
    ],
  },
];
