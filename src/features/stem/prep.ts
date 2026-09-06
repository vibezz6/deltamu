import type { PureLesson } from "@/features/stem/sampleLessons";

/**
 * Prep Track A — King-defined sittings (2026-09-05).
 * Source: notes/trusted/PREP-TRACK-A-SITTINGS.md.
 *
 * Sittings 01–10 are desk-playable below. The registry lists all ten titles;
 * a sitting is live on the Track A map once its slug is set.
 */

export const PREP_SITTING_01_SLUG = "prep-whole-numbers";
export const PREP_SITTING_02_SLUG = "prep-fractions-parts-line";
export const PREP_SITTING_03_SLUG = "prep-equivalent-fractions";
export const PREP_SITTING_04_SLUG = "prep-decimals-fractions";
export const PREP_SITTING_05_SLUG = "prep-percents-hundred";
export const PREP_SITTING_06_SLUG = "prep-ratio-rate";
export const PREP_SITTING_07_SLUG = "prep-proportions";
export const PREP_SITTING_08_SLUG = "prep-letters-numbers";
export const PREP_SITTING_09_SLUG = "prep-write-five-sentences";
export const PREP_SITTING_10_SLUG = "prep-sit-sixty-minutes";

/** Full Track A slug order (built or not — registry below marks readiness). */
export const PREP_TRACK_ALL_SLUGS = [
  "prep-whole-numbers",
  "prep-fractions-parts-line",
  "prep-equivalent-fractions",
  "prep-decimals-fractions",
  "prep-percents-hundred",
  "prep-ratio-rate",
  "prep-proportions",
  "prep-letters-numbers",
  "prep-write-five-sentences",
  "prep-sit-sixty-minutes",
] as const;

/** Desk-playable Track A slugs, in order (grows as sittings land). */
export const PREP_TRACK_SLUGS = [
  PREP_SITTING_01_SLUG,
  PREP_SITTING_02_SLUG,
  PREP_SITTING_03_SLUG,
  PREP_SITTING_04_SLUG,
  PREP_SITTING_05_SLUG,
  PREP_SITTING_06_SLUG,
  PREP_SITTING_07_SLUG,
  PREP_SITTING_08_SLUG,
  PREP_SITTING_09_SLUG,
  PREP_SITTING_10_SLUG,
] as const;

export interface PrepTrackEntry {
  n: string;
  slug: string | null;
  title: string;
}

export const PREP_TRACK_A: PrepTrackEntry[] = [
  { n: "01", slug: PREP_SITTING_01_SLUG, title: "Whole numbers & place value" },
  { n: "02", slug: PREP_SITTING_02_SLUG, title: "Fractions as parts + number line" },
  { n: "03", slug: PREP_SITTING_03_SLUG, title: "Equivalent fractions" },
  { n: "04", slug: PREP_SITTING_04_SLUG, title: "Decimals ↔ fractions" },
  { n: "05", slug: PREP_SITTING_05_SLUG, title: "Percents as /100" },
  { n: "06", slug: PREP_SITTING_06_SLUG, title: "Ratio & rate (kitchen / money)" },
  { n: "07", slug: PREP_SITTING_07_SLUG, title: "Proportional thinking" },
  { n: "08", slug: PREP_SITTING_08_SLUG, title: "Letters as numbers (algebra door)" },
  { n: "09", slug: PREP_SITTING_09_SLUG, title: "Write 5 clear sentences about a math idea" },
  { n: "10", slug: PREP_SITTING_10_SLUG, title: "How to sit 60 minutes (study skill)" },
];

