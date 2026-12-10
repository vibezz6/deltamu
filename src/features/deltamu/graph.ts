import {
  ALL_TIERS,
  type KnowledgeNode,
  type MasteryStatus,
  type MathDomain,
  type MathTier,
  type NodeMastery,
} from "./types";

export const TIER_LABELS: Record<MathTier, { title: string; subtitle: string }> = {
  1: { title: "Tier 1 · Foundations", subtitle: "Whole numbers, order of operations, factors, negatives" },
  2: { title: "Tier 2 · Fractions & Decimals", subtitle: "Fraction arithmetic, decimals, signed operations" },
  3: { title: "Tier 3 · Ratios & Percents", subtitle: "Rates, proportions, percents, real-world modeling" },
  4: { title: "Tier 4 · Pre-Algebra", subtitle: "Exponents, roots, expressions, distributive property" },
  5: { title: "Tier 5 · Linear Equations & Graphs", subtitle: "Equations, inequalities, slope, systems, factoring, graphing" },
  6: { title: "Tier 6 · Geometry & Data", subtitle: "Area, volume, circles, angles, coordinates, trig, statistics" },
  7: { title: "Tier 7 · Algebra II", subtitle: "Polynomials, quadratics, radicals, exponentials, complex numbers" },
  8: { title: "Tier 8 · Trigonometry & Precalculus", subtitle: "Unit circle, identities, composition, inverses, vectors" },
  9: { title: "Tier 9 · Calculus", subtitle: "Limits, derivatives, extrema, definite integrals" },
  10: { title: "Tier 10 · Linear Algebra", subtitle: "Matrices, determinants, inverses, eigenvalues" },
};

/** Tiers on the 0 → Calculus track. Tier 10 is bonus depth past calculus. */
export const CALCULUS_TRACK_TIERS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export const DOMAIN_LABELS: Record<MathDomain, string> = {
  foundations: "Foundations",
  "fractions-decimals": "Fractions & Decimals",
  "ratios-percents": "Ratios & Percents",
  "pre-algebra": "Pre-Algebra",
  "linear-algebra": "Linear Equations & Graphs",
  "geometry-data": "Geometry & Data",
  "algebra-2": "Algebra II",
  "trig-precalc": "Trigonometry & Precalculus",
  calculus: "Calculus",
  "matrices-linear-algebra": "Linear Algebra",
};

/** Branches in vault order, foundations through linear algebra. */
export const DOMAIN_ORDER: readonly MathDomain[] = [
  "foundations",
  "fractions-decimals",
  "ratios-percents",
  "pre-algebra",
  "linear-algebra",
  "geometry-data",
  "algebra-2",
  "trig-precalc",
  "calculus",
  "matrices-linear-algebra",
];

