import type { PureLesson } from "@/features/stem/sampleLessons";

export const ENGLISH_SAMPLE_SLUGS = [
  "english-nouns-names",
  "english-verbs-do",
  "english-adjectives-how",
  "english-letters-you-know",
  "english-sounds-spanish-misses",
  "english-cognates-you-know",
  "english-false-friends",
  "english-i-am",
] as const;

/**
 * A0 sittings. Bilingual English + Honduran Spanish (voseo). Sound-first,
 * street examples (pulpería, baleada, carro). Parts of speech named in both
 * languages. Desk plays teach[0] + worked[0] + tryIt[0] + quiz[0].
 */
export const ENGLISH_SAMPLE_LESSONS: PureLesson[] = [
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
          "am = verb. job = noun + a. how = adjective, no a.\nam = verb. oficio = noun + a. cómo = adjective, sin a.",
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
];
