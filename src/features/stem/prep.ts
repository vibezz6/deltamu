import type { PureLesson } from "@/features/stem/sampleLessons";

/**
 * Prep Track A — King-defined sittings (2026-09-05).
 * Source: notes/trusted/PREP-TRACK-A-SITTINGS.md.
 *
 * Only Sitting 01 is desk-playable content today. Sittings 02–10 are
 * title stubs for the Track A index (content lands per King briefs).
 */

export const PREP_SITTING_01_SLUG = "prep-whole-numbers";

export const PREP_TRACK_SLUGS = [PREP_SITTING_01_SLUG] as const;

export interface PrepTrackEntry {
  n: string;
  slug: string | null;
  title: string;
}

export const PREP_TRACK_A: PrepTrackEntry[] = [
  { n: "01", slug: PREP_SITTING_01_SLUG, title: "Whole numbers & place value" },
  { n: "02", slug: null, title: "Fractions as parts + number line" },
  { n: "03", slug: null, title: "Equivalent fractions" },
  { n: "04", slug: null, title: "Decimals and fractions" },
  { n: "05", slug: null, title: "Percents as per-hundred" },
  { n: "06", slug: null, title: "Ratio & rate" },
  { n: "07", slug: null, title: "Proportional thinking" },
  { n: "08", slug: null, title: "Letters as numbers" },
  { n: "09", slug: null, title: "Write 5 clear sentences" },
  { n: "10", slug: null, title: "How to sit 60 minutes" },
];

const SITTING_01: PureLesson = {
  id: "prep-track-a-01",
  slug: PREP_SITTING_01_SLUG,
  focus: "math",
  title: "Whole numbers & place value",
  hook: "Everything later — decimals, money, algebra — sits on place value. This sitting is a confidence rebuild: adult clarity, not baby math.",
  concept: "Every digit has a job: ones, tens, hundreds, thousands, and the pattern continues left.",
  teach: [
    {
      title: "Every digit has a job",
      body: "Write: a digit's value = digit × its place. In 4,706 the 4 is not four — it is 4 thousands. The 0 in the tens place is a placeholder holding the line so the 7 and the 6 keep their jobs.",
      example: { problem: "4,706", result: "4 thousands + 7 hundreds + 0 tens + 6 ones" },
      takeaway: "value = digit × place",
    },
    {
      title: "Saying it and expanding it are the same idea",
      body: "Saying a number out loud and writing it in expanded form are the same idea in two costumes. Four thousand seven hundred six is 4000 + 700 + 6. If you can say it, you can expand it — and the reverse.",
      example: { problem: "9,085", result: "9000 + 80 + 5 · nine thousand eighty-five" },
      takeaway: "say it = expand it",
    },
    {
      title: "Compare place by place from the left",
      body: "Comparing numbers is comparing place by place from the left — not guessing from length alone. 4,706 vs 4,670: same thousands, then 7 hundreds beats 6 hundreds. And 999 loses to 1,002 no matter how it feels.",
      example: { problem: "4,706 vs 4,670", result: "4,706 wins on the hundreds" },
      takeaway: "compare from the left",
      visual: {
        kind: "numberline",
        min: 4600,
        max: 4750,
        marks: [
          { at: 4670, label: "4,670" },
          { at: 4706, label: "4,706", tone: "accent" },
        ],
        segment: { from: 4670, to: 4706 },
      },
    },
  ],
  workedExamples: [
    {
      problem: "Number 4,706. Say it, expand it, compare it to 4,670.",
      solution: "Four thousand seven hundred six = 4000 + 700 + 6. 4,706 > 4,670.",
      explanation:
        "Say it: four thousand seven hundred six. Expanded: 4000 + 700 + 6. Place check: 4 is thousands, 7 is hundreds, 0 is tens (placeholder), 6 is ones. Compare to 4,670: same thousands, then 7 hundreds vs 6 hundreds, so 4,706 is greater.",
    },
  ],
  tryIt: [
    {
      prompt: "Write 9,085 in expanded form and say it out loud (write the words).",
      solution: "9000 + 80 + 5 · nine thousand eighty-five",
      explanation: "9 is thousands, 0 holds the hundreds, 8 is tens, 5 is ones.",
    },
    {
      prompt: "Which is larger: 12,409 or 12,490? Show place-by-place reasoning.",
      solution: "12,490 is larger (9 tens beats 0 tens)",
      explanation: "Same ten-thousands and thousands; hundreds tie at 4; tens decide: 9 vs 0.",
    },
    {
      prompt: "A kitchen inventory lists 2,450 napkins and 2,045 plates. Which is greater, and by how much?",
      solution: "2,450 napkins, by 405",
      explanation: "Same thousands; 4 hundreds beats 0 hundreds. 2450 − 2045 = 405.",
    },
    {
      prompt: "Expand 70,302 and circle the digit in the hundreds place.",
      solution: "70000 + 300 + 2 · hundreds digit is 3",
      explanation: "7 is ten-thousands, 0 thousands, 3 hundreds, 0 tens, 2 ones.",
    },
  ],
  practice: [],
  pitfalls: [
    "Ignoring zero as a placeholder — five thousand sixty-eight is 5,068, not 568.",
    "Comparing by digit count alone — 999 does not beat 1,002.",
    "Mixing up the value of the digit with the digit itself.",
  ],
  reflectPrompt:
    "Where in your week do you already use big whole numbers (tips, hours, inventory, prices)? Write one sentence naming a place you want this skill to feel automatic.",
  quiz: [
    {
      q: "In 56,078, what is the value of the digit 6?",
      options: ["6", "60", "600", "6,000", "60,000", "600,000"],
      correct: 3,
      explain: "The 6 sits in the thousands place: 6 × 1000 = 6,000. The digit is 6; its value is 6,000.",
      topic: "place-value",
    },
  ],
};

export const PREP_SITTINGS: PureLesson[] = [SITTING_01];

export function getPrepSittingBySlug(slug: string): PureLesson | null {
  return PREP_SITTINGS.find((lesson) => lesson.slug === slug) ?? null;
}