export const KNOWLEDGE_GRAPH: readonly KnowledgeNode[] = [
  // =========================================================================
  // TIER 1 — Foundations & Whole Numbers (5)
  // =========================================================================
  {
    id: "place-value",
    title: "Place Value & Expanded Form",
    shortTitle: "Place Value",
    tier: 1,
    domain: "foundations",
    targetSeconds: 18,
    xpValue: 15,
    prerequisites: [],
    lessonSlug: "prep-whole-numbers",
    idea: "Every digit in a number gets its true size from its position. Moving one column left multiplies value by $10$.",
    calculusBridge:
      "A derivative scales a change in $y$ by one unit of $x$, the same place-value idea that moves a digit one column and multiplies it by $10$.",
    formula: "\\text{value} = \\text{digit} \\times \\text{place}",
    workedExamples: [
      {
        title: "Read a digit's true value",
        prompt: "What is the value of the digit $7$ in $4,706$?",
        steps: [
          "Count columns from the right: ones ($6$), tens ($0$), hundreds ($7$), thousands ($4$).",
          "The $7$ sits in the hundreds place.",
          "Multiply: $7 \\times 100 = 700$.",
        ],
        answer: "700",
      },
      {
        title: "Write in expanded form",
        prompt: "Write $5,082$ as a sum of its place values.",
        steps: [
          "Thousands: $5 \\times 1,000 = 5,000$.",
          "Hundreds: $0$ (skip). Tens: $8 \\times 10 = 80$. Ones: $2$.",
          "Combine: $5,000 + 80 + 2$.",
        ],
        answer: "5000 + 80 + 2",
      },
    ],
  },
  {
    id: "multi-digit-ops",
    title: "Multi-Digit Arithmetic",
    shortTitle: "Multi-Digit Ops",
    tier: 1,
    domain: "foundations",
    targetSeconds: 25,
    xpValue: 15,
    prerequisites: ["place-value"],
    idea: "Line up digits by place value for addition and subtraction, or split multiplication into tens and ones.",
    calculusBridge:
      "The product rule splits $(uv)'$ into $u'v+uv'$, the same tens-and-ones breakup used to compute $23\\times 14$.",
    formula: "a \\times (b + c) = a \\times b + a \\times c",
    workedExamples: [
      {
        title: "Split multiplication mentally",
        prompt: "Compute $24 \\times 15$.",
        steps: [
          "Break $15$ into $10 + 5$.",
          "$24 \\times 10 = 240$ and $24 \\times 5 = 120$.",
          "Add the parts: $240 + 120 = 360$.",
        ],
        answer: "360",
      },
      {
        title: "Subtract across zeros cleanly",
        prompt: "Compute $1,004 - 368$.",
        steps: [
          "Count up from $368$: $+32$ reaches $400$.",
          "From $400$ to $1,004$ is $+604$.",
          "Total difference: $32 + 604 = 636$.",
        ],
        answer: "636",
      },
    ],
  },
  {
    id: "order-of-ops",
    title: "Order of Operations (PEMDAS)",
    shortTitle: "Order of Ops",
    tier: 1,
    domain: "foundations",
    targetSeconds: 22,
    xpValue: 15,
    prerequisites: ["multi-digit-ops"],
    idea: "Everyone evaluates math in the same order: Parentheses first, then Exponents, then Multiply/Divide left to right, then Add/Subtract left to right.",
    calculusBridge:
      "The chain rule respects grouping: for $(x^2+1)^3$ the outer power is differentiated first, then multiplied by the derivative of the inside.",
    formula: "\\text{P} \\to \\text{E} \\to \\text{MD (L}\\to\\text{R)} \\to \\text{AS (L}\\to\\text{R)}",
    workedExamples: [
      {
        title: "Multiply before adding",
        prompt: "Evaluate $3 + 4 \\times 5$.",
        steps: [
          "Multiplication comes before addition: $4 \\times 5 = 20$.",
          "Now add: $3 + 20 = 23$.",
        ],
        answer: "23",
      },
      {
        title: "Parentheses override default order",
        prompt: "Evaluate $(6 + 2)^2 \\div 4$.",
        steps: [
          "Inside parentheses first: $6 + 2 = 8$.",
          "Exponent next: $8^2 = 64$.",
          "Divide last: $64 \\div 4 = 16$.",
        ],
        answer: "16",
      },
    ],
  },
  {
    id: "factors-multiples",
    title: "Factors, Multiples, GCF & LCM",
    shortTitle: "Factors & GCF/LCM",
    tier: 1,
    domain: "foundations",
    targetSeconds: 25,
    xpValue: 18,
    prerequisites: ["multi-digit-ops"],
    idea: "Factors divide evenly into a number (smaller or equal); multiples are skip-counts of a number (larger or equal). GCF shrinks fractions; LCM builds common denominators.",
    calculusBridge:
      "Before a limit is taken, a shared factor cancels, the same GCF step that reduces $\\frac{12}{18}$ to $\\frac{2}{3}$.",
    workedExamples: [
      {
        title: "Find the Greatest Common Factor (GCF)",
        prompt: "Find $\\text{GCF}(18, 24)$.",
        steps: [
          "Factors of $18$: $1, 2, 3, 6, 9, 18$.",
          "Factors of $24$: $1, 2, 3, 4, 6, 8, 12, 24$.",
          "The largest shared factor is $6$.",
        ],
        answer: "6",
      },
      {
        title: "Find the Least Common Multiple (LCM)",
        prompt: "Find $\\text{LCM}(6, 8)$.",
        steps: [
          "Multiples of $8$: $8, 16, 24, 32\\dots$",
          "Check which one $6$ divides cleanly: $24 \\div 6 = 4$.",
          "So $\\text{LCM}(6, 8) = 24$.",
        ],
        answer: "24",
      },
    ],
  },
  {
    id: "integers-negatives",
    title: "Integers & Negative Numbers",
    shortTitle: "Negatives",
    tier: 1,
    domain: "foundations",
    targetSeconds: 18,
    xpValue: 15,
    prerequisites: ["place-value"],
    lessonSlug: "number-line-negatives",
    idea: "Numbers live on a line centered at $0$. Moving right adds value; moving left subtracts it — so $-2$ is warmer (greater) than $-8$.",
    calculusBridge:
      "Negative means the opposite direction: subtracting a positive moves left, and $f'(x)<0$ means the graph is falling.",
    formula: "a < b \\iff a \\text{ is to the left of } b",
    diagram: {
      kind: "number-line",
      min: -8,
      max: 2,
      zero: true,
      points: [
        { at: -8, label: "-8" },
        { at: -2, label: "-2" },
      ],
    },
    workedExamples: [
      {
        title: "Compare negative numbers",
        prompt: "Which is greater: $-3$ or $-9$?",
        steps: [
          "On a number line, $-3$ is $3$ steps left of $0$, while $-9$ is $9$ steps left.",
          "Further right means greater.",
          "So $-3 > -9$.",
        ],
        answer: "-3",
      },
      {
        title: "Step across zero",
        prompt: "Start at $-4$ and move $7$ units right. Where do you land?",
        steps: [
          "Moving $4$ units right brings you from $-4$ to $0$.",
          "You still have $7 - 4 = 3$ units left to move.",
          "$0 + 3 = 3$.",
        ],
        answer: "3",
      },
    ],
  },

  // =========================================================================
  // TIER 2 — Fractions & Decimals (6)
  // =========================================================================
  {
    id: "fraction-meaning",
    title: "Fractions & Equivalent Forms",
    shortTitle: "Fractions Meaning",
    tier: 2,
    domain: "fractions-decimals",
    targetSeconds: 20,
    xpValue: 18,
    prerequisites: ["factors-multiples"],
    lessonSlug: "prep-fractions-parts-line",
    idea: "The bottom number (denominator) names the size of one equal piece; the top number (numerator) counts how many pieces you have. Scaling top and bottom by the same factor keeps the value identical.",
    calculusBridge:
      "Calculus cancels a shared factor in the difference quotient $\\frac{f(x+h)-f(x)}{h}$ before the limit is taken.",
    formula: "\\frac{a}{b} = \\frac{a \\cdot k}{b \\cdot k}",
    diagram: {
      kind: "fraction-bar",
      bars: [
        { parts: 2, filled: 1, label: "1/2" },
        { parts: 4, filled: 2, label: "2/4" },
      ],
    },
    workedExamples: [
      {
        title: "Simplify using the GCF",
        prompt: "Simplify $\\frac{12}{18}$ to lowest terms.",
        steps: [
          "Find $\\text{GCF}(12, 18) = 6$.",
          "Divide top and bottom by $6$: $\\frac{12 \\div 6}{18 \\div 6} = \\frac{2}{3}$.",
        ],
        answer: "2/3",
      },
      {
        title: "Scale up an equivalent fraction",
        prompt: "Find $x$ so that $\\frac{3}{4} = \\frac{x}{20}$.",
        steps: [
          "Denominator grew from $4$ to $20$ ($\\times 5$).",
          "Multiply the numerator by $5$ too: $3 \\times 5 = 15$.",
        ],
        answer: "15",
      },
    ],
  },
  {
    id: "fraction-add-sub",
    title: "Adding & Subtracting Fractions",
    shortTitle: "Add/Sub Fractions",
    tier: 2,
    domain: "fractions-decimals",
    targetSeconds: 28,
    xpValue: 20,
    prerequisites: ["fraction-meaning"],
    lessonSlug: "prep-equivalent-fractions",
    idea: "You can only add or subtract pieces of the same size. Convert to a common denominator first, then add or subtract the numerators.",
    calculusBridge:
      "Partial fractions undo an addition: $\\frac{1}{x(x+1)}=\\frac{1}{x}-\\frac{1}{x+1}$, which is how many rational integrals begin.",
    formula: "\\frac{a}{c} + \\frac{b}{c} = \\frac{a + b}{c}",
    diagram: {
      kind: "fraction-bar",
      bars: [
        { parts: 12, filled: 4, label: "4/12" },
        { parts: 12, filled: 3, label: "3/12" },
      ],
    },
    workedExamples: [
      {
        title: "Add with unlike denominators",
        prompt: "Compute $\\frac{1}{3} + \\frac{1}{4}$.",
        steps: [
          "Common denominator is $\\text{LCM}(3, 4) = 12$.",
          "Rewrite both: $\\frac{4}{12} + \\frac{3}{12}$.",
          "Add numerators: $\\frac{7}{12}$.",
        ],
        answer: "7/12",
      },
      {
        title: "Subtract and simplify",
        prompt: "Compute $\\frac{5}{6} - \\frac{1}{3}$.",
        steps: [
          "Rewrite $\\frac{1}{3}$ as $\\frac{2}{6}$.",
          "Subtract: $\\frac{5}{6} - \\frac{2}{6} = \\frac{3}{6}$.",
          "Simplify by $3$: $\\frac{1}{2}$.",
        ],
        answer: "1/2",
      },
    ],
  },
  {
    id: "fraction-mul-div",
    title: "Multiplying & Dividing Fractions",
    shortTitle: "Mul/Div Fractions",
    tier: 2,
    domain: "fractions-decimals",
    targetSeconds: 26,
    xpValue: 20,
    prerequisites: ["fraction-meaning"],
    idea: "Multiply fractions straight across (top $\\times$ top, bottom $\\times$ bottom). To divide by a fraction, multiply by its reciprocal (flip top and bottom).",
    calculusBridge:
      "The quotient rule multiplies by a reciprocal: $\\frac{d}{dx}\\left(\\frac{u}{v}\\right)=\\frac{v u' - u v'}{v^{2}}$.",
    formula: "\\frac{a}{b} \\div \\frac{c}{d} = \\frac{a}{b} \\times \\frac{d}{c}",
    diagram: {
      kind: "fraction-bar",
      bars: [
        { parts: 3, filled: 2, label: "2/3" },
        { parts: 4, filled: 3, label: "3/4" },
      ],
    },
    workedExamples: [
      {
        title: "Multiply and simplify",
        prompt: "Compute $\\frac{2}{3} \\times \\frac{9}{10}$.",
        steps: [
          "Multiply across: $\\frac{2 \\times 9}{3 \\times 10} = \\frac{18}{30}$.",
          "Divide top and bottom by $6$: $\\frac{3}{5}$.",
        ],
        answer: "3/5",
      },
      {
        title: "Divide using the reciprocal",
        prompt: "Compute $\\frac{3}{4} \\div \\frac{3}{8}$.",
        steps: [
          "Flip the second fraction: $\\frac{3}{4} \\times \\frac{8}{3}$.",
          "Multiply: $\\frac{24}{12} = 2$.",
        ],
        answer: "2",
      },
    ],
  },
  {
    id: "decimal-place-ops",
    title: "Decimal Place Value & Operations",
    shortTitle: "Decimals",
    tier: 2,
    domain: "fractions-decimals",
    targetSeconds: 24,
    xpValue: 18,
    prerequisites: ["place-value", "fraction-meaning"],
    lessonSlug: "prep-decimals-fractions",
    idea: "Each place right of the decimal point divides by $10$: tenths ($0.1$), hundredths ($0.01$), thousandths ($0.001$). Line up decimal points to add/subtract; count total decimal digits when multiplying.",
    calculusBridge:
      "Moving one decimal place divides by $10$, and a limit is the value those successively smaller steps approach.",
    diagram: {
      kind: "number-line",
      min: 0,
      max: 1,
      step: 0.1,
      zero: true,
      points: [{ at: 0.4, label: "0.4" }],
    },
    workedExamples: [
      {
        title: "Add decimals by aligning places",
        prompt: "Compute $3.45 + 1.8$.",
        steps: [
          "Write $1.8$ as $1.80$ so both reach hundredths.",
          "Add: $3.45 + 1.80 = 5.25$.",
        ],
        answer: "5.25",
      },
      {
        title: "Multiply decimals cleanly",
        prompt: "Compute $0.4 \\times 0.3$.",
        steps: [
          "Multiply without decimals: $4 \\times 3 = 12$.",
          "Count decimal places: $1 + 1 = 2$ places total.",
          "Place the decimal $2$ digits from the right: $0.12$.",
        ],
        answer: "0.12",
      },
    ],
  },
  {
    id: "fractions-decimals-conv",
    title: "Converting Fractions & Decimals",
    shortTitle: "Frac ↔ Dec",
    tier: 2,
    domain: "fractions-decimals",
    targetSeconds: 22,
    xpValue: 18,
    prerequisites: ["fraction-mul-div", "decimal-place-ops"],
    idea: "A fraction is division: $\\frac{a}{b} = a \\div b$. Memorizing benchmarks ($\\frac{1}{4} = 0.25$, $\\frac{1}{5} = 0.2$, $\\frac{1}{8} = 0.125$) makes mental math effortless.",
    calculusBridge:
      "Dividing $a$ by $b$ is the fraction $\\frac{a}{b}$, and the derivative of $\\ln x$ is the fraction $\\frac{1}{x}$.",
    formula: "\\frac{a}{b} = a \\div b",
    diagram: {
      kind: "fraction-bar",
      bars: [
        { parts: 4, filled: 1, label: "1/4 = 0.25" },
        { parts: 5, filled: 1, label: "1/5 = 0.2" },
      ],
    },
    workedExamples: [
      {
        title: "Fraction to decimal",
        prompt: "Convert $\\frac{3}{8}$ to a decimal.",
        steps: [
          "Remember $\\frac{1}{8} = 0.125$ (half of $0.25$).",
          "Multiply by $3$: $3 \\times 0.125 = 0.375$.",
        ],
        answer: "0.375",
      },
      {
        title: "Decimal to simplified fraction",
        prompt: "Write $0.35$ as a fraction in lowest terms.",
        steps: [
          "Read the last place: $35$ hundredths $= \\frac{35}{100}$.",
          "Divide top and bottom by $5$: $\\frac{7}{20}$.",
        ],
        answer: "7/20",
      },
    ],
  },
  {
    id: "signed-arithmetic",
    title: "Signed Arithmetic & Absolute Value",
    shortTitle: "Signed Ops",
    tier: 2,
    domain: "fractions-decimals",
    targetSeconds: 22,
    xpValue: 20,
    prerequisites: ["integers-negatives", "order-of-ops"],
    idea: "Subtracting a negative adds: $a - (-b) = a + b$. For multiplication and division, two matching signs give positive; opposite signs give negative.",
    calculusBridge:
      "The sign of a derivative is a direction: $f'(x)>0$ means $f$ is increasing and $f'(x)<0$ means $f$ is decreasing.",
    formula: "|x| = \\text{distance of } x \\text{ from } 0",
    diagram: {
      kind: "number-line",
      min: -6,
      max: 6,
      zero: true,
      points: [
        { at: -5, label: "-5" },
        { at: 5, label: "5" },
      ],
    },
    workedExamples: [
      {
        title: "Subtract a negative",
        prompt: "Evaluate $5 - (-8)$.",
        steps: [
          "Subtracting a negative reverses direction: $5 + 8$.",
          "$5 + 8 = 13$.",
        ],
        answer: "13",
      },
      {
        title: "Multiply signed numbers",
        prompt: "Evaluate $(-4) \\times (-6) + (-5)$.",
        steps: [
          "Same signs multiply to positive: $(-4) \\times (-6) = 24$.",
          "Add $-5$: $24 - 5 = 19$.",
        ],
        answer: "19",
      },
    ],
  },

  // =========================================================================
  // TIER 3 — Ratios, Percents & Proportions (5)
  // =========================================================================
  {
    id: "ratios-rates",
    title: "Ratios & Unit Rates",
    shortTitle: "Ratios & Rates",
    tier: 3,
    domain: "ratios-percents",
    targetSeconds: 24,
    xpValue: 20,
    prerequisites: ["fraction-mul-div"],
    lessonSlug: "prep-ratios-rates",
    idea: "A ratio compares two quantities; a unit rate scales the second quantity down to $1$ so you can compare speeds, wages, or prices fairly.",
    calculusBridge:
      "A derivative is an instantaneous unit rate, $f'(a)=\\frac{dy}{dx}$, rise per one single unit of run.",
    formula: "\\text{unit rate} = \\frac{\\text{total amount}}{\\text{number of units}}",
    diagram: {
      kind: "tape-diagram",
      whole: "5",
      segments: [
        { size: 2, label: "2" },
        { size: 3, label: "3" },
      ],
      compare: "2 to 3",
    },
    workedExamples: [
      {
        title: "Find a unit rate",
        prompt: "You earn $\\$72$ for $4$ hours of work. What is your hourly rate?",
        steps: [
          "Divide total pay by hours: $72 \\div 4 = 18$.",
          "The unit rate is $\\$18$ per hour.",
        ],
        answer: "18",
      },
      {
        title: "Scale a recipe ratio",
        prompt: "A mix uses $2$ cups flour for every $3$ cups milk. How much flour matches $12$ cups milk?",
        steps: [
          "Milk scaled up by $12 \\div 3 = 4$.",
          "Multiply flour by $4$: $2 \\times 4 = 8$ cups.",
        ],
        answer: "8",
      },
    ],
  },
  {
    id: "proportions",
    title: "Solving Proportions",
    shortTitle: "Proportions",
    tier: 3,
    domain: "ratios-percents",
    targetSeconds: 26,
    xpValue: 20,
    prerequisites: ["ratios-rates"],
    lessonSlug: "prep-proportions",
    idea: "A proportion says two ratios are equal. Keep matching units in the same positions (top-to-top, bottom-to-bottom), then scale or cross-multiply.",
    calculusBridge:
      "If $y=kx$, related rates keep the proportion: $\\frac{dy}{dt}=k\\frac{dx}{dt}$.",
    formula: "\\frac{a}{b} = \\frac{c}{d} \\implies a \\cdot d = b \\cdot c",
    diagram: {
      kind: "tape-diagram",
      whole: "32",
      segments: [
        { size: 8, label: "8" },
        { size: 8, label: "8" },
        { size: 8, label: "8" },
        { size: 8, label: "8" },
      ],
      compare: "4 equal groups",
    },
    workedExamples: [
      {
        title: "Solve by scaling",
        prompt: "Solve $\\frac{5}{8} = \\frac{x}{32}$.",
        steps: [
          "$32 \\div 8 = 4$.",
          "Multiply the numerator by $4$: $x = 5 \\times 4 = 20$.",
        ],
        answer: "20",
      },
      {
        title: "Cross-multiply when scaling isn't obvious",
        prompt: "Solve $\\frac{6}{9} = \\frac{10}{x}$.",
        steps: [
          "Cross-multiply: $6x = 9 \\times 10 = 90$.",
          "Divide by $6$: $x = 90 \\div 6 = 15$.",
        ],
        answer: "15",
      },
    ],
  },
  {
    id: "percent-basics",
    title: "Percent of a Number",
    shortTitle: "Percents",
    tier: 3,
    domain: "ratios-percents",
    targetSeconds: 22,
    xpValue: 20,
    prerequisites: ["fractions-decimals-conv"],
    lessonSlug: "prep-percents",
    idea: "Percent literally means 'per $100$'. Find $10\\%$ by dividing by $10$, or convert the percent to a decimal and multiply.",
    calculusBridge:
      "Relative growth is a percent rate, and $\\frac{f'(x)}{f(x)}$ compares the derivative with the current size of $f$.",
    formula: "p\\% \\text{ of } W = \\frac{p}{100} \\times W",
    diagram: {
      kind: "tape-diagram",
      whole: "80",
      segments: [
        { size: 15, label: "15%" },
        { size: 85, label: "85%" },
      ],
    },
    workedExamples: [
      {
        title: "Use benchmark percents",
        prompt: "Find $15\\%$ of $80$.",
        steps: [
          "$10\\%$ of $80 = 8$.",
          "$5\\%$ is half of $10\\%$, so $4$.",
          "Add them: $8 + 4 = 12$.",
        ],
        answer: "12",
      },
      {
        title: "Find the percent from part and whole",
        prompt: "$18$ out of $60$ items passed. What percent passed?",
        steps: [
          "Form the fraction $\\frac{18}{60}$ and simplify by $6$ to $\\frac{3}{10}$.",
          "$\\frac{3}{10} = 0.30 = 30\\%$.",
        ],
        answer: "30",
      },
    ],
  },
  {
    id: "percent-change",
    title: "Percent Change, Tax & Discounts",
    shortTitle: "Percent Change",
    tier: 3,
    domain: "ratios-percents",
    targetSeconds: 28,
    xpValue: 22,
    prerequisites: ["percent-basics"],
    idea: "Always measure percent change against the ORIGINAL amount, never the new amount. For a $p\\%$ discount, pay $(100 - p)\\%$; for a $p\\%$ markup/tax, multiply by $1 + \\frac{p}{100}$.",
    calculusBridge:
      "Continuous percent growth means $\\frac{dP}{dt}=rP$, so the rate stays in proportion to the current amount.",
    formula: "\\%\\text{ change} = \\frac{\\text{new} - \\text{old}}{\\text{old}} \\times 100\\%",
    diagram: {
      kind: "tape-diagram",
      whole: "original",
      segments: [
        { size: 80, label: "keep" },
        { size: 20, label: "20% off" },
      ],
      compare: "from the original",
    },
    workedExamples: [
      {
        title: "Compute a sale price",
        prompt: "A $\\$50$ jacket is $20\\%$ off. What is the sale price?",
        steps: [
          "Find $20\\%$ of $50$: $0.20 \\times 50 = 10$.",
          "Subtract the discount: $50 - 10 = \\$40$.",
        ],
        answer: "40",
      },
      {
        title: "Find percent increase",
        prompt: "A price rises from $\\$40$ to $\\$50$. By what percent did it increase?",
        steps: [
          "Change $= 50 - 40 = 10$.",
          "Divide by the original $40$: $\\frac{10}{40} = 0.25 = 25\\%$.",
        ],
        answer: "25",
      },
    ],
  },
  {
    id: "word-problem-modeling",
    title: "Multi-Step Real-World Rates",
    shortTitle: "Rate Modeling",
    tier: 3,
    domain: "ratios-percents",
    targetSeconds: 32,
    xpValue: 24,
    prerequisites: ["proportions", "percent-change"],
    idea: "Break multi-step word problems into two clear moves: first compute the unit rate or subtotal, then apply the tax, discount, or time multiplier.",
    calculusBridge:
      "Constant speed is the model $s=vt$, and calculus reads the rate straight off it: $\\frac{ds}{dt}=v$.",
    diagram: {
      kind: "tape-diagram",
      whole: "distance",
      segments: [
        { size: 1, label: "hour" },
        { size: 1, label: "hour" },
        { size: 1, label: "hour" },
        { size: 1, label: "hour" },
      ],
      compare: "steady speed",
    },
    workedExamples: [
      {
        title: "Distance, rate, and time",
        prompt: "A van drives $150$ miles in $2.5$ hours. At that same speed, how far does it travel in $4$ hours?",
        steps: [
          "Find speed: $150 \\div 2.5 = 60$ mph.",
          "Multiply by $4$ hours: $60 \\times 4 = 240$ miles.",
        ],
        answer: "240",
      },
      {
        title: "Discount followed by tax",
        prompt: "A $\\$100$ tool is $10\\%$ off, then $5\\%$ sales tax is added. What is the final cost?",
        steps: [
          "After $10\\%$ off: $100 \\times 0.90 = \\$90$.",
          "Add $5\\%$ tax on $\\$90$: $90 \\times 1.05 = \\$94.50$.",
        ],
        answer: "94.5",
      },
    ],
  },

  // =========================================================================
  // TIER 4 — Pre-Algebra & Expressions (5)
  // =========================================================================
  {
    id: "exponents-roots",
    title: "Exponents & Square Roots",
    shortTitle: "Exponents & Roots",
    tier: 4,
    domain: "pre-algebra",
    targetSeconds: 20,
    xpValue: 20,
    prerequisites: ["signed-arithmetic"],
    idea: "An exponent counts repeated multiplication ($2^4 = 2 \\cdot 2 \\cdot 2 \\cdot 2$). A square root undoes squaring: $\\sqrt{49} = 7$ because $7^2 = 49$.",
    calculusBridge:
      "A square root is the power $x^{1/2}$, so the power rule gives $\\frac{d}{dx}\\sqrt{x}=\\frac{1}{2}x^{-1/2}$.",
    formula: "a^n = \\underbrace{a \\cdot a \\cdots a}_{n\\text{ times}}, \\quad \\sqrt{a^2} = a \\;(a \\ge 0)",
    diagram: {
      kind: "tape-diagram",
      whole: "2^4",
      segments: [
        { size: 1, label: "2" },
        { size: 1, label: "2" },
        { size: 1, label: "2" },
        { size: 1, label: "2" },
      ],
      compare: "four factors of 2",
    },
    workedExamples: [
      {
        title: "Evaluate powers and roots together",
        prompt: "Evaluate $3^3 + \\sqrt{64}$.",
        steps: [
          "$3^3 = 3 \\times 3 \\times 3 = 27$.",
          "$\\sqrt{64} = 8$ because $8^2 = 64$.",
          "Add: $27 + 8 = 35$.",
        ],
        answer: "35",
      },
      {
        title: "Watch parentheses with negative bases",
        prompt: "Compare $(-3)^2$ and $-3^2$.",
        steps: [
          "$(-3)^2 = (-3) \\times (-3) = 9$.",
          "$-3^2 = -(3 \\times 3) = -9$.",
        ],
        answer: "9 and -9",
      },
    ],
  },
  {
    id: "scientific-notation",
    title: "Powers of 10 & Scientific Notation",
    shortTitle: "Scientific Notation",
    tier: 4,
    domain: "pre-algebra",
    targetSeconds: 24,
    xpValue: 22,
    prerequisites: ["exponents-roots", "decimal-place-ops"],
    idea: "Scientific notation writes huge or tiny numbers as $a \\times 10^n$ where $1 \\le a < 10$. Positive $n$ moves the decimal right; negative $n$ moves it left.",
    calculusBridge:
      "Powers of ten are exponential, and $\\frac{d}{dx}10^x=10^x\\ln 10$ grows in proportion to the value itself.",
    formula: "a \\times 10^n \\quad (1 \\le |a| < 10)",
    workedExamples: [
      {
        title: "Expand positive power of 10",
        prompt: "Write $4.2 \\times 10^3$ as a regular number.",
        steps: [
          "Exponent $+3$ moves the decimal $3$ places right.",
          "$4.2 \\to 42 \\to 420 \\to 4200$.",
        ],
        answer: "4200",
      },
      {
        title: "Convert a large number to scientific notation",
        prompt: "What is the exponent $n$ when $65,000 = 6.5 \\times 10^n$?",
        steps: [
          "Move the decimal from the end of $65,000.$ left to $6.5$.",
          "That takes $4$ places left, so $n = 4$.",
        ],
        answer: "4",
      },
    ],
  },
  {
    id: "algebra-expressions",
    title: "Variables & Evaluating Expressions",
    shortTitle: "Variables",
    tier: 4,
    domain: "pre-algebra",
    targetSeconds: 22,
    xpValue: 20,
    prerequisites: ["signed-arithmetic", "order-of-ops"],
    lessonSlug: "prep-intro-letters",
    idea: "A letter (variable) is just a placeholder for a number that can change. To evaluate an expression, plug in the given number inside parentheses and follow PEMDAS.",
    calculusBridge:
      "Plugging $x=a$ into an expression gives the height $f(a)$, and differentiating that expression gives the slope $f'(a)$.",
    workedExamples: [
      {
        title: "Evaluate a two-term expression",
        prompt: "Evaluate $3x - 4$ when $x = 5$.",
        steps: [
          "Replace $x$ with $(5)$: $3(5) - 4$.",
          "Multiply first: $15 - 4 = 11$.",
        ],
        answer: "11",
      },
      {
        title: "Plug in a negative value safely",
        prompt: "Evaluate $x^2 + 2x$ when $x = -3$.",
        steps: [
          "Substitute with parentheses: $(-3)^2 + 2(-3)$.",
          "$(-3)^2 = 9$ and $2(-3) = -6$.",
          "$9 + (-6) = 3$.",
        ],
        answer: "3",
      },
    ],
  },
  {
    id: "like-terms-distributive",
    title: "Like Terms & Distributive Property",
    shortTitle: "Like Terms",
    tier: 4,
    domain: "pre-algebra",
    targetSeconds: 26,
    xpValue: 22,
    prerequisites: ["algebra-expressions"],
    idea: "Only like terms (same variable and power) can combine. The distributive property multiplies the outside factor across every term inside parentheses.",
    calculusBridge:
      "Distribute, combine like terms, then differentiate: $\\frac{d}{dx}[3(2x-4)+5]=6$.",
    formula: "a(b + c) = ab + ac",
    workedExamples: [
      {
        title: "Combine like terms",
        prompt: "Simplify $5x + 3 - 2x + 7$.",
        steps: [
          "Group $x$-terms: $5x - 2x = 3x$.",
          "Group constants: $3 + 7 = 10$.",
          "Result: $3x + 10$.",
        ],
        answer: "3x + 10",
      },
      {
        title: "Distribute then simplify",
        prompt: "Expand and simplify $3(2x - 4) + 5$.",
        steps: [
          "Multiply $3$ by both terms inside: $6x - 12$.",
          "Add $5$: $6x - 12 + 5 = 6x - 7$.",
        ],
        answer: "6x - 7",
      },
    ],
  },
  {
    id: "integer-exponents",
    title: "Exponent Rules",
    shortTitle: "Exponent Rules",
    tier: 4,
    domain: "pre-algebra",
    targetSeconds: 25,
    xpValue: 24,
    prerequisites: ["exponents-roots", "algebra-expressions"],
    idea: "When bases match: multiplying adds exponents ($x^a \\cdot x^b = x^{a+b}$), dividing subtracts them ($x^a / x^b = x^{a-b}$), and raising a power to a power multiplies them.",
    calculusBridge:
      "The power rule turns an exponent into a coefficient, $\\frac{d}{dx}x^{n}=nx^{n-1}$.",
    formula: "x^a \\cdot x^b = x^{a+b}, \\quad (x^a)^b = x^{ab}, \\quad x^0 = 1",
    workedExamples: [
      {
        title: "Product and quotient of powers",
        prompt: "Simplify $\\frac{2^5 \\cdot 2^3}{2^4}$ as a single power of $2$.",
        steps: [
          "Top: add exponents $5 + 3 = 8$, giving $2^8$.",
          "Divide: subtract exponents $8 - 4 = 4$, giving $2^4 = 16$.",
        ],
        answer: "16",
      },
      {
        title: "Power of a power",
        prompt: "Simplify $(x^3)^4$ — what is the new exponent on $x$?",
        steps: [
          "Multiply the exponents: $3 \\times 4 = 12$.",
          "So $(x^3)^4 = x^{12}$.",
        ],
        answer: "12",
      },
    ],
  },

  // =========================================================================
  // TIER 5 — Linear Equations, Graphs & Systems (6)
  // =========================================================================
  {
    id: "one-step-equations",
    title: "One-Step Linear Equations",
    shortTitle: "1-Step Equations",
    tier: 5,
    domain: "linear-algebra",
    targetSeconds: 20,
    xpValue: 20,
    prerequisites: ["algebra-expressions"],
    idea: "An equation is a balanced scale. Whatever you do to one side, do to the other, using the inverse (opposite) operation to isolate $x$.",
    calculusBridge:
      "To solve $f'(x)=0$ you undo each operation until $x$ is alone, the same balance that turns $x+3=7$ into $x=4$.",
    workedExamples: [
      {
        title: "Undo addition or subtraction",
        prompt: "Solve $x + 9 = 14$.",
        steps: [
          "Subtract $9$ from both sides: $x + 9 - 9 = 14 - 9$.",
          "$x = 5$. Check: $5 + 9 = 14$.",
        ],
        answer: "5",
      },
      {
        title: "Undo multiplication or division",
        prompt: "Solve $\\frac{x}{4} = -3$.",
        steps: [
          "Multiply both sides by $4$: $x = -3 \\times 4$.",
          "$x = -12$.",
        ],
        answer: "-12",
      },
    ],
  },
  {
    id: "two-step-equations",
    title: "Two-Step Linear Equations",
    shortTitle: "2-Step Equations",
    tier: 5,
    domain: "linear-algebra",
    targetSeconds: 25,
    xpValue: 24,
    prerequisites: ["one-step-equations", "like-terms-distributive"],
    idea: "Peel off operations in reverse PEMDAS order: undo addition/subtraction first, then undo multiplication/division.",
    calculusBridge:
      "The vertex equation $2ax+b=0$ is two steps, and its solution $x=-\\frac{b}{2a}$ is where the derivative of $ax^2+bx+c$ is $0$.",
    formula: "ax + b = c \\implies x = \\frac{c - b}{a}",
    workedExamples: [
      {
        title: "Standard two-step solve",
        prompt: "Solve $3x - 5 = 16$.",
        steps: [
          "Add $5$ to both sides: $3x = 21$.",
          "Divide both sides by $3$: $x = 7$.",
        ],
        answer: "7",
      },
      {
        title: "Negative coefficient",
        prompt: "Solve $10 - 2x = 4$.",
        steps: [
          "Subtract $10$ from both sides: $-2x = -6$.",
          "Divide by $-2$: $x = 3$.",
        ],
        answer: "3",
      },
    ],
  },
  {
    id: "multi-step-equations",
    title: "Multi-Step Equations (Both Sides)",
    shortTitle: "Multi-Step Eqs",
    tier: 5,
    domain: "linear-algebra",
    targetSeconds: 32,
    xpValue: 26,
    prerequisites: ["two-step-equations"],
    idea: "Distribute and combine like terms on each side first, collect all $x$-terms onto one side, then finish as a two-step equation.",
    calculusBridge:
      "Implicit differentiation leaves $y'$ on both sides, and gathering those terms is a multi-step equation solve.",
    workedExamples: [
      {
        title: "Variables on both sides",
        prompt: "Solve $5x - 3 = 2x + 12$.",
        steps: [
          "Subtract $2x$ from both sides: $3x - 3 = 12$.",
          "Add $3$: $3x = 15$.",
          "Divide by $3$: $x = 5$.",
        ],
        answer: "5",
      },
      {
        title: "Distribute then gather variables",
        prompt: "Solve $2(x + 4) = 3x + 1$.",
        steps: [
          "Distribute on the left: $2x + 8 = 3x + 1$.",
          "Subtract $2x$ from both sides: $8 = x + 1$.",
          "Subtract $1$: $x = 7$.",
        ],
        answer: "7",
      },
    ],
  },
  {
    id: "linear-inequalities",
    title: "Solving Linear Inequalities",
    shortTitle: "Inequalities",
    tier: 5,
    domain: "linear-algebra",
    targetSeconds: 28,
    xpValue: 24,
    prerequisites: ["two-step-equations"],
    idea: "Solve inequalities just like equations — with one iron rule: multiplying or dividing both sides by a NEGATIVE number flips the inequality sign.",
    calculusBridge:
      "Sign charts solve $f'(x)>0$, and dividing that inequality by a negative still flips the sign.",
    formula: "-ax < b \\implies x > -\\frac{b}{a}",
    workedExamples: [
      {
        title: "No sign flip when dividing by positive",
        prompt: "Solve $2x + 3 > 11$.",
        steps: [
          "Subtract $3$: $2x > 8$.",
          "Divide by $+2$: $x > 4$.",
        ],
        answer: "x > 4",
      },
      {
        title: "Flip sign when dividing by negative",
        prompt: "Solve $-3x \\le 12$.",
        steps: [
          "Divide both sides by $-3$ and flip $\\le$ to $\\ge$.",
          "$x \\ge -4$.",
        ],
        answer: "x >= -4",
      },
    ],
  },
  {
    id: "slope-intercept",
    title: "Coordinate Plane, Slope & y = mx + b",
    shortTitle: "Slope & Lines",
    tier: 5,
    domain: "linear-algebra",
    targetSeconds: 28,
    xpValue: 26,
    prerequisites: ["two-step-equations", "ratios-rates"],
    idea: "Slope $m$ measures steepness (rise over run); $b$ is the $y$-intercept where the line crosses the vertical axis at $x = 0$.",
    calculusBridge:
      "A derivative is the slope of the tangent, so $f'(a)=\\frac{dy}{dx}$ is the $m$ in $y=f(a)+m(x-a)$.",
    formula: "m = \\frac{y_2 - y_1}{x_2 - x_1}, \\quad y = mx + b",
    diagram: {
      kind: "coordinate",
      points: [
        { x: 0, y: 1, label: "(0, 1)" },
        { x: 3, y: 7, label: "(3, 7)" },
      ],
      segments: [{ x1: 0, y1: 1, x2: 3, y2: 7 }],
      window: { minX: -1, maxX: 4, minY: -1, maxY: 8 },
      label: "slope 2",
    },
    workedExamples: [
      {
        title: "Slope between two points",
        prompt: "Find the slope of the line through $(1, 2)$ and $(4, 11)$.",
        steps: [
          "Rise $= 11 - 2 = 9$. Run $= 4 - 1 = 3$.",
          "Slope $m = \\frac{9}{3} = 3$.",
        ],
        answer: "3",
      },
      {
        title: "Find y from slope-intercept form",
        prompt: "For the line $y = 2x - 5$, what is $y$ when $x = 4$?",
        steps: [
          "Plug in $x = 4$: $y = 2(4) - 5$.",
          "$y = 8 - 5 = 3$.",
        ],
        answer: "3",
      },
    ],
  },
  {
    id: "linear-systems",
    title: "Systems of Two Linear Equations",
    shortTitle: "Linear Systems",
    tier: 5,
    domain: "linear-algebra",
    targetSeconds: 36,
    xpValue: 30,
    prerequisites: ["multi-step-equations", "slope-intercept"],
    idea: "A solution $(x, y)$ satisfies BOTH equations at once — geometrically, it's where the two lines cross. Solve by substitution or adding/subtracting equations to eliminate a variable.",
    calculusBridge:
      "Linearization replaces curves by tangent lines $y=f(a)+f'(a)(x-a)$ and solves those lines as a system.",
    diagram: {
      kind: "coordinate",
      points: [{ x: 2, y: 3 }],
      segments: [
        { x1: 0, y1: 1, x2: 4, y2: 5, tone: "accent" },
        { x1: 0, y1: 5, x2: 4, y2: 1, tone: "ink" },
      ],
      window: { minX: -1, maxX: 5, minY: -1, maxY: 6 },
      label: "the crossing",
    },
    workedExamples: [
      {
        title: "Solve by elimination",
        prompt: "Solve $x + y = 10$ and $x - y = 4$. Find $x$.",
        steps: [
          "Add the two equations together: $(x + x) + (y - y) = 10 + 4$.",
          "$2x = 14 \\implies x = 7$ (and $y = 3$).",
        ],
        answer: "7",
      },
      {
        title: "Solve by substitution",
        prompt: "Solve $y = 2x$ and $x + y = 12$. Find $x$.",
        steps: [
          "Substitute $2x$ for $y$: $x + 2x = 12$.",
          "$3x = 12 \\implies x = 4$.",
        ],
        answer: "4",
      },
    ],
  },

  // =========================================================================
  // TIER 6 — Geometry, Data & Probability (5)
  // =========================================================================
  {
    id: "perimeter-area",
    title: "Perimeter & Area of Polygons",
    shortTitle: "Perimeter & Area",
    tier: 6,
    domain: "geometry-data",
    targetSeconds: 24,
    xpValue: 22,
    prerequisites: ["decimal-place-ops", "algebra-expressions"],
    idea: "Perimeter walks around the outer border (add side lengths). Area fills the flat space inside (rectangles: $l \\cdot w$; triangles: $\\frac{1}{2} b \\cdot h$).",
    calculusBridge:
      "A rectangle with fixed perimeter $P$ has area $A=\\ell(P/2-\\ell)$, maximized where the derivative $A'$ is $0$.",
    formula: "A_{\\text{rect}} = lw, \\quad A_{\\text{tri}} = \\frac{1}{2}bh",
    diagram: { kind: "rectangle", w: 8, h: 5, wLabel: "8", hLabel: "5" },
    workedExamples: [
      {
        title: "Rectangle perimeter and area",
        prompt: "A rectangle is $8$ cm by $5$ cm. What is its area?",
        steps: [
          "Area $= \\text{length} \\times \\text{width} = 8 \\times 5 = 40\\text{ cm}^2$.",
          "(Its perimeter would be $2(8 + 5) = 26$ cm.)",
        ],
        answer: "40",
      },
      {
        title: "Triangle area",
        prompt: "Find the area of a triangle with base $10$ and height $6$.",
        steps: [
          "Use $A = \\frac{1}{2} b h = \\frac{1}{2}(10)(6)$.",
          "$A = 5 \\times 6 = 30$.",
        ],
        answer: "30",
        diagram: { kind: "triangle", sides: { base: "10" }, altitude: "6" },
      },
    ],
  },
  {
    id: "circles",
    title: "Circles: Circumference & Area",
    shortTitle: "Circles",
    tier: 6,
    domain: "geometry-data",
    targetSeconds: 26,
    xpValue: 24,
    prerequisites: ["perimeter-area"],
    idea: "Radius $r$ goes from center to edge (half of diameter $d$). Use $C = 2\\pi r$ for the rim and $A = \\pi r^2$ for the inside.",
    calculusBridge:
      "Differentiating the disk $A=\\pi r^2$ returns the circumference: $\\frac{dA}{dr}=2\\pi r$.",
    formula: "C = 2\\pi r = \\pi d, \\quad A = \\pi r^2",
    diagram: { kind: "circle", radius: 5, label: "radius" },
    workedExamples: [
      {
        title: "Area in terms of pi (or 3.14)",
        prompt: "A circle has diameter $10$. What is its radius, and its area using $\\pi \\approx 3.14$?",
        steps: [
          "Radius $r = 10 \\div 2 = 5$.",
          "Area $= \\pi r^2 = 3.14 \\times 5^2 = 3.14 \\times 25 = 78.5$.",
        ],
        answer: "78.5",
      },
      {
        title: "Circumference from radius",
        prompt: "Find the circumference of a circle with radius $4$ (use $\\pi \\approx 3.14$).",
        steps: [
          "$C = 2\\pi r = 2 \\times 3.14 \\times 4$.",
          "$C = 8 \\times 3.14 = 25.12$.",
        ],
        answer: "25.12",
      },
    ],
  },
  {
    id: "angles-triangles",
    title: "Angles & Triangle Properties",
    shortTitle: "Angles & Triangles",
    tier: 6,
    domain: "geometry-data",
    targetSeconds: 24,
    xpValue: 22,
    prerequisites: ["one-step-equations", "perimeter-area"],
    idea: "A straight line totals $180^\\circ$ (supplementary); a right corner totals $90^\\circ$ (complementary); all three inside angles of ANY triangle sum to $180^\\circ$.",
    calculusBridge:
      "Angle sums use degrees here, but calculus differentiates sine only in radians, where a straight angle is $\\pi$.",
    formula: "\\angle A + \\angle B + \\angle C = 180^\\circ",
    diagram: { kind: "triangle", angles: { left: "45°", right: "65°", top: "?" } },
    workedExamples: [
      {
        title: "Missing angle in a triangle",
        prompt: "Two angles of a triangle are $45^\\circ$ and $65^\\circ$. Find the third angle.",
        steps: [
          "Add the known angles: $45 + 65 = 110^\\circ$.",
          "Subtract from $180^\\circ$: $180 - 110 = 70^\\circ$.",
        ],
        answer: "70",
        diagram: { kind: "triangle", angles: { left: "45°", right: "65°", top: "?" } },
      },
      {
        title: "Supplementary angle pair",
        prompt: "Two angles form a straight line. One is $128^\\circ$. What is the other?",
        steps: [
          "A straight line equals $180^\\circ$.",
          "$180 - 128 = 52^\\circ$.",
        ],
        answer: "52",
        diagram: { kind: "angle", degrees: 128, label: "128°" },
      },
    ],
  },
  {
    id: "pythagorean-theorem",
    title: "Pythagorean Theorem",
    shortTitle: "Pythagorean Thm",
    tier: 6,
    domain: "geometry-data",
    targetSeconds: 28,
    xpValue: 26,
    prerequisites: ["exponents-roots", "angles-triangles"],
    idea: "In any right triangle, the squares of the two legs add up to the square of the longest side (the hypotenuse $c$, across from the $90^\\circ$ angle).",
    calculusBridge:
      "Differentiating $a^2+b^2=c^2$ with respect to time gives the related-rate link $aa'+bb'=cc'$.",
    formula: "a^2 + b^2 = c^2",
    diagram: {
      kind: "right-triangle",
      adjacent: "6",
      opposite: "8",
      hypotenuse: "?",
    },
    workedExamples: [
      {
        title: "Find the hypotenuse",
        prompt: "A right triangle has legs $6$ and $8$. Find the hypotenuse $c$.",
        steps: [
          "$c^2 = 6^2 + 8^2 = 36 + 64 = 100$.",
          "$c = \\sqrt{100} = 10$.",
        ],
        answer: "10",
        diagram: { kind: "right-triangle", adjacent: "6", opposite: "8", hypotenuse: "?" },
      },
      {
        title: "Find a missing leg",
        prompt: "Hypotenuse $c = 13$ and one leg $a = 5$. Find the other leg $b$.",
        steps: [
          "$5^2 + b^2 = 13^2 \\implies 25 + b^2 = 169$.",
          "$b^2 = 169 - 25 = 144 \\implies b = 12$.",
        ],
        answer: "12",
        diagram: { kind: "right-triangle", adjacent: "5", opposite: "?", hypotenuse: "13" },
      },
    ],
  },
  {
    id: "stats-probability",
    title: "Mean, Median, Mode & Probability",
    shortTitle: "Stats & Prob",
    tier: 6,
    domain: "geometry-data",
    targetSeconds: 26,
    xpValue: 22,
    prerequisites: ["fractions-decimals-conv", "percent-basics"],
    idea: "Mean is the fair share (sum $\\div$ count); median is the middle value after sorting; probability is favorable outcomes divided by total equally likely outcomes.",
    calculusBridge:
      "Basic probability is a ratio of counts, and a density turns that idea into area $\\int_a^b f(x)\\,dx$.",
    formula: "\\text{mean} = \\frac{\\sum x}{n}, \\quad P(E) = \\frac{\\text{favorable}}{\\text{total}}",
    workedExamples: [
      {
        title: "Find the mean",
        prompt: "Find the mean of $4, 7, 9, 12$.",
        steps: [
          "Sum $= 4 + 7 + 9 + 12 = 32$.",
          "Divide by $4$ numbers: $32 \\div 4 = 8$.",
        ],
        answer: "8",
      },
      {
        title: "Simple probability",
        prompt: "A bag holds $3$ red and $7$ blue marbles. What is $P(\\text{red})$ as a fraction?",
        steps: [
          "Total marbles $= 3 + 7 = 10$.",
          "$P(\\text{red}) = \\frac{3}{10}$.",
        ],
        answer: "3/10",
      },
    ],
  },

  // =========================================================================
  // Algebra & geometry depth — factoring, graphing, coordinates, trig
  // =========================================================================
  {
    id: "factoring-quadratics",
    title: "Factoring Quadratics",
    shortTitle: "Factoring",
    tier: 5,
    domain: "linear-algebra",
    targetSeconds: 32,
    xpValue: 28,
    prerequisites: ["like-terms-distributive", "multi-step-equations"],
    idea: "A monic trinomial $x^2 + bx + c$ factors as $(x + p)(x + q)$ when $p$ and $q$ multiply to $c$ and add to $b$. The area model shows those two side lengths.",
    calculusBridge:
      "Critical points are the roots of a derivative, and factoring $x^{2}+bx+c=(x-r)(x-s)$ finds where the tangent slope $\\frac{dy}{dx}$ is $0$.",
    formula: "x^2 + bx + c = (x+p)(x+q),\\quad p+q = b,\\quad pq = c",
    diagram: {
      kind: "rectangle",
      w: 8,
      h: 5,
      wLabel: "x+2",
      hLabel: "x+3",
      areaLabel: "x² + 5x + 6",
    },
    workedExamples: [
      {
        title: "Both factors positive",
        prompt: "Factor $x^2 + 5x + 6$.",
        steps: [
          "Find two numbers that multiply to $6$ and add to $5$: $2$ and $3$.",
          "Write the binomials: $(x + 2)(x + 3)$.",
          "Check: $x^2 + 3x + 2x + 6 = x^2 + 5x + 6$.",
        ],
        answer: "(x+2)(x+3)",
        diagram: {
          kind: "rectangle",
          w: 8,
          h: 5,
          wLabel: "x+2",
          hLabel: "x+3",
          areaLabel: "x² + 5x + 6",
        },
      },
      {
        title: "A negative constant",
        prompt: "Factor $x^2 + x - 6$.",
        steps: [
          "Find two numbers that multiply to $-6$ and add to $1$: $3$ and $-2$.",
          "Write $(x + 3)(x - 2)$.",
          "Check: $x^2 - 2x + 3x - 6 = x^2 + x - 6$.",
        ],
        answer: "(x-2)(x+3)",
        diagram: {
          kind: "rectangle",
          w: 8,
          h: 5,
          wLabel: "x-2",
          hLabel: "x+3",
          areaLabel: "x² + x - 6",
        },
      },
    ],
  },
  {
    id: "graphing-lines",
    title: "Graphing Linear Equations",
    shortTitle: "Graphing Lines",
    tier: 5,
    domain: "linear-algebra",
    targetSeconds: 30,
    xpValue: 28,
    prerequisites: ["slope-intercept"],
    idea: "A line is drawn from its y-intercept, then one run right and one rise up, repeated. Reading the graph means recovering $m$ and $b$, or the height at a new $x$.",
    calculusBridge:
      "The tangent line at $a$ is $y=f(a)+f'(a)(x-a)$, graphed from the point $(a,f(a))$ with slope $f'(a)$.",
    formula: "y = mx + b",
    diagram: {
      kind: "coordinate",
      points: [
        { x: 0, y: 1, label: "(0, 1)" },
        { x: 2, y: 5, label: "(2, 5)" },
      ],
      segments: [{ x1: 0, y1: 1, x2: 2, y2: 5 }],
      window: { minX: -1, maxX: 3, minY: -1, maxY: 6 },
      label: "y = 2x + 1",
    },
    workedExamples: [
      {
        title: "Read the equation from two points",
        prompt: "A line passes through $(0, 1)$ and $(2, 5)$. Write $mx + b$.",
        steps: [
          "The y-intercept is the height at $x = 0$, so $b = 1$.",
          "Rise $= 5 - 1 = 4$ and run $= 2$, so $m = 2$.",
          "The expression is $2x + 1$.",
        ],
        answer: "2x + 1",
        diagram: {
          kind: "coordinate",
          points: [
            { x: 0, y: 1, label: "(0, 1)" },
            { x: 2, y: 5, label: "(2, 5)" },
          ],
          segments: [{ x1: 0, y1: 1, x2: 2, y2: 5 }],
          window: { minX: -1, maxX: 3, minY: -1, maxY: 6 },
        },
      },
      {
        title: "Read a height between the points",
        prompt: "The same line passes through $(0, 1)$ and $(2, 5)$. What is $y$ when $x = 1$?",
        steps: [
          "Slope $m = 2$, so one unit right raises the line by $2$.",
          "$y = 1 + 2 = 3$.",
        ],
        answer: "3",
        diagram: {
          kind: "coordinate",
          points: [
            { x: 0, y: 1, label: "(0, 1)" },
            { x: 2, y: 5, label: "(2, 5)" },
          ],
          segments: [{ x1: 0, y1: 1, x2: 2, y2: 5 }],
          window: { minX: -1, maxX: 3, minY: -1, maxY: 6 },
        },
      },
    ],
  },
  {
    id: "graphing-systems",
    title: "Graphing Systems of Lines",
    shortTitle: "Graphing Systems",
    tier: 5,
    domain: "linear-algebra",
    targetSeconds: 36,
    xpValue: 30,
    prerequisites: ["graphing-lines", "linear-systems"],
    idea: "Each equation is a line. The solution is the single point that lies on both, the place the drawings cross. Algebra and the picture have to agree.",
    calculusBridge:
      "Graph $y=f(x)$ and $y=f'(x)$ together: the curve turns where the derivative graph crosses $y=0$.",
    formula: "y_1 = y_2 \\implies (x, y)",
    diagram: {
      kind: "coordinate",
      points: [{ x: 2, y: 3 }],
      segments: [
        { x1: 0, y1: 1, x2: 4, y2: 5, tone: "accent" },
        { x1: 0, y1: 5, x2: 4, y2: 1, tone: "ink" },
      ],
      window: { minX: -1, maxX: 5, minY: -1, maxY: 6 },
      label: "y = x + 1 and y = -x + 5",
    },
    workedExamples: [
      {
        title: "Intersection of two lines",
        prompt: "Where do $y = x + 1$ and $y = -x + 5$ intersect?",
        steps: [
          "Set the expressions equal: $x + 1 = -x + 5$.",
          "$2x = 4$, so $x = 2$.",
          "$y = 2 + 1 = 3$. The point is $(2, 3)$.",
        ],
        answer: "(2, 3)",
        diagram: {
          kind: "coordinate",
          points: [{ x: 2, y: 3 }],
          segments: [
            { x1: 0, y1: 1, x2: 4, y2: 5, tone: "accent" },
            { x1: 0, y1: 5, x2: 4, y2: 1, tone: "ink" },
          ],
          window: { minX: -1, maxX: 5, minY: -1, maxY: 6 },
        },
      },
      {
        title: "A line through the origin",
        prompt: "Where do $y = 2x$ and $y = -x + 6$ intersect?",
        steps: [
          "Set $2x = -x + 6$.",
          "$3x = 6$, so $x = 2$.",
          "$y = 2(2) = 4$. The point is $(2, 4)$.",
        ],
        answer: "(2, 4)",
        diagram: {
          kind: "coordinate",
          points: [{ x: 2, y: 4 }],
          segments: [
            { x1: 0, y1: 0, x2: 3, y2: 6, tone: "accent" },
            { x1: 0, y1: 6, x2: 4, y2: 2, tone: "ink" },
          ],
          window: { minX: -1, maxX: 5, minY: -1, maxY: 7 },
        },
      },
    ],
  },
  {
    id: "distance-midpoint",
    title: "Distance and Midpoint",
    shortTitle: "Distance & Midpoint",
    tier: 6,
    domain: "geometry-data",
    targetSeconds: 30,
    xpValue: 28,
    prerequisites: ["pythagorean-theorem", "slope-intercept"],
    idea: "The straight-line distance between two points is the hypotenuse of the right triangle formed by the horizontal and vertical changes. The midpoint averages each coordinate.",
    calculusBridge:
      "Arc length adds the distance formula along the curve: $L=\\int_a^b\\sqrt{1+(f'(x))^2}\\,dx$.",
    formula: "d = \\sqrt{(x_2-x_1)^2 + (y_2-y_1)^2},\\quad M = \\left(\\frac{x_1+x_2}{2}, \\frac{y_1+y_2}{2}\\right)",
    diagram: {
      kind: "coordinate",
      points: [
        { x: 1, y: 1, label: "(1, 1)" },
        { x: 7, y: 9, label: "(7, 9)" },
      ],
      segments: [{ x1: 1, y1: 1, x2: 7, y2: 9 }],
      window: { minX: -1, maxX: 8, minY: -1, maxY: 10 },
    },
    workedExamples: [
      {
        title: "Distance from a Pythagorean triple",
        prompt: "Find the distance between $(1, 2)$ and $(7, 10)$.",
        steps: [
          "Horizontal change $= 6$. Vertical change $= 8$.",
          "$d = \\sqrt{6^2 + 8^2} = \\sqrt{36 + 64} = \\sqrt{100} = 10$.",
        ],
        answer: "10",
        diagram: {
          kind: "coordinate",
          points: [
            { x: 1, y: 2, label: "(1, 2)" },
            { x: 7, y: 10, label: "(7, 10)" },
          ],
          segments: [{ x1: 1, y1: 2, x2: 7, y2: 10 }],
          window: { minX: -1, maxX: 8, minY: -1, maxY: 11 },
        },
      },
      {
        title: "Midpoint by averaging",
        prompt: "Find the midpoint of $(0, 2)$ and $(8, 6)$.",
        steps: [
          "Average the x-coordinates: $(0 + 8) / 2 = 4$.",
          "Average the y-coordinates: $(2 + 6) / 2 = 4$.",
          "The midpoint is $(4, 4)$.",
        ],
        answer: "(4, 4)",
        diagram: {
          kind: "coordinate",
          points: [
            { x: 0, y: 2, label: "(0, 2)" },
            { x: 8, y: 6, label: "(8, 6)" },
          ],
          segments: [{ x1: 0, y1: 2, x2: 8, y2: 6 }],
          window: { minX: -1, maxX: 9, minY: -1, maxY: 7 },
        },
      },
    ],
  },
  {
    id: "parallel-transversals",
    title: "Parallel Lines and Transversals",
    shortTitle: "Parallel Lines",
    tier: 6,
    domain: "geometry-data",
    targetSeconds: 28,
    xpValue: 26,
    prerequisites: ["angles-triangles"],
    idea: "When a transversal cuts parallel lines, corresponding angles match, alternate interior angles match, and consecutive interior angles add to $180^\\circ$.",
    calculusBridge:
      "A transversal makes equal corresponding angles only when the lines are parallel, which means the slopes agree: $m_1=m_2$.",
    formula: "\\text{corresponding} = \\text{given},\\quad \\text{consecutive} = 180^\\circ - \\text{given}",
    diagram: {
      kind: "transversal",
      degrees: 70,
      given: "upper-sw",
      ask: "lower-ne",
    },
    workedExamples: [
      {
        title: "Alternate interior angle",
        prompt: "Parallel lines are cut by a transversal. A marked angle is $70^\\circ$. What is the alternate interior angle?",
        steps: [
          "Alternate interior angles are equal when the lines are parallel.",
          "The matching angle is $70^\\circ$.",
        ],
        answer: "70",
        diagram: { kind: "transversal", degrees: 70, given: "upper-sw", ask: "lower-ne" },
      },
      {
        title: "Consecutive interior angle",
        prompt: "The same marked angle is $70^\\circ$. What is the consecutive interior angle?",
        steps: [
          "Consecutive interior angles are supplementary.",
          "$180 - 70 = 110$.",
        ],
        answer: "110",
        diagram: { kind: "transversal", degrees: 70, given: "upper-sw", ask: "lower-nw" },
      },
    ],
  },
  {
    id: "similar-triangles",
    title: "Similar Triangles",
    shortTitle: "Similar Triangles",
    tier: 6,
    domain: "geometry-data",
    targetSeconds: 30,
    xpValue: 28,
    prerequisites: ["proportions", "angles-triangles"],
    idea: "Similar triangles have the same angles and proportional sides. One scale factor, found from a known pair of matching sides, stretches every other side.",
    calculusBridge:
      "Similar triangles share a scale factor $k$, so their related rates scale the same way: $\\frac{dy}{dt}=k\\frac{dx}{dt}$.",
    formula: "\\frac{a_1}{a_2} = \\frac{b_1}{b_2}",
    diagram: {
      kind: "similar",
      leftBase: "3",
      leftHeight: "4",
      rightBase: "6",
      rightHeight: "?",
    },
    workedExamples: [
      {
        title: "Scale factor from the bases",
        prompt: "Two similar triangles have bases $3$ and $6$. The smaller height is $4$. Find the larger height.",
        steps: [
          "Scale factor $= 6 \\div 3 = 2$.",
          "Larger height $= 4 \\times 2 = 8$.",
        ],
        answer: "8",
        diagram: {
          kind: "similar",
          leftBase: "3",
          leftHeight: "4",
          rightBase: "6",
          rightHeight: "?",
        },
      },
      {
        title: "A scale factor of 3",
        prompt: "Similar triangles have bases $4$ and $12$. The smaller height is $5$. Find the larger height.",
        steps: [
          "Scale factor $= 12 \\div 4 = 3$.",
          "Larger height $= 5 \\times 3 = 15$.",
        ],
        answer: "15",
        diagram: {
          kind: "similar",
          leftBase: "4",
          leftHeight: "5",
          rightBase: "12",
          rightHeight: "?",
        },
      },
    ],
  },
  {
    id: "surface-area-volume",
    title: "Surface Area and Volume",
    shortTitle: "Surface & Volume",
    tier: 6,
    domain: "geometry-data",
    targetSeconds: 32,
    xpValue: 28,
    prerequisites: ["perimeter-area", "circles"],
    idea: "Volume fills the inside of a solid. Surface area covers the outside. For a rectangular prism, volume multiplies the three edges, and surface area doubles each of the three face areas.",
    calculusBridge:
      "The sphere $V=\\frac{4}{3}\\pi r^3$ has derivative $4\\pi r^2$, which is exactly its surface area.",
    formula: "V = lwh,\\quad SA = 2(lw + lh + wh),\\quad V_{\\text{cyl}} = \\pi r^2 h",
    diagram: { kind: "prism", length: "4", width: "3", height: "2" },
    workedExamples: [
      {
        title: "Prism volume",
        prompt: "A rectangular prism is $4$ by $3$ by $2$. What is its volume?",
        steps: [
          "Volume $= \\text{length} \\times \\text{width} \\times \\text{height}$.",
          "$V = 4 \\times 3 \\times 2 = 24$.",
        ],
        answer: "24",
        diagram: { kind: "prism", length: "4", width: "3", height: "2" },
      },
      {
        title: "Cylinder volume",
        prompt: "A cylinder has radius $3$ and height $2$. Find the volume using $\\pi \\approx 3.14$.",
        steps: [
          "Square the radius: $3^2 = 9$.",
          "$V = 3.14 \\times 9 \\times 2 = 56.52$.",
        ],
        answer: "56.52",
        diagram: { kind: "cylinder", radius: "3", height: "2" },
      },
    ],
  },
  {
    id: "right-triangle-trig",
    title: "Right-Triangle Trigonometry",
    shortTitle: "Right-Triangle Trig",
    tier: 6,
    domain: "geometry-data",
    targetSeconds: 32,
    xpValue: 30,
    prerequisites: ["pythagorean-theorem", "ratios-rates"],
    idea: "For an acute angle in a right triangle, sine is opposite over hypotenuse, cosine is adjacent over hypotenuse, and tangent is opposite over adjacent. In a $30^\\circ$-$60^\\circ$-$90^\\circ$ triangle the hypotenuse is twice the short leg.",
    calculusBridge:
      "Sine is opposite over hypotenuse, and in radians that ratio has derivative $\\frac{d}{d\\theta}\\sin\\theta=\\cos\\theta$.",
    formula: "\\sin A = \\frac{\\text{opp}}{\\text{hyp}},\\ \\cos A = \\frac{\\text{adj}}{\\text{hyp}},\\ \\tan A = \\frac{\\text{opp}}{\\text{adj}}",
    diagram: {
      kind: "right-triangle",
      adjacent: "4",
      opposite: "3",
      hypotenuse: "5",
      angle: "A",
    },
    workedExamples: [
      {
        title: "Sine from a 3-4-5 triangle",
        prompt: "Angle $A$ has opposite side $3$, adjacent side $4$, and hypotenuse $5$. What is $\\sin A$ as a simplified fraction?",
        steps: [
          "Sine is opposite over hypotenuse.",
          "$\\sin A = \\frac{3}{5}$.",
        ],
        answer: "3/5",
        diagram: {
          kind: "right-triangle",
          adjacent: "4",
          opposite: "3",
          hypotenuse: "5",
          angle: "A",
        },
      },
      {
        title: "Hypotenuse in a 30-60-90 triangle",
        prompt: "In a $30^\\circ$-$60^\\circ$-$90^\\circ$ triangle, the side opposite $30^\\circ$ is $7$. How long is the hypotenuse?",
        steps: [
          "The hypotenuse is twice the side opposite $30^\\circ$.",
          "$2 \\times 7 = 14$.",
        ],
        answer: "14",
        diagram: {
          kind: "right-triangle",
          adjacent: "?",
          opposite: "7",
          hypotenuse: "?",
          angle: "30°",
        },
      },
    ],
  },

  // =========================================================================
  // TIER 7 — Algebra II
  // =========================================================================
  {
    id: "polynomial-operations",
    title: "Polynomial Operations & Factoring",
    shortTitle: "Polynomials",
    tier: 7,
    domain: "algebra-2",
    targetSeconds: 34,
    xpValue: 30,
    prerequisites: ["factoring-quadratics", "integer-exponents"],
    idea: "Polynomials add by combining like powers, and they multiply by distributing every term. Factoring reverses a multiplication: a common factor or a difference of squares pulls the expression back into pieces.",
    calculusBridge:
      "Combine like powers first, then differentiate term by term: $\\frac{d}{dx}(x^3+2x)=3x^2+2$.",
    formula: "a(b+c)=ab+ac,\\quad x^2-n^2=(x-n)(x+n)",
    workedExamples: [
      {
        title: "Add like powers",
        prompt: "Add $(2x^2 + 3x + 1) + (x^2 - x + 4)$.",
        steps: [
          "Combine $x^2$ terms: $2 + 1 = 3$.",
          "Combine $x$ terms: $3 + (-1) = 2$. Constants: $1 + 4 = 5$.",
          "The sum is $3x^2 + 2x + 5$.",
        ],
        answer: "3x^2 + 2x + 5",
      },
      {
        title: "Difference of squares",
        prompt: "Factor $x^2 - 16$.",
        steps: [
          "$16 = 4^2$, so this is a difference of squares.",
          "$x^2 - 4^2 = (x - 4)(x + 4)$.",
        ],
        answer: "(x-4)(x+4)",
      },
    ],
  },
  {
    id: "quadratic-formula",
    title: "Quadratic Formula & Discriminant",
    shortTitle: "Quadratic Formula",
    tier: 7,
    domain: "algebra-2",
    targetSeconds: 36,
    xpValue: 32,
    prerequisites: ["factoring-quadratics", "exponents-roots"],
    idea: "Every quadratic $ax^2 + bx + c = 0$ with $a \\neq 0$ can be solved with the quadratic formula. The discriminant $b^2 - 4ac$ counts the real solutions: positive for two, zero for one repeated root, and negative for none.",
    calculusBridge:
      "Roots come from the quadratic formula, and the turning point between them is the critical point $x=-\\frac{b}{2a}$ where $f'(x)=0$.",
    formula: "x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}",
    diagram: {
      kind: "parabola",
      a: 1,
      b: -5,
      c: 6,
      roots: [2, 3],
      vertexX: 2.5,
      vertexY: -0.25,
      showLabels: true,
    },
    workedExamples: [
      {
        title: "Read the discriminant",
        prompt: "Find the discriminant of $x^2 - 5x + 6 = 0$.",
        steps: [
          "Here $a = 1$, $b = -5$, and $c = 6$.",
          "$b^2 - 4ac = 25 - 24 = 1$.",
          "A positive discriminant means two distinct real solutions.",
        ],
        answer: "1",
        diagram: {
          kind: "parabola",
          a: 1,
          b: -5,
          c: 6,
          roots: [2, 3],
          vertexX: 2.5,
          vertexY: -0.25,
          showLabels: true,
        },
      },
      {
        title: "A repeated root",
        prompt: "Solve $x^2 - 6x + 9 = 0$.",
        steps: [
          "The discriminant is $36 - 36 = 0$, so there is one repeated root.",
          "$x = \\frac{6}{2} = 3$.",
        ],
        answer: "3",
        diagram: {
          kind: "parabola",
          a: 1,
          b: -6,
          c: 9,
          roots: [3],
          vertexX: 3,
          vertexY: 0,
          showLabels: true,
        },
      },
    ],
  },
  {
    id: "rational-radical-expressions",
    title: "Rational & Radical Expressions",
    shortTitle: "Radicals & Rationals",
    tier: 7,
    domain: "algebra-2",
    targetSeconds: 34,
    xpValue: 30,
    prerequisites: ["polynomial-operations", "exponents-roots"],
    idea: "A square root is simplest when no perfect-square factor remains inside. A rational expression is simplest when shared factors are canceled, and the canceled factor still restricts the domain.",
    calculusBridge:
      "Derivative limits cancel a factor in $\\frac{x^{2}-a^{2}}{x-a}$, and roots enter the power rule as $\\sqrt{x}=x^{1/2}$.",
    formula: "\\sqrt{a^2 b}=a\\sqrt{b}\\ (a\\ge 0),\\quad \\frac{x^2-n^2}{x-n}=x+n\\ (x\\neq n)",
    workedExamples: [
      {
        title: "Pull out a perfect square",
        prompt: "Simplify $\\sqrt{50}$.",
        steps: [
          "$50 = 25 \\cdot 2$, and $25$ is a perfect square.",
          "$\\sqrt{50} = \\sqrt{25} \\cdot \\sqrt{2} = 5\\sqrt{2}$.",
        ],
        answer: "5sqrt(2)",
      },
      {
        title: "Cancel a common factor",
        prompt: "Simplify $\\dfrac{x^2 - 9}{x - 3}$ for $x \\neq 3$.",
        steps: [
          "Factor the numerator: $x^2 - 9 = (x - 3)(x + 3)$.",
          "Cancel the shared factor $x - 3$. The simplified form is $x + 3$.",
        ],
        answer: "x + 3",
      },
    ],
  },
  {
    id: "exponentials-logarithms",
    title: "Exponential & Logarithmic Functions",
    shortTitle: "Exponentials & Logs",
    tier: 7,
    domain: "algebra-2",
    targetSeconds: 30,
    xpValue: 30,
    prerequisites: ["integer-exponents", "graphing-lines"],
    idea: "An exponential $b^x$ multiplies by the base $b$ each time the exponent grows by $1$. A logarithm asks the inverse question: $\\log_b y$ is the exponent that turns $b$ into $y$.",
    calculusBridge:
      "The natural exponential is its own derivative, $\\frac{d}{dx}e^{x}=e^{x}$, and $\\ln x$ undoes it via $\\frac{d}{dx}\\ln x=\\frac{1}{x}$.",
    formula: "\\log_b(b^x)=x,\\quad b^{\\log_b y}=y",
    workedExamples: [
      {
        title: "Evaluate a power of 2",
        prompt: "Evaluate $3 \\cdot 2^4$.",
        steps: [
          "$2^4 = 16$.",
          "$3 \\cdot 16 = 48$.",
        ],
        answer: "48",
      },
      {
        title: "Read a logarithm",
        prompt: "Evaluate $\\log_2 32$.",
        steps: [
          "Ask which power of $2$ equals $32$.",
          "$2^5 = 32$, so $\\log_2 32 = 5$.",
        ],
        answer: "5",
      },
    ],
  },
  {
    id: "complex-numbers",
    title: "Complex Numbers",
    shortTitle: "Complex Numbers",
    tier: 7,
    domain: "algebra-2",
    targetSeconds: 32,
    xpValue: 30,
    prerequisites: ["quadratic-formula"],
    idea: "A complex number $a + bi$ pairs a real part with an imaginary part, where $i^2 = -1$. Add by combining like parts. Multiply by distributing, then replace every $i^2$ with $-1$.",
    calculusBridge:
      "Because $i^2=-1$, the exponential $e^{ix}=\\cos x+i\\sin x$ has derivative $ie^{ix}$.",
    formula: "i^2=-1,\\quad (a+bi)(c+di)=(ac-bd)+(ad+bc)i",
    workedExamples: [
      {
        title: "Multiply and replace i squared",
        prompt: "Write $(2 + 3i)(1 + 4i)$ in the form $a + bi$.",
        steps: [
          "Distribute: $2 + 8i + 3i + 12i^2$.",
          "Replace $i^2$ with $-1$: $12i^2 = -12$.",
          "Real part $2 - 12 = -10$. Imaginary part $8 + 3 = 11$. So $-10 + 11i$.",
        ],
        answer: "-10 + 11i",
      },
      {
        title: "Add like parts",
        prompt: "Add $(4 + 2i) + (-1 + 5i)$.",
        steps: [
          "Real parts: $4 + (-1) = 3$.",
          "Imaginary parts: $2 + 5 = 7$.",
          "The sum is $3 + 7i$.",
        ],
        answer: "3 + 7i",
      },
    ],
  },
  {
    id: "sequences-series",
    title: "Sequences & Series",
    shortTitle: "Sequences & Series",
    tier: 7,
    domain: "algebra-2",
    targetSeconds: 30,
    xpValue: 28,
    prerequisites: ["exponentials-logarithms", "algebra-expressions"],
    idea: "An arithmetic sequence adds the same difference each step. A geometric sequence multiplies by the same ratio. A series is the sum of the terms, and the arithmetic-sum formula averages the first and last terms.",
    calculusBridge:
      "A Riemann sum is a series of rectangle areas, and the integral is the limit of those sums as the widths tend to $0$.",
    formula: "a_n=a+(n-1)d,\\quad S_n=\\frac{n}{2}\\bigl(2a+(n-1)d\\bigr)",
    workedExamples: [
      {
        title: "An arithmetic term",
        prompt: "An arithmetic sequence starts at $4$ and adds $3$ each step. What is the $6$th term?",
        steps: [
          "The $n$th term is $a + (n - 1)d$.",
          "$4 + 5 \\cdot 3 = 4 + 15 = 19$.",
        ],
        answer: "19",
      },
      {
        title: "Sum the first terms",
        prompt: "Find the sum of the first $5$ terms of the arithmetic sequence $2, 5, 8, \\ldots$",
        steps: [
          "First term $2$, difference $3$, and $n = 5$.",
          "$S_5 = \\dfrac{5}{2}(2 \\cdot 2 + 4 \\cdot 3) = \\dfrac{5}{2} \\cdot 16 = 40$.",
        ],
        answer: "40",
      },
    ],
  },

  // =========================================================================
  // TIER 8 — Trigonometry & Precalculus
  // =========================================================================
  {
    id: "unit-circle-radians",
    title: "Unit Circle & Radian Measure",
    shortTitle: "Unit Circle",
    tier: 8,
    domain: "trig-precalc",
    targetSeconds: 32,
    xpValue: 32,
    prerequisites: ["right-triangle-trig", "circles"],
    idea: "A radian is the radius laid along the circle, so a half turn is $\\pi$. On the unit circle, cosine is the horizontal coordinate and sine is the vertical coordinate of that angle.",
    calculusBridge:
      "Sine and cosine are differentiated in radians, where the unit circle gives $\\frac{d}{dx}\\sin x=\\cos x$.",
    formula: "180^{\\circ}=\\pi,\\quad \\sin^2\\theta+\\cos^2\\theta=1",
    diagram: {
      kind: "unit-circle",
      degrees: 30,
      sineLabel: "1/2",
      cosineLabel: "√3/2",
      showLabels: true,
    },
    workedExamples: [
      {
        title: "Degrees to radians",
        prompt: "Convert $90^\\circ$ to radians in terms of $\\pi$.",
        steps: [
          "Multiply by $\\pi / 180$.",
          "$90 \\cdot \\pi / 180 = \\pi / 2$.",
        ],
        answer: "pi/2",
        diagram: {
          kind: "unit-circle",
          degrees: 90,
          sineLabel: "1",
          cosineLabel: "0",
          showLabels: true,
        },
      },
      {
        title: "Sine on the unit circle",
        prompt: "What is $\\sin(\\pi / 6)$?",
        steps: [
          "$\\pi / 6$ is $30^\\circ$.",
          "The vertical coordinate of $30^\\circ$ on the unit circle is $1/2$.",
        ],
        answer: "1/2",
        diagram: {
          kind: "unit-circle",
          degrees: 30,
          sineLabel: "1/2",
          cosineLabel: "√3/2",
          showLabels: true,
        },
      },
    ],
  },
  {
    id: "trig-identities-equations",
    title: "Trig Identities & Equations",
    shortTitle: "Trig Identities",
    tier: 8,
    domain: "trig-precalc",
    targetSeconds: 34,
    xpValue: 32,
    prerequisites: ["unit-circle-radians", "two-step-equations"],
    idea: "The Pythagorean identity $\\sin^2\\theta + \\cos^2\\theta = 1$ ties the two coordinates together. Tangent is their ratio, and the double-angle formula builds $\\sin 2\\theta$ from a single angle.",
    calculusBridge:
      "Differentiating the square gives the double angle: $\\frac{d}{d\\theta}\\sin^2\\theta=\\sin 2\\theta$.",
    formula: "\\tan\\theta=\\frac{\\sin\\theta}{\\cos\\theta},\\quad \\sin 2\\theta=2\\sin\\theta\\cos\\theta",
    diagram: {
      kind: "unit-circle",
      degrees: 37,
      sineLabel: "3/5",
      cosineLabel: "4/5",
      showLabels: true,
    },
    workedExamples: [
      {
        title: "Tangent from a 3-4-5 triangle",
        prompt: "If $\\sin\\theta = 3/5$ and $\\cos\\theta = 4/5$, what is $\\tan\\theta$ as a simplified fraction?",
        steps: [
          "Tangent is sine divided by cosine.",
          "$\\tan\\theta = \\dfrac{3/5}{4/5} = \\dfrac{3}{4}$.",
        ],
        answer: "3/4",
        diagram: {
          kind: "unit-circle",
          degrees: 37,
          sineLabel: "3/5",
          cosineLabel: "4/5",
          showLabels: true,
        },
      },
      {
        title: "A double angle",
        prompt: "Using $\\sin\\theta = 3/5$ and $\\cos\\theta = 4/5$, find $\\sin 2\\theta$ as a simplified fraction.",
        steps: [
          "$\\sin 2\\theta = 2 \\sin\\theta \\cos\\theta$.",
          "$2 \\cdot \\dfrac{3}{5} \\cdot \\dfrac{4}{5} = \\dfrac{24}{25}$.",
        ],
        answer: "24/25",
        diagram: {
          kind: "unit-circle",
          degrees: 37,
          sineLabel: "3/5",
          cosineLabel: "4/5",
          showLabels: true,
        },
      },
    ],
  },
  {
    id: "function-composition-inverses",
    title: "Function Composition & Inverses",
    shortTitle: "Composition & Inverses",
    tier: 8,
    domain: "trig-precalc",
    targetSeconds: 32,
    xpValue: 30,
    prerequisites: ["graphing-lines", "exponentials-logarithms"],
    idea: "Composition feeds the output of one function into another: $(f \\circ g)(x) = f(g(x))$. An inverse undoes a function, so applying $f$ and then $f^{-1}$ returns the original input.",
    calculusBridge:
      "The chain rule differentiates a composition, $(f\\circ g)'(x)=f'(g(x))g'(x)$, and the inverse rule is $(f^{-1})'(x)=\\frac{1}{f'(f^{-1}(x))}$.",
    formula: "(f\\circ g)(x)=f(g(x)),\\quad f(f^{-1}(x))=x",
    workedExamples: [
      {
        title: "Compose two linear rules",
        prompt: "Let $f(x) = 2x + 3$ and $g(x) = x + 4$. Write $f(g(x))$ as an expression in $x$.",
        steps: [
          "Substitute $g(x)$ into $f$: $f(x + 4) = 2(x + 4) + 3$.",
          "$2x + 8 + 3 = 2x + 11$.",
        ],
        answer: "2x + 11",
      },
      {
        title: "Undo a linear function",
        prompt: "If $f(x) = 2x + 3$, what is $f^{-1}(11)$?",
        steps: [
          "Solve $2x + 3 = 11$.",
          "$2x = 8$, so $x = 4$.",
        ],
        answer: "4",
      },
    ],
  },
  {
    id: "vectors-polar-intro",
    title: "2D Vectors & Dot Product",
    shortTitle: "Vectors",
    tier: 8,
    domain: "trig-precalc",
    targetSeconds: 30,
    xpValue: 30,
    prerequisites: ["distance-midpoint", "right-triangle-trig"],
    idea: "A $2$D vector $\\langle u, v \\rangle$ is a displacement. Vectors add component by component. Their dot product $u_1 u_2 + v_1 v_2$ is a single number, and the length of a vector is the Pythagorean distance $\\sqrt{u^2 + v^2}$.",
    calculusBridge:
      "Velocity is the derivative of a position vector: $\\vec{r}(t)=\\langle x(t),y(t)\\rangle$ gives $\\vec{r}'(t)=\\langle x'(t),y'(t)\\rangle$.",
    formula: "\\langle u_1,v_1\\rangle\\cdot\\langle u_2,v_2\\rangle=u_1u_2+v_1v_2",
    diagram: {
      kind: "vector",
      u: 3,
      v: 4,
      u2: 2,
      v2: -1,
      label: "⟨3, 4⟩",
      label2: "⟨2, −1⟩",
    },
    workedExamples: [
      {
        title: "Dot product",
        prompt: "Find the dot product of $\\langle 3, 4 \\rangle$ and $\\langle 2, -1 \\rangle$.",
        steps: [
          "Multiply matching components: $3 \\cdot 2 = 6$ and $4 \\cdot (-1) = -4$.",
          "Add those products: $6 + (-4) = 2$.",
        ],
        answer: "2",
        diagram: {
          kind: "vector",
          u: 3,
          v: 4,
          u2: 2,
          v2: -1,
          label: "⟨3, 4⟩",
          label2: "⟨2, −1⟩",
        },
      },
      {
        title: "Length of a vector",
        prompt: "Find the length of $\\langle 3, 4 \\rangle$.",
        steps: [
          "Length $= \\sqrt{3^2 + 4^2} = \\sqrt{9 + 16}$.",
          "$\\sqrt{25} = 5$.",
        ],
        answer: "5",
        diagram: {
          kind: "vector",
          u: 3,
          v: 4,
          label: "length 5",
        },
      },
    ],
  },
  {
    id: "domain-range-asymptotes",
    title: "Domain, Range & Asymptotes",
    shortTitle: "Asymptotes",
    tier: 8,
    domain: "trig-precalc",
    targetSeconds: 32,
    xpValue: 32,
    prerequisites: ["rational-radical-expressions", "function-composition-inverses"],
    idea: "A rational function breaks where its denominator hits zero, producing a vertical asymptote unless that factor cancels into a hole. As $x$ grows large, the ratio of leading terms sets the horizontal asymptote, and a square root requires a nonnegative input.",
    calculusBridge:
      "Limits at infinity formalize horizontal asymptotes via $\\lim_{x\\to\\infty}\\frac{ax+b}{cx+d}=\\frac{a}{c}$, while vertical asymptotes mark infinite one-sided limits.",
    formula: "f(x)=\\frac{ax+b}{cx+d}\\implies \\text{VA: } x=-\\frac{d}{c},\\; \\text{HA: } y=\\frac{a}{c}",
    workedExamples: [
      {
        title: "Find a vertical asymptote",
        prompt: "Find the vertical asymptote of $f(x) = \\dfrac{3}{x - 4}$. Enter the $x$-value where $f$ is undefined.",
        steps: [
          "Set the denominator equal to zero: $x - 4 = 0$.",
          "$x = 4$.",
        ],
        answer: "4",
      },
      {
        title: "Find a horizontal asymptote",
        prompt: "Find the horizontal asymptote of $f(x) = \\dfrac{6x + 5}{2x - 1}$. Enter the $y$-value.",
        steps: [
          "The degrees match, so divide the leading coefficients: $\\dfrac{6}{2}$.",
          "$\\dfrac{6}{2} = 3$, so the horizontal asymptote is $y = 3$.",
        ],
        answer: "3",
      },
    ],
  },

  // =========================================================================
  // TIER 9 — Calculus
  // =========================================================================
  {
    id: "limits-continuity",
    title: "Limits & Continuity",
    shortTitle: "Limits",
    tier: 9,
    domain: "calculus",
    targetSeconds: 34,
    xpValue: 34,
    prerequisites: ["rational-radical-expressions", "function-composition-inverses", "domain-range-asymptotes"],
    idea: "A limit is the height a function approaches as $x$ approaches a point, even when the function itself is undefined there. If a shared factor cancels, the limit equals the simplified value. A function is continuous at that point when the limit equals the function value.",
    formula: "\\lim_{x\\to a}\\frac{x^2-a^2}{x-a}=2a",
    workedExamples: [
      {
        title: "Cancel, then evaluate",
        prompt: "Evaluate $\\lim_{x \\to 3} \\dfrac{x^2 - 9}{x - 3}$.",
        steps: [
          "Factor: $x^2 - 9 = (x - 3)(x + 3)$.",
          "For $x \\neq 3$ the expression equals $x + 3$.",
          "The limit is $3 + 3 = 6$.",
        ],
        answer: "6",
      },
      {
        title: "A polynomial limit",
        prompt: "Evaluate $\\lim_{x \\to 2} (x^2 + 3x)$.",
        steps: [
          "Polynomials are continuous, so substitute $x = 2$.",
          "$2^2 + 3 \\cdot 2 = 4 + 6 = 10$.",
        ],
        answer: "10",
      },
    ],
  },
  {
    id: "derivatives-power-chain",
    title: "Power & Chain Rule Derivatives",
    shortTitle: "Derivatives",
    tier: 9,
    domain: "calculus",
    targetSeconds: 34,
    xpValue: 34,
    prerequisites: ["limits-continuity", "polynomial-operations"],
    idea: "The derivative measures instantaneous rate of change. The power rule sends $x^n$ to $nx^{n-1}$. The chain rule multiplies by the derivative of the inside function when one function sits inside another.",
    formula: "\\frac{d}{dx}x^n=nx^{n-1},\\quad \\frac{d}{dx}f(g(x))=f'(g(x))\\,g'(x)",
    workedExamples: [
      {
        title: "Power rule",
        prompt: "Find the derivative of $2x^3$.",
        steps: [
          "Bring down the exponent and reduce the power by $1$.",
          "$\\dfrac{d}{dx}(2x^3) = 6x^2$.",
        ],
        answer: "6x^2",
      },
      {
        title: "Chain rule at a point",
        prompt: "If $f(x) = (x^2 + 1)^2$, what is $f'(1)$?",
        steps: [
          "Outer derivative times inner derivative: $2(x^2 + 1) \\cdot 2x = 4x(x^2 + 1)$.",
          "At $x = 1$: $4 \\cdot 1 \\cdot 2 = 8$.",
        ],
        answer: "8",
      },
    ],
  },
  {
    id: "product-quotient-rules",
    title: "Product & Quotient Rules",
    shortTitle: "Product & Quotient",
    tier: 9,
    domain: "calculus",
    targetSeconds: 36,
    xpValue: 34,
    prerequisites: ["derivatives-power-chain"],
    idea: "The derivative of a product is not the product of the derivatives: $(uv)' = u'v + uv'$. For a quotient, subtract in the exact order $vu' - uv'$ and divide by the square of the denominator.",
    formula: "(uv)' = u'v + uv',\\quad \\left(\\frac{u}{v}\\right)' = \\frac{vu' - uv'}{v^2}",
    workedExamples: [
      {
        title: "Product rule at a point",
        prompt: "If $f(x) = (x + 2)(x^2 + 1)$, find $f'(1)$.",
        steps: [
          "Let $u(x) = x + 2$ and $v(x) = x^2 + 1$, so $u'(x) = 1$ and $v'(x) = 2x$.",
          "$f'(1) = 1 \\cdot 2 + 3 \\cdot 2 = 8$.",
        ],
        answer: "8",
      },
      {
        title: "Quotient rule from values",
        prompt: "Suppose $u(2) = 6$, $u'(2) = 5$, $v(2) = 3$, and $v'(2) = 1$. For $q(x) = \\dfrac{u(x)}{v(x)}$, find $q'(2)$.",
        steps: [
          "$q'(2) = \\dfrac{3 \\cdot 5 - 6 \\cdot 1}{3^2}$.",
          "$= \\dfrac{9}{9} = 1$.",
        ],
        answer: "1",
      },
    ],
  },
  {
    id: "implicit-logarithmic-diff",
    title: "Implicit & Logarithmic Differentiation",
    shortTitle: "Implicit & Log Diff",
    tier: 9,
    domain: "calculus",
    targetSeconds: 38,
    xpValue: 36,
    prerequisites: ["product-quotient-rules", "exponentials-logarithms"],
    idea: "When $y$ is defined implicitly by an equation, differentiate both sides with respect to $x$ and multiply every $y$-derivative by $\\frac{dy}{dx}$. For heavy products or powers, take $\\ln$ first so products become sums, differentiate to get $f'/f$, and multiply by $f$.",
    formula: "\\frac{d}{dx}(y^n) = ny^{n-1}\\frac{dy}{dx},\\quad f'(x) = f(x)\\,\\frac{d}{dx}\\ln|f(x)|",
    workedExamples: [
      {
        title: "Implicit slope on a circle",
        prompt: "The circle $x^2 + y^2 = 20$ passes through $(4, 2)$. Find $\\dfrac{dy}{dx}$ at $(4, 2)$.",
        steps: [
          "$2x + 2y\\dfrac{dy}{dx} = 0 \\implies \\dfrac{dy}{dx} = -\\dfrac{x}{y}$.",
          "At $(4, 2)$: $-\\dfrac{4}{2} = -2$.",
        ],
        answer: "-2",
      },
      {
        title: "Logarithmic differentiation at a point",
        prompt: "Use logarithmic differentiation on $f(x) = x^3(x + 1)^2$ to find $f'(1)$.",
        steps: [
          "$\\dfrac{f'(x)}{f(x)} = \\dfrac{3}{x} + \\dfrac{2}{x + 1}$, so at $x = 1$ we get $3 + 1 = 4$.",
          "$f(1) = 1^3 \\cdot 2^2 = 4$, giving $f'(1) = 4 \\cdot 4 = 16$.",
        ],
        answer: "16",
      },
    ],
  },
  {
    id: "lhopital-indeterminate-limits",
    title: "L'Hôpital's Rule & Indeterminate Forms",
    shortTitle: "L'Hôpital's Rule",
    tier: 9,
    domain: "calculus",
    targetSeconds: 36,
    xpValue: 36,
    prerequisites: ["limits-continuity", "derivatives-power-chain"],
    idea: "When a quotient approaches $0/0$ or $\\infty/\\infty$, L'Hôpital's rule lets you replace the limit with the limit of $f'(x)/g'(x)$. Always test direct substitution first — if the form is not indeterminate, L'Hôpital's rule gives the wrong answer.",
    formula: "\\lim_{x\\to a}\\frac{f(x)}{g(x)} = \\lim_{x\\to a}\\frac{f'(x)}{g'(x)} \\quad \\left(\\frac{0}{0}\\text{ or }\\frac{\\infty}{\\infty}\\right)",
    workedExamples: [
      {
        title: "Indeterminate 0/0 limit",
        prompt: "Evaluate $\\lim_{x \\to 0} \\dfrac{e^{6x} - 1}{2x}$.",
        steps: [
          "Check $x = 0$: $\\dfrac{e^0 - 1}{0} = \\dfrac{0}{0}$, so L'Hôpital's rule applies.",
          "Differentiate top and bottom: $\\lim_{x \\to 0} \\dfrac{6e^{6x}}{2} = \\dfrac{6}{2} = 3$.",
        ],
        answer: "3",
      },
      {
        title: "Check before differentiating",
        prompt: "Evaluate $\\lim_{x \\to 0} \\dfrac{5x + 12}{x + 3}$.",
        steps: [
          "Test direct substitution first: numerator $= 12$, denominator $= 3 \\neq 0$.",
          "Not indeterminate, so do not differentiate: $\\dfrac{12}{3} = 4$.",
        ],
        answer: "4",
      },
    ],
  },
  {
    id: "derivative-applications",
    title: "Derivative Applications & Extrema",
    shortTitle: "Extrema",
    tier: 9,
    domain: "calculus",
    targetSeconds: 36,
    xpValue: 34,
    prerequisites: ["derivatives-power-chain", "product-quotient-rules", "quadratic-formula"],
    idea: "A smooth function can change from rising to falling only where its derivative is zero or undefined. For $f(x) = ax^2 + bx + c$, that critical point is the vertex $x = -b/(2a)$. The sign of $a$ tells whether the vertex is a minimum or a maximum.",
    formula: "f'(x)=0,\\quad x=-\\frac{b}{2a}",
    diagram: {
      kind: "parabola",
      a: 1,
      b: -6,
      c: 5,
      roots: [1, 5],
      vertexX: 3,
      vertexY: -4,
      showLabels: true,
    },
    workedExamples: [
      {
        title: "Locate the vertex",
        prompt: "Find the $x$-coordinate of the minimum of $f(x) = x^2 - 6x + 5$.",
        steps: [
          "$f'(x) = 2x - 6$.",
          "Set the derivative equal to $0$: $2x - 6 = 0$, so $x = 3$.",
        ],
        answer: "3",
        diagram: {
          kind: "parabola",
          a: 1,
          b: -6,
          c: 5,
          roots: [1, 5],
          vertexX: 3,
          vertexY: -4,
          showLabels: true,
        },
      },
      {
        title: "A maximum value",
        prompt: "Find the maximum value of $f(x) = -x^2 + 6x$.",
        steps: [
          "$f'(x) = -2x + 6 = 0$ gives $x = 3$.",
          "$f(3) = -9 + 18 = 9$.",
        ],
        answer: "9",
        diagram: {
          kind: "parabola",
          a: -1,
          b: 6,
          c: 0,
          roots: [0, 6],
          vertexX: 3,
          vertexY: 9,
          showLabels: true,
        },
      },
    ],
  },
  {
    id: "definite-integrals",
    title: "Definite Integrals & Area",
    shortTitle: "Definite Integrals",
    tier: 9,
    domain: "calculus",
    targetSeconds: 36,
    xpValue: 34,
    prerequisites: ["derivatives-power-chain", "sequences-series"],
    idea: "A definite integral totals signed area under a curve from $a$ to $b$. The power rule runs backwards: an antiderivative of $x^n$ is $x^{n+1}/(n+1)$. The Fundamental Theorem subtracts the lower evaluation from the upper one.",
    formula: "\\int_a^b x^n\\,dx=\\frac{b^{n+1}-a^{n+1}}{n+1}\\ (n\\neq -1)",
    diagram: { kind: "integral-area", from: 0, to: 4, power: 1, coeff: 2 },
    workedExamples: [
      {
        title: "Area under a line",
        prompt: "Evaluate $\\int_0^4 2x\\,dx$.",
        steps: [
          "An antiderivative of $2x$ is $x^2$.",
          "$4^2 - 0^2 = 16$.",
        ],
        answer: "16",
        diagram: { kind: "integral-area", from: 0, to: 4, power: 1, coeff: 2 },
      },
      {
        title: "Area under a parabola",
        prompt: "Evaluate $\\int_0^3 x^2\\,dx$.",
        steps: [
          "An antiderivative of $x^2$ is $x^3 / 3$.",
          "$\\dfrac{3^3}{3} - 0 = \\dfrac{27}{3} = 9$.",
        ],
        answer: "9",
        diagram: { kind: "integral-area", from: 0, to: 3, power: 2, coeff: 1 },
      },
    ],
  },
  {
    id: "u-substitution-integrals",
    title: "Integration by u-Substitution",
    shortTitle: "u-Substitution",
    tier: 9,
    domain: "calculus",
    targetSeconds: 38,
    xpValue: 38,
    prerequisites: ["definite-integrals"],
    idea: "$u$-substitution reverses the chain rule. Choose an inner expression $u = g(x)$, replace $g'(x)\\,dx$ with $du$ (watching any constant scaling factor), and transform both definite bounds into $u$-values before subtracting.",
    formula: "\\int_a^b f(g(x))\\,g'(x)\\,dx = \\int_{g(a)}^{g(b)} f(u)\\,du",
    workedExamples: [
      {
        title: "Transform definite bounds",
        prompt: "Evaluate $\\int_{0}^{2} 3(x + 1)^2\\,dx$.",
        steps: [
          "Let $u = x + 1$, so $du = dx$. Bounds change from $x = 0, 2$ to $u = 1, 3$.",
          "$\\int_{1}^{3} 3u^2\\,du = 3^3 - 1^3 = 27 - 1 = 26$.",
        ],
        answer: "26",
      },
      {
        title: "Account for the du scaling factor",
        prompt: "Evaluate $\\int_{0}^{1} 6(2x + 1)^2\\,dx$.",
        steps: [
          "Let $u = 2x + 1$, so $du = 2\\,dx$ and $dx = \\dfrac{du}{2}$. Bounds become $u = 1$ to $u = 3$.",
          "$\\int_{1}^{3} 3u^2\\,du = 3^3 - 1^3 = 26$.",
        ],
        answer: "26",
      },
    ],
  },
  {
    id: "related-rates-optimization",
    title: "Related Rates & Applied Optimization",
    shortTitle: "Related Rates & Opt",
    tier: 9,
    domain: "calculus",
    targetSeconds: 40,
    xpValue: 40,
    prerequisites: ["implicit-logarithmic-diff", "derivative-applications"],
    idea: "Related rates differentiate a geometric equation implicitly with respect to time $t$ so changing quantities stay linked. Applied optimization expresses a target quantity in one variable and sets its derivative to zero to locate the maximum or minimum.",
    formula: "\\frac{dA}{dt} = 2\\pi r\\frac{dr}{dt},\\quad x\\frac{dx}{dt} + y\\frac{dy}{dt} = 0,\\quad f'(x) = 0",
    workedExamples: [
      {
        title: "Expanding circle rate",
        prompt: "A circle's radius grows at $3$ cm/s. When $r = 5$ cm, the area grows at $k\\pi\\text{ cm}^2/\\text{s}$. Find $k$.",
        steps: [
          "Differentiate $A = \\pi r^2$: $\\dfrac{dA}{dt} = 2\\pi r \\dfrac{dr}{dt}$.",
          "$k = 2 \\cdot 5 \\cdot 3 = 30$.",
        ],
        answer: "30",
      },
      {
        title: "Maximize fenced area along a river",
        prompt: "A rectangular pen borders a straight river with $40$ meters of fence on three sides. Find its maximum area.",
        steps: [
          "With $2w + l = 40$, $A(w) = 40w - 2w^2$, so $A'(w) = 40 - 4w = 0$ gives $w = 10$ and $l = 20$.",
          "Maximum area $= 10 \\cdot 20 = 200$ square meters.",
        ],
        answer: "200",
      },
    ],
  },

  // =========================================================================
  // TIER 10 — Linear Algebra
  // =========================================================================
  {
    id: "matrix-operations",
    title: "Matrix Operations & Multiplication",
    shortTitle: "Matrix Operations",
    tier: 10,
    domain: "matrices-linear-algebra",
    targetSeconds: 34,
    xpValue: 36,
    prerequisites: ["linear-systems", "vectors-polar-intro"],
    idea: "Matrices of the same shape add entry by entry. The product of two $2 \\times 2$ matrices combines each row of the first with each column of the second, the same pairing a dot product uses.",
    formula: "(AB)_{11}=a_{11}b_{11}+a_{12}b_{21}",
    workedExamples: [
      {
        title: "A product entry",
        prompt: "Find the $(1,1)$ entry of $\\begin{pmatrix} 2 & 3 \\\\ 1 & 4 \\end{pmatrix}\\begin{pmatrix} 5 & 0 \\\\ 1 & 2 \\end{pmatrix}$.",
        steps: [
          "The $(1,1)$ entry is the dot product of row $1$ and column $1$.",
          "$2 \\cdot 5 + 3 \\cdot 1 = 10 + 3 = 13$.",
        ],
        answer: "13",
      },
      {
        title: "Add corresponding entries",
        prompt: "Find the $(1,2)$ entry of $\\begin{pmatrix} 1 & 4 \\\\ 2 & 0 \\end{pmatrix}+\\begin{pmatrix} 3 & 5 \\\\ 1 & 6 \\end{pmatrix}$.",
        steps: [
          "Addition pairs entries in the same position.",
          "The $(1,2)$ entries are $4$ and $5$, so $4 + 5 = 9$.",
        ],
        answer: "9",
      },
    ],
  },
  {
    id: "determinants-inverses",
    title: "Determinants & 2×2 Inverses",
    shortTitle: "Determinants",
    tier: 10,
    domain: "matrices-linear-algebra",
    targetSeconds: 34,
    xpValue: 36,
    prerequisites: ["matrix-operations"],
    idea: "The determinant of $\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$ is $ad - bc$. When that number is not zero, the matrix is invertible. The inverse swaps the diagonal, changes the signs of the off-diagonal entries, and divides by the determinant.",
    formula: "\\det\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}=ad-bc",
    workedExamples: [
      {
        title: "A 2 by 2 determinant",
        prompt: "Find the determinant of $\\begin{pmatrix} 4 & 2 \\\\ 1 & 3 \\end{pmatrix}$.",
        steps: [
          "$ad - bc = 4 \\cdot 3 - 2 \\cdot 1$.",
          "$12 - 2 = 10$.",
        ],
        answer: "10",
      },
      {
        title: "An inverse entry",
        prompt: "The matrix $\\begin{pmatrix} 2 & 1 \\\\ 1 & 1 \\end{pmatrix}$ has determinant $1$. What is the $(1,1)$ entry of its inverse?",
        steps: [
          "With determinant $1$, the inverse is $\\begin{pmatrix} 1 & -1 \\\\ -1 & 2 \\end{pmatrix}$.",
          "The $(1,1)$ entry is the original $d$, which is $1$.",
        ],
        answer: "1",
      },
    ],
  },
  {
    id: "eigenvalues-transformations",
    title: "Eigenvalues & Linear Transformations",
    shortTitle: "Eigenvalues",
    tier: 10,
    domain: "matrices-linear-algebra",
    targetSeconds: 38,
    xpValue: 38,
    prerequisites: ["determinants-inverses", "quadratic-formula"],
    idea: "A linear transformation scales some special directions and leaves them on the same line. Those scale factors are the eigenvalues. For a triangular matrix they sit on the diagonal. Their sum is the trace, and their product is the determinant.",
    formula: "\\det(A-\\lambda I)=0,\\quad \\lambda_1+\\lambda_2=\\mathrm{tr}(A)",
    diagram: {
      kind: "vector",
      u: 2,
      v: 0,
      u2: 0,
      v2: 6,
      label: "scale 2",
      label2: "scale 6",
    },
    workedExamples: [
      {
        title: "Diagonal entries of a triangular matrix",
        prompt: "What is the larger eigenvalue of $\\begin{pmatrix} 2 & 5 \\\\ 0 & 6 \\end{pmatrix}$?",
        steps: [
          "An upper-triangular matrix has its eigenvalues on the diagonal.",
          "The diagonal entries are $2$ and $6$. The larger one is $6$.",
        ],
        answer: "6",
        diagram: {
          kind: "vector",
          u: 2,
          v: 0,
          u2: 0,
          v2: 6,
          label: "scale 2",
          label2: "scale 6",
        },
      },
      {
        title: "Where a basis vector lands",
        prompt: "Apply $\\begin{pmatrix} 3 & 0 \\\\ 0 & 2 \\end{pmatrix}$ to the point $(1, 1)$. Write the image as an ordered pair.",
        steps: [
          "The first column scales $(1, 0)$ by $3$. The second scales $(0, 1)$ by $2$.",
          "$(1, 1)$ lands at $(3, 2)$.",
        ],
        answer: "(3, 2)",
        diagram: {
          kind: "vector",
          u: 1,
          v: 1,
          u2: 3,
          v2: 2,
          label: "(1, 1)",
          label2: "(3, 2)",
        },
      },
    ],
  },
] as const;

