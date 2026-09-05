import type { PureLesson } from "@/features/stem/sampleLessons";

export const ENGLISH_MORE_SLUGS = [
  "english-present-continuous",
  "english-object-pronouns",
  "english-want-need",
  "english-can-cannot",
  "english-because",
  "english-there-is",
  "english-lets",
  "english-days-time",
  "english-going-to",
  "english-like-dont-like",
  "english-please-thanks",
  "english-in-on-at",
] as const;

function en(spec: {
  id: string;
  slug: string;
  n: number;
  title: string;
  hook: string;
  concept: string;
  teachTitle: string;
  body: string;
  example: { problem: string; result: string };
  takeaway: string;
  worked: { problem: string; solution: string; explanation: string };
  tryIt: { prompt: string; solution: string; explanation: string };
  quiz: { q: string; options: [string, string, string, string]; explain: string };
}): PureLesson {
  return {
    id: spec.id,
    slug: spec.slug,
    focus: "english",
    title: spec.title,
    hook: spec.hook,
    concept: spec.concept,
    teach: [
      {
        title: spec.teachTitle,
        body: spec.body,
        example: spec.example,
        takeaway: spec.takeaway,
      },
    ],
    workedExamples: [spec.worked],
    tryIt: [spec.tryIt],
    practice: [],
    pitfalls: [],
    reflectPrompt: spec.takeaway,
    quiz: [
      {
        q: spec.quiz.q,
        options: spec.quiz.options,
        correct: 0,
        explain: spec.quiz.explain,
      },
    ],
  };
}

