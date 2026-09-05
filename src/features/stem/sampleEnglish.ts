import type { PureLesson } from "@/features/stem/sampleLessons";
import { ENGLISH_MORE_LESSONS, ENGLISH_MORE_SLUGS } from "@/features/stem/sampleEnglishMore";

export const ENGLISH_CORE_SLUGS = [
  "english-nouns-names",
  "english-verbs-do",
  "english-adjectives-how",
  "english-letters-you-know",
  "english-sounds-spanish-misses",
  "english-cognates-you-know",
  "english-false-friends",
  "english-i-am",
  "english-you-are",
  "english-a-an-the",
  "english-adjective-before",
  "english-this-that",
  "english-numbers-1-10",
  "english-he-she-is",
  "english-do-support",
  "english-we-they-are",
  "english-have-has",
  "english-was-were",
] as const;

export const ENGLISH_SAMPLE_SLUGS = [...ENGLISH_CORE_SLUGS, ...ENGLISH_MORE_SLUGS] as const;

/**
 * A0 sittings. Bilingual English + Honduran Spanish (voseo). Sound-first,
 * street examples (pulpería, baleada, carro). Parts of speech named in both
 * languages. Desk plays teach[0] + worked[0] + tryIt[0] + quiz[0].
 */
const ENGLISH_CORE_LESSONS: PureLesson[] = [
  {
    id: "stem-english-e0n",
    slug: "english-nouns-names",
    focus: "english",
    title: "1 · Nouns / Sustantivos — names you can say",
    hook: "A noun is a name. Person, place, thing. Say it. Point at it.\nUn noun, un sustantivo, es un nombre. Persona, lugar, cosa. Decilo. Señalalo.",
    concept:
      "Noun = name. Sustantivo = nombre. car / carro. kid / cipote. shop / pulpería.\nSi lo podés nombrar o señalar, es un noun.",
    teach: [
      {
        title: "Say the name / Decí el nombre",
        body: "NOUN. Sustantivo. Same job. It is the name of a person, a place, or a thing. Teacher. Car. Baleada. Tegucigalpa. Pulpería.\n\nDecí conmigo: noun. Now: sustantivo. Mirá alrededor. Carro — noun. Cipote — noun. Mesa — noun. Vos no sos el noun. El nombre de la cosa es el noun. If you can point at it or say the name, that’s a noun. Si lo podés señalar o nombrarlo, es un sustantivo.",
        example: { problem: "baleada / carro / Tegucigalpa", result: "noun / sustantivo / noun" },
        takeaway:
          "Name it out loud. That’s a noun.\nNombralo en voz alta. Eso es un sustantivo.",
      },
    ],
    workedExamples: [
      {
        problem:
          "Is pulpería a noun? / ¿Pulpería es un noun?",
        solution: "Yes. / Sí.",
        explanation:
          "You can point at the shop. You can say the name. Noun.\nLa podés señalar. Podés decir el nombre. Sustantivo.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper, write three nouns from your block. Say each one.\nEn el papel, escribí tres nouns de tu barrio. Decí cada uno.",
        solution: "Examples: car, shop, kid / carro, pulpería, cipote",
        explanation:
          "If you named a person, place, or thing — those are nouns.\nSi nombraste persona, lugar o cosa — esos son sustantivos.",
      },
    ],
    practice: [],
    pitfalls: [
      "Calling eat a noun. Eat is a verb — next sitting. / Comer no es noun. Es verb.",
      "Thinking noun is only English. Same idea as sustantivo. / Es lo mismo.",
    ],
    reflectPrompt:
      "Walk outside. Name five things. Those are nouns.\nSalí. Nombrá cinco cosas. Esos son nouns.",
    quiz: [
      {
        q: "A noun / un sustantivo is / es",
        options: [
          "a name of a person, place, or thing / un nombre",
          "an action / una acción",
          "how something feels / cómo se siente",
          "a sound only / solo un sonido",
        ],
        correct: 0,
        explain:
          "Noun = name. Sustantivo = nombre.\nNoun es el nombre. Si lo señalás, es noun.",
      },
      {
        q: "Which one is a noun? / ¿Cuál es un noun?",
        options: ["eat / comer", "run / correr", "baleada", "tired / cansado"],
        correct: 2,
        explain:
          "baleada is a thing you can name. eat and run are verbs. tired is an adjective.\nbaleada es cosa. eat y run son verbos. tired es adjetivo.",
      },
      {
        q: "car and carro are / car y carro son",
        options: [
          "verbs / verbos",
          "the same noun, two languages / el mismo noun, dos idiomas",
          "adjectives / adjetivos",
          "not words / no son palabras",
        ],
        correct: 1,
        explain:
          "Same thing. Two names. Still a noun.\nLa misma cosa. Dos nombres. Sigue siendo noun.",
      },
    ],
  },
  {
    id: "stem-english-e0v",
    slug: "english-verbs-do",
    focus: "english",
    title: "2 · Verbs / Verbos — what you do",
    hook: "A verb is the do. Eat. Go. Talk. I am.\nUn verb, un verbo, es el hacer. Comer. Ir. Platicar. Yo soy.",
    concept:
      "Verb = do. Verbo = hacer. If you can do it, it’s a verb.\nSi lo podés hacer, es un verb.",
    teach: [
      {
        title: "Do it. Say it. / Hacelo. Decilo.",
        body: "VERB. Verbo. Same job. The word for what happens. Eat. Go. Run. Talk. Sleep. I am. Vos sos. Yo estoy.\n\nDecí conmigo: verb. Now: verbo. Stand up — that’s a verb. Sit — verb. Eat a baleada — eat is the verb, baleada is the noun. Comer es el verbo. La baleada es el noun. I am tired: am is the verb. Soy / estoy — that’s the do. If you can do it with your body or with “I am”, that’s a verb.",
        example: { problem: "eat a baleada", result: "eat = verb · baleada = noun" },
        takeaway:
          "The do is the verb. The name is the noun.\nEl hacer es el verbo. El nombre es el noun.",
      },
    ],
    workedExamples: [
      {
        problem: "In “I eat”, which word is the verb?\nEn “I eat”, ¿cuál es el verb?",
        solution: "eat",
        explanation:
          "I is the person. eat is the do.\nI es la persona. eat es el hacer. Verbo.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper, write three verbs you did today. Say them.\nEn el papel, escribí tres verbs que hiciste hoy. Decilos.",
        solution: "Examples: eat, walk, talk / comer, caminar, platicar",
        explanation:
          "If you did it, it’s a verb.\nSi lo hiciste, es un verbo.",
      },
    ],
    practice: [],
    pitfalls: [
      "Calling car a verb. Car is a noun. / Carro es noun, no verb.",
      "Forgetting I am is a verb. / I am también es verbo (ser / estar).",
    ],
    reflectPrompt:
      "Say three things you do every day. Those are verbs.\nDecí tres cosas que hacés todos los días. Esos son verbs.",
    quiz: [
      {
        q: "A verb / un verbo is / es",
        options: [
          "a name / un nombre",
          "the do / el hacer",
          "how it looks / cómo se ve",
          "a place / un lugar",
        ],
        correct: 1,
        explain:
          "Verb = do. Verbo = hacer.\nEl verb es lo que hacés.",
      },
      {
        q: "Which one is a verb? / ¿Cuál es un verb?",
        options: ["carro / car", "pulpería", "eat / comer", "Tegucigalpa"],
        correct: 2,
        explain:
          "eat is the do. The others are names — nouns.\neat es el hacer. Los otros son nouns.",
      },
      {
        q: "In “I am a teacher”, the verb is / En “I am a teacher”, el verb es",
        options: ["I", "am", "a", "teacher"],
        correct: 1,
        explain:
          "am is the do (ser / estar). teacher is the noun.\nam es el verbo. teacher es el noun.",
      },
    ],
  },
  {
    id: "stem-english-e0a",
    slug: "english-adjectives-how",
    focus: "english",
    title: "3 · Adjectives / Adjetivos — how it is",
    hook: "An adjective tells how. Tired. Hot. Big. Happy.\nUn adjective, un adjetivo, dice cómo. Cansado. Caliente. Grande. Feliz.",
    concept:
      "Adjective = how it is. Adjetivo = cómo es o cómo está.\nNot the name. Not the do. The flavor.",
    teach: [
      {
        title: "How, not what / Cómo, no qué",
        body: "ADJECTIVE. Adjetivo. Same job. It tells how the noun is. Hot coffee. Tired kid. Big carro. I’m tired.\n\nDecí: adjective. Now: adjetivo. The baleada is hot — hot is the adjective, baleada is the noun. La baleada está caliente. caliente / hot = adjective. Vos estás cansado — tired is the adjective. I am is the verb. You are not “a tired”. You are tired. No es I am a tired. El adjective no lleva a.",
        example: { problem: "hot baleada / tired", result: "hot, tired = adjective / adjetivo" },
        takeaway:
          "Noun = name. Verb = do. Adjective = how.\nNoun = nombre. Verb = hacer. Adjective = cómo.",
      },
    ],
    workedExamples: [
      {
        problem:
          "In “I am tired”, which word is the adjective?\nEn “I am tired”, ¿cuál es el adjective?",
        solution: "tired",
        explanation:
          "I = who. am = verb. tired = how you are.\nI = quién. am = verbo. tired = cómo estás. Adjetivo.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: one noun + one adjective from the street. Say it.\nEn el papel: un noun + un adjective de la calle. Decilo.",
        solution: "Examples: hot coffee, big car / café caliente, carro grande",
        explanation:
          "The name is the noun. How it is is the adjective.\nEl nombre es el noun. El cómo es el adjective.",
      },
    ],
    practice: [],
    pitfalls: [
      "I am a tired — extra a. / Sobra la a delante del adjetivo.",
      "Calling tired a noun. Tired is how. / Tired no es cosa. Es cómo.",
    ],
    reflectPrompt:
      "How are you right now? That word is an adjective.\n¿Cómo estás ahorita? Esa palabra es un adjective.",
    quiz: [
      {
        q: "An adjective / un adjetivo tells / dice",
        options: [
          "the name / el nombre",
          "the do / el hacer",
          "how it is / cómo es o está",
          "the place / el lugar",
        ],
        correct: 2,
        explain:
          "Adjective = how. Adjetivo = cómo.\nNo es el nombre ni el hacer. Es el cómo.",
      },
      {
        q: "Which one is an adjective? / ¿Cuál es un adjective?",
        options: ["eat", "car", "tired / cansado", "Tegucigalpa"],
        correct: 2,
        explain:
          "tired is how you are. eat is a verb. car and Tegucigalpa are nouns.\ntired es cómo. eat es verb. car y Tegucigalpa son nouns.",
      },
      {
        q: "In “hot baleada”, hot is / En “hot baleada”, hot es",
        options: [
          "a noun / un noun",
          "a verb / un verb",
          "an adjective / un adjective",
          "a person / una persona",
        ],
        correct: 2,
        explain:
          "baleada = noun. hot = how it is = adjective.\nbaleada es la cosa. hot es cómo está.",
      },
    ],
  },
  {
    id: "stem-english-e0l",
    slug: "english-letters-you-know",
    focus: "english",
    title: "4 · Letters you know / Letras que ya sabés",
    hook: "Most letters you already know. A few lie.\nCasi todas las letras ya las sabés. Unas cuantas mienten.",
    concept:
      "Same shape, sometimes a different sound. H is said in English. J is not jota. I is not always ee.\nMisma forma, a veces otro sonido.",
    teach: [
      {
        title: "Say the ones that change / Decí las que cambian",
        body: "A, E, O, M, S — you already have these. Say them. Now the liars: H in Honduras is silent (hola). In English hat, the H is a breath. J in Spanish is jota (jugo). In English jam, it is “j”. I in Spanish is ee. In English it can be ee (machine) or the short i from ship.\n\nDecí: H-hat. No es muda. Decí: J-jam. No es jota. Decí: I-ship. Corta. These are letters, not nouns. Sound first.",
        example: { problem: "hola vs hat", result: "H silent / H muda · H said / H se oye" },
        takeaway:
          "Same letter, sometimes a new sound. Say it.\nMisma letra, a veces sonido nuevo. Decila.",
      },
    ],
    workedExamples: [
      {
        problem: "Does English say the H in hat? / ¿En hat se oye la H?",
        solution: "Yes. A breath. / Sí. Un aire.",
        explanation:
          "hola hides the H. hat does not.\nen hola la H no se oye. en hat sí.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: write H, J, I. Say hat, jam, ship.\nEn el papel: escribí H, J, I. Decí hat, jam, ship.",
        solution: "H = breath. J = “j”. I in ship = short i.",
        explanation:
          "Not hola, not jota, not the Spanish i.\nNo es hola, no es jota, no es la i del español.",
      },
    ],
    practice: [],
    pitfalls: [
      "Silent H like hola. / Dejar la H muda como en hola.",
      "Reading J as jota. / Leer J como jota.",
    ],
    reflectPrompt:
      "Say hat, jam, ship. Which one felt weird?\nDecí hat, jam, ship. ¿Cuál se te hizo raro?",
    quiz: [
      {
        q: "The H in hat is / La H en hat",
        options: [
          "silent like hola / muda como hola",
          "a breath you say / un aire que se oye",
          "like jota",
          "like F",
        ],
        correct: 1,
        explain: "English says H. Spanish hola does not.\nEn inglés la H se oye.",
      },
      {
        q: "English J in jam is / La J de jam es",
        options: [
          "jota like jugo",
          "the “j” sound / el sonido j inglés",
          "silent / muda",
          "like H",
        ],
        correct: 1,
        explain: "Not jota. Jam starts with English j.\nNo es jota.",
      },
      {
        q: "The I in ship is / La I de ship es",
        options: [
          "the Spanish ee / la i del español",
          "the short i / la i corta",
          "silent / muda",
          "like ay in day",
        ],
        correct: 1,
        explain: "Short i. Not the Spanish i.\nI corta. No es la i de Honduras.",
      },
    ],
  },
  {
    id: "stem-english-e1",
    slug: "english-sounds-spanish-misses",
    focus: "english",
    title: "5 · Sounds Spanish does not have / Sonidos que el español no tiene",
    hook: "These are sounds, not nouns or verbs. Hear them. Say them.\nEsto son sonidos, no nouns ni verbs. Escuchalos. Decilos.",
    concept:
      "Three contrasts: ship vs sheep (short i vs ee), think (th), about (schwa).\nTres contrastes: ship / sheep (i corta / ee), think (th), about (vocal suave).",
    teach: [
      {
        title: "Three new sounds / Tres sonidos nuevos",
        body: "ship has a short i. sheep has a long ee. think starts with the tongue between the teeth (th). about starts with a quiet uh — the schwa. Say each pair out loud. These are not nouns or verbs yet. Just sound.\n\nEn Honduras decimos “ship” y “sheep” casi igual, con la i del español. En inglés no: ship es corto (un golpe), sheep es largo (chiiip). En think, la lengua va entre los dientes — no es t ni s. En about, la a no es “a” de papá: es un uh suave. Mirá el par. Decilo. Todavía no es noun ni verb. Es puro sonido.",
        example: { problem: "ship / sheep", result: "short i / i corta · long ee / ee larga" },
        takeaway:
          "Sound first. Words come after.\nPrimero el sonido. Después la palabra.",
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
      "Saying t or s instead of th. / Decir t o s en vez de th.",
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
    title: "6 · Words you already know / Palabras que ya sabés",
    hook: "You already know hundreds of English words. They look like Spanish.\nYa conocés cientos de palabras en inglés. Se parecen al español.",
    concept:
      "Cognates are cousins: familia → family (noun), hospital → hospital (noun), importante → important (adjective).\nLos cognados son primos. family es noun. important es adjective.",
    teach: [
      {
        title: "Cousins, not copies / Primos, no copias",
        body: "family, hospital, animal, color, important. Drop the Spanish ending. Keep the root. family / familia is a noun — a name. important / importante is an adjective — how it is.\n\nEn Honduras ya decís familia, hospital, animal, color, importante. En inglés: family, hospital, animal, color, important. family es un noun (nombre). important es un adjective (cómo es). Quitá la cola del español. Dejá la raíz. Decí: family. Decí: important.",
        example: { problem: "familia → family", result: "noun / sustantivo" },
        takeaway:
          "Same root. Name = noun. How = adjective.\nMisma raíz. Nombre = noun. Cómo = adjective.",
      },
    ],
    workedExamples: [
      {
        problem:
          "Write the English cousin of importante. Is it a noun or an adjective?\nEscribí el primo de importante. ¿Noun o adjective?",
        solution: "important — adjective / adjetivo",
        explanation:
          "important tells how. Not a name.\nimportant dice cómo. No es un nombre.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: familia, hospital, animal → English. Mark noun or adjective.\nEn el papel: familia, hospital, animal → inglés. Marcá noun o adjective.",
        solution: "family (noun), hospital (noun), animal (noun)",
        explanation:
          "Those three are names. Nouns.\nEsos tres son nombres. Nouns.",
      },
    ],
    practice: [],
    pitfalls: [
      "Keeping the Spanish ending. / Dejar la cola del español.",
      "Guessing a false friend. / Adivinar un falso amigo — próxima sentada.",
    ],
    reflectPrompt:
      "Name three more cousins. Say if each is a noun or an adjective.\nNombrá tres primos más. Decí si cada uno es noun o adjective.",
    quiz: [
      {
        q: "Which English word matches familia? / ¿Cuál palabra en inglés es familia?",
        options: ["familiar", "famous", "family", "farmer"],
        correct: 2,
        explain:
          "familia → family. That’s a noun.\nfamilia es family. Es un noun.",
      },
      {
        q: "importante in English is / importante en inglés es",
        options: ["importante", "importate", "important", "imported"],
        correct: 2,
        explain:
          "important. Adjective — how it is.\nimportant. Adjective — el cómo.",
      },
      {
        q: "hospital in English is / hospital en inglés es",
        options: ["hostel", "hospital", "hospice", "hostal"],
        correct: 1,
        explain:
          "Same noun. Same meaning.\nEl mismo noun. Mismo sentido.",
      },
    ],
  },
  {
    id: "stem-english-e3",
    slug: "english-false-friends",
    focus: "english",
    title: "7 · False friends / Falsos amigos",
    hook: "Some cousins lie. The letters look Spanish. The meaning does not.\nAlgunos primos mienten. Las letras se ven en español. El sentido no.",
    concept:
      "embarrassed (adjective) ≠ embarazada. actually ≠ actualmente. library (noun) ≠ librería.\nembarrassed es adjective (pena). library es noun (biblioteca).",
    teach: [
      {
        title: "Three traps / Tres trampas",
        body: "embarrassed = you feel shy — adjective, how you are. Not pregnant. actually = in fact, not ahorita. library = a noun, the place you borrow books. Not the shop.\n\nEn Honduras, si alguien está embarazada, en inglés es pregnant. embarrassed es pena o vergüenza — un adjective. actually es “de hecho”, no “ahorita”. library es noun: la biblioteca, donde prestás libros. librería, donde los comprás, es bookshop. Decí: embarrassed. Decí: library.",
        example: {
          problem: "I am embarrassed",
          result: "embarrassed = adjective / adjetivo",
        },
        takeaway:
          "If it looks the same and the meaning is weird, stop.\nSi se ve igual y el sentido es raro, pará.",
      },
    ],
    workedExamples: [
      {
        problem:
          "She is embarrassed. What happened? What kind of word is embarrassed?\nShe is embarrassed. ¿Qué pasó? ¿Qué tipo de palabra es?",
        solution: "She feels shy. embarrassed = adjective.",
        explanation:
          "Not pregnant. How she feels — adjective.\nNo está embarazada. Cómo se siente — adjetivo.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper, English for: embarazada, actualmente, librería. Mark noun or adjective if you can.\nEn el papel, el inglés de: embarazada, actualmente, librería. Marcá noun o adjective si podés.",
        solution: "pregnant (adjective); currently; bookshop / bookstore (noun)",
        explanation:
          "library is the trap noun. bookshop is the shop.\nlibrary es la trampa. bookshop es la librería.",
      },
    ],
    practice: [],
    pitfalls: [
      "Translating letter by letter. / Traducir letra por letra.",
      "Using library for a shop. / Usar library para una librería.",
    ],
    reflectPrompt:
      "Which false friend have you used in real life?\n¿Cuál falso amigo has usado en la calle?",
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
          "embarrassed = adjective, how you feel. Pregnant = embarazada.\nembarrassed es adjetivo de pena. Embarazada es pregnant.",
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
          "actually = in fact. currently = ahorita.\nactually es de hecho. Ahorita es currently.",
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
          "library = noun, biblioteca. bookshop = librería.\nlibrary es noun (biblioteca). librería es bookshop.",
      },
    ],
  },
  {
    id: "stem-english-e4",
    slug: "english-i-am",
    focus: "english",
    title: "8 · I am / Yo soy y yo estoy",
    hook: "I am = verb. teacher = noun. tired = adjective.\nI am = verbo. teacher = noun. tired = adjective.",
    concept:
      "I am a teacher (soy + noun). I am tired (estoy + adjective). Same verb: am.\nI am a teacher (soy + noun). I am tired (estoy + adjective). El mismo verb: am.",
    teach: [
      {
        title: "Stack the three / Juntá los tres",
        body: "I am a teacher. I = who. am = verb (the do, ser/estar). teacher = noun (the name). a = little word before the job.\nI am tired. tired = adjective (how).\n\nEn Honduras: yo soy maestro, yo estoy cansado. En inglés las dos usan I am. am es el verb. teacher es el noun — por eso va a: I am a teacher. tired es el adjective — no va a: I am tired. Decí: I am a teacher. Decí: I am tired. Sentí la diferencia.",
        example: {
          problem: "Soy profesora / Estoy cansada",
          result: "I am a teacher (noun) / I am tired (adjective)",
        },
        takeaway:
          "am = verb. I stays — you cannot drop it like yo. Next: you are.\nam = verb. I no se cae como yo. Próxima: you are.",
      },
    ],
    workedExamples: [
      {
        problem: "Say “Soy estudiante” in English. Name the noun and the verb.\nDecí “Soy estudiante” en inglés. Nombrá el noun y el verb.",
        solution: "I am a student. am = verb. student = noun.",
        explanation:
          "Need a before the noun job. Not I am student.\nLleva a antes del noun del oficio.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: Soy profesor. Estoy listo. Mark verb, noun, adjective.\nEn el papel: Soy profesor. Estoy listo. Marcá verb, noun, adjective.",
        solution: "I am a teacher. (am = verb, teacher = noun) I am ready. (am = verb, ready = adjective)",
        explanation:
          "a teacher = noun job. ready = adjective how.\na teacher = noun. ready = adjective.",
      },
    ],
    practice: [],
    pitfalls: [
      "I am teacher — missing a before the noun. / Falta la a delante del noun.",
      "I am a tired — extra a before the adjective. / Sobra la a delante del adjective.",
    ],
    reflectPrompt:
      "One soy sentence and one estoy sentence with I am. Mark noun / verb / adjective.\nUna de soy y una de estoy con I am. Marcá noun / verb / adjective.",
    quiz: [
      {
        q: "“Soy profesora” in English is / “Soy profesora” en inglés es",
        options: ["I am teacher", "I am a teacher", "I am teaching", "I am the teach"],
        correct: 1,
        explain:
          "I am a teacher. teacher is a noun, so it needs a.\nteacher es noun. Lleva a.",
      },
      {
        q: "“Estoy cansado” in English is / “Estoy cansado” en inglés es",
        options: ["I am a tired", "I have tired", "I am tired", "I stay tired"],
        correct: 2,
        explain:
          "I am tired. tired is an adjective. No a.\ntired es adjective. Sin a.",
      },
      {
        q: "In “I am a student”, student is / En “I am a student”, student es",
        options: [
          "a verb / un verb",
          "a noun / un noun",
          "an adjective / un adjective",
          "a sound / un sonido",
        ],
        correct: 1,
        explain:
          "student is the name of the job — noun. am is the verb.\nstudent es el nombre del oficio — noun. am es el verb.",
      },
    ],
  },
  {
    id: "stem-english-e5",
    slug: "english-you-are",
    focus: "english",
    title: "9 · You are / Vos sos",
    hook: "I am. You are. The person stays in the sentence.\nI am. You are. La persona no se cae.",
    concept:
      "I / you are pronouns — little nouns for who. English needs them. Spanish often drops yo / vos.\nI y you son pronouns. En inglés van siempre.",
    teach: [
      {
        title: "Keep the who / Dejá el quién",
        body: "I am tired. You are tired. I and you are pronouns — words for the person. In Honduras you can say “estoy cansado” and skip yo. In English you cannot skip I. You cannot skip you. Vos sos = you are. Not you is. Not are tired with nobody.\n\nDecí: I am ready. Decí: you are ready. Sentí I y you. They stay. I = yo. you = vos / usted. One you for both in this sitting.",
        example: { problem: "Vos sos maestro", result: "You are a teacher" },
        takeaway:
          "I and you stay. You are, not you is.\nI y you se quedan. You are, no you is.",
      },
    ],
    workedExamples: [
      {
        problem: "Say “Estás listo” to a friend.\nDecí “Estás listo” a un compa.",
        solution: "You are ready.",
        explanation:
          "You = vos. are = the verb. ready = adjective.\nYou es vos. are es el verb. ready es adjective.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: Yo estoy cansado. Vos sos estudiante. → two English sentences.\nEn el papel: Yo estoy cansado. Vos sos estudiante. → dos oraciones.",
        solution: "I am tired. You are a student.",
        explanation:
          "I stays. You stays. student is a noun, so a.\nI se queda. You se queda. student es noun, lleva a.",
      },
    ],
    practice: [],
    pitfalls: [
      "Am tired — dropped I. / Se cayó el I.",
      "You is / You sos. / Es you are.",
    ],
    reflectPrompt:
      "Say one I am and one you are about you and a friend.\nDecí un I am y un you are — vos y un compa.",
    quiz: [
      {
        q: "“Vos sos maestro” in English is / “Vos sos maestro” en inglés es",
        options: ["You is a teacher", "You are a teacher", "Are teacher", "You teacher"],
        correct: 1,
        explain:
          "You are a teacher. You stays. are, not is.\nYou se queda. are, no is.",
      },
      {
        q: "Which sentence is missing the pronoun? / ¿Cuál le falta el pronoun?",
        options: ["I am tired", "You are ready", "Am a student", "You are a teacher"],
        correct: 2,
        explain:
          "Am a student dropped I. English needs I.\nFalta I. En inglés no se cae.",
      },
      {
        q: "I and you are / I y you son",
        options: [
          "verbs / verbos",
          "adjectives / adjetivos",
          "pronouns — little words for who / pronouns — el quién",
          "sounds only / solo sonidos",
        ],
        correct: 2,
        explain:
          "Pronouns stand in for the person. They stay in English.\nSon el quién. En inglés se quedan.",
      },
    ],
  },
  {
    id: "stem-english-e6",
    slug: "english-a-an-the",
    focus: "english",
    title: "10 · A / the — one vs the one / uno vs el que ya sabés",
    hook: "A teacher is one of many. The teacher is the one we both know.\nA teacher es uno de tantos. The teacher es el que ya conocemos.",
    concept:
      "a / an = one, not special yet. the = that one. an before a vowel sound (an apple, an hour).\na / an = uno. the = ese. an delante de sonido vocal.",
    teach: [
      {
        title: "One vs the one / Uno vs ese",
        body: "a and the are articles — tiny words in front of a noun. a car = one car, any car. the car = the car we both mean. an is the same as a, but before a vowel sound: an apple, an hour (the h is quiet).\n\nEn Honduras decís el carro, la baleada casi siempre. En inglés no siempre va the. I like coffee — no the, because coffee in general. I like the coffee = ese café. Decí: a teacher. Decí: the teacher. Sentí la diferencia.",
        example: { problem: "a baleada / the baleada", result: "one / the one we mean" },
        takeaway:
          "a = one. the = the one we know. an before a vowel sound.\na = uno. the = el que ya sabés. an ante vocal.",
      },
    ],
    workedExamples: [
      {
        problem: "I am ___ teacher. a or the?\nI am ___ teacher. ¿a o the?",
        solution: "a teacher",
        explanation:
          "One job, first time. a + noun.\nUn oficio, primera vez. a + noun.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: a or the — (1) I want ___ baleada. (2) ___ sun is hot.\nEn el papel: a o the — (1) I want ___ baleada. (2) ___ sun is hot.",
        solution: "a baleada; the sun",
        explanation:
          "One baleada. The sun — only one we both know.\nUna baleada. The sun — hay un sol, los dos lo sabemos.",
      },
    ],
    practice: [],
    pitfalls: [
      "The coffee when you mean coffee in general. / The de más cuando es el café en general.",
      "A apple. Use an. / A apple. Va an.",
    ],
    reflectPrompt:
      "Point at one thing: a ___. Point at the one you both know: the ___.\nSeñalá una cosa: a ___. La que ya saben los dos: the ___.",
    quiz: [
      {
        q: "I am ___ student. / Soy estudiante.",
        options: ["the", "a", "an", "— (nothing)"],
        correct: 1,
        explain:
          "a student — one job, first mention.\na student — un oficio.",
      },
      {
        q: "___ sun is hot. / El sol está caliente.",
        options: ["A", "An", "The", "— (nothing)"],
        correct: 2,
        explain:
          "the sun — the one we both know.\nthe sun — ese, el único.",
      },
      {
        q: "___ apple. / Una manzana.",
        options: ["A", "An", "The always", "— (nothing)"],
        correct: 1,
        explain:
          "an before a vowel sound. apple starts with a.\nan delante de sonido vocal.",
      },
    ],
  },
  {
    id: "stem-english-e7",
    slug: "english-adjective-before",
    focus: "english",
    title: "11 · Hot coffee / Café caliente",
    hook: "In English the how comes first. Hot coffee. Not coffee hot.\nEn inglés el cómo va primero. Hot coffee. No coffee hot.",
    concept:
      "Adjective + noun. How + name. hot coffee. big car.\nAdjective + noun. Cómo + nombre. Al revés que café caliente.",
    teach: [
      {
        title: "How, then name / Cómo, luego nombre",
        body: "You already know adjective = how, noun = name. In Honduras you say café caliente — name then how. In English: hot coffee — how then name. big carro → big car. tired kid. Decí: hot coffee. Decí: café caliente. Feel the flip.\n\nThis is the same two pieces. Only the order changes. Not a new word. A new seat.",
        example: { problem: "café caliente / carro grande", result: "hot coffee / big car" },
        takeaway:
          "English: how + name. Spanish: name + how.\nInglés: cómo + nombre. Español: nombre + cómo.",
      },
    ],
    workedExamples: [
      {
        problem: "Say “baleada caliente” in English.\nDecí “baleada caliente” en inglés.",
        solution: "hot baleada",
        explanation:
          "hot = adjective first. baleada = noun second.\nhot primero. baleada después.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: café caliente, cipote cansado, carro grande → English.\nEn el papel: café caliente, cipote cansado, carro grande → inglés.",
        solution: "hot coffee, tired kid, big car",
        explanation:
          "How first. Name second.\nCómo primero. Nombre después.",
      },
    ],
    practice: [],
    pitfalls: [
      "Coffee hot — Spanish order. / Orden del español.",
      "A tired before a noun is fine: a tired kid. I am a tired is still wrong.\nA tired kid está bien. I am a tired no.",
    ],
    reflectPrompt:
      "Look around. Name one thing with how + name. Say it.\nMirá alrededor. Una cosa: how + name. Decilo.",
    quiz: [
      {
        q: "café caliente in English is / café caliente en inglés es",
        options: ["coffee hot", "hot coffee", "hot the coffee", "coffee is hot only"],
        correct: 1,
        explain:
          "how + name: hot coffee.\ncómo + nombre: hot coffee.",
      },
      {
        q: "Which order is English? / ¿Cuál orden es inglés?",
        options: [
          "noun + adjective / nombre + cómo",
          "adjective + noun / cómo + nombre",
          "verb + verb",
          "the + the",
        ],
        correct: 1,
        explain:
          "Adjective first. Noun second.\nAdjective primero. Noun después.",
      },
      {
        q: "carro grande is / carro grande es",
        options: ["car big", "big car", "the big", "car is big only"],
        correct: 1,
        explain:
          "big car. how + name.\nbig car. cómo + nombre.",
      },
    ],
  },
  {
    id: "stem-english-e8",
    slug: "english-this-that",
    focus: "english",
    title: "12 · This / that — here vs there / aquí vs allá",
    hook: "This is close. That is over there. Point.\nThis es aquí. That es allá. Señalá.",
    concept:
      "this / that are pointing words in front of a noun. this baleada. that car.\nthis / that señalan. this = cerca. that = lejos.",
    teach: [
      {
        title: "Point and say / Señalá y decí",
        body: "this = the one in your hand, here. that = the one over there. this coffee. that pulpería. They sit in front of the noun, like a and the.\n\nEn Honduras: esta baleada, ese carro. this ≈ este / esta. that ≈ ese / esa / aquel. English does not change for gender. One this. One that. Decí: this. Tocá la mesa. Decí: that. Señalá la puerta.",
        example: { problem: "esta baleada / ese carro", result: "this baleada / that car" },
        takeaway:
          "this = here. that = there. Then the noun.\nthis = aquí. that = allá. Luego el noun.",
      },
    ],
    workedExamples: [
      {
        problem: "The baleada in your hand. this or that?\nLa baleada en la mano. ¿this o that?",
        solution: "this baleada",
        explanation:
          "Close = this.\nCerca = this.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: (1) the car across the street (2) the coffee you are holding.\nEn el papel: (1) el carro de enfrente (2) el café que tenés.",
        solution: "that car; this coffee",
        explanation:
          "Far = that. In your hand = this.\nLejos = that. En la mano = this.",
      },
    ],
    practice: [],
    pitfalls: [
      "This/that change for gender. They don’t. / No cambian por género.",
      "Putting this after the noun: baleada this. / this va delante.",
    ],
    reflectPrompt:
      "Point here: this ___. Point there: that ___. Say both.\nAquí: this ___. Allá: that ___. Decí las dos.",
    quiz: [
      {
        q: "The car far away is / El carro lejos es",
        options: ["this car", "that car", "a car only", "the car this"],
        correct: 1,
        explain:
          "Far = that car.\nLejos = that.",
      },
      {
        q: "The coffee in your hand is / El café en la mano es",
        options: ["that coffee", "this coffee", "coffee this", "the that coffee"],
        correct: 1,
        explain:
          "Close = this coffee.\nCerca = this.",
      },
      {
        q: "this and that go / this y that van",
        options: [
          "after the noun / después del noun",
          "before the noun / delante del noun",
          "instead of the verb / en vez del verb",
          "only in Spanish / solo en español",
        ],
        correct: 1,
        explain:
          "Like a and the: in front of the noun.\nComo a y the: delante del noun.",
      },
    ],
  },
  {
    id: "stem-english-e9",
    slug: "english-numbers-1-10",
    focus: "english",
    title: "13 · One to ten / Uno a diez",
    hook: "Say the ten. Point and count.\nDecí los diez. Señalá y contá.",
    concept:
      "one two three four five six seven eight nine ten. three is not tree.\nuno dos tres cuatro cinco seis siete ocho nueve diez. three no es tree.",
    teach: [
      {
        title: "Say them / Decilos",
        body: "one two three four five six seven eight nine ten. Say them slow. three has th — tongue between the teeth. Not tree. That tree is a noun. this three is a number. Count what you can point at: one baleada. two carros. five lempiras. ten lempiras.\n\nDecí conmigo: one. two. three — lengua entre los dientes. No es tree. Contá: one baleada. two carros. ten lempiras. El número va delante del noun: three baleadas. Como the, como this.",
        example: { problem: "cinco lempiras / tres baleadas", result: "five lempiras / three baleadas" },
        takeaway:
          "Say three with th. Number, then the noun.\nDecí three con th. Número, luego el noun.",
      },
    ],
    workedExamples: [
      {
        problem: "How do you say cinco?\n¿Cómo se dice cinco?",
        solution: "five",
        explanation:
          "cinco = five. Say it. Not tree.\ncinco es five. Decilo.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper, write one to ten. Circle three. Say it with th.\nEn el papel, escribí one to ten. Circulá three. Decilo con th.",
        solution: "one two three four five six seven eight nine ten",
        explanation:
          "three is the number. tree is the plant.\nthree es el número. tree es el árbol.",
      },
    ],
    practice: [],
    pitfalls: [
      "three = tree. Different mouth. / three no es tree.",
      "Putting the number after: baleadas three. / El número va delante.",
    ],
    reflectPrompt:
      "Count five things you can see. Say the number, then the noun.\nContá cinco cosas. Número, luego el noun.",
    quiz: [
      {
        q: "cinco in English is / cinco en inglés es",
        options: ["four / cuatro", "five / cinco", "six / seis", "nine / nueve"],
        correct: 1,
        explain:
          "cinco = five.\ncinco es five.",
      },
      {
        q: "three is not / three no es",
        options: ["a number / un número", "tree / el árbol", "3", "th + ree"],
        correct: 1,
        explain:
          "three = 3. tree = the plant. Tongue out for th.\nthree es 3. tree es el árbol.",
      },
      {
        q: "ten lempiras is / ten lempiras son",
        options: [
          "lempiras ten",
          "diez lempiras",
          "one lempira",
          "three trees / tres árboles",
        ],
        correct: 1,
        explain:
          "Number first: ten lempiras = diez lempiras.\nNúmero primero: ten lempiras.",
      },
    ],
  },
  {
    id: "stem-english-e10",
    slug: "english-he-she-is",
    focus: "english",
    title: "14 · He is, she is / Él es, ella es",
    hook: "I am. You are. He is. She is.\nI am. You are. He is. She is.",
    concept:
      "he = él. she = ella. They take is, not are. The pronoun stays.\nhe = él. she = ella. Llevan is, no are. El pronoun se queda.",
    teach: [
      {
        title: "He and she / Él y ella",
        body: "I am tired. You are tired. He is tired. She is tired. he = él. she = ella. For he and she the verb is is — not are, not am. Él es maestro → He is a teacher. Ella está cansada → She is tired. Same a / no-a rule as I am.\n\nEn Honduras podés decir “está cansada” y se cae ella. En inglés no. She stays. He stays. Decí: he is ready. Decí: she is a teacher. Sentí is.",
        example: { problem: "Él es maestro / Ella está lista", result: "He is a teacher / She is ready" },
        takeaway:
          "he / she + is. The who stays.\nhe / she + is. El quién se queda.",
      },
    ],
    workedExamples: [
      {
        problem: "Say “Ella es estudiante” in English.\nDecí “Ella es estudiante” en inglés.",
        solution: "She is a student.",
        explanation:
          "She stays. is, not are. student is a noun, so a.\nShe se queda. is, no are. student es noun, lleva a.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: Él está listo. Ella es maestra. → two English sentences.\nEn el papel: Él está listo. Ella es maestra. → dos oraciones.",
        solution: "He is ready. She is a teacher.",
        explanation:
          "ready = adjective, no a. teacher = noun, a.\nready es adjective, sin a. teacher es noun, con a.",
      },
    ],
    practice: [],
    pitfalls: [
      "He are / She are. / Es he is, she is.",
      "Is tired — dropped he or she. / Se cayó el pronoun.",
    ],
    reflectPrompt:
      "One he is and one she is about people you know.\nUn he is y un she is de gente que conocés.",
    quiz: [
      {
        q: "“Él es maestro” in English is / “Él es maestro” en inglés es",
        options: ["He are a teacher", "He is a teacher", "Is teacher", "He teacher"],
        correct: 1,
        explain:
          "He is a teacher. He stays. is, not are.\nHe se queda. is, no are.",
      },
      {
        q: "“Ella está cansada” in English is / “Ella está cansada” en inglés es",
        options: ["She is a tired", "She are tired", "She is tired", "Is tired"],
        correct: 2,
        explain:
          "She is tired. tired is an adjective. No a.\ntired es adjective. Sin a.",
      },
      {
        q: "he and she take / he y she llevan",
        options: ["am", "are", "is", "do"],
        correct: 2,
        explain:
          "I am. You are. He is. She is.\nI am. You are. He is. She is.",
      },
    ],
  },
  {
    id: "stem-english-e11",
    slug: "english-do-support",
    focus: "english",
    title: "15 · Do you / Does he",
    hook: "Spanish asks with the voice. English brings do.\nEn español preguntás con la voz. En inglés entra do.",
    concept:
      "Do you eat? I don’t eat. Does he eat? He doesn’t. do / does is a helper, not the food.\n¿Comés? No como. ¿Come él? do / does ayuda. No es el comer.",
    teach: [
      {
        title: "The helper / El ayudante",
        body: "You eat baleadas. That is a statement. Do you eat baleadas? That is the question. do is not the eating. eat is the verb. do is the helper that makes the question. I don’t eat = I do not eat. don’t is do + not.\nHe and she take does. Does he eat? He doesn’t eat. Not Do he eat.\n\nEn Honduras: ¿Comés baleadas? No comés. No hay un do. En inglés el do entra para preguntar y para el no. Decí: Do you eat baleadas? Decí: I don’t. Decí: Does he eat? He doesn’t.",
        example: {
          problem: "¿Comés baleadas? / Él no come.",
          result: "Do you eat baleadas? / He doesn’t eat.",
        },
        takeaway:
          "do / does = helper. I you we they → do. he she → does.\ndo / does ayuda. I you we they → do. he she → does.",
      },
    ],
    workedExamples: [
      {
        problem: "Make a question: You like coffee.\nHacé la pregunta: You like coffee.",
        solution: "Do you like coffee?",
        explanation:
          "do in front. you stays. like stays. Not Like you coffee.\ndo adelante. you se queda. like se queda.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: (1) You eat. → question. (2) He likes coffee. → no.\nEn el papel: (1) You eat. → pregunta. (2) He likes coffee. → no.",
        solution: "Do you eat? He doesn’t like coffee.",
        explanation:
          "you → do. he → does / doesn’t. like, not likes, after doesn’t.\nyou → do. he → does / doesn’t. Después de doesn’t va like, no likes.",
      },
    ],
    practice: [],
    pitfalls: [
      "Do he eat? He takes does. / He lleva does.",
      "I no eat. English wants don’t. / Va I don’t eat.",
    ],
    reflectPrompt:
      "Ask a friend one Do you … ? Say one I don’t.\nPreguntale a un compa un Do you … ? Decí un I don’t.",
    quiz: [
      {
        q: "“¿Comés baleadas?” in English is / “¿Comés baleadas?” en inglés es",
        options: [
          "You eat baleadas?",
          "Do you eat baleadas?",
          "Eat you baleadas?",
          "You do baleadas?",
        ],
        correct: 1,
        explain:
          "Do you eat baleadas? do is the helper. eat is the verb.\ndo ayuda. eat es el verb.",
      },
      {
        q: "He ___ like coffee? / ¿A él le gusta el café?",
        options: ["do", "does", "is", "are"],
        correct: 1,
        explain:
          "Does he like coffee? he takes does.\nhe lleva does.",
      },
      {
        q: "I ___ eat that. (no) / Yo no como eso.",
        options: ["no", "not", "don’t", "doesn’t"],
        correct: 2,
        explain:
          "I don’t eat. I / you take don’t. He / she take doesn’t.\nI / you → don’t. He / she → doesn’t.",
      },
    ],
  },
  {
    id: "stem-english-e12",
    slug: "english-we-they-are",
    focus: "english",
    title: "16 · We are, they are / Nosotros somos",
    hook: "I am. You are. He is. We are. They are.\nI am. You are. He is. We are. They are.",
    concept:
      "we = nosotros. they = ellos / ellas. Both take are, like you.\nwe = nosotros. they = ellos / ellas. Los dos llevan are.",
    teach: [
      {
        title: "More than one / Más de uno",
        body: "we = you and I. they = those people. We are tired. They are ready. Same are as you are. Not we is. Not they is. Nosotros somos estudiantes → We are students. Ellos están cansados → They are tired. One they for ellos and ellas. No gender change.\n\nEn Honduras: nosotros / nosotras, ellos / ellas. En inglés: we, they. Decí: we are ready. Decí: they are teachers. Sentí are. The who stays.",
        example: {
          problem: "Nosotros somos estudiantes / Ellos están listos",
          result: "We are students / They are ready",
        },
        takeaway:
          "we / they + are. One they for ellos and ellas.\nwe / they + are. Un they para ellos y ellas.",
      },
    ],
    workedExamples: [
      {
        problem: "Say “Nosotros estamos cansados” in English.\nDecí “Nosotros estamos cansados” en inglés.",
        solution: "We are tired.",
        explanation:
          "We stays. are, not is. tired is an adjective.\nWe se queda. are, no is. tired es adjective.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: Nosotros somos maestros. Ellas están listas. → two English sentences.\nEn el papel: Nosotros somos maestros. Ellas están listas. → dos oraciones.",
        solution: "We are teachers. They are ready.",
        explanation:
          "teachers = noun, no a when it is more than one. they = ellas too.\nteachers es plural. they también es ellas.",
      },
    ],
    practice: [],
    pitfalls: [
      "We is / They is. / Es we are, they are.",
      "We are a teachers — a is for one. / a es para uno.",
    ],
    reflectPrompt:
      "One we are about you and a friend. One they are about two people you know.\nUn we are — vos y un compa. Un they are — dos que conocés.",
    quiz: [
      {
        q: "“Nosotros somos estudiantes” in English is / “Nosotros somos estudiantes” en inglés es",
        options: ["We is students", "We are students", "We are a students", "Are students"],
        correct: 1,
        explain:
          "We are students. We stays. are, not is.\nWe se queda. are, no is.",
      },
      {
        q: "“Ellas están listas” in English is / “Ellas están listas” en inglés es",
        options: ["They is ready", "She are ready", "They are ready", "Are ready"],
        correct: 2,
        explain:
          "they = ellos or ellas. They are ready.\nthey es ellos o ellas.",
      },
      {
        q: "we and they take / we y they llevan",
        options: ["am", "is", "are", "does"],
        correct: 2,
        explain:
          "you / we / they take are. I take am. he / she take is.\nyou we they → are.",
      },
    ],
  },
  {
    id: "stem-english-e13",
    slug: "english-have-has",
    focus: "english",
    title: "17 · Have / Has — what you hold",
    hook: "Have is hold. I have a car. He has a baleada.\nHave es tener. I have a car. He has a baleada.",
    concept:
      "I you we they have. he she has. Age is not have — I am 20, not I have 20 years.\nI you we they have. he she has. La edad no es have — I am 20.",
    teach: [
      {
        title: "Hold it / Tenelo",
        body: "have / has = you hold it, it is yours. I have a carro. You have five lempiras. He has a baleada. She has a pulpería. I you we they → have. he she → has. Same split as do / does.\nAge is different. Tengo 20 años is not I have 20 years. English: I am 20. The years are not a thing you hold.\n\nDecí: I have a car. Decí: she has a baleada. Decí: I am 20. Sentí have vs am.",
        example: {
          problem: "Tengo un carro / Él tiene una baleada / Tengo 20 años",
          result: "I have a car / He has a baleada / I am 20",
        },
        takeaway:
          "have / has = hold. Age uses am / is / are.\nhave / has = tener. La edad va con am / is / are.",
      },
    ],
    workedExamples: [
      {
        problem: "Say “Ella tiene un carro.” Then say your age, not with have.\nDecí “Ella tiene un carro.” Después tu edad, no con have.",
        solution: "She has a car. I am ___ .",
        explanation:
          "she → has. Age → I am, not I have.\nshe lleva has. Edad: I am.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: (1) Yo tengo cinco lempiras. (2) Él tiene una baleada. (3) Tengo 18 años.\nEn el papel: (1) Yo tengo cinco lempiras. (2) Él tiene una baleada. (3) Tengo 18 años.",
        solution: "I have five lempiras. He has a baleada. I am 18.",
        explanation:
          "I → have. he → has. Age is I am.\nI → have. he → has. Edad: I am.",
      },
    ],
    practice: [],
    pitfalls: [
      "He have / I has. / He has. I have.",
      "I have 20 years. Age is I am 20. / La edad no es have.",
    ],
    reflectPrompt:
      "Say one thing you have and your age with I am.\nDecí una cosa que tenés y tu edad con I am.",
    quiz: [
      {
        q: "“Él tiene una baleada” in English is / “Él tiene una baleada” en inglés es",
        options: ["He have a baleada", "He has a baleada", "He is a baleada", "He have baleada"],
        correct: 1,
        explain:
          "He has a baleada. he / she take has.\nhe / she llevan has.",
      },
      {
        q: "“Tengo 20 años” in English is / “Tengo 20 años” en inglés es",
        options: ["I have 20 years", "I have 20", "I am 20", "I has 20 years"],
        correct: 2,
        explain:
          "Age is I am 20. Not I have 20 years.\nLa edad es I am. No I have.",
      },
      {
        q: "I you we they take / I you we they llevan",
        options: ["has", "have", "is", "does"],
        correct: 1,
        explain:
          "have with I you we they. has with he she.\nhave con I you we they. has con he she.",
      },
    ],
  },
  {
    id: "stem-english-e14",
    slug: "english-was-were",
    focus: "english",
    title: "18 · Was / Were — yesterday / ayer",
    hook: "am / is → was. are → were. Yesterday.\nam / is → was. are → were. Ayer.",
    concept:
      "I he she was. you we they were. era and estaba both become was / were.\nI he she was. you we they were. era y estaba las dos van a was / were.",
    teach: [
      {
        title: "Yesterday / Ayer",
        body: "Today: I am tired. Yesterday: I was tired. Today: You are ready. Yesterday: You were ready. I he she → was. you we they → were. Same who-stays rule. Ayer estaba cansado → I was tired. Ayer éramos estudiantes → We were students. Spanish era and estaba both land here. One past of be.\n\nDecí: I was tired. Decí: you were ready. Decí: they were at the pulpería. Sentí was y were. Not I were. Not they was.",
        example: {
          problem: "Ayer yo estaba cansado / Ayer ustedes estaban listos",
          result: "I was tired / You were ready",
        },
        takeaway:
          "I he she → was. you we they → were. Ayer.\nI he she → was. you we they → were. Ayer.",
      },
    ],
    workedExamples: [
      {
        problem: "Say “Ayer ella era maestra.”\nDecí “Ayer ella era maestra.”",
        solution: "She was a teacher.",
        explanation:
          "she → was. teacher is a noun, so a. era and estaba both use was here.\nshe → was. teacher es noun, lleva a.",
      },
    ],
    tryIt: [
      {
        prompt:
          "On paper: Ayer yo estaba listo. Ayer nosotros éramos estudiantes.\nEn el papel: Ayer yo estaba listo. Ayer nosotros éramos estudiantes.",
        solution: "I was ready. We were students.",
        explanation:
          "I → was. we → were.\nI → was. we → were.",
      },
    ],
    practice: [],
    pitfalls: [
      "I were / They was. / I was. They were.",
      "I was yesterday tired — put yesterday first or last, not in the middle of was tired.\nAyer va al inicio o al final.",
    ],
    reflectPrompt:
      "One I was from yesterday. One they were about two people.\nUn I was de ayer. Un they were de dos personas.",
    quiz: [
      {
        q: "“Ayer yo estaba cansado” in English is / “Ayer yo estaba cansado” en inglés es",
        options: ["I were tired", "I was tired", "I am tired yesterday", "I was a tired"],
        correct: 1,
        explain:
          "I was tired. I takes was.\nI lleva was.",
      },
      {
        q: "“Ayer ustedes estaban listos” in English is / “Ayer ustedes estaban listos” en inglés es",
        options: ["You was ready", "You were ready", "You are ready", "They was ready"],
        correct: 1,
        explain:
          "you → were. Yesterday or not, you never takes was in this sitting.\nyou lleva were.",
      },
      {
        q: "he and she in the past take / he y she en el pasado llevan",
        options: ["were", "are", "was", "have"],
        correct: 2,
        explain:
          "I he she → was. you we they → were.\nI he she → was. you we they → were.",
      },
    ],
  },
];

export const ENGLISH_SAMPLE_LESSONS: PureLesson[] = [
  ...ENGLISH_CORE_LESSONS,
  ...ENGLISH_MORE_LESSONS,
];