const NODE_MAP = new Map<string, KnowledgeNode>(
  KNOWLEDGE_GRAPH.map((node) => [node.id, node]),
);

/** Stable lookup of every knowledge node. Ids are never renamed. */
export const NODE_BY_ID: ReadonlyMap<string, KnowledgeNode> = NODE_MAP;

export function getNode(id: string): KnowledgeNode | undefined {
  return NODE_BY_ID.get(id);
}

export function getNodesByTier(): Record<MathTier, KnowledgeNode[]> {
  const grouped = {} as Record<MathTier, KnowledgeNode[]>;
  for (const tier of ALL_TIERS) grouped[tier] = [];
  for (const node of KNOWLEDGE_GRAPH) {
    grouped[node.tier].push(node);
  }
  return grouped;
}

export function getPrerequisites(id: string): KnowledgeNode[] {
  const node = NODE_MAP.get(id);
  if (!node) return [];
  return node.prerequisites
    .map((pid) => NODE_MAP.get(pid))
    .filter((n): n is KnowledgeNode => Boolean(n));
}

export function getDependents(id: string): KnowledgeNode[] {
  return KNOWLEDGE_GRAPH.filter((node) => node.prerequisites.includes(id));
}

/** Return direct and transitive prerequisite IDs along with minimum hop depth (1 = direct parent). */
export function getAncestors(id: string, maxDepth = 24): Array<{ nodeId: string; depth: number }> {
  const visited = new Map<string, number>();
  const queue: Array<{ nodeId: string; depth: number }> = [];
  const start = NODE_MAP.get(id);
  if (!start) return [];

  for (const pid of start.prerequisites) {
    queue.push({ nodeId: pid, depth: 1 });
  }

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.depth > maxDepth) continue;
    const prev = visited.get(cur.nodeId);
    if (prev !== undefined && prev <= cur.depth) continue;
    visited.set(cur.nodeId, cur.depth);

    const parent = NODE_MAP.get(cur.nodeId);
    if (!parent) continue;
    for (const gpid of parent.prerequisites) {
      queue.push({ nodeId: gpid, depth: cur.depth + 1 });
    }
  }

  return Array.from(visited.entries())
    .map(([nodeId, depth]) => ({ nodeId, depth }))
    .sort((a, b) => a.depth - b.depth);
}

