import type { PureLesson } from "@/features/stem/sampleLessons";
import { TICKET_MORE_LESSONS, TICKET_MORE_SLUGS } from "@/features/stem/ticketMore";

export const SIZE_THE_BOOK_CORE_SLUGS = [
  "points-times-value",
  "legal-tick",
  "size-from-risk",
  "two-to-four",
  "stop-from-prices",
  "r-multiples",
  "target-from-2r",
  "risk-percent-of-account",
  "notional-is-not-risk",
  "fees-round-trip",
  "expected-value",
  "ticket-go",
] as const;

export const SIZE_THE_BOOK_SLUGS = [...SIZE_THE_BOOK_CORE_SLUGS, ...TICKET_MORE_SLUGS] as const;

export type SizeTheBookSlug = (typeof SIZE_THE_BOOK_SLUGS)[number];

const SIZE_THE_BOOK_CORE_LESSONS: PureLesson[] = [
  {
    id: "stem-math-stb-1",
    slug: "points-times-value",
    focus: "math",
    title: "Points × dollars",
    hook: "A stop in points is not a dollar stop until you multiply.",
    concept:
      "dollars = stop_pts × $/pt. Copy that line. /NNQ is $0.20 per point. /NES is $0.50. /MNQ is $2 — a micro, not a nano.",
    teach: [
      {
        title: "Points times dollars",
        body: "Write: dollars = stop_pts × $/pt. A 32.50-point stop on /NNQ ($0.20/pt) is 32.50 × 0.20 = $6.50 per contract. Same stop on /MNQ ($2/pt) is $65.",
        example: { problem: "32.50 × 0.20", result: "$6.50" },
        takeaway: "dollars = stop_pts × $/pt",
        visual: {
          kind: "numberline",
          min: 0,
          max: 8,
          marks: [
            { at: 0, label: "$0" },
            { at: 6.5, label: "$6.50", tone: "accent" },
          ],
          segment: { from: 0, to: 6.5 },
        },
      },
    ],
    workedExamples: [
      {
        problem: "/NNQ is $0.20 per point. Stop is 32.50 points. Dollars at risk for 1 contract?",
        solution: "$6.50",
        explanation:
          "32.50 × 0.20 = 6.50. Formula: dollars = stop_pts × $/pt. One MNQ at the same stop is 32.50 × 2 = $65 — that is a micro, not this sitting’s size.",
      },
    ],
    tryIt: [
      {
        prompt: "/NES is $0.50 per point. Stop 32.50 points. Dollars at risk for 1 contract?",
        solution: "$16.25",
        explanation: "32.50 × 0.50 = 16.25. Same formula, different $/pt.",
      },
    ],
    practice: ["10 pts × $0.20 = ?", "32.50 pts × $2 (MNQ) = ?"],
    pitfalls: [
      "Treating points as dollars.",
      "Using MNQ $2/pt when you meant NNQ $0.20/pt.",
    ],
    reflectPrompt: "Write dollars = stop_pts × $/pt on paper. Plug in one stop you actually use.",
    quiz: [
      {
        q: "Stop 32.50 pts, /NNQ $0.20/pt. Dollars at risk for 1 contract?",
        options: ["$6.50", "$65", "$32.50", "$0.20"],
        correct: 0,
        explain: "32.50 × 0.20 = $6.50. $65 is 1 MNQ. $32.50 forgot the $0.20. $0.20 is one point.",
        topic: "points-times-value",
      },
    ],
  },
  {
    id: "stem-math-stb-2",
    slug: "size-from-risk",
    focus: "math",
    title: "How many nanos",
    hook: "The account risk is $30. Size is how many contracts still fit under that.",
    concept:
      "contracts = floor(30 / (stop_pts × $/pt)). If that is less than 2, no trade. Whole nanos only. Cap 4.",
    teach: [
      {
        title: "Fit under $30",
        body: "Write: contracts = floor(30 / (pts × $/pt)). If the answer is under 2, no trade. 32.50 pts × $0.20 = $6.50. 30 / 6.50 = 4.61 → 4 contracts = $26.",
        example: { problem: "$30 / 6.50$", result: "$4$ contracts ($26)" },
        takeaway: "contracts = floor(30 / (pts × $/pt))",
        visual: {
          kind: "stackdollars",
          units: 4,
          unitDollars: 6.5,
          cap: 30,
          rejectDollars: 65,
        },
      },
    ],
    workedExamples: [
      {
        problem:
          "Risk $30. Stop 32.50 pts on /NNQ ($0.20/pt). How many contracts? May you take 2 /NES at the same stop?",
        solution: "4 NNQ ($26). 2 NES = no trade.",
        explanation:
          "Per NNQ = $6.50. 30/6.50 = 4.61 → 4 contracts = $26. 2 NES: 32.50 × 0.50 = $16.25 each, ×2 = $32.50 over $30. 1 MNQ = $65. No trade on those.",
      },
    ],
    tryIt: [
      {
        prompt: "Stop 80 pts on /NNQ ($0.20/pt). 2 lots. Under $30?",
        solution: "No. 80 × 0.20 × 2 = $32.",
        explanation: "Even 2 nanos exceed $30. No trade.",
      },
    ],
    practice: ["75 pts NNQ × 2 = $30 — legal?", "5 NNQ at $6.50 = ?"],
    pitfalls: ["Sending 1.538 contracts (a chart drawing).", "Taking 1 MNQ because it ‘fits the idea.’"],
    reflectPrompt: "On paper: $30 ÷ (your stop points × $0.20). Integer 2–4 or no trade.",
    quiz: [
      {
        q: "$30 risk, 32.50 pt stop, /NNQ $0.20/pt. Size?",
        options: ["4 contracts ($26)", "1.538 contracts", "4 MNQ", "1 MNQ ($65)"],
        correct: 0,
        explain:
          "4 × $6.50 = $26. 1.538 is a TradingView $100-risk drawing. 4 MNQ copies the nano count on a micro. 1 MNQ is $65.",
        topic: "size-from-risk",
      },
    ],
  },
  {
    id: "stem-math-stb-3",
    slug: "r-multiples",
    focus: "math",
    title: "One R, two R",
    hook: "R is a unit of risk, not a percent of the nano.",
    concept: "1R is the dollars you chose to lose: $30. 2R is twice that: $60. Not 2% of the contract.",
    teach: [
      {
        title: "R is the risk unit",
        body: "Write: 1R = $30. 2R = $60. If you lose, you lose 1R. If the target is 2R, you make twice the risk — $60 — not 2% of notional.",
        example: { problem: "2 × $30", result: "$60 (2R)" },
        takeaway: "1R = $30. 2R = $60",
        visual: { kind: "rbar", lossR: 1, winR: 2 },
      },
    ],
    workedExamples: [
      {
        problem: "You risk $30 (1R). Target is 2R. How many dollars is the target? Is that 2% of a ~$4k book?",
        solution: "$60. No — 2% of $4000 is $80.",
        explanation:
          "2R = 2 × $30 = $60. 2% of the book is $80. 2% of a nano notional is something else entirely. R is the risk unit you picked.",
      },
    ],
    tryIt: [
      {
        prompt: "You risk $30. 2R target in dollars? Is that 2% of a $4000 book?",
        solution: "$60. No — 2% is $80.",
        explanation: "2R = 2 × $30 = $60. 2% of $4000 is $80. R is the risk unit, not a percent.",
      },
    ],
    practice: ["1R = $30. 3R = ?", "2% of $4000 = ? (not 2R)"],
    pitfalls: ["Calling 2R ‘2% of the account’.", "Calling 2R ‘2% of the nano.’"],
    reflectPrompt: "Write 1R = $30 and 2R = $60. Cross out ‘2%’.",
    quiz: [
      {
        q: "You risk $30. A 2R target is:",
        options: ["$60", "2% of the nano", "2% of a $4k book ($80)", "$30"],
        correct: 0,
        explain: "2R = 2 × $30 = $60. Not 2% of anything.",
        topic: "r-multiples",
      },
    ],
  },
  {
    id: "stem-math-stb-4",
    slug: "risk-percent-of-account",
    focus: "math",
    title: "Percent of the book",
    hook: "A percent needs a whole. The whole is the account, not the contract.",
    concept: "$30 / $4000 = 0.75%. That is the risk percent. Not 30% of a nano.",
    teach: [
      {
        title: "Which whole?",
        body: "Write: risk% = risk $ / account $. 30 / 4000 = 0.0075 = 0.75%. The whole is the book.",
        example: { problem: "$30 / 4000$", result: "$0.75\\%$" },
        takeaway: "risk% = $30 / $4000",
        visual: {
          kind: "numberline",
          min: 0,
          max: 4000,
          marks: [
            { at: 30, label: "$30", tone: "accent" },
            { at: 4000, label: "$4k" },
          ],
          segment: { from: 0, to: 30 },
        },
      },
    ],
    workedExamples: [
      {
        problem: "Book ~$4000. You risk $30. What percent of the book is that?",
        solution: "0.75%",
        explanation: "30/4000 = 0.0075 = 0.75%. Not 30%. Not 2%.",
      },
    ],
    tryIt: [
      {
        prompt: "Same $30 risk on a $3000 book. Percent?",
        solution: "1%",
        explanation: "30/3000 = 0.01 = 1%. Smaller book, same dollars, bigger percent.",
      },
    ],
    practice: ["$30 of $6000 = ?", "$80 of $4000 = ? (that would be 2%)"],
    pitfalls: ["Using the nano as the whole.", "Reading $30 as 30%."],
    reflectPrompt: "Write 30/4000 = 0.75% on paper. Circle ‘account’ as the whole.",
    quiz: [
      {
        q: "$30 risk on a $4000 book is:",
        options: ["0.75% of the book", "30% of the nano", "2% of the book", "30% of the book"],
        correct: 0,
        explain: "30/4000 = 0.75%. 2% of $4000 is $80. 30% is the wrong whole.",
        topic: "risk-percent",
      },
    ],
  },
  {
    id: "stem-math-stb-5",
    slug: "expected-value",
    focus: "math",
    title: "Will this pay",
    hook: "Win rate without R is a trap. 2R:1R needs more than one win in three.",
    concept:
      "EV per trade ≈ p × 2R − (1 − p) × 1R. For 2R:1R you need p > 1/3. Ten losses at $30 is −$300 — stop the day.",
    teach: [
      {
        title: "Need more than 1 win in 3",
        body: "Write: EV = p·2R − (1−p)·1R. Set EV>0: 2p − (1−p) > 0 → 3p > 1 → p > 1/3. Forty percent is enough for 2R:1R. Thirty percent is not. Ten × −$30 = −$300. Stop the day.",
        example: { problem: "$p > 1/3$", result: "for 2R:1R" },
        takeaway: "EV = p·2R − (1−p)·1R. Need p > 1/3",
        visual: { kind: "rbar", lossR: 1, winR: 2 },
      },
    ],
    workedExamples: [
      {
        problem: "2R target, 1R stop. Win rate 40%. Is EV positive? What is 10 losses at $30?",
        solution: "Yes, barely. −$300.",
        explanation:
          "EV = 0.4×2R − 0.6×1R = 0.8R − 0.6R = +0.2R. Positive, but 10 losses = $300. Stop the day. Do not size up.",
      },
    ],
    tryIt: [
      {
        prompt: "Win rate 30%, 2R:1R. EV sign?",
        solution: "Negative. 0.30 < 1/3.",
        explanation: "0.3×2 − 0.7×1 = 0.6 − 0.7 = −0.1R.",
      },
    ],
    practice: ["p = 50%, 2R:1R EV?", "8 × −$30 = ?"],
    pitfalls: ["Chasing win rate without R.", "Doubling size after a loss streak."],
    reflectPrompt: "Write p > 1/3 next to 2R. Write 10 × $30 = $300 stop-the-day.",
    quiz: [
      {
        q: "2R target, 1R stop. You need a win rate above:",
        options: [
          "1/3 (about 34%)",
          "40% is enough even without R math",
          "Size up after losses to get it back",
          "10%",
        ],
        correct: 0,
        explain: "3p > 1 so p > ⅓. Win rate without R is a trap. Sizing up after losses is how $300 disappears.",
        topic: "expected-value",
      },
    ],
  },
  {
    id: "stem-math-stb-6",
    slug: "legal-tick",
    focus: "math",
    title: "The 0.50 tick",
    hook: "A stop that is not on the tick is not a stop. You do not round it and send.",
    concept:
      "Nanos print in 0.50s. If pts is not a multiple of 0.50, no trade. Do not round 32.25 to 32.50.",
    teach: [
      {
        title: "On the tick or no trade",
        body: "Write: pts must be a multiple of 0.50. 32.50 is legal. 32.25 is not. Off-tick is a no — you do not round and send.",
        example: { problem: "32.25 ÷ 0.50", result: "not a whole tick → no trade" },
        takeaway: "pts = n × 0.50, or no trade",
        visual: {
          kind: "numberline",
          min: 32,
          max: 33,
          marks: [
            { at: 32.25, label: "32.25" },
            { at: 32.5, label: "32.50", tone: "accent" },
          ],
        },
      },
    ],
    workedExamples: [
      {
        problem: "Stop 32.25 pts on /NNQ. Dollars? Size?",
        solution: "No trade. Off the 0.50 tick.",
        explanation:
          "32.25 is not n × 0.50. Do not round to 32.50 and send 4 nanos. The calculator rejects it.",
      },
    ],
    tryIt: [
      {
        prompt: "Stop 40.00 pts. Legal tick?",
        solution: "Yes. 40.00 = 80 × 0.50.",
        explanation: "Whole number of ticks. Then size from 40 × $/pt.",
      },
    ],
    practice: ["31.75 legal?", "32.50 legal?"],
    pitfalls: ["Rounding off-tick prints to make a ticket.", "Treating 0.25 as close enough."],
    reflectPrompt: "Write: pts = n × 0.50. Circle a stop you actually use. Is it on the tick?",
    quiz: [
      {
        q: "Stop 32.25 pts on /NNQ. What do you do?",
        options: [
          "No trade. Off the 0.50 tick.",
          "Round to 32.50 and send 4 nanos",
          "Round to 32.00 and send",
          "Send it — the broker will fix it",
        ],
        correct: 0,
        explain: "Off-tick is a no. Rounding it is how 32.25 becomes a fake 32.50 ticket.",
        topic: "legal-tick",
      },
    ],
  },
  {
    id: "stem-math-stb-7",
    slug: "two-to-four",
    focus: "math",
    title: "Two to four",
    hook: "One nano is not a size. Five is over the cap even when the idea is the same.",
    concept:
      "qty is 2, 3, or 4, and still under $30. If 2 lots already break $30, no trade — not 1 lot.",
    teach: [
      {
        title: "The band is 2–4",
        body: "Write: qty is 2, 3, or 4. 1 is not a size. 5 is over. 80 pts × $0.20 = $16. Two lots = $32 > $30 → no trade, not 1 lot.",
        example: { problem: "80 × 0.20 × 2", result: "$32 → no trade" },
        takeaway: "qty ∈ {2,3,4} under $30, else no",
        visual: {
          kind: "numberline",
          min: 0,
          max: 6,
          marks: [
            { at: 1, label: "1" },
            { at: 2, label: "2", tone: "accent" },
            { at: 4, label: "4", tone: "accent" },
            { at: 5, label: "5" },
          ],
          segment: { from: 2, to: 4 },
        },
      },
    ],
    workedExamples: [
      {
        problem: "80 pt stop on /NNQ ($0.20/pt). 1 lot is $16. May you send 1?",
        solution: "No. Min 2 is $32, over $30. No trade.",
        explanation: "The band is 2–4. Undercutting to 1 to ‘make it fit’ is not a size.",
      },
    ],
    tryIt: [
      {
        prompt: "10 pt stop on /NNQ. floor(30 / $2) = 15. Size?",
        solution: "4 contracts ($8). Cap is 4, not 15.",
        explanation: "15 would be $30 but the cap is 4 nanos.",
      },
    ],
    practice: ["1 NNQ at 10 pts — legal?", "5 NNQ at $6.50 — legal?"],
    pitfalls: ["Sending 1 because it is ‘safer’.", "Sending 5 because 30 / 6.50 said 4.61."],
    reflectPrompt: "Write 2–4 on the ticket. Cross out 1 and 5.",
    quiz: [
      {
        q: "80 pt stop, /NNQ $0.20/pt. Size?",
        options: ["No trade", "1 contract ($16)", "2 contracts ($32)", "1.538 contracts"],
        correct: 0,
        explain: "2 lots = $32 over $30. 1 lot is under the band. 1.538 is a chart drawing.",
        topic: "two-to-four",
      },
    ],
  },
  {
    id: "stem-math-stb-8",
    slug: "stop-from-prices",
    focus: "math",
    title: "Stop from two prices",
    hook: "The chart gives prices. Points are the distance. Buy: stop is below.",
    concept: "stop_pts = |entry − stop|. Buy stop < entry. Sell stop > entry. Then check the 0.50 tick.",
    teach: [
      {
        title: "Distance, then side",
        body: "Write: stop_pts = |entry − stop|. Buy 18450, stop 18417.50 → 32.50 pts. A buy stop above entry is not a stop.",
        example: { problem: "|18450 − 18417.50|", result: "32.50" },
        takeaway: "stop_pts = |entry − stop|",
        visual: {
          kind: "numberline",
          min: 18410,
          max: 18460,
          marks: [
            { at: 18417.5, label: "stop", tone: "accent" },
            { at: 18450, label: "entry" },
          ],
          segment: { from: 18417.5, to: 18450 },
        },
      },
    ],
    workedExamples: [
      {
        problem: "Buy /NNQ at 18450. Stop 18417.50. Stop points? Legal tick?",
        solution: "32.50. Yes.",
        explanation: "18450 − 18417.50 = 32.50. 32.50 = 65 × 0.50. Then dollars = 32.50 × 0.20.",
      },
    ],
    tryIt: [
      {
        prompt: "Sell 18450, stop 18482.50. Stop points?",
        solution: "32.50",
        explanation: "|18450 − 18482.50| = 32.50. Sell stop is above.",
      },
    ],
    practice: ["Buy 10000, stop 9990 — pts?", "Buy 18450, stop 18482.50 — legal?"],
    pitfalls: ["Adding the prices.", "A buy stop above entry."],
    reflectPrompt: "Pick an entry and a stop from a chart. Subtract. Check 0.50.",
    quiz: [
      {
        q: "Buy 18450, stop 18482.50. What is true?",
        options: [
          "No. Buy stop must be below entry.",
          "32.50 pts — send 4 nanos",
          "18482.50 points of risk",
          "0 pts — same tick",
        ],
        correct: 0,
        explain: "Buy stop above entry is the wrong side. Distance would be 32.50 but the stop is not a stop.",
        topic: "stop-from-prices",
      },
    ],
  },
  {
    id: "stem-math-stb-9",
    slug: "target-from-2r",
    focus: "math",
    title: "Target in points",
    hook: "2R on the ticket is twice the stop in points, not $60 divided by $0.20.",
    concept: "target_pts = 2 × stop_pts. Same 0.50 tick. Dollars at 2R = 2 × (qty × stop_pts × $/pt).",
    teach: [
      {
        title: "Twice the stop",
        body: "Write: target_pts = 2 × stop_pts. Stop 32.50 → target 65.00. 4 NNQ: 65 × 0.20 × 4 = $52, which is 2 × $26 — not $60 / $0.20 = 300 pts.",
        example: { problem: "2 × 32.50", result: "65.00 pts" },
        takeaway: "target_pts = 2 × stop_pts",
        visual: { kind: "rbar", lossR: 1, winR: 2 },
      },
    ],
    workedExamples: [
      {
        problem: "4 NNQ, stop 32.50 pts, $0.20/pt. 2R target in points and in dollars?",
        solution: "65.00 pts. $52.",
        explanation:
          "2 × 32.50 = 65. 65 × 0.20 × 4 = $52. $60 is 2 × the $30 cap, not this ticket’s 2R. 300 pts forgot the 4 lots.",
      },
    ],
    tryIt: [
      {
        prompt: "2 NNQ, stop 20.00 pts. 2R target in points? In dollars?",
        solution: "40.00 pts. $16.",
        explanation: "2 × 20 = 40. 40 × 0.20 × 2 = $16 = 2 × $8.",
      },
    ],
    practice: ["Stop 10 pts → 2R pts?", "4 NNQ, 32.50 stop, 2R $?"],
    pitfalls: ["$60 / $0.20 = 300 pts.", "Calling 2R ‘2%’."],
    reflectPrompt: "Write target_pts = 2 × stop_pts. Do not divide $60 by $0.20.",
    quiz: [
      {
        q: "Stop 32.50 pts. 2R target in points?",
        options: ["65.00", "60 points, because 2R is $60", "300 points ($60 / $0.20)", "32.50"],
        correct: 0,
        explain: "2 × 32.50 = 65. $60 / $0.20 = 300 forgot contracts. 60 points mixed $ with pts.",
        topic: "target-from-2r",
      },
    ],
  },
  {
    id: "stem-math-stb-10",
    slug: "notional-is-not-risk",
    focus: "math",
    title: "Notional is not risk",
    hook: "Four nanos look like a $14k position. The stop is still $26.",
    concept:
      "risk $ = qty × stop_pts × $/pt. Notional (price × $/pt × qty) is not what you lose at the stop.",
    teach: [
      {
        title: "The stop is the risk",
        body: "Write: risk $ = qty × pts × $/pt. 4 NNQ near 18500 is about $14,800 notional. 32.50 × 0.20 × 4 = $26 at the stop. You do not risk $14k.",
        example: { problem: "4 × 32.50 × 0.20", result: "$26" },
        takeaway: "risk $ = qty × pts × $/pt",
        visual: {
          kind: "numberline",
          min: 0,
          max: 15000,
          marks: [
            { at: 26, label: "$26", tone: "accent" },
            { at: 15000, label: "~$15k" },
          ],
          segment: { from: 0, to: 26 },
        },
      },
    ],
    workedExamples: [
      {
        problem: "4 NNQ at ~18500, stop 32.50 pts. Risk? Notional?",
        solution: "$26 risk. Notional is thousands — not the stop.",
        explanation: "4 × 18500 × 0.20 ≈ $14,800 notional. Stop dollars are 4 × 32.50 × 0.20 = $26.",
      },
    ],
    tryIt: [
      {
        prompt: "2 NES, 32.50 pts, $0.50/pt. Risk dollars? Is that notional?",
        solution: "$32.50 risk — no trade. Notional is still thousands.",
        explanation: "2 × 32.50 × 0.50 = $32.50 over $30. Notional is not the test.",
      },
    ],
    practice: ["1 MNQ notional vs $65 stop?", "4 NNQ $26 vs $4k book?"],
    pitfalls: ["Reading the position value as dollars at risk.", "Sizing from notional %."],
    reflectPrompt: "Write risk $ = qty × pts × $/pt. Cross out the notional.",
    quiz: [
      {
        q: "4 NNQ, 32.50 pt stop, $0.20/pt. Dollars at risk?",
        options: ["$26", "~$14,800 notional", "$4,000 the account", "$65 (1 MNQ)"],
        correct: 0,
        explain: "4 × 32.50 × 0.20 = $26. Notional is the size of the position, not the stop.",
        topic: "notional-is-not-risk",
      },
    ],
  },
  {
    id: "stem-math-stb-11",
    slug: "fees-round-trip",
    focus: "math",
    title: "Fees on the round trip",
    hook: "Four nanos cost a few dollars to enter and exit. That is not the $30, and it is not zero.",
    concept:
      "fees ≈ qty × 2 × $0.62. Size from the stop under $30. Fees sit on top — they do not let you size 0 and they do not let you size 5.",
    teach: [
      {
        title: "Two sides",
        body: "Write: fees = qty × 2 × $0.62. 4 nanos: 4 × 2 × 0.62 = $4.96. The stop is still $26. Do not size from fees. Do not pretend fees are $0.",
        example: { problem: "4 × 2 × 0.62", result: "$4.96" },
        takeaway: "fees = qty × 2 × $0.62",
        visual: {
          kind: "numberline",
          min: 0,
          max: 30,
          marks: [
            { at: 5, label: "$4.96", tone: "accent" },
            { at: 26, label: "$26" },
            { at: 30, label: "$30" },
          ],
          segment: { from: 0, to: 5 },
        },
      },
    ],
    workedExamples: [
      {
        problem: "4 NNQ. Round-trip fees? Does $4.96 change the 4-lot GO?",
        solution: "$4.96. No. Stop is $26 under $30.",
        explanation: "Fees are friction on top. They do not push a $26 stop over the cap. They are not a reason to skip the trade or to size 5.",
      },
    ],
    tryIt: [
      {
        prompt: "2 NES. Round-trip fees?",
        solution: "$2.48",
        explanation: "2 × 2 × 0.62 = $2.48. 2 NES at 32.50 is still $32.50 — no trade from the stop, not from fees.",
      },
    ],
    practice: ["3 × 2 × 0.62 = ?", "Fees of $4.96 → size 0?"],
    pitfalls: ["Ignoring fees.", "Using fees as the $30."],
    reflectPrompt: "Write fees = qty × 2 × $0.62. Size from the stop, not from fees.",
    quiz: [
      {
        q: "4 nanos, round trip. Fees?",
        options: ["$4.96", "$0 — nanos have no fees", "$30", "$4.96 so size 0"],
        correct: 0,
        explain: "4 × 2 × 0.62 = $4.96. Size from the $26 stop. Fees are not zero and not the risk cap.",
        topic: "fees-round-trip",
      },
    ],
  },
  {
    id: "stem-math-stb-12",
    slug: "ticket-go",
    focus: "math",
    title: "GO is every gate",
    hook: "A ticket is GO only if every check passes. One miss is a no.",
    concept:
      "GO = nano AND on-tick AND qty in {2,3,4} AND qty × pts × $/pt ≤ 30. MNQ, 1.538, 2 NES at 32.50, off-tick — all no.",
    teach: [
      {
        title: "AND, not almost",
        body: "Write: GO = nano AND on-tick AND 2–4 AND $ ≤ 30. 4 NNQ @ 32.50 = $26 → GO. 2 NES @ 32.50 = $32.50 → no. 4 MNQ → no. 1.538 → no.",
        example: { problem: "4 × 32.50 × 0.20", result: "$26 GO" },
        takeaway: "GO = nano ∧ tick ∧ 2–4 ∧ $≤30",
        visual: {
          kind: "stackdollars",
          units: 4,
          unitDollars: 6.5,
          cap: 30,
          rejectDollars: 65,
        },
      },
    ],
    workedExamples: [
      {
        problem: "Which is GO: 4 NNQ 32.50, 2 NES 32.50, 4 MNQ 32.50?",
        solution: "Only 4 NNQ ($26).",
        explanation:
          "2 NES = $32.50 over $30. 4 MNQ = $65 each. Only the nano 4-lot under $30 on a 0.50 tick.",
      },
    ],
    tryIt: [
      {
        prompt: "3 NNQ, 40.00 pts. GO?",
        solution: "Yes. 40 × 0.20 × 3 = $24. On tick. 3 is in 2–4.",
        explanation: "Every gate passes.",
      },
    ],
    practice: ["32.25 pts, 4 NNQ — GO?", "5 NNQ $6.50 — GO?"],
    pitfalls: ["Passing three gates and ignoring the fourth.", "Copying nano count onto MNQ."],
    reflectPrompt: "Write the four gates. A ticket needs all four.",
    quiz: [
      {
        q: "Which ticket is GO at $30 risk?",
        options: [
          "4 NNQ @ 32.50 ($26)",
          "2 NES @ 32.50 ($32.50)",
          "4 MNQ @ 32.50",
          "1.538 NNQ",
        ],
        correct: 0,
        explain: "Only 4 NNQ is nano, on-tick, 2–4, and under $30. The others each fail one gate.",
        topic: "ticket-go",
      },
    ],
  },
];

export const SIZE_THE_BOOK_LESSONS: PureLesson[] = [
  ...SIZE_THE_BOOK_CORE_LESSONS,
  ...TICKET_MORE_LESSONS,
];

export function getSizeTheBookLessonBySlug(slug: string): PureLesson | null {
  return SIZE_THE_BOOK_LESSONS.find((lesson) => lesson.slug === slug) ?? null;
}

export function nextSizeTheBookSlug(slug: string): string | null {
  const i = SIZE_THE_BOOK_SLUGS.indexOf(slug as SizeTheBookSlug);
  if (i < 0 || i >= SIZE_THE_BOOK_SLUGS.length - 1) return null;
  return SIZE_THE_BOOK_SLUGS[i + 1];
}
