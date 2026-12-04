import type {
  KnowledgeNode,
  MasteryStatus,
  MathDomain,
  MathTier,
  NodeMastery,
} from "./types";

export const TIER_LABELS: Record<MathTier, { title: string; subtitle: string }> = {
  1: { title: "Tier 1 · Foundations", subtitle: "Whole numbers, order of operations, factors, negatives" },
  2: { title: "Tier 2 · Fractions & Decimals", subtitle: "Fraction arithmetic, decimals, signed operations" },
  3: { title: "Tier 3 · Ratios & Percents", subtitle: "Rates, proportions, percents, real-world modeling" },
  4: { title: "Tier 4 · Pre-Algebra", subtitle: "Exponents, roots, expressions, distributive property" },
  5: { title: "Tier 5 · Linear Algebra & Graphs", subtitle: "Equations, inequalities, slope, linear systems" },
  6: { title: "Tier 6 · Geometry & Data", subtitle: "Area, circles, angles, triangles, statistics" },
};

export const DOMAIN_LABELS: Record<MathDomain, string> = {
  foundations: "Foundations",
  "fractions-decimals": "Fractions & Decimals",
  "ratios-percents": "Ratios & Percents",
  "pre-algebra": "Pre-Algebra",
  "linear-algebra": "Linear Algebra",
  "geometry-data": "Geometry & Data",
};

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
    formula: "a < b \\iff a \\text{ is to the left of } b",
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
    formula: "\\frac{a}{b} = \\frac{a \\cdot k}{b \\cdot k}",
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
    formula: "\\frac{a}{c} + \\frac{b}{c} = \\frac{a + b}{c}",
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
    formula: "\\frac{a}{b} \\div \\frac{c}{d} = \\frac{a}{b} \\times \\frac{d}{c}",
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
    formula: "\\frac{a}{b} = a \\div b",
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
    formula: "|x| = \\text{distance of } x \\text{ from } 0",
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
    formula: "\\text{unit rate} = \\frac{\\text{total amount}}{\\text{number of units}}",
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
    formula: "\\frac{a}{b} = \\frac{c}{d} \\implies a \\cdot d = b \\cdot c",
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
    formula: "p\\% \\text{ of } W = \\frac{p}{100} \\times W",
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
    formula: "\\%\\text{ change} = \\frac{\\text{new} - \\text{old}}{\\text{old}} \\times 100\\%",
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
    formula: "a^n = \\underbrace{a \\cdot a \\cdots a}_{n\\text{ times}}, \\quad \\sqrt{a^2} = a \\;(a \\ge 0)",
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
    formula: "m = \\frac{y_2 - y_1}{x_2 - x_1}, \\quad y = mx + b",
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
    formula: "A_{\\text{rect}} = lw, \\quad A_{\\text{tri}} = \\frac{1}{2}bh",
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
    formula: "C = 2\\pi r = \\pi d, \\quad A = \\pi r^2",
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
    formula: "\\angle A + \\angle B + \\angle C = 180^\\circ",
    workedExamples: [
      {
        title: "Missing angle in a triangle",
        prompt: "Two angles of a triangle are $45^\\circ$ and $65^\\circ$. Find the third angle.",
        steps: [
          "Add the known angles: $45 + 65 = 110^\\circ$.",
          "Subtract from $180^\\circ$: $180 - 110 = 70^\\circ$.",
        ],
        answer: "70",
      },
      {
        title: "Supplementary angle pair",
        prompt: "Two angles form a straight line. One is $128^\\circ$. What is the other?",
        steps: [
          "A straight line equals $180^\\circ$.",
          "$180 - 128 = 52^\\circ$.",
        ],
        answer: "52",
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
    formula: "a^2 + b^2 = c^2",
    workedExamples: [
      {
        title: "Find the hypotenuse",
        prompt: "A right triangle has legs $6$ and $8$. Find the hypotenuse $c$.",
        steps: [
          "$c^2 = 6^2 + 8^2 = 36 + 64 = 100$.",
          "$c = \\sqrt{100} = 10$.",
        ],
        answer: "10",
      },
      {
        title: "Find a missing leg",
        prompt: "Hypotenuse $c = 13$ and one leg $a = 5$. Find the other leg $b$.",
        steps: [
          "$5^2 + b^2 = 13^2 \\implies 25 + b^2 = 169$.",
          "$b^2 = 169 - 25 = 144 \\implies b = 12$.",
        ],
        answer: "12",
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
] as const;

const NODE_MAP = new Map<string, KnowledgeNode>(
  KNOWLEDGE_GRAPH.map((node) => [node.id, node]),
);

export function getNode(id: string): KnowledgeNode | undefined {
  return NODE_MAP.get(id);
}

export function getNodesByTier(): Record<MathTier, KnowledgeNode[]> {
  const grouped: Record<MathTier, KnowledgeNode[]> = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
    6: [],
  };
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
export function getAncestors(id: string, maxDepth = 6): Array<{ nodeId: string; depth: number }> {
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