export function isNodeUnlocked(
  id: string,
  masteryMap: Record<string, NodeMastery>,
): boolean {
  const node = NODE_MAP.get(id);
  if (!node) return false;
  return node.prerequisites.every(
    (pid) => masteryMap[pid]?.status === "mastered",
  );
}

export function getNodeStatus(
  id: string,
  masteryMap: Record<string, NodeMastery>,
): MasteryStatus {
  const rec = masteryMap[id];
  if (rec?.status === "mastered") return "mastered";
  if (!isNodeUnlocked(id, masteryMap)) return "locked";
  if (rec?.status === "learning") return "learning";
  return "available";
}

export function getFrontierNodes(
  masteryMap: Record<string, NodeMastery>,
): KnowledgeNode[] {
  return KNOWLEDGE_GRAPH.filter((node) => {
    const status = getNodeStatus(node.id, masteryMap);
    return status === "available" || status === "learning";
  }).sort((a, b) => {
    const aLearning = masteryMap[a.id]?.status === "learning" ? 0 : 1;
    const bLearning = masteryMap[b.id]?.status === "learning" ? 0 : 1;
    if (aLearning !== bLearning) return aLearning - bLearning;
    return a.tier - b.tier;
  });
}

/** Validate that every prerequisite ID exists and the graph is a strict DAG (acyclic). */
export function validateGraph(): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const node of KNOWLEDGE_GRAPH) {
    if (ids.has(node.id)) errors.push(`Duplicate node id: ${node.id}`);
    ids.add(node.id);
  }
  for (const node of KNOWLEDGE_GRAPH) {
    for (const pid of node.prerequisites) {
      if (!NODE_MAP.has(pid)) {
        errors.push(`Unknown prerequisite "${pid}" on "${node.id}"`);
      }
      const p = NODE_MAP.get(pid);
      if (p && p.tier > node.tier) {
        errors.push(`Prerequisite "${pid}" (tier ${p.tier}) exceeds "${node.id}" (tier ${node.tier})`);
      }
    }
  }

  // Cycle detection via Kahn's / DFS
  const state = new Map<string, 0 | 1 | 2>();
  const hasCycle = (id: string): boolean => {
    const s = state.get(id) ?? 0;
    if (s === 1) return true;
    if (s === 2) return false;
    state.set(id, 1);
    const node = NODE_MAP.get(id);
    if (node) {
      for (const pid of node.prerequisites) {
        if (hasCycle(pid)) return true;
      }
    }
    state.set(id, 2);
    return false;
  };

  for (const node of KNOWLEDGE_GRAPH) {
    if (hasCycle(node.id)) {
      errors.push(`Cycle detected involving "${node.id}"`);
      break;
    }
  }

  return { ok: errors.length === 0, errors };
}