const SITTING_01: PureLesson = {
  id: "prep-track-a-01",
  slug: PREP_SITTING_01_SLUG,
  focus: "math",
  title: "Whole numbers & place value",
  hook: "Everything later — decimals, money, algebra — sits on place value. This sitting is a confidence rebuild: adult clarity, not baby math.",
  concept: "Every digit has a job: ones, tens, hundreds, thousands, and the pattern continues left — decimals, money, and algebra all reuse these same jobs.",
  teach: [
    {
      title: "Every digit has a job",
      body: "Write: a digit's value = digit × its place. In 4,706 the 4 is not four — it is 4 thousands. The 0 in the tens place is a placeholder holding the line so the 7 and the 6 keep their jobs; drop it and $5,068 becomes $568, a different bill entirely.",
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
        "Say it: four thousand seven hundred six. Expanded: 4000 + 700 + 6. Place check: 4 is thousands, 7 is hundreds, 0 is tens (placeholder), 6 is ones — each digit multiplied by its place, which is why the expansion proves the reading. Compare to 4,670: same thousands, then 7 hundreds vs 6 hundreds, so 4,706 is greater; always decide at the leftmost place that differs.",
    },
    {
      problem: "Money check: a $4,706 debt vs a $4,670 debt. Which costs more, and what is the difference?",
      solution: "$4,706 costs more, by $36.",
      explanation:
        "Before reading on: which place decides — thousands or hundreds? (Hundreds: both debts share 4 thousands.) Place-by-place: thousands tie at 4, hundreds 7 vs 6 decides, so $4,706 costs more. Difference: 4,706 − 4,670 = 36 — the same places that decided the comparison do the subtraction, which is why comparing first tells you where the money actually moved.",
    },
  ],
  tryIt: [
    {
      prompt: "Write 9,085 in expanded form and say it out loud (write the words).",
      solution: "9000 + 80 + 5 · nine thousand eighty-five",
      explanation: "9 is thousands, 0 holds the hundreds, 8 is tens, 5 is ones — saying it in order (thousands, hundreds, tens, ones) checks the expansion because each spoken word names a place.",
    },
    {
      prompt: "Which is larger: 12,409 or 12,490? Show place-by-place reasoning.",
      solution: "12,490 is larger (9 tens beats 0 tens)",
      explanation: "Same ten-thousands and thousands; hundreds tie at 4; tens decide: 9 vs 0 — the leftmost differing place always wins, so you can stop reading rightward once it speaks.",
    },
    {
      prompt: "A kitchen inventory lists 2,450 napkins and 2,045 plates. Which is greater, and by how much?",
      solution: "2,450 napkins, by 405",
      explanation: "Same thousands; 4 hundreds beats 0 hundreds, so napkins win before ones ever matter. 2450 − 2045 = 405 — reasonable: the gap lives in the hundreds, so a few-hundred answer checks out.",
    },
    {
      prompt: "Expand 70,302 and circle the digit in the hundreds place.",
      solution: "70000 + 300 + 2 · hundreds digit is 3",
      explanation: "7 is ten-thousands, 0 thousands, 3 hundreds, 0 tens, 2 ones — the zeros hold their posts so the 3 keeps its hundreds job; without them the digits collapse left.",
    },
  ],
  practice: [],
  pitfalls: [
    "Ignoring zero as a placeholder — five thousand sixty-eight is 5,068, not 568. Fix: read the thousands word first, then write each named place, zeros included.",
    "Comparing by digit count alone — 999 does not beat 1,002. Fix: line up the leftmost places; count digits only to find where the leftmost place sits.",
    "Mixing up the value of the digit with the digit itself. Fix: always multiply — the digit 6 in the thousands is 6 × 1000, not 6.",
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

const SITTING_02: PureLesson = {
  id: "prep-track-a-02",
  slug: PREP_SITTING_02_SLUG,
  focus: "math",
  title: "Fractions as parts + number line",
  hook: "Fractions are not a different number system — they are locations and shares. Kitchen measures, tips, and time blocks all speak fraction language.",
  concept: "A fraction a/b means: the whole split into b equal parts, take a of them — one idea worn as a share and as a location.",
  teach: [
    {
      title: "Split, then take",
      body: "Write: a/b = a parts out of b equal parts. A recipe calling for 2/3 cup means the cup split into 3 equal parts, take 2. Equal matters — sloppy thirds lie, because the denominator promises sameness and the picture must keep it.",
      example: { problem: "2/3 of a cup", result: "2 out of 3 equal parts" },
      takeaway: "a/b = a out of b equal parts",
      visual: { kind: "fractionbar", parts: 3, filled: 2 },
    },
    {
      title: "Same fraction, two costumes",
      body: "The same fraction can be a share of a pizza and a point on a number line. 3/4 of a 4-hour shift is three hours done — and on a 0 to 1 line, 3/4 sits three ticks past 0 toward 1.",
      example: { problem: "3/4 on 0–1", result: "three fourths toward 1" },
      takeaway: "share = location",
      visual: {
        kind: "numberline",
        min: 0,
        max: 1,
        marks: [
          { at: 0.5, label: "1/2" },
          { at: 0.75, label: "3/4", tone: "accent" },
        ],
        segment: { from: 0, to: 0.75 },
      },
    },
    {
      title: "Unit fractions are the brick",
      body: "The unit fraction 1/b is the size of one equal piece; other fractions are stacks of that unit. 3/4 is three copies of 1/4. When two fractions confuse you, drop back to the unit brick.",
      example: { problem: "3/4", result: "3 × 1/4" },
      takeaway: "stack the unit brick",
    },
  ],
  workedExamples: [
    {
      problem: "3/4 of a 4-hour shift. How much is done, and where is 3/4 on 0–1?",
      solution: "3 hours done. 3/4 sits three ticks past 0 toward 1.",
      explanation:
        "The shift is 4 equal hours; three done is 3/4 complete — the denominator counts the equal slices, the numerator counts the ones taken. On a 0 to 1 line marked in fourths, 3/4 is the third tick — past 1/2, before 1 — because each tick stacks one more 1/4 unit brick onto the line.",
    },
    {
      problem: "Time-block check: 45 minutes vs 30 minutes of a 60-minute sitting. Who did more, in fractions?",
      solution: "45/60 = 3/4 beats 30/60 = 1/2.",
      explanation:
        "Pause before the answer: what is the unit brick here? (One minute out of 60 equal minutes — 1/60.) Stack it: 45/60 vs 30/60. Same denominator means the numerators decide directly, 45 > 30 — and simplifying by 15 and 30 shows the familiar faces 3/4 vs 1/2, same order, less clutter.",
    },
  ],
  tryIt: [
    {
      prompt: "Draw a 0–1 number line. Mark 1/5, 2/5, 4/5.",
      solution: "Five equal ticks; marks at 1, 2, 4",
      explanation: "Split 0–1 into 5 equal pieces first — the 1/5 unit brick — then count bricks from 0; marking before splitting is how unequal ticks sneak in.",
    },
    {
      prompt: "A recipe needs 2/3 cup sugar. Shade a rectangle split into 3 equal parts to show it.",
      solution: "2 of 3 equal parts shaded",
      explanation: "Equal parts, then take 2 — the shading means nothing unless the three parts match, because the denominator is a promise of sameness.",
    },
    {
      prompt: "Which is closer to 1: 5/6 or 3/4? Use a number line or equal-piece thinking.",
      solution: "5/6 (one sixth away beats one fourth away)",
      explanation: "Distance to 1: 1/6 vs 1/4 — compare the missing pieces instead of the fractions, and the smaller missing piece wins because less is left to travel.",
    },
    {
      prompt: "Write a fraction for 45 minutes of a 60-minute sitting.",
      solution: "45/60 = 3/4",
      explanation: "45 out of 60 equal minutes is the raw fraction; dividing top and bottom by 15 keeps the value while revealing 3/4, the costume your eye already knows.",
    },
  ],
  practice: [],
  pitfalls: [
    "Thinking a larger denominator always means a larger fraction. Fix: read the denominator as piece size — more pieces means smaller pieces; compare 1/6 vs 1/4 by missing distance to 1.",
    "Drawing unequal equal parts. Fix: split first with light ticks across the whole, then count — never mark-as-you-go.",
    "Treating a fraction as two unrelated whole numbers stuck together. Fix: force the sentence — '3 out of 4 equal parts' — and point at the whole every time.",
  ],
  reflectPrompt:
    "Name one kitchen or money situation this week where part of a whole showed up. Did you picture a share, a line, both, or neither?",
  quiz: [
    {
      q: "On a 0–1 number line, which point is farthest right?",
      options: ["1/3", "1/2", "2/5", "3/4", "2/3", "3/5"],
      correct: 3,
      explain: "3/4 = 0.75 beats 2/3 ≈ 0.67. Farthest right is the largest value.",
      topic: "fractions",
    },
  ],
};

const SITTING_03: PureLesson = {
  id: "prep-track-a-03",
  slug: PREP_SITTING_03_SLUG,
  focus: "math",
  title: "Equivalent fractions",
  hook: "Recipes scale, tips compare, and later algebra cancels factors — all need same amount, different costume.",
  concept: "Multiply or divide top and bottom by the same nonzero number: same value, new costume.",
  teach: [
    {
      title: "Multiply top and bottom, zoom in",
      body: "Write: (a×n)/(b×n) = a/b. Multiplying top and bottom by the same number keeps the value — you zoom in on the pieces. 2/3 becomes 8/12: more slices, same broth.",
      example: { problem: "2/3 × 4/4", result: "8/12" },
      takeaway: "same multiplier top and bottom",
      visual: { kind: "fractionbar", parts: 12, filled: 8 },
    },
    {
      title: "Divide by a common factor, zoom out",
      body: "Dividing top and bottom by a common factor simplifies — zoom out. 18/24 shares 6: 18/6 = 3, 24/6 = 4, so 3/4. Fully simplified means no common factor left but 1.",
      example: { problem: "18/24 ÷ 6/6", result: "3/4" },
      takeaway: "divide by the common factor",
    },
    {
      title: "Check with a line or area when unsure",
      body: "Cross-check with a number line or area model when unsure. 6/9 and 8/12 both land on 2/3 of the line — proven, not guessed.",
      example: { problem: "6/9 vs 8/12", result: "both = 2/3" },
      takeaway: "prove it on the line",
    },
  ],
  workedExamples: [
    {
      problem: "2 cups broth for 3 servings. Broth for 12 servings?",
      solution: "8 cups — 2/3 = 8/12.",
      explanation:
        "Scale servings by 4 (3 × 4 = 12), so scale broth by the same 4: 2 × 4 = 8. Same ratio of broth per serving: (2×4)/(3×4) = 8/12 — the scale factor must touch top and bottom equally, which is exactly why adding 4 to both would lie.",
    },
    {
      problem: "Prove it: is 6/10 really the same as 3/5?",
      solution: "Yes — 6/10 ÷ 2/2 = 3/5.",
      explanation:
        "Ask first: what single number undoes the ×2? (Divide by 2.) Both 6 and 10 share factor 2, so 6/10 = (6÷2)/(10÷2) = 3/5 — zooming out reverses zooming in, and landing both on 3/5 is the proof, not a feeling.",
    },
  ],
  tryIt: [
    {
      prompt: "Find two fractions equivalent to 3/5.",
      solution: "6/10 and 9/15 (among others)",
      explanation: "Multiply top and bottom by 2 (6/10), then by 3 (9/15) — the same multiplier on both keeps the value because you are scaling pieces and whole together.",
    },
    {
      prompt: "Simplify 18/24 fully.",
      solution: "3/4",
      explanation: "Greatest common factor is 6: 18/6 = 3, 24/6 = 4 — and 3/4 is finished because 3 and 4 share nothing left but 1.",
    },
    {
      prompt: "A tip jar: 4/10 of bills are singles. Write that with denominator 5.",
      solution: "2/5",
      explanation: "Halve the pieces and the count together: divide top and bottom by 2 — 2/5 of the jar is singles no matter how you slice it.",
    },
    {
      prompt: "True or false (prove it): 6/9 = 8/12.",
      solution: "True — both simplify to 2/3",
      explanation: "6/9 ÷ 3/3 = 2/3 and 8/12 ÷ 4/4 = 2/3 — two different costumes landing on the same value is what equivalence means, so the proof is the shared landing, not the look.",
    },
  ],
  practice: [],
  pitfalls: [
    "Adding the same number to top and bottom — that breaks equivalence. Fix: only multiply or divide both; test your answer by simplifying back.",
    "Simplifying only the numerator or only the denominator. Fix: whatever you do to the top, do to the bottom in the same step, out loud.",
    "Stopping early instead of dividing by the greatest common factor. Fix: ask 'do top and bottom share anything left?' — if yes, keep going.",
  ],
  reflectPrompt:
    "When have you scaled a recipe or doubled a batch without calling it equivalent fractions? Write that story in one sentence.",
  quiz: [
    {
      q: "Which fraction is equivalent to 5/6?",
      options: ["10/18", "15/16", "10/12", "5/12", "6/5", "25/36"],
      correct: 2,
      explain: "5/6 × 2/2 = 10/12. 15/16 is close but not equal; 10/18 simplifies to 5/9.",
      topic: "fractions",
    },
  ],
};

const SITTING_04: PureLesson = {
  id: "prep-track-a-04",
  slug: PREP_SITTING_04_SLUG,
  focus: "math",
  title: "Decimals ↔ fractions",
  hook: "Money is decimal; recipes and grades mix both. College expects both costumes of the same idea.",
  concept: "Tenths, hundredths, thousandths are place-value fractions: 0.3 = 3/10.",
  teach: [
    {
      title: "Places are fractions",
      body: "Write: 0.3 = 3/10, 0.25 = 25/100. Tenths, hundredths, thousandths are place-value fractions wearing decimal clothes. Read money as dollars plus hundredths (cents) to keep place value honest.",
      example: { problem: "0.25", result: "25/100 = 1/4" },
      takeaway: "decimal places = fractions",
    },
    {
      title: "Simplify after converting",
      body: "Simplify fraction forms after converting from decimals. 75/100 is correct but unfinished — divide by 25 and it becomes 3/4. Finished form is easier to picture.",
      example: { problem: "0.75", result: "75/100 = 3/4" },
      takeaway: "convert, then simplify",
    },
    {
      title: "Cents keep you honest",
      body: "A $0.75 tip on every dollar is three-quarters of a dollar — same idea, money costume. When decimals blur, ask what the coins say.",
      example: { problem: "$0.75 of $1", result: "3 quarters = 3/4" },
      takeaway: "ask the coins",
      visual: {
        kind: "numberline",
        min: 0,
        max: 1,
        marks: [
          { at: 0.25, label: "1/4" },
          { at: 0.75, label: "3/4", tone: "accent" },
        ],
        segment: { from: 0, to: 0.75 },
      },
    },
  ],
  workedExamples: [
    {
      problem: "0.75 as a fraction. Then: a $0.75 tip on every dollar means what share?",
      solution: "3/4. Three-quarters of a dollar.",
      explanation:
        "0.75 = 75/100 — read the places: 7 tenths plus 5 hundredths. Divide top and bottom by 25 → 3/4. Convert, simplify, picture it: three quarters in your palm is exactly what 75 cents feels like, which is why the money costume checks the math.",
    },
    {
      problem: "Paycheck check: $3.50 coffee + $0.08 tax per dollar. Write both as fractions.",
      solution: "$3 and 1/2. Tax is 8/100 = 2/25 per dollar.",
      explanation:
        "3.50 = 350/100 = 7/2, so 3 and 1/2 dollars — the 5 sits in tenths, half a dollar, not five of anything. 0.08 = 8/100 = 2/25 — eight cents, not eight dimes: the 8 lives two places right, in hundredths, which is why coins keep the places honest when digits blur.",
    },
  ],
  tryIt: [
    {
      prompt: "Write 0.4, 0.04, and 0.40 as fractions in simplest form. Are any equal?",
      solution: "2/5, 1/25, 2/5 — 0.4 equals 0.40",
      explanation: "0.4 = 4/10 = 2/5; 0.04 = 4/100 = 1/25; 0.40 = 40/100 = 2/5 — trailing zeros change the place names but not the value, while one extra zero to the left (0.04) shrinks the value tenfold.",
    },
    {
      prompt: "Convert 7/10 and 7/100 to decimals.",
      solution: "0.7 and 0.07",
      explanation: "Tenths place vs hundredths place — one zero of difference in position, ten times the value; say 'seven tenths' vs 'seven hundredths' out loud and the decimal writes itself.",
    },
    {
      prompt: "A coffee costs $3.50. Write 3.50 as a mixed number of dollars.",
      solution: "3 and 1/2 dollars",
      explanation: "0.50 = 50/100 = 1/2 — fifty cents is half a dollar bill, so 3 whole dollars plus a half; the mixed number says exactly what your wallet holds.",
    },
    {
      prompt: "Place 0.2, 1/4, and 0.3 on a 0–1 line in order.",
      solution: "0.2, then 1/4 (= 0.25), then 0.3",
      explanation: "Convert 1/4 to 0.25 first — now all three wear decimals — then order left to right; same-costume comparison is the whole trick.",
    },
  ],
  practice: [],
  pitfalls: [
    "Reading 0.08 as eight tenths — it is eight hundredths, eight cents, not eighty.",
    "Dropping trailing zeros incorrectly when place names confuse (0.40 equals 0.4 in value, but the names differ).",
    "Converting 1/4 to 0.4 instead of 0.25 — quarters are 25 cents, not 40.",
    "Writing money without the hundredths place ($3.5 vs $3.05 confuses dimes and nickels).",
  ],
  reflectPrompt:
    "Where do you trust decimals more than fractions (or the reverse)? What would make the weaker costume feel safer?",
  quiz: [
    {
      q: "Which equals 0.08?",
      options: ["8/10", "8/100", "8/1000", "80/100", "1/8", "8/1"],
      correct: 1,
      explain: "0.08 is eight hundredths: 8/100. 8/10 would be 0.8.",
      topic: "decimals",
    },
  ],
};

const SITTING_05: PureLesson = {
  id: "prep-track-a-05",
  slug: PREP_SITTING_05_SLUG,
  focus: "math",
  title: "Percents as /100",
  hook: "Tips, tax, discounts, exam scores — adult life runs on percent. College will too.",
  concept: "p% means p per hundred: p% = p/100 = p × 0.01.",
  teach: [
    {
      title: "Per hundred, literally",
      body: "Write: p% = p/100. Percent is per hundred — 15% is 15 out of every 100. As a decimal that is 0.15. The percent sign is a division you keep forgetting to do.",
      example: { problem: "15%", result: "15/100 = 0.15" },
      takeaway: "p% = p/100",
    },
    {
      title: "Convert, then multiply",
      body: "To find p% of a number: convert % to a decimal, then multiply. 15% tip on $40 is 0.15 × 40 = $6, total $46. Same as 15/100 × 40.",
      example: { problem: "0.15 × 40", result: "$6 tip" },
      takeaway: "decimal first, then multiply",
      visual: { kind: "percentgrid", percent: 15 },
    },
    {
      title: "Benchmarks unlock mental math",
      body: "Benchmark percents — 50%, 25%, 10%, 1% — unlock mental math for tips and sales. 10% is move-the-point-once; 1% is move-it-twice. Build any tip from those bricks.",
      example: { problem: "10% of $46", result: "$4.60" },
      takeaway: "50 / 25 / 10 / 1 first",
    },
  ],
  workedExamples: [
    {
      problem: "15% tip on a $40 check. Tip and total?",
      solution: "Tip $6. Total $46.",
      explanation:
        "15% means 15 per hundred: 15/100 = 0.15 — the percent sign is a division you must actually do, which is why 15 × 40 lies and 0.15 × 40 tells the truth. 0.15 × 40 = 6; add back: 40 + 6 = 46. Benchmark check: 10% is $4, 5% is $2, and 4 + 2 = 6 — two paths, same tip.",
    },
    {
      problem: "A $46 dinner, and you want to leave 20% without a calculator. Build it from benchmarks.",
      solution: "Tip $9.20. Total $55.20.",
      explanation:
        "Find 10% first — move the point once: $4.60 — then ask: how many tens make twenty? (Two.) Double it: 2 × 4.60 = 9.20, so the tip is $9.20 and the total $55.20. Benchmarks work because 10% is always one decimal slide away, no multiplication needed.",
    },
  ],
  tryIt: [
    {
      prompt: "Write 8%, 40%, and 125% as fractions and decimals.",
      solution: "8/100 = 0.08; 40/100 = 0.40; 125/100 = 1.25",
      explanation: "Divide by 100 in both costumes — and over 100% just means more than the whole (125% is a whole plus a quarter), which is why the decimal passes 1.",
    },
    {
      prompt: "20% tip on an $18 check — tip and total.",
      solution: "Tip $3.60. Total $21.60.",
      explanation: "0.20 × 18 = 3.60 — or benchmark it: 10% is $1.80, doubled — because 20% is literally two tens, the double path is the same math with friendlier numbers.",
    },
    {
      prompt: "A $50 shirt is 30% off. Discount in dollars? Sale price?",
      solution: "$15 off. Sale $35.",
      explanation: "0.30 × 50 = 15 — then pay the complement: 100% − 30% = 70%, so 50 − 15 = 35. 'Percent off' names the discount; you pay what is left.",
    },
    {
      prompt: "You finished 45 minutes of a 60-minute plan. What percent is that?",
      solution: "75%",
      explanation: "45/60 = 3/4 = 0.75 = 75% — fraction first, then decimal, then percent: each costume change is one honest conversion, never a guess.",
    },
  ],
  practice: [],
  pitfalls: [
    "Multiplying by the percent number without converting (15 × 40 instead of 0.15 × 40). Fix: kill the % sign by dividing by 100 first — no conversion, no answer.",
    "Confusing 30% off with pay 30%. Fix: off names the discount; subtract from 100% to find what you pay (70% here).",
    "Mixing 0.5 and 50% as if they need different stories. Fix: slide the point — 50% = 50/100 = 0.5, same number, two costumes.",
  ],
  reflectPrompt:
    "Pick a real tip or discount from your life. Recalculate it with the percent → decimal → multiply path. Did anything surprise you?",
  quiz: [
    {
      q: "What is 10% of 250?",
      options: ["2.5", "10", "15", "25", "40", "2500"],
      correct: 3,
      explain: "10% = 0.10. 0.10 × 250 = 25. Move the point once.",
      topic: "percents",
    },
  ],
};

const SITTING_06: PureLesson = {
  id: "prep-track-a-06",
  slug: PREP_SITTING_06_SLUG,
  focus: "math",
  title: "Ratio & rate (kitchen / money)",
  hook: "Recipes, wages, and is-this-deal-better are ratio problems wearing work clothes.",
  concept: "A ratio a:b compares two quantities in order; a rate compares different units.",
  teach: [
    {
      title: "Order matters",
      body: "Write: ratio a:b compares two quantities in the same story, and order matters. 2 cups tomato to 1 cup cream is 2:1 — flip it and the sauce is ruined.",
      example: { problem: "2 cups : 1 cup", result: "ratio 2:1" },
      takeaway: "order is the meaning",
    },
    {
      title: "Rates wear units",
      body: "A rate is a ratio with different units: miles per hour, dollars per hour, cups per serving. $90 for 6 hours is a rate — and it is asking to be divided.",
      example: { problem: "$90 / 6 hours", result: "$15/hour" },
      takeaway: "different units = rate",
    },
    {
      title: "Per one makes it fair",
      body: "The unit rate — per 1 — makes comparisons fair. Job A pays $120 for 8 hours ($15/hr); Job B pays $100 for 6 hours (≈$16.67/hr). B wins per hour, even though the check is smaller.",
      example: { problem: "$100 / 6 hours", result: "≈ $16.67/hour" },
      takeaway: "compare per one",
    },
  ],
  workedExamples: [
    {
      problem: "Sauce ratio 2:1 (tomato:cream). Cream for 6 cups tomato?",
      solution: "3 cups cream.",
      explanation:
        "Tomato scaled by 3 (2 × 3 = 6) — so ask: what happens to cream if tomato triples and cream does not? (Broken sauce.) Scale both sides by 3: 1 × 3 = 3 cups cream — order kept (tomato first), both sides scaled, ratio intact.",
    },
    {
      problem: "$90 for 6 hours. Honest hourly rate?",
      solution: "$15/hour.",
      explanation:
        "A rate asks to be divided down to per-one: 90/6 = 15 dollars per one hour. Per-one is the only fair comparison — $90 sounds bigger than $60 until the hours differ, which is why totals lie and unit rates do not.",
    },
  ],
  tryIt: [
    {
      prompt: "Simplify the ratio 12:18.",
      solution: "2:3",
      explanation: "Divide both by their greatest shared factor, 6 — 12/6 = 2, 18/6 = 3 — because simplifying means shrinking both sides together, never one alone.",
    },
    {
      prompt: "A recipe for 4 servings uses 3 cups flour. Flour for 10 servings?",
      solution: "7.5 cups",
      explanation: "Scale factor 10/4 = 2.5; flour rides along: 3 × 2.5 = 7.5 cups — servings and flour share one multiplier, which is what keeps every serving identical.",
    },
    {
      prompt: "Job A: $120 for 8 hours. Job B: $100 for 6 hours. Higher hourly rate?",
      solution: "Job B (≈$16.67/hr vs $15/hr)",
      explanation: "120/8 = 15; 100/6 ≈ 16.67 — compare per one hour, not per check: the smaller paycheck wins per hour, which is exactly why totals mislead.",
    },
    {
      prompt: "A mix is 5 parts water : 2 parts concentrate. With 10 parts water, how much concentrate?",
      solution: "4 parts",
      explanation: "Water doubled (5 × 2 = 10), so concentrate doubles: 2 × 2 = 4 — order matters (water first, concentrate second) and the doubling touches both.",
    },
  ],
  practice: [],
  pitfalls: [
    "Reversing ratio order. Fix: read it as a sentence — '5 parts water to 2 parts concentrate' — and write the numbers in sentence order.",
    "Comparing totals instead of unit rates. Fix: always divide down to per-one before judging; bigger checks can hide smaller rates.",
    "Scaling only one part of a recipe. Fix: every multiplier touches every part — scale one side alone and the dish changes identity.",
  ],
  reflectPrompt:
    "Write one kitchen ratio and one money rate from your real week. Which one was easier to see?",
  quiz: [
    {
      q: "A cook uses 4 cups broth for 6 bowls. Broth per bowl (unit rate)?",
      options: ["2/3 cup/bowl", "3/2 cups/bowl", "4 cups/bowl", "6 cups/bowl", "24 cups/bowl", "1/4 cup/bowl"],
      correct: 0,
      explain: "4/6 simplifies to 2/3 cup per one bowl. Flip it and you get bowls per cup.",
      topic: "ratio",
    },
  ],
};

const SITTING_07: PureLesson = {
  id: "prep-track-a-07",
  slug: PREP_SITTING_07_SLUG,
  focus: "math",
  title: "Proportional thinking",
  hook: "Scaling, maps, pay estimates, and if-this-then-that school problems all lean on proportion.",
  concept: "Two ratios are proportional when they represent the same relationship.",
  teach: [
    {
      title: "Same relationship, new numbers",
      body: "Write: a/b = c/d means the same relationship in new numbers. A 2:1 sauce scaled to 4:2 is still the same sauce — double both sides, taste unchanged. 4/10 and 6/15 both reduce to 2/5: same story, different batch.",
      example: { problem: "4/10 vs 6/15", result: "both = 2/5" },
      takeaway: "same relationship = proportion",
    },
    {
      title: "The cross check",
      body: "Write: a/b = c/d exactly when a×d = b×c (nonzero denominators). Cross-multiply to check without simplifying first: 4×15 = 60 and 10×6 = 60. Match means proportional — no match, no proportion.",
      example: { problem: "4×15 vs 10×6", result: "60 = 60 ✓" },
      takeaway: "cross products match",
    },
    {
      title: "Set up from the story, then solve",
      body: "For a missing value, set known/known = known/x straight from the story — units labeled, same order both sides — then solve. $54 in 6 hours; hours for $90? 54/6 = 90/x gives 54x = 540, x = 10. Then ask if the answer is reasonable: ten hours for ninety bucks at nine an hour, yes.",
      example: { problem: "54/6 = 90/x", result: "x = 10 hours" },
      takeaway: "story first, then solve",
    },
  ],
  workedExamples: [
    {
      problem: "3 lb potatoes cost $6. Cost for 5 lb at the same rate?",
      solution: "$10.",
      explanation:
        "Story first, labeled: 3 lb / $6 = 5 lb / $x — pounds over dollars on both sides, same order, or the cross lies. Cross: 3x = 30, so x = 10. Reasonableness: 5 lb is a bit more than 3 lb, and $10 is a bit more than $6 — same direction, sane size.",
    },
    {
      problem: "Map: 1 inch = 20 miles. Two towns are 3.5 inches apart on the map. Real distance?",
      solution: "70 miles.",
      explanation:
        "Set it from the story: 1 inch / 20 miles = 3.5 inches / x miles — inches over miles both sides. Cross: 1·x = 20·3.5, so x = 70. Reasonableness: three-and-a-half map units at twenty each — 3 × 20 = 60 plus a half (10) — 70 lands exactly where estimation said it would.",
    },
  ],
  tryIt: [
    {
      prompt: "Is 4/10 = 6/15? Show a check.",
      solution: "Yes — both reduce to 2/5 (or 4×15 = 10×6)",
      explanation: "Simplify (both land on 2/5) or cross-multiply (60 = 60) — either check is honest because both test the same question: same relationship or not?",
    },
    {
      prompt: "2 hours of study cover 8 pages. At that rate, pages in 5 hours?",
      solution: "20 pages",
      explanation: "Unit rate first: 8/2 = 4 pages per one hour — per-one turns the story into a multiplier — then 4 × 5 = 20. Reasonable: more than double the hours, more than double the pages.",
    },
    {
      prompt: "Map: 1 inch = 20 miles. Distance for 3.5 inches?",
      solution: "70 miles",
      explanation: "20 × 3.5 = 70 — but write the proportion (1/20 = 3.5/x) before multiplying, so the units certify the setup instead of your memory.",
    },
    {
      prompt: "You earn $54 in 6 hours. How long to earn $90 at the same rate?",
      solution: "10 hours",
      explanation: "54/6 = 90/x → 54x = 540 → x = 10 — dollars over hours both sides; and $9/hour × 10 hours = $90 closes the loop, which is the reasonableness check doing its job.",
    },
  ],
  practice: [],
  pitfalls: [
    "Setting up fractions with mismatched units or order. Fix: label every number (lb, $, hours) and keep the same kind on top both sides before crossing.",
    "Cross-multiplying when the story is additive, not proportional. Fix: ask 'does doubling one double the other?' — if no, it is not a proportion.",
    "Forgetting the reasonableness check (hours vs dollars swapped). Fix: estimate first (about $9/hr here) and let the estimate interrogate the algebra.",
  ],
  reflectPrompt:
    "Describe a time you scaled up without writing a proportion. Would setting it up on paper have caught a mistake?",
  quiz: [
    {
      q: "5/8 = x/24. What is x?",
      options: ["3", "8", "12", "15", "16", "40"],
      correct: 3,
      explain: "24/8 = 3, so x = 5 × 3 = 15. Or cross: 8x = 120.",
      topic: "proportions",
    },
  ],
};

const SITTING_08: PureLesson = {
  id: "prep-track-a-08",
  slug: PREP_SITTING_08_SLUG,
  focus: "math",
  title: "Letters as numbers (algebra door)",
  hook: "Algebra is not a new planet — it is number sense with blanks. This sitting opens the doorway without intimidation.",
  concept: "A letter holds the place of a number you do not know yet — or one that can change.",
  teach: [
    {
      title: "A letter is a blank with a name",
      body: "A letter like n or x holds a place for a number you do not know yet — or a number that can change. Hours worked this week? Call it h. The letter is a box, not a mystery.",
      example: { problem: "hours = h", result: "h holds the number" },
      takeaway: "letter = named blank",
    },
    {
      title: "Expressions, then evaluate",
      body: "Expressions combine numbers, letters, and operations; evaluating means replacing the letter with a value. Pay at $15/hour for h hours is 15h. When h = 8, pay = 15 × 8 = 120.",
      example: { problem: "15h, h = 8", result: "120" },
      takeaway: "replace, then compute",
    },
    {
      title: "Translate the story first",
      body: "Translate short English stories into expressions, then plug in. Five less than twice a number n is 2n − 5 — order matters, five is subtracted last. For n = 9: 18 − 5 = 13.",
      example: { problem: "2n − 5, n = 9", result: "13" },
      takeaway: "English → expression → value",
    },
  ],
  workedExamples: [
    {
      problem: "Wage $15/hour, hours = h. Pay expression? Pay when h = 8?",
      solution: "Pay = 15h = $120.",
      explanation:
        "Name the changing part h, then write the relationship: 15h means 15 multiplied by whatever h turns out to be. Replace — h becomes 8, structure untouched — then compute: 15 × 8 = 120. Replace-then-compute, in that order, every time.",
    },
    {
      problem: "c cups rice, water = 2c. Water for c = 1.5?",
      solution: "Water = 3 cups.",
      explanation:
        "Same move, new kitchen: the rule 2c says two waters per rice. Before computing — what replaces c? (1.5, with the 2c structure kept.) Then 2 × 1.5 = 3 cups. If you changed 2c into 2 + c after plugging in, the structure broke — replace values, never rewrite relationships.",
    },
  ],
  tryIt: [
    {
      prompt: "Let p be the price of one sandwich. Write the cost of 3 sandwiches + a $2 drink.",
      solution: "3p + 2",
      explanation: "Three of the unknown price (3p — multiplication needs no sign), plus a known 2 — knowns and unknowns add, but only after the unknown is multiplied.",
    },
    {
      prompt: "Evaluate 4x + 7 when x = 5.",
      solution: "27",
      explanation: "4 × 5 + 7 = 20 + 7 = 27 — multiply before adding because the expression's structure (4x first, +7 after) survives the replacement.",
    },
    {
      prompt: "Time left in a 60-minute sitting after m minutes done: expression, then evaluate for m = 25.",
      solution: "60 − m; 35 minutes left",
      explanation: "60 − m names the leftover structurally — whole minus done — so m = 25 gives 60 − 25 = 35; the expression stays 60 − m no matter which m arrives.",
    },
    {
      prompt: "Five less than twice a number n → expression; evaluate for n = 9.",
      solution: "2n − 5; 13",
      explanation: "English order deceives: 'five less than twice n' subtracts last — 2n − 5, not 5 − 2n. Twice first (2 × 9 = 18), then five less (18 − 5 = 13).",
    },
  ],
  practice: [],
  pitfalls: [
    "Reading 2a as 2 and a instead of multiplication. Fix: a number glued to a letter always multiplies — say 'two a's' as 'two times a'.",
    "Mixing an expression (no equals) with an equation (has equals). Fix: no '=' means nothing to solve — only replace and compute.",
    "Plugging in, then changing the structure of the expression. Fix: cover the expression, write the replacement underneath, then compute without touching the shape.",
  ],
  reflectPrompt:
    "Rewrite one money or kitchen sentence from your life using a letter for the part that changes. Does it feel clearer or weirder? Why?",
  quiz: [
    {
      q: "Evaluate 2a + 3 when a = 4.",
      options: ["5", "9", "11", "14", "24", "43"],
      correct: 2,
      explain: "2 × 4 + 3 = 8 + 3 = 11. Multiply first.",
      topic: "algebra",
    },
  ],
};

const SITTING_09: PureLesson = {
  id: "prep-track-a-09",
  slug: PREP_SITTING_09_SLUG,
  focus: "math",
  title: "Write 5 clear sentences about a math idea",
  hook: "College grades and workplace trust reward clear explanation. Writing the idea forces real understanding past 'I can do the steps.'",
  concept: "Five sentences, five jobs: define, example, real life, mistake, can-do.",
  teach: [
    {
      title: "Pick one idea",
      body: "Pick one idea from Sittings 01–08 — a fraction, a percent, a ratio, or a letter-as-number. Best pick: the one that still feels shaky, not the one you already own. One idea, five sentences. Narrow wins; everything-at-once loses.",
      example: { problem: "idea = percent", result: "five sentences follow" },
      takeaway: "one idea, five jobs",
    },
    {
      title: "Give each sentence a job",
      body: "Sentence jobs: define the idea, give an example, say why it matters in real life, name a common mistake, state what you can do now. A sentence without a job is filler — cut it. Test each sentence: cover the others — does this one still earn its place?",
      example: { problem: "job 3", result: "why it matters at work" },
      takeaway: "define · example · why · mistake · can-do",
    },
    {
      title: "Concrete and short",
      body: "Prefer concrete nouns and short sentences; cut filler and hedge words. I did ratios yesterday says nothing; I scaled a 2:1 sauce to 4:2 without changing the taste proves it. Write for a classmate who missed class, not for the teacher's ear.",
      example: { problem: "vague → precise", result: "did stuff → scaled 2:1 to 4:2" },
      takeaway: "short, concrete, no hedge",
    },
  ],
  workedExamples: [
    {
      problem: "Model: explain percent in five sentences.",
      solution: "Define, example, real life, mistake, can-do — see below.",
      explanation:
        "1. A percent is a rate per hundred. 2. For example, 15% of 40 dollars is 6 dollars. 3. Tips and discounts use percents every week at work. 4. A common mistake is multiplying by 15 instead of 0.15. 5. I can convert a percent to a decimal, then multiply to find the amount.",
    },
    {
      problem: "Vague vs precise: fix this five-sentence draft about ratio.",
      solution: "Keep sentence 2, rewrite the rest with jobs.",
      explanation:
        "Draft: Ratios are cool. I did them. Kitchens use them. Cross-multiply always. I get it. Fix: 1. A ratio compares two quantities in fixed order. 2. For example, 2 cups water to 1 cup rice doubles to 4 to 2. 3. Shift meals scale on this without breaking taste. 4. A common mistake is flipping the order. 5. I can scale either side and keep the taste.",
    },
  ],
  tryIt: [
    {
      prompt: "Choose your idea; list the five sentence jobs in the margin.",
      solution: "define · example · why · mistake · can-do",
      explanation: "Jobs first, sentences second. Done looks like five labeled lines before any prose.",
    },
    {
      prompt: "Draft five sentences on paper (no phone).",
      solution: "Five sentences, one per job",
      explanation: "Paper first — the phone edits before you think. Done means five numbered sentences, each doing its job.",
    },
    {
      prompt: "Read aloud; rewrite any sentence that needs a breath mid-way or hides the point.",
      solution: "Shorter second draft",
      explanation: "The ear catches what the eye forgives. Done means every sentence survives one breath.",
    },
    {
      prompt: "Circle one verb you upgraded from vague to precise.",
      solution: "One circled precise verb",
      explanation: "Converted, scaled, compared — not did stuff. Done means one circled verb plus the vague word it replaced.",
    },
  ],
  practice: [],
  pitfalls: [
    "Five sentences that all say the same thing with different words. Fix: label each sentence with its job — two labels alike means one sentence dies.",
    "Examples with no definition (or definition with no example). Fix: every example must point back to the define sentence; every definition must earn an example.",
    "Writing for the teacher's ear instead of a classmate who missed class. Fix: read it to an empty chair — would a smart friend who missed Tuesday follow it?",
  ],
  reflectPrompt:
    "Which of your five sentences was hardest to write? What did that difficulty teach you about the math idea itself?",
  quiz: [
    {
      q: "Which sentence best defines ratio for a reader new to the idea?",
      options: [
        "Ratios are cool in kitchens.",
        "A ratio compares two quantities in a fixed order, like 2 cups water to 1 cup rice.",
        "I did ratios yesterday.",
        "Cross-multiply always.",
        "Algebra is letters.",
        "Percent means money.",
      ],
      correct: 1,
      explain: "Definition plus concrete example. The rest are vibes, history, or other topics.",
      topic: "writing",
    },
  ],
};

const SITTING_10: PureLesson = {
  id: "prep-track-a-10",
  slug: PREP_SITTING_10_SLUG,
  focus: "math",
  title: "How to sit 60 minutes (study skill)",
  hook: "Free time is useless if attention leaks. College and skilled work reward the ability to sit and finish.",
  concept: "One honest hour: open with a plan, work one task, close with a miss and a win.",
  teach: [
    {
      title: "Open in five",
      body: "Write today's target sitting plus materials plus the phone-away rule. Phone in the other room — not face-down next to you — goal in one line, water and paper already out. Five minutes, then the door closes.",
      example: { problem: "0:00", result: "goal + materials + phone away" },
      takeaway: "five-minute open",
    },
    {
      title: "Work one thing",
      body: "Work 45–50 minutes on one primary task — a Prep desk sitting or review. Timer visible, paper first. One task, not three tabs. When the itch to switch hits, write the itch in the margin and keep going.",
      example: { problem: "0:05–0:50", result: "Idea → Worked → Try → Check" },
      takeaway: "one task, paper first",
    },
    {
      title: "Close in ten",
      body: "Close in 5–10 minutes: check sealed answers only after the paper try, note one miss and one win, schedule the next block, pack the materials so tomorrow starts clean. Time in chair is not time on task — the close is what makes it count.",
      example: { problem: "0:50–1:00", result: "miss + win + next block" },
      takeaway: "close makes it count",
    },
  ],
  workedExamples: [
    {
      problem: "Script one 60-minute block for a Prep sitting.",
      solution: "0:00 open, 0:05–0:50 desk flow, 0:50–1:00 close.",
      explanation:
        "0:00 — phone away, goal in one line. 0:05–0:50 — Idea → Worked → Try → Check on paper. 0:50–1:00 — reflect prompt, pitfalls review, mark done on Today. Every part has a clock time, which is what turns intention into a block.",
    },
    {
      problem: "Autopsy a bad hour: phone on the desk, three tabs, answers peeked at minute 20, no close. What broke, in order?",
      solution: "Open skipped, work split, seal broken, close missing.",
      explanation:
        "The open never happened (no written goal, phone in reach), so the work had no guardrails — three tabs means zero primary tasks. Peeking at minute 20 converted retrieval into rereading, the weakest encoding. And with no close, the miss was never named, so tomorrow repeats today. Fix in reverse: write tomorrow's open tonight, one tab, seal until paper is done, close with miss+win.",
    },
  ],
  tryIt: [
    {
      prompt: "Write your personal 60-minute script (open / work / close) with clock times.",
      solution: "A script with three timed parts",
      explanation: "Times on paper beat intentions in your head. Done means three clock ranges, e.g. 6:00–6:05 open.",
    },
    {
      prompt: "List three interruption risks and a paper-first counter for each.",
      solution: "Three risks with counters",
      explanation: "Phone, hunger, unclear goal — each gets a counter before it happens. Done means risk → counter pairs, not vibes.",
    },
    {
      prompt: "After a real block, score honesty 1–5: primary sitting, or easier busywork?",
      solution: "An honest number",
      explanation: "The score is for you, not a leaderboard. Done means one number plus the minute you drifted, if any.",
    },
    {
      prompt: "Adjust next script: what will you cut or protect?",
      solution: "One cut, one protection",
      explanation: "Protect what worked; cut what leaked. Done means one named cut and one named protection for tomorrow.",
    },
  ],
  practice: [],
  pitfalls: [
    "Confusing time in chair with time on the primary task. Fix: the close asks 'what was the primary task?' — if you cannot name it, the hour was chair time.",
    "Checking answers early — breaks paper-first learning. Fix: seal means seal; the Check waits until the fourth Try has ink under it.",
    "Planning a heroic 3-hour block instead of protecting one honest hour. Fix: one protected hour beats three fantasy hours — schedule the one you will actually sit.",
  ],
  reflectPrompt:
    "What usually breaks your hour — phone, hunger, shame, boredom, unclear goal? Write one sentence naming the breaker and one naming a countermeasure you will actually use.",
  quiz: [
    {
      q: "Which choice best matches a strong 60-minute study close?",
      options: [
        "Scroll for just five minutes as a mid-block reward.",
        "Stop mid-problem and leave materials out for later.",
        "Check answers only after paper try; jot one miss and one win; set the next block.",
        "Start three new topics at minute 55.",
        "Skip reflection because the timer rang.",
        "Rewrite notes for an hour without a goal.",
      ],
      correct: 2,
      explain: "Sealed check after paper, one miss + one win, next block set. The rest leak.",
      topic: "study-skill",
    },
  ],
};

export const PREP_SITTINGS: PureLesson[] = [
  SITTING_01,
  SITTING_02,
  SITTING_03,
  SITTING_04,
  SITTING_05,
  SITTING_06,
  SITTING_07,
  SITTING_08,
  SITTING_09,
  SITTING_10,
];

export function getPrepSittingBySlug(slug: string): PureLesson | null {
  return PREP_SITTINGS.find((lesson) => lesson.slug === slug) ?? null;
}
