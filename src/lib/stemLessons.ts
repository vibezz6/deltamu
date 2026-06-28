// Self-contained AI-written STEM Foundations lessons (no external links, no videos).
// Designed for adult re-learners using explicit instruction + worked examples + deliberate practice + reflection.
// Use in pure/minimal mode with notebook jot.

/**
 * A practice or "you try" item.
 *
 * May be a plain string (legacy / when no canonical solution exists) or an
 * object carrying its own worked solution. The object form is strongly
 * preferred: it makes the feedback half of think→answer→feedback real,
 * instead of faking a solution by reusing an unrelated worked example.
 */
export type PracticeItem =
  | string
  | {
      prompt: string;
      /** Canonical worked solution (may be omitted for open-ended prompts). */
      solution?: string;
      /** Why the solution works — the coaching layer. */
      explanation?: string;
    };

export interface WorkedExample {
  problem: string;
  solution: string;
  explanation: string;
}

export interface QuizItem {
  q: string;
  options: string[];
  correct: number;
  explain: string;
  /** Short tag for mistake classification, e.g. "signs", "order-of-ops". */
  topic?: string;
}

export interface PureLesson {
  id: string;
  focus: "math" | "cs" | "science";
  nodeId?: string;  // optional link to real curriculum node e.g. "m1" or "c1"
  title: string;
  hook: string;
  concept: string;
  workedExamples: WorkedExample[];
  tryIt: PracticeItem[];
  practice: PracticeItem[];
  pitfalls: string[];
  reflectPrompt: string;
  quiz: QuizItem[];
}

// ── Helpers: normalize PracticeItem so consumers never branch on the shape ──

export function practicePrompt(item: PracticeItem): string {
  return typeof item === "string" ? item : item.prompt;
}

export function practiceSolution(item: PracticeItem): string | undefined {
  return typeof item === "string" ? undefined : item.solution;
}

export function practiceExplanation(item: PracticeItem): string | undefined {
  return typeof item === "string" ? undefined : item.explanation;
}