export const ENGLISH_MORE_LESSONS: PureLesson[] = [
  en({
    id: "stem-english-e15",
    slug: "english-present-continuous",
    n: 19,
    title: "19 · I am eating / Estoy comiendo",
    hook: "Right now. I am + verb-ing.\nAhora. I am + verbo-ing.",
    concept: "I am eating. You are eating. He is eating.\nYo estoy comiendo. Vos estás comiendo. Él está comiendo.",
    teachTitle: "Now / Ahora",
    body: "I am eating a baleada. Not I eat (that's a habit). Right now.\n\nEstoy comiendo una baleada. No es I eat (eso es costumbre). Es ahora.",
    example: { problem: "I ___ eating", result: "am" },
    takeaway: "I am + verb-ing = now.\nI am + verbo-ing = ahora.",
    worked: {
      problem: "Right now: I / eat / baleada\nAhora: yo / comer / baleada",
      solution: "I am eating a baleada.\nEstoy comiendo una baleada.",
      explanation: "am + eating. Not I eat.\nNo es I eat.",
    },
    tryIt: {
      prompt: "You / read / now. Say it.\nVos / leer / ahora.",
      solution: "You are reading.\nEstás leyendo.",
      explanation: "you are + -ing.",
    },
    quiz: {
      q: "Right now, eating: / Ahora, comiendo:",
      options: [
        "I am eating / Estoy comiendo",
        "I eat / Yo como (habit / costumbre)",
        "I eating / (missing am)",
        "I am eat / (no -ing)",
      ],
      explain: "Now needs am/is/are + -ing.\nAhora lleva am/is/are + -ing.",
    },
  }),
  en({
    id: "stem-english-e16",
    slug: "english-object-pronouns",
    n: 20,
    title: "20 · Me / him / her — Me / lo / la",
    hook: "After the verb: me, you, him, her, us, them.\nDespués del verbo: me, you, him, her, us, them.",
    concept: "She sees me. I see him.\nElla me ve. Yo lo veo.",
    teachTitle: "After the verb / Después del verbo",
    body: "I is the doer. Me is the one who gets it. Call him. Not call he.\n\nI es quien hace. Me es quien recibe. Call him. No call he.",
    example: { problem: "Call ___ (he)", result: "him" },
    takeaway: "After the verb: me him her us them.\nDespués del verbo: me him her us them.",
    worked: {
      problem: "She calls (I).\nElla llama (yo).",
      solution: "She calls me.\nElla me llama.",
      explanation: "Object = me, not I.\nObjeto = me, no I.",
    },
    tryIt: {
      prompt: "I see (he). / Yo veo (él).",
      solution: "I see him. / Lo veo.",
      explanation: "him, not he.",
    },
    quiz: {
      q: "I see ___ (she).",
      options: [
        "her / la",
        "she / ella (that's the doer / eso es quien hace)",
        "he / él",
        "I / yo",
      ],
      explain: "Object form her.\nForma objeto: her.",
    },
  }),
  en({
    id: "stem-english-e17",
    slug: "english-want-need",
    n: 21,
    title: "21 · Want / need — Querer / necesitar",
    hook: "I want coffee. I need work.\nQuiero café. Necesito trabajo.",
    concept: "want = wish. need = must have.\nwant = desear. need = hace falta.",
    teachTitle: "Want vs need / Querer vs necesitar",
    body: "I want a phone. I need water. Need is heavier.\n\nQuiero un teléfono. Necesito agua. Need pesa más.",
    example: { problem: "I ___ water (must)", result: "need" },
    takeaway: "want = wish. need = must.\nwant = gana. need = hace falta.",
    worked: {
      problem: "I / want / baleada. I / need / sleep.",
      solution: "I want a baleada. I need sleep.\nQuiero una baleada. Necesito dormir.",
      explanation: "Want is a like. Need is a must.\nWant es gana. Need es falta.",
    },
    tryIt: {
      prompt: "You / need / money. Say it.\nNecesitás plata.",
      solution: "You need money. / Vos necesitás dinero.",
      explanation: "need + noun.",
    },
    quiz: {
      q: "Air to live: I ___ air.",
      options: [
        "need / necesito",
        "want / quiero (too light / muy suave)",
        "am / soy",
        "have 20 years / (age is I am)",
      ],
      explain: "Must-have is need.\nLo que hace falta es need.",
    },
  }),
  en({
    id: "stem-english-e18",
    slug: "english-can-cannot",
    n: 22,
    title: "22 · Can / can't — Puedo / no puedo",
    hook: "Can = able. Can't = not able.\nCan = podés. Can't = no podés.",
    concept: "I can wait. I can't send MNQ.\nPuedo esperar. No puedo mandar MNQ.",
    teachTitle: "Able / Capaz",
    body: "Can + verb. I can go. I can't go. No to.\n\nCan + verbo. I can go. I can't go. Sin to.",
    example: { problem: "I can ___ (go)", result: "go" },
    takeaway: "can + verb. can't + verb. No to.\ncan + verbo. Sin to.",
    worked: {
      problem: "I / can / wait.",
      solution: "I can wait. / Puedo esperar.",
      explanation: "Not I can to wait.",
    },
    tryIt: {
      prompt: "I / can't / overnight. Say it.",
      solution: "I can't hold overnight. / No puedo dejarlo overnight.",
      explanation: "can't + verb.",
    },
    quiz: {
      q: "Able to go:",
      options: [
        "I can go / Puedo ir",
        "I can to go / (no to)",
        "I can't go / (that's the no)",
        "I am go",
      ],
      explain: "can + verb, no to.",
    },
  }),
  en({
    id: "stem-english-e19",
    slug: "english-because",
    n: 23,
    title: "23 · Because / Porque",
    hook: "Why? Because.\n¿Por qué? Because.",
    concept: "I stop because it is overnight.\nParo because es overnight.",
    teachTitle: "Why / Por qué",
    body: "Because + reason. I flatten because overnight is a no.\n\nBecause + razón. Flatten because overnight is a no.",
    example: { problem: "I stop ___ I hit $30", result: "because" },
    takeaway: "because + reason.\nbecause + la razón.",
    worked: {
      problem: "No trade / MNQ. Join with because.",
      solution: "No trade because it is MNQ.\nNo trade because es MNQ.",
      explanation: "because names the gate.",
    },
    tryIt: {
      prompt: "I wait / the tick is 0.50. Use because.",
      solution: "I wait because the tick is 0.50.",
      explanation: "because + clause.",
    },
    quiz: {
      q: "Why no MNQ?",
      options: [
        "Because it is $2/pt / Porque es $2/pt",
        "And it is $2/pt / (and is not why)",
        "But $2/pt",
        "I am $2/pt",
      ],
      explain: "because answers why.\nbecause responde por qué.",
    },
  }),
  en({
    id: "stem-english-e20",
    slug: "english-there-is",
    n: 24,
    title: "24 · There is / There are — Hay",
    hook: "There is one. There are two.\nHay uno. Hay dos.",
    concept: "There is a pulpería. There are two carros.\nHay una pulpería. Hay dos carros.",
    teachTitle: "Hay",
    body: "There is + one. There are + two or more. Hay covers both in Spanish.\n\nThere is = uno. There are = dos o más.",
    example: { problem: "There ___ two tickets", result: "are" },
    takeaway: "there is (1). there are (2+).\nthere is uno. there are dos+.",
    worked: {
      problem: "one baleada on the table.",
      solution: "There is a baleada.\nHay una baleada.",
      explanation: "One → is.",
    },
    tryIt: {
      prompt: "three nanos. There ___",
      solution: "There are three nanos.",
      explanation: "Plural → are.",
    },
    quiz: {
      q: "Two stops on the chart:",
      options: [
        "There are two stops",
        "There is two stops",
        "They is two stops",
        "Have two stops",
      ],
      explain: "Plural → there are.",
    },
  }),
  en({
    id: "stem-english-e21",
    slug: "english-lets",
    n: 25,
    title: "25 · Let's / Vamos a",
    hook: "Let's flatten. Let's wait.\nVamos a flatten. Vamos a esperar.",
    concept: "Let's + verb. We do it together.\nLet's + verbo. Juntos.",
    teachTitle: "Together / Juntos",
    body: "Let's go. Let's not send it. Not lets go (that's a verb 'let').\n\nLet's go. Let's not send it. No es lets without the apostrophe in speech — write let's.",
    example: { problem: "___ wait", result: "Let's" },
    takeaway: "Let's + verb.\nLet's + verbo.",
    worked: {
      problem: "Suggest: flatten now.",
      solution: "Let's flatten.\nVamos a cerrar.",
      explanation: "Let's + flatten.",
    },
    tryIt: {
      prompt: "Suggest: wait for the tick.",
      solution: "Let's wait for the tick.",
      explanation: "Let's + wait.",
    },
    quiz: {
      q: "We should wait, together:",
      options: [
        "Let's wait",
        "Lets wait (write let's)",
        "Let we wait",
        "I am wait",
      ],
      explain: "Let's + verb.",
    },
  }),
  en({
    id: "stem-english-e22",
    slug: "english-days-time",
    n: 26,
    title: "26 · Days and time / Días y hora",
    hook: "Monday. At 9. In the morning.\nLunes. At 9. In the morning.",
    concept: "on Monday. at 9. in the morning.\non lunes. at 9. in the morning.",
    teachTitle: "On / at / in",
    body: "on Monday. at 9:00. in the morning. Overnight is not a weekday — it is a time gate.\n\non Monday. at 9:00. in the morning.",
    example: { problem: "___ Monday", result: "on" },
    takeaway: "on + day. at + clock. in + part of day.\non día. at hora. in parte del día.",
    worked: {
      problem: "The sitting is Monday 9 in the morning.",
      solution: "on Monday at 9 in the morning.",
      explanation: "on / at / in each take their noun.",
    },
    tryIt: {
      prompt: "Friday / 4 / afternoon.",
      solution: "on Friday at 4 in the afternoon.",
      explanation: "on day, at clock, in part.",
    },
    quiz: {
      q: "The clock 9:00:",
      options: [
        "at 9 / a las 9",
        "on 9",
        "in 9",
        "I am 9",
      ],
      explain: "at + clock time.",
    },
  }),
  en({
    id: "stem-english-e23",
    slug: "english-going-to",
    n: 27,
    title: "27 · Going to / Voy a",
    hook: "I am going to wait.\nVoy a esperar.",
    concept: "am/is/are going to + verb = plan.\nvoy a + verbo = plan.",
    teachTitle: "Plan / Plan",
    body: "I am going to flatten. Not I going to. Need am/is/are.\n\nI am going to flatten. Lleva am/is/are.",
    example: { problem: "I am going to ___ (wait)", result: "wait" },
    takeaway: "am/is/are going to + verb.\nvoy a + verbo.",
    worked: {
      problem: "Plan: I / stop at $30.",
      solution: "I am going to stop at $30.",
      explanation: "am going to + stop.",
    },
    tryIt: {
      prompt: "He / going to / wait.",
      solution: "He is going to wait.",
      explanation: "he is.",
    },
    quiz: {
      q: "Plan to wait:",
      options: [
        "I am going to wait",
        "I going to wait",
        "I am go wait",
        "I wait going",
      ],
      explain: "am going to + verb.",
    },
  }),
  en({
    id: "stem-english-e24",
    slug: "english-like-dont-like",
    n: 28,
    title: "28 · Like / don't like — Me gusta / no",
    hook: "I like coffee. I don't like MNQ.\nMe gusta el café. No me gusta MNQ.",
    concept: "like + noun or like + -ing.\nlike + cosa o like + -ing.",
    teachTitle: "Like / Gusta",
    body: "I like baleadas. I don't like overnight. don't = do not.\n\nI like baleadas. I don't like overnight.",
    example: { problem: "I ___ like MNQ", result: "don't" },
    takeaway: "I like X. I don't like X.\nMe gusta. No me gusta.",
    worked: {
      problem: "Negate: I like overnight.",
      solution: "I don't like overnight.",
      explanation: "don't like.",
    },
    tryIt: {
      prompt: "I / like / paper.",
      solution: "I like paper. / Me gusta el papel.",
      explanation: "like + noun.",
    },
    quiz: {
      q: "No MNQ, as a like:",
      options: [
        "I don't like MNQ",
        "I no like MNQ",
        "I am not like MNQ",
        "I don't liking MNQ",
      ],
      explain: "don't like + noun.",
    },
  }),
  en({
    id: "stem-english-e25",
    slug: "english-please-thanks",
    n: 29,
    title: "29 · Please / thanks — Porfa / gracias",
    hook: "Please wait. Thanks.\nPlease esperá. Thanks.",
    concept: "please + request. thanks / thank you after.\nplease pide. thanks agradece.",
    teachTitle: "Soft / Suave",
    body: "Wait, please. Thanks for waiting. Thank you is a little slower. Same job.\n\nWait, please. Thanks.",
    example: { problem: "Wait, ___", result: "please" },
    takeaway: "please to ask. thanks after.\nplease pide. thanks después.",
    worked: {
      problem: "Ask someone to wait, then thank them.",
      solution: "Please wait. Thanks.\nPorfa esperá. Gracias.",
      explanation: "please then thanks.",
    },
    tryIt: {
      prompt: "Ask: check the tick. Be polite.",
      solution: "Please check the tick.",
      explanation: "please + verb.",
    },
    quiz: {
      q: "Polite ask to wait:",
      options: [
        "Please wait",
        "Wait you",
        "Thanks wait (that's after)",
        "I am wait",
      ],
      explain: "please + verb to ask.",
    },
  }),
  en({
    id: "stem-english-e26",
    slug: "english-in-on-at",
    n: 30,
    title: "30 · In / on / at — En",
    hook: "in Honduras. on the desk. at the pulpería.\nin Honduras. on the desk. at the pulpería.",
    concept: "in = inside / country. on = surface / day. at = point.\nin país. on superficie o día. at punto.",
    teachTitle: "Three ens / Tres en",
    body: "in Tegucigalpa. on paper. at 9. Spanish uses en for a lot of this. English splits it.\n\nin Tegucigalpa. on paper. at 9.",
    example: { problem: "___ paper", result: "on" },
    takeaway: "in / on / at — pick the box.\nin / on / at — elegí la caja.",
    worked: {
      problem: "The ticket is (desk).",
      solution: "on the desk.\nen el escritorio — English: on.",
      explanation: "surface → on.",
    },
    tryIt: {
      prompt: "I am ___ Honduras.",
      solution: "in Honduras.",
      explanation: "country → in.",
    },
    quiz: {
      q: "The sitting is ___ the desk, ___ 9.",
      options: [
        "on / at",
        "in / in",
        "at / on",
        "in / on",
      ],
      explain: "on a surface, at a clock.",
    },
  }),
];