export const STEM_SAMPLES: PureLesson[] = [
  {
    id: "stem-math-m1a",
    focus: "math",
    nodeId: "m1",
    title: "Integers & Absolute Value",
    hook: "The absolute foundation. Every calculation, every algorithm, every financial model starts here. Weak number sense is why most people struggle later.",
    concept: "Integers are whole numbers and their negatives (...-2, -1, 0, 1, 2...). Absolute value |x| is the distance from zero on the number line – always positive or zero. Order of operations (PEMDAS) and signs matter.",
    workedExamples: [
      {
        problem: "Simplify: -12 + 7 - (-3)",
        solution: "-12 + 7 + 3 = -2",
        explanation: "Subtracting a negative is adding. Start at -12, add 7 (go right to -5), then add 3 (to -2). Distance from zero is 2, but sign is negative."
      },
      {
        problem: "What is | -15 | + | 4 | ?",
        solution: "15 + 4 = 19",
        explanation: "Absolute value ignores sign. |-15| means 15 units from 0. Then add the positive 4."
      },
      {
        problem: "Evaluate: -3 * (4 - 7)",
        solution: "-3 * (-3) = 9",
        explanation: "Inside parens first: 4-7 = -3. Negative times negative = positive. Think: three groups of negative 3 is positive 9."
      }
    ],
    tryIt: [
      {
        prompt: "Compute | -8 | - 5. Say out loud what absolute value does.",
        solution: "8 - 5 = 3",
        explanation: "|-8| is the distance from 0 to -8, which is 8. Then subtract 5: 8 - 5 = 3. Absolute value turns the inside non-negative first, before any other operation."
      },
      {
        prompt: "Simplify -5 + (-3) - (-2). Draw a number line if helpful.",
        solution: "-5 - 3 + 2 = -6",
        explanation: "Adding a negative moves left: -5 + (-3) = -8. Subtracting a negative flips to adding: -8 - (-2) = -8 + 2 = -6. The sign flip on subtracting a negative is the whole game."
      }
    ],
    practice: [
      {
        prompt: "Convert -7/2 to decimal and percent (to 1 decimal).",
        solution: "-3.5  and  -350%",
        explanation: "-7 ÷ 2 = -3.5. To get percent, multiply by 100: -3.5 × 100 = -350%. The negative travels through both conversions — it's a direction, not a magnitude."
      },
      {
        prompt: "Simplify: 18 / 3 + 4 * (-2)",
        solution: "6 + (-8) = -2",
        explanation: "Order of operations: division and multiplication first. 18/3 = 6, 4×(-2) = -8. Then add: 6 + (-8) = -2. A very common slip is to add 18+4 first."
      },
      {
        prompt: "What is the distance between -4 and 6 on the number line?",
        solution: "|6 - (-4)| = |10| = 10",
        explanation: "Distance is always non-negative, so take the absolute value of the difference: |6 - (-4)| = |10| = 10. Equivalently |-4 - 6| = |-10| = 10."
      },
      {
        prompt: "True or false: |x| is always ≥ 0. Give an example.",
        solution: "True. e.g. |0| = 0, |-9| = 9, |7| = 7.",
        explanation: "Absolute value is a distance, and distance is never negative. The only way |x| = 0 is when x = 0 itself."
      }
    ],
    pitfalls: [
      "Forgetting that subtracting negative = add positive (sign flip error).",
      "Treating | -x | as -|x| (absolute value never makes negative).",
      "Ignoring order: multiplication/division before add/sub."
    ],
    reflectPrompt: "In your own words (jot like pencil on paper): What is absolute value and why does the sign disappear? Give one real-world example where you need it.",
    quiz: [
      {
        q: "| -9 | equals?",
        options: ["-9", "9", "0", "18"],
        correct: 1,
        explain: "Absolute value is distance from zero: 9.",
        topic: "absolute-value"
      },
      {
        q: "-4 + 6 - (-2) = ?",
        options: ["0", "4", "8", "-8"],
        correct: 1,
        explain: "-4 + 6 = 2, minus negative two = add 2 → 4.",
        topic: "signs"
      }
    ]
  },
  {
    id: "stem-cs-c1a",
    focus: "cs",
    nodeId: "c1",
    title: "Bits, Bytes & How Computers Remember",
    hook: "Before you write code, understand the machine. Everything in a computer is 1s and 0s. This is why data sizes, memory, and performance work the way they do.",
    concept: "A bit is a single 1 or 0 (on/off). 8 bits = 1 byte. Bytes measure memory/storage. Computers use binary because switches (transistors) are reliable in two states. Numbers, text, images are all encoded as bits.",
    workedExamples: [
      {
        problem: "How many different values can 3 bits represent?",
        solution: "8 values (000 to 111)",
        explanation: "Each bit doubles the possibilities: 1 bit=2, 2 bits=4, 3 bits=8. Like 2^3."
      },
      {
        problem: "Convert 13 to binary.",
        solution: "1101 (8+4+1)",
        explanation: "13 / 2 = 6 rem 1. 6/2=3 rem 0. 3/2=1 rem 1. 1/2=0 rem 1. Read remainders bottom-up: 1101."
      },
      {
        problem: "A 4-byte integer – how many bits? Max unsigned value if 1 byte?",
        solution: "32 bits. For 1 byte: 255 (2^8 - 1).",
        explanation: "4 bytes = 4*8=32 bits. 1 byte holds 0-255 because 8 bits give 256 combos (0 through 255)."
      }
    ],
    tryIt: [
      {
        prompt: "Write 5 in binary by hand. Count how many bits you used.",
        solution: "101  (3 bits)",
        explanation: "5 = 4 + 1 = 2² + 2⁰, so the bits for 4 and 1 are on: 101. You need 3 bits because 5 ≥ 2² (4) but < 2³ (8)."
      },
      {
        prompt: "If you have 2 bytes, how many unique patterns? (2^16)",
        solution: "65,536 unique patterns",
        explanation: "2 bytes = 16 bits. Each bit doubles the count, so 2^16 = 65,536. That's why an unsigned 16-bit integer ranges 0–65,535."
      }
    ],
    practice: [
      {
        prompt: "Convert 27 to binary.",
        solution: "11011  (16+8+2+1)",
        explanation: "27 = 16 + 8 + 2 + 1 = 2⁴ + 2³ + 2¹ + 2⁰ → 11011. Five bits because 27 sits between 2⁴=16 and 2⁵=32."
      },
      {
        prompt: "How many bytes in 1024 bits?",
        solution: "128 bytes",
        explanation: "8 bits = 1 byte, so 1024 / 8 = 128 bytes. Watch the 8, not 10 — people reach for 1024 because of the power-of-two KB habit, but bits→bytes is always divide by 8."
      },
      {
        prompt: "Why do computers prefer binary over decimal switches?",
        solution: "Two states are reliable; ten are not.",
        explanation: "A transistor is rock-stable detecting on/off (threshold crossing). Distinguishing ten voltage levels is far more error-prone and needs precise analog circuitry. Binary trades digit count for near-zero noise."
      },
      {
        prompt: "A kilobyte is 1024 bytes – why the power of 2?",
        solution: "Because 1024 = 2^10, and memory is addressed in binary.",
        explanation: "Memory chips are wired in powers of two (address lines select among 2^n cells). 2^10 = 1024 is the closest power of two to 1000, so 'kilo' borrowed the decimal name. SI now reserves KiB for 1024 and kB for 1000, but the old usage stuck."
      }
    ],
    pitfalls: [
      "Thinking 1 byte holds 256 different signed numbers without considering 2's complement.",
      "Confusing 1024 (2^10) with 1000 when talking KB/MB.",
      "Forgetting leading zeros in fixed-width binary."
    ],
    reflectPrompt: "Jot: Explain to a 10-year-old why computers only understand 1s and 0s. Use the light switch analogy.",
    quiz: [
      {
        q: "8 bits = how many bytes?",
        options: ["1/8", "1", "8", "256"],
        correct: 1,
        explain: "8 bits make exactly 1 byte.",
        topic: "bits-bytes"
      },
      {
        q: "Binary for 5 is?",
        options: ["101", "110", "100", "111"],
        correct: 0,
        explain: "4+1 = 5 → 101.",
        topic: "binary-conversion"
      }
    ]
  },
  {
    id: "stem-math-m2",
    focus: "math",
    nodeId: "m2",
    title: "Fractions Basics",
    hook: "Fractions are how we break things into parts. Essential for ratios, probabilities, and everything precise.",
    concept: "A fraction a/b means a parts out of b equal parts. Proper <1, improper >=1. To add: common denominator.",
    workedExamples: [
      { problem: "3/4 + 1/4 = ?", solution: "1", explanation: "Same denominator, 3+1=4, 4/4=1." },
      { problem: "Simplify 6/8", solution: "3/4", explanation: "Divide num and den by 2." },
      { problem: "2/3 + 1/6 = ?", solution: "5/6", explanation: "Common den 6: 4/6 + 1/6 = 5/6." },
      { problem: "3/5 - 1/2 = ?", solution: "1/10", explanation: "Common den 10: 6/10 - 5/10 = 1/10." }
    ],
    tryIt: [
      "Draw 1/2 + 1/4 on paper. Shade the parts and count the total.",
      "Simplify 12/18 in your head. What number divides both?"
    ],
    practice: [
      "2/3 + 1/6 = ?",
      "Simplify 10/15",
      "3/4 - 2/3 = ?",
      "Is 9/12 equivalent to 3/4? Explain.",
      "Arrange from smallest to largest: 1/3, 2/5, 3/10"
    ],
    pitfalls: [
      "Forgetting to simplify your final answer.",
      "Adding denominators directly instead of finding a common denominator.",
      "Thinking a larger denominator always means a larger fraction."
    ],
    reflectPrompt: "Jot: When you add fractions, why do you need a common denominator but not when you multiply? Draw a picture that explains it.",
    quiz: [
      { q: "1/2 + 1/4 = ?", options: ["1/3","3/4","1/6","2/4"], correct: 1, explain: "Common den 4: 2/4 +1/4=3/4" },
      { q: "Which is larger: 2/3 or 3/5?", options: ["2/3","3/5","Same","Can't tell"], correct: 0, explain: "2/3 ≈ 0.67, 3/5 = 0.6. 2/3 wins." }
    ]
  },
  // ----- NEW MATH LESSONS -----
  {
    id: "stem-math-m3",
    focus: "math",
    nodeId: "m3",
    title: "Fraction Operations: Multiply, Divide & Combine",
    hook: "Once you can add fractions, multiplication and division unlock real problem-solving — scaling recipes, splitting bills, working with rates. These operations are simpler than addition if you know the trick.",
    concept: "Multiplying fractions: multiply numerators together, multiply denominators together (a/b × c/d = ac/bd). Simplify early if you can. Dividing fractions: flip the second fraction upside down (the reciprocal) and multiply: a/b ÷ c/d = a/b × d/c. Mixed numbers should be converted to improper fractions first (2 1/3 = 7/3).",
    workedExamples: [
      {
        problem: "Multiply: 2/3 × 4/5",
        solution: "8/15",
        explanation: "Straight across: 2×4 = 8 for numerator, 3×5 = 15 for denominator. Already simplified since 8 and 15 share no common factors."
      },
      {
        problem: "Divide: 3/4 ÷ 2/3",
        solution: "9/8 or 1 1/8",
        explanation: "Keep 3/4, flip 2/3 to 3/2, then multiply: 3/4 × 3/2 = 9/8. That's one whole and one-eighth. The 'flip and multiply' works because division asks 'how many of the second fit into the first?'"
      },
      {
        problem: "Simplify first: 6/10 × 5/9",
        solution: "1/3",
        explanation: "Don't multiply huge numbers! Cross-cancel: 6 and 9 share factor 3 (becomes 2/3), 10 and 5 share factor 5 (becomes 2/1). So: 2/2 × 1/3 = 1/3. Crossing off before multiplying saves time."
      },
      {
        problem: "Compute: 1 1/2 ÷ 2/5",
        solution: "15/4 or 3 3/4",
        explanation: "Convert 1 1/2 to improper: (1×2 + 1)/2 = 3/2. Flip 2/5 to 5/2. Multiply: 3/2 × 5/2 = 15/4 = 3 3/4. Always convert mixed numbers first — otherwise the flip breaks."
      }
    ],
    tryIt: [
      "Write 2 3/4 as an improper fraction, then multiply by 1/2. Do it on paper step by step.",
      "Draw a rectangle, shade 3/4 of it, then shade 1/2 of the shaded part. What fraction of the whole did you shade? (This is 3/4 × 1/2 visually.)"
    ],
    practice: [
      "3/8 × 2/3 = ? (Simplify first.)",
      "5/6 ÷ 1/3 = ?",
      "2 1/4 × 2/3 = ?",
      "A recipe calls for 2/3 cup of flour. You want to make half the recipe. How much flour?",
      "You have 3/4 of a pizza left. Each serving is 1/8 of the whole pizza. How many servings?",
      "4/9 ÷ 2/3 = ? Express in simplest form."
    ],
    pitfalls: [
      "Adding or subtracting denominators when you should be multiplying them.",
      "Forgetting to flip the second fraction (only the second one!) when dividing.",
      "Multiplying mixed numbers without converting to improper fractions first.",
      "Skipping cross-cancellation and getting huge numbers that are harder to simplify."
    ],
    reflectPrompt: "Jot: Why does 'flip and multiply' work for division but not for addition? Use a real-world example (like splitting pizza or measuring ingredients).",
    quiz: [
      {
        q: "3/5 × 2/7 = ?",
        options: ["5/12", "6/35", "1/6", "3/35"],
        correct: 1,
        explain: "Multiply across: 3×2=6, 5×7=35 → 6/35."
      },
      {
        q: "2/3 ÷ 4/5 = ?",
        options: ["8/15", "5/6", "10/12", "1/2"],
        correct: 1,
        explain: "Flip 4/5 to 5/4, multiply: 2/3 × 5/4 = 10/12 = 5/6."
      },
      {
        q: "What is 1/2 of 3/4? (Think: multiply)",
        options: ["3/8", "1/3", "3/6", "4/6"],
        correct: 0,
        explain: "Of means multiply: 1/2 × 3/4 = 3/8."
      }
    ]
  },
  {
    id: "stem-math-m4",
    focus: "math",
    nodeId: "m4",
    title: "Percents, Ratios & Proportions",
    hook: "Percents and ratios are everywhere: sales tax, tips, interest rates, battery life, election polls, map scales. If you can handle proportions, you can cut through the noise in half the headlines.",
    concept: "A percent is a fraction out of 100: 25% = 25/100 = 1/4. A ratio compares two quantities (e.g. 3:2). A proportion says two ratios are equal (a/b = c/d). The key tool: cross-multiply (a×d = b×c). To find a percent of a number: multiply by the decimal form (15% of 80 = 0.15 × 80 = 12). To find what percent one number is of another: divide then multiply by 100 (what % of 50 is 12? 12/50 = 0.24 = 24%).",
    workedExamples: [
      {
        problem: "What is 30% of 200?",
        solution: "60",
        explanation: "30% = 0.30. 0.30 × 200 = 60. Or mentally: 10% of 200 is 20, so 30% is 3 × 20 = 60."
      },
      {
        problem: "A jacket costs $80 after a 20% discount. What was the original price?",
        solution: "$100",
        explanation: "If 20% off, you paid 80% of original. 80% of x = 80 → 0.80x = 80 → x = 80/0.80 = 100. The discount was $20 off $100. Always think: 'percent of original' not 'percent off the discounted price.'"
      },
      {
        problem: "The ratio of boys to girls in a class is 3:5. There are 24 students total. How many boys?",
        solution: "9 boys",
        explanation: "Total parts = 3 + 5 = 8. Each part = 24 ÷ 8 = 3 students. Boys: 3 parts × 3 = 9. Always find the value of one part first."
      },
      {
        problem: "If 4 gallons of paint cover 1,200 sq ft, how many gallons to cover 2,100 sq ft? Solve as a proportion.",
        solution: "7 gallons",
        explanation: "Set up: 4/1200 = x/2100. Cross-multiply: 4 × 2100 = 1200x → 8400 = 1200x → x = 7. The ratio of gallons to area stays constant."
      }
    ],
    tryIt: [
      "A phone is 15% off. Original price $600. What's the sale price? Do it two ways: (1) find 15%, subtract; (2) find 85% directly.",
      "Write the ratio 6:18 in simplest form. Then write it as a fraction and as a percent."
    ],
    practice: [
      "What is 45% of 60?",
      "18 is what percent of 72?",
      "A recipe uses flour and sugar in a 4:1 ratio. If you use 2 cups of sugar, how much flour?",
      "If 3 out of every 20 students are left-handed, what percent is left-handed?",
      "A map scale says 1 inch = 10 miles. Two cities are 3.5 inches apart. How far in miles?",
      "You save $45 on a $300 item. What percent discount is that?"
    ],
    pitfalls: [
      "Adding or subtracting percents directly when they refer to different wholes (e.g. a 10% increase followed by a 10% decrease ≠ back to original).",
      "Forgetting that 'percent off' means you pay (100% - discount%) of the original.",
      "Setting up proportions backwards: make sure same units are in the same position on both sides.",
      "Confusing part/whole vs. whole/part when finding percentage."
    ],
    reflectPrompt: "Jot: Think of a recent purchase or price you saw. How could you quickly estimate a 15% tip or a 20%-off sale in your head? Write your mental shortcut.",
    quiz: [
      {
        q: "What is 20% of 250?",
        options: ["25", "50", "40", "20"],
        correct: 1,
        explain: "10% of 250 = 25, so 20% = 2 × 25 = 50."
      },
      {
        q: "A $50 shirt is on sale for $35. What percent discount?",
        options: ["15%", "25%", "30%", "35%"],
        correct: 2,
        explain: "Discount = $15. 15/50 = 0.30 = 30% off."
      },
      {
        q: "If the ratio of cats to dogs is 2:3 and there are 20 cats, how many dogs?",
        options: ["30", "25", "15", "40"],
        correct: 0,
        explain: "2 parts = 20 cats, so 1 part = 10. Dogs: 3 parts = 30."
      }
    ]
  },
  {
    id: "stem-math-m5",
    focus: "math",
    nodeId: "m5",
    title: "Intro to Expressions & Variables",
    hook: "Algebra starts here. Variables let you describe patterns and solve problems where numbers are unknown. This is the language of spreadsheets, programming, physics, and finance.",
    concept: "A variable is a symbol (usually a letter like x or n) that stands for an unknown number. An expression combines numbers, variables, and operations (like 3x + 5). To evaluate, substitute the variable's value and simplify. Like terms have the same variable part (3x and 7x are like; 3x and 3y are not). Combine like terms by adding their coefficients. The distributive property: a(b + c) = ab + ac — it's how multiplication works over addition.",
    workedExamples: [
      {
        problem: "Evaluate 4x - 7 when x = 3.",
        solution: "4(3) - 7 = 12 - 7 = 5",
        explanation: "Replace x with 3. Always use parentheses when substituting — it prevents sign mistakes later with negatives."
      },
      {
        problem: "Simplify: 3x + 5 + 2x - 3",
        solution: "5x + 2",
        explanation: "Group like terms: 3x + 2x = 5x, and 5 - 3 = 2. Only the coefficients (numbers in front) combine; the variable stays the same."
      },
      {
        problem: "Simplify using distributive: 3(2x + 4) - 5",
        solution: "6x + 7",
        explanation: "Distribute the 3: 3 × 2x = 6x, 3 × 4 = 12. Then subtract 5: 6x + 12 - 5 = 6x + 7."
      },
      {
        problem: "Simplify: 2(x + 3) - (x - 1)",
        solution: "x + 7",
        explanation: "Distribute: 2x + 6 - x + 1. Notice the minus sign before (x - 1) flips both signs inside: -(x - 1) = -x + 1. Then combine: 2x - x = x, 6 + 1 = 7."
      }
    ],
    tryIt: [
      "Write an expression for: 'five more than twice a number'. Then evaluate it when the number is 7.",
      "Simplify 5a + 3b - 2a + b on paper. Circle the 'a' terms and box the 'b' terms. Then combine."
    ],
    practice: [
      "Evaluate 2n + 9 when n = 4.",
      "Simplify: 7y + 3 - 2y + 5",
      "Apply distributive: 4(2x + 1)",
      "Simplify: 5(x - 2) - (3x + 1)",
      "Write an expression: 'A number divided by 3, then increased by 8.'",
      "Combine: 0.5x + 1.2 + 1.5x - 0.7"
    ],
    pitfalls: [
      "Combining unlike terms (3x + 5y ≠ 8xy — they stay separate).",
      "Forgetting to distribute the minus sign: -(x - 3) = -x + 3, not -x - 3.",
      "Dropping parentheses after distributing: 3(2x + 1) = 6x + 3, not 6x + 1."
    ],
    reflectPrompt: "Jot: In your own words, what does a variable represent? Why is it useful to write '3x + 5' instead of 'three times a mystery number plus five'? Where might you use this in a real app or calculation?",
    quiz: [
      {
        q: "Evaluate 3a - 4 when a = 7:",
        options: ["17", "21", "25", "10"],
        correct: 0,
        explain: "3(7) - 4 = 21 - 4 = 17."
      },
      {
        q: "Simplify: 4x + 2 + x - 5",
        options: ["5x - 3", "3x - 3", "5x + 7", "4x + 3"],
        correct: 0,
        explain: "4x + x = 5x, 2 - 5 = -3 → 5x - 3."
      },
      {
        q: "Which is the correct expansion of 3(y + 4)?",
        options: ["3y + 4", "3y + 12", "y + 12", "3y + 7"],
        correct: 1,
        explain: "Distribute: 3 × y = 3y, 3 × 4 = 12 → 3y + 12."
      }
    ]
  },
  // ----- NEW CS LESSONS -----
  {
    id: "stem-cs-c2",
    focus: "cs",
    nodeId: "c2",
    title: "Binary Addition & Two's Complement",
    hook: "Computers don't just store numbers — they add them using pure logic. Understanding binary addition reveals why integer overflow crashes rockets and why negative numbers work the way they do in every programming language.",
    concept: "Binary addition works like decimal but you carry when a column sums to 2 (not 10): 0+0=0, 0+1=1, 1+1=0 carry 1, 1+1+1=1 carry 1. For negative integers, computers use two's complement: flip all bits and add 1. The leftmost bit becomes the sign bit (1 = negative). This means a single byte (8 bits) can represent -128 to 127 instead of 0 to 255. The elegant part: addition works the same for positive and negative numbers — no special subtraction circuit needed.",
    workedExamples: [
      {
        problem: "Add binary 1011 (11) + 0110 (6)",
        solution: "10001 (17)",
        explanation: "Line up right-to-left: 1+0=1, 1+1=0 carry 1, 0+1+carry1=0 carry 1, 1+0+carry1=0 carry 1. Final carry = 1. Result: 10001 (which is 16+1=17)."
      },
      {
        problem: "Represent -5 in 8-bit two's complement.",
        solution: "11111011",
        explanation: "Start with +5: 00000101. Flip all bits: 11111010. Add 1: 11111011. That's -5. Verify: add +5 (00000101) and you get 00000000 with a carry — it wraps to zero, which is correct."
      },
      {
        problem: "What happens when you add 127 + 1 in 8-bit signed? (127 = 01111111)",
        solution: "10000000 which equals -128 in two's complement",
        explanation: "01111111 + 00000001 = 10000000. In signed 8-bit, the left bit is the sign. 10000000 represents -128 (the most negative value). This is integer overflow — the result wraps around from +127 to -128. Real bugs: the 1996 Ariane 5 rocket crash (overflow in float-to-int conversion)."
      }
    ],
    tryIt: [
      "Add 1101 (13) + 1010 (10) in binary on paper. Convert the result back to decimal to verify.",
      "Write -3 in 8-bit two's complement: start with +3 (00000011), flip bits, add 1. Double-check by adding +3 and -3 — you should get 0."
    ],
    practice: [
      "Add binary: 1001 + 0111. Convert both to decimal and verify.",
      "What is -8 in 8-bit two's complement?",
      "Add 01010101 + 00110011 in binary. What decimal values are those?",
      "Why does 11111111 represent -1 in signed 8-bit? (Hint: what is -1 in two's complement?)",
      "If you add 64 + 64 (01000000 + 01000000) in 8-bit signed, what do you get? Is this correct?",
      "In 4-bit two's complement, what's the range of representable numbers?"
    ],
    pitfalls: [
      "Forgetting that in two's complement, the most significant bit is 1 for negatives — but 10000000 is -128, not -0.",
      "Trying to add signed and unsigned numbers without knowing which convention the system uses.",
      "Thinking overflow wraps to 0 — in signed, it wraps to the opposite extreme (127+1 = -128).",
      "Forgetting to add the final carry bit when the result needs one more digit."
    ],
    reflectPrompt: "Jot: Explain the 'flip bits and add 1' trick to your past self. Why does it make negative numbers 'just work' with the same addition circuit? When would overflow be dangerous in real software?",
    quiz: [
      {
        q: "Binary addition: 1 + 1 = ?",
        options: ["10", "2", "0", "11"],
        correct: 0,
        explain: "In binary, 1+1 = 0 with a carry of 1, written as 10 (which is decimal 2)."
      },
      {
        q: "What is -6 in 8-bit two's complement?",
        options: ["10000110", "11111010", "10000101", "11111001"],
        correct: 1,
        explain: "+6 = 00000110. Flip: 11111001. Add 1: 11111010."
      },
      {
        q: "What's special about binary addition in two's complement?",
        options: ["You need a separate subtract circuit", "Same circuit works for positive and negative", "It's slower than decimal", "You can't add 1+1"],
        correct: 1,
        explain: "Two's complement's magic: addition hardware doesn't care about signs. The same circuit handles both, which is why every CPU works this way."
      }
    ]
  },
  {
    id: "stem-cs-c3",
    focus: "cs",
    nodeId: "c3",
    title: "How Text Becomes Data: ASCII & Encoding",
    hook: "Every letter, emoji, and character you see on screen is a number under the hood. The difference between 'A' and 'a' is just a single bit flip. Understanding encoding is why you've seen garbled text like Ã© instead of é.",
    concept: "ASCII (American Standard Code for Information Interchange) maps each character to a 7-bit number (0-127). 'A' = 65, 'a' = 97, '0' = 48. The difference between upper and lowercase is exactly 32 — one bit flip. But ASCII only handles English. Unicode assigns every character a unique 'code point' (U+XXXX). UTF-8 is the most common encoding: it uses 1 byte for ASCII characters and 2-4 bytes for everything else (accents, Greek, CJK, emoji). UTF-8's clever design: the first byte tells you how many bytes follow (high bits act as markers).",
    workedExamples: [
      {
        problem: "Decode this ASCII: 72 101 108 108 111",
        solution: "Hello",
        explanation: "Look up each number: 72=H, 101=e, 108=l, 108=l, 111=o. Notice the pattern: lowercase letters start at 97 (a), so 'e' is 97+4=101, 'l' is 97+11=108."
      },
      {
        problem: "Encode 'Cat' in ASCII. Then flip the 3rd bit of 'C' (from the right). What letter do you get?",
        solution: "C=67 (1000011), flip 3rd bit: 1000001 = 65 = 'A'",
        explanation: "C is 67 in binary. Flipping the 3rd bit (counting from right, 0-indexed) changes it to 'A'. This is why single-bit errors in transmission can change letters. ASCII was designed so upper and lowercase differ by exactly bit position 5 (32): 65 (A) vs 97 (a)."
      },
      {
        problem: "The byte sequence 0xE2 0x82 0xAC is a UTF-8 encoded character. The first byte starts with 1110 (0xE0–0xEF), meaning it's a 3-byte sequence. What character is it?",
        solution: "€ (Euro sign, U+20AC)",
        explanation: "0xE2 0x82 0xAC in UTF-8 decodes to code point U+20AC, which is the Euro sign. UTF-8 uses the number of leading 1-bits in the first byte to indicate total bytes: 0xxxxxxx = 1 byte, 110xxxxx = 2 bytes, 1110xxxx = 3 bytes, 11110xxx = 4 bytes. The continuation bytes all start with 10."
      }
    ],
    tryIt: [
      "Write your initials in ASCII decimal (use a table or calculate A=65, B=66, ...). Now add 32 to each — what changed?",
      "The word 'hi' in ASCII is 104 105. Convert to binary. Now change the 4th bit (from right) of the first byte — what did it become?"
    ],
    practice: [
      "What is 'A' in binary ASCII?",
      "HTML shows 'Ã©' instead of 'é'. What likely went wrong?",
      "Why can't 7-bit ASCII represent Chinese characters?",
      "How does UTF-8 decide that a byte is the start of a multi-byte character?",
      "The byte 01000001 is ASCII for what?",
      "What's the difference in decimal between 'M' and 'm'?"
    ],
    pitfalls: [
      "Assuming every file is ASCII — UTF-8 with non-ASCII characters will look like garbage if read as ASCII.",
      "Confusing UTF-8 (encoding) with Unicode (character set). Unicode assigns the number; UTF-8 decides how to store it.",
      "Thinking 'A' is stored as decimal 65 in a file — it's stored as binary 01000001, not the digits '65'.",
      "Treating ASCII 0-31 as printable — those are control characters (null, tab, newline, etc.)."
    ],
    reflectPrompt: "Jot: Describe the difference between 'character set' and 'encoding' in a way your future self would understand. Why does UTF-8 being backward-compatible with ASCII matter for the entire internet?",
    quiz: [
      {
        q: "ASCII value of lowercase 'a' is:",
        options: ["65", "97", "32", "49"],
        correct: 1,
        explain: "'a' = 97 in ASCII. Uppercase 'A' = 65."
      },
      {
        q: "How many bytes does UTF-8 use for a typical English letter?",
        options: ["1", "2", "4", "Depends"],
        correct: 0,
        explain: "UTF-8 uses 1 byte for standard ASCII characters (0-127), preserving backward compatibility."
      },
      {
        q: "A file displays 'SeÃ±or' instead of 'Señor'. What's most likely wrong?",
        options: ["Font missing", "Reading UTF-8 as ASCII/ISO-8859-1", "Corrupted drive", "Wrong keyboard layout"],
        correct: 1,
        explain: "'ñ' (U+00F1) in UTF-8 is two bytes (0xC3 0xB1). When interpreted as a single-byte encoding like Latin-1, those bytes become 'Ã' (0xC3) and '±' (0xB1 = '±' close)."
      }
    ]
  },
  {
    id: "stem-cs-c4",
    focus: "cs",
    nodeId: "c4",
    title: "Boolean Logic & Truth Tables",
    hook: "Every search filter, every if-statement in code, every digital circuit — it's all just AND, OR, and NOT wired together. Boolean logic is the grammar of binary decisions.",
    concept: "Boolean algebra uses only two values: TRUE (1) and FALSE (0). Three basic operations: AND (both must be true), OR (at least one true), NOT (flips the value). Truth tables list every possible input combination and show the output. AND is like multiplication (0×0=0, 1×1=1), OR is like addition with saturating (1+1=1). De Morgan's Laws: NOT(A AND B) = (NOT A) OR (NOT B) — important for simplifying logic and writing clean code conditions.",
    workedExamples: [
      {
        problem: "Build a truth table for A AND (NOT B). Inputs: A=1, B=0",
        solution: "A=1, B=0 → NOT B = 1, so A AND 1 = 1",
        explanation: "First compute NOT B: 0→1. Then AND with A: 1 AND 1 = 1. The full truth table has 4 rows: (0,0)→0, (0,1)→0, (1,0)→1, (1,1)→0."
      },
      {
        problem: "Simplify: NOT (A OR B) using De Morgan's Law.",
        solution: "(NOT A) AND (NOT B)",
        explanation: "De Morgan's first law: the complement of a union is the intersection of complements. In English: 'not (this or that)' is the same as 'not this and not that'. If it's false that 'it's raining OR it's cold', then it's both NOT raining AND NOT cold."
      },
      {
        problem: "Evaluate: (1 OR 0) AND (NOT 0)",
        solution: "1 AND 1 = 1",
        explanation: "Order: parentheses first. 1 OR 0 = 1. NOT 0 = 1. Then 1 AND 1 = 1."
      },
      {
        problem: "Write a boolean expression that is TRUE only when A and B are different (XOR).",
        solution: "(A AND NOT B) OR (NOT A AND B)",
        explanation: "XOR (exclusive OR) is TRUE when exactly one input is TRUE. Two cases: A is TRUE and B is FALSE, or A is FALSE and B is TRUE. Combine them with OR. This is why XOR works as a 'difference detector' — used in binary addition circuits (the sum bit is exactly A XOR B)."
      }
    ],
    tryIt: [
      "Draw a truth table for A OR (B AND C). How many rows? (Hint: 3 inputs = 2^3 rows.)",
      "Write a boolean expression that outputs TRUE when A is TRUE and B is FALSE, OR when C is TRUE."
    ],
    practice: [
      "Build a truth table for A AND B (2 inputs, 4 rows).",
      "What is NOT (1 AND 0)?",
      "Simplify: NOT (A AND B) using De Morgan's.",
      "Write an expression that's TRUE when at least two of A,B,C are TRUE.",
      "Evaluate: (0 OR 1) AND (1 OR 0) AND (NOT 0)",
      "In a programming language, why might you write if (!(age < 18)) instead of if (age >= 18)? Are they equivalent?"
    ],
    pitfalls: [
      "Confusing OR with XOR: OR is true when at least one is true (including both), XOR is true when exactly one is true.",
      "Forgetting to apply NOT to both parts when using De Morgan's: NOT(A OR B) = NOT A AND NOT B, not NOT A OR NOT B.",
      "Applying AND before OR without parentheses — AND has higher precedence, just like multiplication before addition.",
      "Building a truth table with too few rows: N inputs = 2^N combinations, not N."
    ],
    reflectPrompt: "Jot: How does De Morgan's Law show up in everyday thinking? For example, 'it's not the case that I'm tired OR hungry' means what exactly? How could knowing this help you debug a confusing if-statement?",
    quiz: [
      {
        q: "NOT (1 AND 0) = ?",
        options: ["0", "1", "UNDEFINED", "Depends"],
        correct: 1,
        explain: "1 AND 0 = 0, then NOT 0 = 1."
      },
      {
        q: "De Morgan's Law: NOT(A OR B) is equivalent to:",
        options: ["NOT A OR NOT B", "NOT A AND NOT B", "A AND B", "NOT(A AND B)"],
        correct: 1,
        explain: "NOT(A OR B) = (NOT A) AND (NOT B). The 'or' flips to 'and' when you distribute the NOT."
      },
      {
        q: "How many rows in a truth table for 4 boolean inputs?",
        options: ["4", "8", "16", "32"],
        correct: 2,
        explain: "N inputs = 2^N combinations. 2^4 = 16 rows."
      }
    ]
  },
  // ── Math: Negative Numbers & Number Line ──
  {
    id: "stem-math-m6",
    focus: "math",
    nodeId: "m6",
    title: "Negative Numbers & The Number Line",
    hook: "The number line is the most important diagram in all of math. Once you own it, negatives, subtraction, and even complex numbers make sense.",
    concept: "Think of the number line as a thermometer that extends below zero. Every number has a position. Moving right = increasing, moving left = decreasing. Two negatives make a positive because a 'double reverse' on the line brings you back to the original direction.",
    workedExamples: [
      { problem: "Place on a number line: -4, 0, 3, -1. What's the distance between -4 and 3?", solution: "Distance = 3 - (-4) = 7 units apart", explanation: "On a number line, the distance between two points is always |a - b|. From -4 to 3 is 7 steps right. Distance is always positive." },
      { problem: "Evaluate: -2 - (-5)", solution: "-2 + 5 = 3", explanation: "Subtracting a negative is the same as adding. Think: if you owe $2 (=-2) and someone forgives a $5 debt (= -(-5)), you now have $3." },
      { problem: "What is -7 + 4 on the number line?", solution: "-3 (start at -7, move 4 right)", explanation: "Start at -7. Adding 4 means moving 4 steps to the right. You land at -3. The number line makes this visual." }
    ],
    tryIt: [
      { prompt: "Draw a number line from -5 to 5. Mark -3 and 2. What's the distance between them?", solution: "2 - (-3) = 5 units", explanation: "Distance = absolute difference. 2 - (-3) = 2 + 3 = 5." },
      { prompt: "Compute: -10 - (-3) + 6", solution: "-10 + 3 + 6 = -1", explanation: "Step by step: -10 - (-3) = -10 + 3 = -7. Then -7 + 6 = -1." }
    ],
    practice: ["Evaluate: 8 - (-2) - 5", "What is the distance between -6 and 4 on the number line?", "Simplify: -3 + (-7) - (-2)", "A submarine is at -200 meters. It descends 50 more meters, then ascends 120. Where is it?", "Is -(-5) the same as 5? Explain why."],
    pitfalls: ["Thinking subtracting a negative is the same as subtracting: -5 - (-3) = -2, not -8.", "Mixing up 'greater than' with 'more positive': -3 is greater than -5 even though 5 > 3.", "Forgetting that distance is always positive, even if both numbers are negative."],
    reflectPrompt: "Jot: How does the number line model help you think about debts, temperature, or elevation? Can you think of a real situation where subtracting a negative happens?",
    quiz: [
      { q: "|-8 - 2| = ?", options: ["-10", "-6", "6", "10"], correct: 3, explain: "-8 - 2 = -10, and |-10| = 10. Distance from -8 to 2 is 10." },
      { q: "Which is greater: -1 or -10?", options: ["-1", "-10", "Equal", "Depends"], correct: 0, explain: "-1 is to the right of -10 on the number line. -1 > -10." },
      { q: "A temperature rises from -5°C to 3°C. The change is:", options: ["-8°C", "-2°C", "2°C", "8°C"], correct: 3, explain: "3 - (-5) = 3 + 5 = 8°C rise." }
    ]
  },
  // ── Math: Order of Operations (PEMDAS) ──
  {
    id: "stem-math-m7",
    focus: "math",
    nodeId: "m7",
    title: "Order of Operations (PEMDAS)",
    hook: "Math has grammar just like English. PEMDAS is the grammar that prevents ambiguity — without it, 2 + 3 × 4 could be 20 or 14.",
    concept: "PEMDAS: Parentheses first, then Exponents, then Multiplication and Division (left to right), then Addition and Subtraction (left to right). Think of it as a priority ladder: brackets > powers > multiply/divide > add/subtract. Same priority = left to right.",
    workedExamples: [
      { problem: "Simplify: 2 + 3 × 4", solution: "2 + 12 = 14", explanation: "Multiplication before addition. 3 × 4 = 12 first, then 2 + 12 = 14. Without this rule, you'd get 20 (wrong)." },
      { problem: "Simplify: (8 - 3) × 2 + 6 ÷ 3", solution: "5 × 2 + 2 = 10 + 2 = 12", explanation: "Parentheses first: 8-3 = 5. Then multiply/divide left to right: 5×2 = 10, 6÷3 = 2. Then add: 10+2 = 12." },
      { problem: "Simplify: 4² - 3 × (2 + 1)", solution: "16 - 3 × 3 = 16 - 9 = 7", explanation: "Parentheses first: 2+1 = 3. Exponent: 4² = 16. Multiply: 3×3 = 9. Subtract: 16-9 = 7." }
    ],
    tryIt: [
      { prompt: "Simplify: 3 × 2² + 4 ÷ 2", solution: "3 × 4 + 2 = 12 + 2 = 14", explanation: "Exponent first: 2² = 4. Then multiply/divide left to right: 3×4 = 12, 4÷2 = 2. Then add: 12+2 = 14." },
      { prompt: "Add parentheses to make 3 + 4 × 2 = 14. Then to make it = 20.", solution: "(3+4)×2 = 14; 3+4×2 = 11 normally", explanation: "With PEMDAS, 3+4×2 = 3+8 = 11. Parentheses override: (3+4)×2 = 7×2 = 14." }
    ],
    practice: ["Simplify: 10 - 2 × 3 + 4", "Simplify: (5 + 3) × 2 - 8 ÷ 4", "Simplify: 6 ÷ 2 × (1 + 2)", "Simplify: 2³ + 4 × 3 - 10 ÷ 5", "Simplify: 100 - 3 × (4 + 2²)"],
    pitfalls: ["Doing everything left to right instead of PEMDAS: 8 ÷ 2 × 4 = 16 (left to right), not 1.",
      "Forgetting that multiply/divide are same priority (left to right). Same for add/subtract.",
      "Thinking PEMDAS means multiply before divide always — it's left to right within M/D and A/S pairs."],
    reflectPrompt: "Jot: Can you think of a real-life situation where order matters? Like putting on socks before shoes — what happens if you reverse the order? How is PEMDAS like a recipe?",
    quiz: [
      { q: "2 + 3 × 4 = ?", options: ["14", "20", "24", "9"], correct: 0, explain: "PEMDAS: multiply first. 3×4=12, then 2+12=14." },
      { q: "(5 + 1)² - 10 = ?", options: ["26", "36", "20", "6"], correct: 0, explain: "Parentheses: 5+1=6. Exponent: 6²=36. Subtract: 36-10=26." },
      { q: "8 ÷ 2 × 4 = ?", options: ["1", "8", "16", "4"], correct: 2, explain: "Left to right: 8÷2=4, then 4×4=16. M/D are same priority." }
    ]
  },
  // ── Math: Exponents & Powers ──
  {
    id: "stem-math-m8",
    focus: "math",
    nodeId: "m8",
    title: "Exponents & Powers",
    hook: "Exponents are 'repeated multiplication' — compact notation for big numbers. They're the engine behind compound interest, scientific notation, and Moore's Law.",
    concept: "An exponent bⁿ means multiply b by itself n times. 2³ = 2×2×2 = 8. The base b is the number being multiplied, the exponent n says how many times. Special cases: anything to the 0 power is 1 (b⁰ = 1). Negative exponents mean 1/bⁿ.",
    workedExamples: [
      { problem: "Simplify: 2³ × 2²", solution: "2³⁺² = 2⁵ = 32", explanation: "When multiplying same base, ADD exponents. 2³ × 2² = (2×2×2) × (2×2) = 2⁵. This is the product rule." },
      { problem: "Simplify: (3²)³", solution: "3²ˣ³ = 3⁶ = 729", explanation: "When raising a power to a power, MULTIPLY exponents. (3²)³ = 3² × 3² × 3² = 3⁶." },
      { problem: "Simplify: 4⁰ + 5¹", solution: "1 + 5 = 6", explanation: "Anything to power 0 = 1. 5¹ = 5. Powers of 1 are the base itself." }
    ],
    tryIt: [
      { prompt: "Simplify: 2⁵ ÷ 2²", solution: "2³ = 8", explanation: "When dividing same base, SUBTRACT exponents: 2⁵⁻² = 2³ = 8." },
      { prompt: "What is 10³ × 10⁻³?", solution: "10⁰ = 1", explanation: "3 + (-3) = 0. Anything to 0 = 1. This is why 10³ × 0.001 = 1." }
    ],
    practice: ["Simplify: 2⁴ × 2¹", "Simplify: (5²)⁴", "Simplify: 3⁵ ÷ 3²", "What is 2⁰ + 3⁰ + 4⁰?", "Write 1,000,000 as a power of 10.", "A bacteria doubles every hour. Starting with 1, how many after 6 hours?"],
    pitfalls: ["Confusing 2³ = 6 (it's 8, because 2×2×2, not 2×3). Exponents ≠ multiplication.", "Adding instead of multiplying exponents: (2³)² = 2⁶, not 2⁵.", "Forgetting the zero exponent rule: 5⁰ = 1, not 0."],
    reflectPrompt: "Jot: Exponents describe growth. Can you think of something that grows exponentially vs linearly? (Money, followers, virus spread, tree height?) What changes when growth becomes exponential?",
    quiz: [
      { q: "2⁵ = ?", options: ["10", "25", "32", "64"], correct: 2, explain: "2×2×2×2×2 = 32." },
      { q: "10⁴ = ?", options: ["100", "1,000", "10,000", "100,000"], correct: 2, explain: "10⁴ = 10×10×10×10 = 10,000. The exponent tells the number of zeros." },
      { q: "(5⁰) × 5² = ?", options: ["0", "5", "25", "50"], correct: 2, explain: "5⁰ = 1, so 1 × 5² = 1 × 25 = 25." }
    ]
  },
  // ── Math: Intro to Solving Equations ──
  {
    id: "stem-math-m9",
    focus: "math",
    nodeId: "m9",
    title: "Intro to Solving Equations",
    hook: "Equations are a balance scale. Whatever you do to one side, you MUST do to the other. This single rule unlocks all of algebra.",
    concept: "An equation says two expressions are equal, like x + 3 = 7. Solving means finding the value of x that makes it true. The golden rule: do the same operation to BOTH sides. Inverse operations undo each other: addition undoes subtraction, multiplication undoes division.",
    workedExamples: [
      { problem: "Solve for x: x + 5 = 12", solution: "x = 7", explanation: "Subtract 5 from both sides: x + 5 - 5 = 12 - 5, so x = 7. Check: 7 + 5 = 12 ✓" },
      { problem: "Solve for x: 3x = 15", solution: "x = 5", explanation: "Divide both sides by 3: 3x/3 = 15/3, so x = 5. Check: 3 × 5 = 15 ✓" },
      { problem: "Solve for x: 2x + 3 = 11", solution: "x = 4", explanation: "Subtract 3 from both sides: 2x = 8. Then divide both by 2: x = 4. Undo addition BEFORE multiplication." }
    ],
    tryIt: [
      { prompt: "Solve: x - 7 = 3", solution: "x = 10", explanation: "Add 7 to both sides: x - 7 + 7 = 3 + 7, so x = 10." },
      { prompt: "Solve: 4x = 20", solution: "x = 5", explanation: "Divide both sides by 4: 4x/4 = 20/4, so x = 5." },
      { prompt: "Solve: 5x - 2 = 13", solution: "x = 3", explanation: "Add 2: 5x = 15. Divide by 5: x = 3." }
    ],
    practice: ["Solve: x + 8 = 15", "Solve: 6x = 42", "Solve: 3x + 1 = 10", "Solve: 2x - 5 = 9", "Solve: x/4 = 6", "A number times 3 plus 2 equals 14. What is the number?"],
    pitfalls: ["Only doing the operation to one side: x + 3 = 7 → x + 3 - 3 = 7 (need to subtract from 7 too).", "Doing operations in the wrong order: undo addition/subtraction first, then multiplication/division.", "Forgetting to check your answer by plugging it back in."],
    reflectPrompt: "Jot: How is solving an equation like unwrapping a present? What's the 'outer layer' and what's the 'inner layer'? When would you use this in real life?",
    quiz: [
      { q: "Solve: x + 6 = 10", options: ["4", "6", "16", "60"], correct: 0, explain: "x = 10 - 6 = 4." },
      { q: "Solve: 4x = 24", options: ["6", "8", "20", "28"], correct: 0, explain: "x = 24 / 4 = 6." },
      { q: "Solve: 2x + 5 = 13", options: ["4", "6", "8", "9"], correct: 0, explain: "2x = 13 - 5 = 8. x = 8 / 2 = 4." }
    ]
  },
  // ── Math: Decimals & Rounding ──
  {
    id: "stem-math-m10",
    focus: "math",
    nodeId: "m10",
    title: "Decimals & Rounding",
    hook: "Decimals are just fractions written differently. Money, measurements, and data all use decimals — you can't go a day without them.",
    concept: "Decimals extend the place value system to the right of the decimal point. The first digit is tenths, then hundredths, thousandths, etc. Rounding means finding the nearest value at a given precision — useful for estimation and avoiding false precision.",
    workedExamples: [
      { problem: "Write 3/4 as a decimal.", solution: "0.75", explanation: "3 ÷ 4 = 0.75. The fraction means 'divide numerator by denominator.'" },
      { problem: "Round 3.14159 to 2 decimal places.", solution: "3.14", explanation: "Look at the third decimal digit (1). Since 1 < 5, round DOWN: 3.14." },
      { problem: "Multiply: 0.2 × 0.3", solution: "0.06", explanation: "Multiply as whole numbers: 2×3=6. Count decimal places: 0.2 has 1, 0.3 has 1, total 2. Place decimal: 0.06." }
    ],
    tryIt: [
      { prompt: "Write 0.125 as a fraction in simplest form.", solution: "1/8", explanation: "0.125 = 125/1000. Divide by 125: 1/8." },
      { prompt: "Round 7.649 to 1 decimal place.", solution: "7.6", explanation: "Second decimal is 4 < 5, round down: 7.6." }
    ],
    practice: ["Write 0.4 as a fraction.", "Write 5/8 as a decimal.", "Round 2.71828 to 3 decimal places.", "Multiply: 0.6 × 0.7", "Add: 1.25 + 2.75", "Divide: 1 ÷ 4 (as decimal)"],
    pitfalls: ["Adding zeros in the wrong place: 0.2 × 0.3 = 0.06, not 0.6.", "Forgetting to round up when the next digit is 5 or more.", "Confusing 0.5 (one half) with 0.05 (one twentieth)."],
    reflectPrompt: "Jot: Where do decimals show up in your daily life? Money, grades, measurements? Why do we round numbers instead of always using exact values?",
    quiz: [
      { q: "1/4 as a decimal is:", options: ["0.4", "0.25", "0.5", "2.5"], correct: 1, explain: "1 ÷ 4 = 0.25." },
      { q: "Round 5.678 to 1 decimal place:", options: ["5.6", "5.7", "5.68", "5.8"], correct: 1, explain: "Second decimal is 7 ≥ 5, round up: 5.7." },
      { q: "0.3 × 0.4 = ?", options: ["0.12", "1.2", "0.012", "12"], correct: 0, explain: "3×4=12, 2 decimal places: 0.12." }
    ]
  },
  // ── Math: Factors, Multiples & Primes ──
  {
    id: "stem-math-m11",
    focus: "math",
    nodeId: "m11",
    title: "Factors, Multiples & Divisibility",
    hook: "Every number is built from smaller numbers. Factoring is like discovering what LEGO bricks make up a number — and it's the key to fractions, simplification, and cryptography.",
    concept: "Factors divide a number evenly (no remainder). 12's factors: 1,2,3,4,6,12. Multiples: 12's multiples are 12,24,36... A prime has exactly 2 factors (1 and itself). GCF = Greatest Common Factor. LCM = Least Common Multiple.",
    workedExamples: [
      { problem: "List all factors of 24.", solution: "1,2,3,4,6,8,12,24", explanation: "Check each number from 1: 1×24, 2×12, 3×8, 4×6. When pairs start repeating, done." },
      { problem: "Find the GCF of 12 and 18.", solution: "6", explanation: "12 factors: 1,2,3,4,6,12. 18 factors: 1,2,3,6,9,18. Largest shared: 6." },
      { problem: "Find the LCM of 4 and 6.", solution: "12", explanation: "Multiples of 4: 4,8,12,16... Multiples of 6: 6,12,18... Smallest shared: 12." }
    ],
    tryIt: [
      { prompt: "Is 53 prime? Test divisors up to √53.", solution: "Yes, 53 is prime", explanation: "Divisors to check: 2,3,5,7. None divide evenly, so it's prime." },
      { prompt: "Find the GCF of 16 and 24.", solution: "8", explanation: "16: 1,2,4,8,16. 24: 1,2,3,4,6,8,24. Greatest shared: 8." }
    ],
    practice: ["List all factors of 36.", "Is 51 prime? Show work.", "Find the GCF of 15 and 25.", "Find the LCM of 6 and 8.", "What's the smallest prime number?", "Every even > 2 is sum of two primes. Check: 10 = ?"],
    pitfalls: ["Thinking 1 is prime — it needs exactly 2 factors, 1 only has 1.", "Confusing factors and multiples: 12 is a multiple of 4, 4 is a factor of 12.", "Forgetting to only test up to √n for primality."],
    reflectPrompt: "Jot: Why do we care about primes? Every number breaks down into primes uniquely — like a DNA fingerprint. Why does this matter for cryptography?",
    quiz: [
      { q: "Which is NOT a factor of 24?", options: ["3", "8", "12", "10"], correct: 3, explain: "24÷10 = 2.4, not a whole number." },
      { q: "GCF of 18 and 30:", options: ["3", "6", "9", "18"], correct: 1, explain: "18: 1,2,3,6,9,18. 30: 1,2,3,5,6,10,15,30. Largest shared: 6." },
      { q: "LCM of 3 and 5:", options: ["8", "15", "3", "5"], correct: 1, explain: "3: 3,6,9,12,15. 5: 5,10,15. Smallest shared: 15." }
    ]
  },
  // ── CS: Variables & Assignment ──
  {
    id: "stem-cs-c5",
    focus: "cs",
    nodeId: "c5",
    title: "Variables & Assignment",
    hook: "Variables are named boxes that hold values. Every program is just moving and transforming data between these boxes.",
    concept: "A variable is a named container for data. x = 5 means 'store 5 in the box labeled x'. You can read, overwrite, or use it in expressions. Unlike math, '=' in programming means assignment (store), not equality.",
    workedExamples: [
      { problem: "Trace: x=10; y=x+5; x=20; What is y?", solution: "y=15", explanation: "When y=x+5 runs, x is 10, so y=15. Changing x to 20 later doesn't change y." },
      { problem: "Swap a=3, b=7 to a=7, b=3.", solution: "temp=a; a=b; b=temp", explanation: "Save a in temp first, then overwrite a with b, then put saved value into b." },
      { problem: "What's wrong with: 5 = x?", solution: "Can't assign to a literal", explanation: "Left side of = must be a variable name. 5 is a literal — you can't 'store into 5'." }
    ],
    tryIt: [
      { prompt: "Trace: count=0; count=count+1; count=count+1; count?", solution: "count=2", explanation: "0→1→2. This is how counters work." },
      { prompt: "Why use descriptive variable names?", solution: "Readability & debugging", explanation: "'totalScore' is self-documenting. 'x' tells you nothing." }
    ],
    practice: ["Trace: x=2; y=x*3; x=y+1; What are x and y?", "Write code to store your age, then compute next year.", "If a=5 and b=a, then a=10, what is b?", "Difference between x=5 and x==5?", "Swap without temp (hint: add/subtract trick)."],
    pitfalls: ["Thinking = means 'equals' — it means 'store into'.", "Reassignment destroys old value permanently.", "Using unclear names like x,y,z everywhere."],
    reflectPrompt: "Jot: Variables are labeled jars on a shelf. Label doesn't change, contents can. How is this different from math variables (unknown fixed values)?",
    quiz: [
      { q: "After x=7; x=x+1, x is:", options: ["7", "8", "71", "NaN"], correct: 1, explain: "x = 7 + 1 = 8." },
      { q: "After a=5; b=a; a=10, b is:", options: ["5", "10", "15", "Undefined"], correct: 0, explain: "b captured 5 at assignment. Later a change doesn't affect b." },
      { q: "Which is a valid variable name?", options: ["2things", "my_var", "my-var", "my var"], correct: 1, explain: "Can contain underscores, can't start with number or contain spaces/hyphens." }
    ]
  },
  // ── CS: Conditionals (if/else) ──
  {
    id: "stem-cs-c6",
    focus: "cs",
    nodeId: "c6",
    title: "Conditionals: If / Else",
    hook: "Programs make decisions. If raining, take umbrella. If coupon, apply discount. Conditionals are how code responds to different situations.",
    concept: "An if-statement runs code only when a condition is true. if (condition) { ... } else { ... }. Comparisons: == (equals), != (not equals), <, >, <=, >=. Else-if chains handle multiple cases. Conditions are boolean (true/false) expressions.",
    workedExamples: [
      { problem: "temp=30: if(temp>25) print('Hot') else print('Cool')", solution: "'Hot'", explanation: "30>25 is TRUE, if-block runs. If temp=20, would print 'Cool'." },
      { problem: "Grade chain: ≥90→A, ≥80→B, ≥70→C, else F.", solution: "if(grade>=90)'A' else if(grade>=80)'B' else if(grade>=70)'C' else'F'", explanation: "Check highest first. Once true, rest skipped." },
      { problem: "What's wrong: if(x = 10)?", solution: "Using = instead of ==", explanation: "x=10 is assignment, not comparison. Use == for equality check." }
    ],
    tryIt: [
      { prompt: "Check if a number is even.", solution: "if(n%2==0)'even' else 'odd'", explanation: "% gives remainder. n%2==0 means even." },
      { prompt: "Output if age=17: if(age>=18)'Adult' else 'Minor'?", solution: "'Minor'", explanation: "17>=18 is FALSE, else-block runs." }
    ],
    practice: ["Write: positive if >0, negative if <0, zero otherwise.", "if(x=-5): if(x>0) 'Go' else 'Stop'?", "Write: can vote if age>=18 AND citizen.", "Debug: if(temperature=100) 'Boiling'.", "Traffic light: red→stop, yellow→slow, green→go."],
    pitfalls: ["Using = instead of == (assignment vs comparison).", "Forgetting the else case.", "Checking wrong order — test most specific first.", "Writing if(x==true) when if(x) works."],
    reflectPrompt: "Jot: Every decision in code is an if-statement. Three daily decisions that are if-else chains? (If alarm, wake up; else, keep sleeping.)",
    quiz: [
      { q: "score=75: if(score>=90)'A' else if(score>=80)'B' else if(score>=70)'C' else'F'", options: ["A", "B", "C", "F"], correct: 2, explain: "75>=90? No. 75>=80? No. 75>=70? Yes → C." },
      { q: "Opposite of x > 5:", options: ["x<5", "x<=5", "x==5", "x!=5"], correct: 1, explain: "If x not greater than 5, then x ≤ 5." },
      { q: "Which checks equality?", options: ["=", "==", "!=", "==="], correct: 1, explain: "== is equality. = is assignment." }
    ]
  },
  // ── CS: Loops ──
  {
    id: "stem-cs-c7",
    focus: "cs",
    nodeId: "c7",
    title: "Loops: Doing Things Repeatedly",
    hook: "Computers are great at repetition. Loops run code many times — searching, counting, processing thousands in milliseconds.",
    concept: "A for-loop runs a known number of times: for(i=0; i<5; i++). A while-loop runs while condition is true: while(x>0). The counter tracks progress. Loops need a terminating condition — or they run forever.",
    workedExamples: [
      { problem: "Trace: sum=0; for(i=1; i<=3; i++) { sum=sum+i } => sum?", solution: "6", explanation: "i=1: sum=1. i=2: sum=3. i=3: sum=6. i=4 stops. 1+2+3=6." },
      { problem: "Loop that prints 'Hello' 5 times.", solution: "for(i=0; i<5; i++) { print('Hello') }", explanation: "i=0..4 (5 times). Stops when i=5 (5<5 false)." },
      { problem: "while(true) { print('running') } — problem?", solution: "Infinite loop!", explanation: "true is always true. Needs a way to make condition false, or a 'break'." }
    ],
    tryIt: [
      { prompt: "Print 5 down to 1.", solution: "for(i=5; i>=1; i--) { print(i) }", explanation: "Start 5, stop when i<1, count DOWN." },
      { prompt: "n=16; while(n>1){n=n/2; count++} => count?", solution: "4", explanation: "16→8(1), 8→4(2), 4→2(3), 2→1(4). n=1 stops." }
    ],
    practice: ["Add numbers 1 to 10.", "Print even numbers 2 to 20.", "How many: for(i=0; i<=10; i+=2)?", "Divide n by 2 until 1, count steps.", "For vs while — when use which?"],
    pitfalls: ["Off-by-one: i<5 runs 5 times (0-4), i<=5 runs 6.", "Infinite loops: forgot to update counter.", "Starting at 1 instead of 0 (arrays start at 0)."],
    reflectPrompt: "Jot: Loops automate repetition. What repetitive tasks in your life could be 'looped'? How does knowing about loops change how you think about doing the same thing many times?",
    quiz: [
      { q: "How many: for(i=0; i<3; i++)", options: ["2", "3", "4", "Infinite"], correct: 1, explain: "i=0,1,2 (3 times). i=3 stops." },
      { q: "sum=0; for(i=1; i<=4; i++){sum+=i} => sum?", options: ["4", "10", "16", "24"], correct: 1, explain: "1+2+3+4=10." },
      { q: "i++ means:", options: ["Add 1 to i", "Multiply i", "Check i>0", "Print i"], correct: 0, explain: "i++ is shorthand for i = i+1." }
    ]
  },
  // ── CS: Functions ──
  {
    id: "stem-cs-c8",
    focus: "cs",
    nodeId: "c8",
    title: "Functions: Reusable Code Blocks",
    hook: "Functions are the ultimate building block. Write code once, name it, use it everywhere. Every program is functions calling functions.",
    concept: "A function is a named block of reusable code. It takes inputs (parameters), does something, and optionally returns a result. function add(a,b) { return a+b }. Functions prevent repetition and let you think at a higher level.",
    workedExamples: [
      { problem: "Function double(x) { return x*2 }. Call double(4).", solution: "8", explanation: "Parameter x becomes 4. Returns 4*2=8." },
      { problem: "function greet(name) { return 'Hello, '+name }. greet('Alice')", solution: "'Hello, Alice'", explanation: "Parameter 'name' gets 'Alice'. Combines strings and returns." },
      { problem: "Why functions? Area of 3 circles vs one function.", solution: "function circleArea(r){return pi*r*r}. Call 3 times.", explanation: "Eliminates repetition. Change formula once, not every usage." }
    ],
    tryIt: [
      { prompt: "Write isEven(n). Call isEven(5).", solution: "function isEven(n){return n%2==0} → false", explanation: "5%2=1, not 0, returns false." },
      { prompt: "add(2,3) returns 5. multiply(add(2,3),4) = ?", solution: "multiply(5,4) = 20", explanation: "Inner function evaluated first: add(2,3)=5. Then multiply(5,4)=20." }
    ],
    practice: ["Write 'square' function.", "Write 'max' function (two numbers, return larger).", "function mystery(x){return x*2+1;} mystery(5)?", "Write celsiusToFahrenheit(c).", "Why is 'return' important?"],
    pitfalls: ["Confusing parameters (inputs) vs return (output).", "Forgetting the return statement — function runs but nothing comes back.", "Calling greet vs greet() — first gives the function itself, not its result."],
    reflectPrompt: "Jot: Functions are like a recipe in a cookbook. Same recipe, different ingredients. What 'functions' are in your life? (Morning routine = function: no inputs, outputs 'ready').",
    quiz: [
      { q: "add(3,7) returns:", options: ["37", "10", "21", "Error"], correct: 1, explain: "3+7=10." },
      { q: "Function without return does what?", options: ["Returns 0", "Returns undefined", "Crashes", "Skips"], correct: 1, explain: "No return statement → default 'nothing' value." },
      { q: "Key benefit of functions?", options: ["Reusability", "Less memory", "Faster", "No bugs"], correct: 0, explain: "Write once, reuse everywhere. Also organizes code." }
    ]
  },
  {
    id: "stem-science-s1",
    focus: "science",
    title: "Density — Why Things Float or Sink",
    hook: "Density is the quiet rule behind ships, balloons, and oil slicks. Once it clicks, a huge amount of the physical world stops being mysterious.",
    concept: "Density is how much mass is packed into a space: density = mass ÷ volume (often g/cm³). Same size but more mass means denser. An object floats in a fluid when it is less dense than that fluid, and sinks when it is denser. Density is a ratio — it does not change when you cut an object in half (both mass and volume halve).",
    workedExamples: [
      {
        problem: "A block has mass 200 g and volume 100 cm³. What is its density?",
        solution: "200 ÷ 100 = 2 g/cm³",
        explanation: "Density = mass ÷ volume. Divide grams by cubic centimetres: 200/100 = 2 g/cm³. Units travel with the numbers — g/cm³."
      },
      {
        problem: "Water is 1.0 g/cm³. Will the 2 g/cm³ block above float?",
        solution: "No — it sinks.",
        explanation: "It is denser than water (2 > 1.0), so it sinks. Floating needs the object to be LESS dense than the fluid."
      },
      {
        problem: "Oil has density 0.9 g/cm³. Does oil float on water (1.0 g/cm³)?",
        solution: "Yes — oil floats.",
        explanation: "0.9 < 1.0, so oil is less dense than water and sits on top. That is why a spill spreads across the surface."
      }
    ],
    tryIt: [
      {
        prompt: "A rock has mass 540 g and volume 200 cm³. Find its density. Will it sink in water?",
        solution: "540 ÷ 200 = 2.7 g/cm³ — it sinks.",
        explanation: "2.7 g/cm³ is well above water's 1.0, so the rock sinks. (2.7 is, in fact, about the density of typical crustal rock.)"
      },
      {
        prompt: "You halve the rock. What is the density of each half? Why?",
        solution: "Still 2.7 g/cm³.",
        explanation: "Density is a ratio. Halving the rock halves BOTH mass and volume (270 g ÷ 100 cm³ = 2.7), so the ratio is unchanged. Density is a property of the material, not the amount."
      }
    ],
    practice: [
      {
        prompt: "Mass 50 g, volume 25 cm³. Density?",
        solution: "2 g/cm³",
        explanation: "50 ÷ 25 = 2 g/cm³."
      },
      {
        prompt: "A 300 cm³ object floats in water. Its mass is 250 g. Is that consistent? (water = 1.0 g/cm³)",
        solution: "Density 250/300 ≈ 0.83 g/cm³ < 1.0 — yes, it floats. Consistent.",
        explanation: "0.83 g/cm³ is less than water's 1.0, so floating is exactly what we'd expect."
      },
      {
        prompt: "Why does a steel ship float even though steel (≈7.8 g/cm³) is far denser than water?",
        solution: "Its overall (average) density is low because it's mostly air inside.",
        explanation: "Float/sink depends on the object's AVERAGE density. A hull shaped to enclose lots of air spreads the mass over a huge volume, dropping the average below 1.0 g/cm³."
      },
      {
        prompt: "Convert: an object is 1500 g and 0.5 L (500 cm³). Density in g/cm³?",
        solution: "1500 ÷ 500 = 3 g/cm³",
        explanation: "First make units match: 0.5 L = 500 cm³. Then 1500/500 = 3 g/cm³. Unit conversion before dividing is the usual trap."
      }
    ],
    pitfalls: [
      "Thinking heavier always sinks — it's about density (mass per volume), not total mass.",
      "Forgetting to match units (L vs cm³, kg vs g) before dividing.",
      "Believing cutting an object changes its density — it doesn't; density is a material property."
    ],
    reflectPrompt: "In your own words: what does density measure, and what's the single rule that decides whether something floats? Give one real example.",
    quiz: [
      {
        q: "Density is defined as…",
        options: ["mass × volume", "mass ÷ volume", "volume ÷ mass", "mass + volume"],
        correct: 1,
        explain: "Density = mass ÷ volume — how much mass per unit of space.",
        topic: "definition"
      },
      {
        q: "An object floats in a fluid when it is…",
        options: ["heavier than the fluid", "less dense than the fluid", "denser than the fluid", "the same shape as the container"],
        correct: 1,
        explain: "Less dense than the fluid → it floats. Denser → it sinks.",
        topic: "float-sink"
      }
    ]
  },
  {
    id: "stem-science-s2",
    focus: "science",
    title: "Energy — It Changes Form, It Doesn't Vanish",
    hook: "Every motor, muscle, and meal is energy moving from one form to another. The conservation rule is one of the most powerful ideas in all of science.",
    concept: "Energy is the capacity to do work — to make something move or change. It comes in forms: kinetic (motion), potential (stored, e.g. height or a stretched spring), thermal (heat), chemical (fuel, food), electrical, and more. The key law: energy is conserved — it is never created or destroyed, only transformed from one form to another. When something seems to 'lose' energy, it usually became heat.",
    workedExamples: [
      {
        problem: "A ball is held high, then dropped. Name the energy transformation as it falls.",
        solution: "Gravitational potential energy → kinetic energy.",
        explanation: "Up high it has stored (potential) energy from its height. As it falls, that converts into energy of motion (kinetic). Total stays the same until it hits the ground."
      },
      {
        problem: "Where does the kinetic energy go when the ball lands and stops?",
        solution: "Into heat (and a little sound).",
        explanation: "Energy isn't destroyed when the ball stops — it's transformed into thermal energy (the ball and ground warm slightly) and sound. Conservation still holds."
      },
      {
        problem: "A phone battery powers the screen. Trace the energy forms.",
        solution: "Chemical → electrical → light (+ heat).",
        explanation: "Stored chemical energy in the battery becomes electrical energy, which the screen turns into light — with some lost as heat (why phones warm up)."
      }
    ],
    tryIt: [
      {
        prompt: "A car brakes to a stop. What happens to its kinetic energy?",
        solution: "It becomes heat in the brakes (and tyres/road).",
        explanation: "Friction converts the car's motion energy into thermal energy — brake discs get hot. The energy didn't disappear; it changed form."
      },
      {
        prompt: "Name the energy transformation when you eat food and then run.",
        solution: "Chemical (food) → kinetic (motion) + thermal (body heat).",
        explanation: "Your body releases stored chemical energy from food and converts it into movement and heat. You warm up when you exercise for exactly this reason."
      }
    ],
    practice: [
      {
        prompt: "True or false: a moving object has potential energy because of its motion.",
        solution: "False — motion is KINETIC energy.",
        explanation: "Energy of motion is kinetic. Potential energy is stored (e.g., from height or a compressed spring), not from moving."
      },
      {
        prompt: "A pendulum swings up to its highest point and pauses. Which energy is greatest there?",
        solution: "Potential energy (kinetic is momentarily zero).",
        explanation: "At the top of the swing it stops for an instant — no motion, so kinetic = 0 and stored potential energy is at its maximum. At the bottom it's the reverse."
      },
      {
        prompt: "A lightbulb is only 10% efficient at making light. Where does the other 90% go?",
        solution: "Mostly heat.",
        explanation: "Electrical energy in → 10% light + ~90% thermal energy. 'Inefficiency' almost always means energy ended up as heat — still conserved."
      },
      {
        prompt: "Restate the law of conservation of energy in one sentence.",
        solution: "Energy can't be created or destroyed, only changed from one form to another.",
        explanation: "This is the core idea — the total amount of energy in a closed system stays constant; only its form changes."
      }
    ],
    pitfalls: [
      "Saying energy is 'used up' — it's transformed, usually ending as heat.",
      "Confusing kinetic (motion) with potential (stored) energy.",
      "Forgetting that 'wasted' energy in inefficient devices almost always becomes thermal energy."
    ],
    reflectPrompt: "In your own words: state the law of conservation of energy, and trace the energy forms in one everyday device (your choice).",
    quiz: [
      {
        q: "Energy that is stored (e.g. due to height) is called…",
        options: ["kinetic", "potential", "thermal", "electrical"],
        correct: 1,
        explain: "Stored energy is potential energy; energy of motion is kinetic.",
        topic: "forms"
      },
      {
        q: "When a car brakes to a stop, its kinetic energy mainly becomes…",
        options: ["destroyed", "potential energy", "heat", "sound only"],
        correct: 2,
        explain: "Friction in the brakes turns motion energy into thermal energy (heat). Energy is conserved.",
        topic: "conservation"
      }
    ]
  },
];

export function getSampleLesson(focus: "math" | "cs" | "science"): PureLesson | null {
  return STEM_SAMPLES.find(l => l.focus === focus) || null;
}

export function getLessonsForFocus(focus: "math" | "cs" | "science"): PureLesson[] {
  return STEM_SAMPLES.filter(l => l.focus === focus);
}
