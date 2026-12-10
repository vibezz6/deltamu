import { describe, expect, it } from "vitest";
import { generateProblem } from "./generators";
import { KNOWLEDGE_GRAPH } from "./graph";
import { generatePinned, LESSON_TRANSFER_PATTERNS } from "./lessonTransfer";
import { generateFreshTwin } from "./mentor";
import { quickCheckSeed } from "./quickCheckSeeds";

const LEGACY = [
  {
    nodeId: "place-value",
    seed: 1,
    patternId: "place-value-hundreds",
    prompt: "What is the value of the digit $3$ in $8,372$?",
    answer: "300",
  },
  {
    nodeId: "place-value",
    seed: 17,
    patternId: "place-value-hundreds",
    prompt: "What is the value of the digit $8$ in $3,859$?",
    answer: "800",
  },
  {
    nodeId: "place-value",
    seed: 42,
    patternId: "place-value-thousands",
    prompt: "What is the value of the digit $8$ in $8,273$?",
    answer: "8000",
  },
  {
    nodeId: "fraction-meaning",
    seed: 1,
    patternId: "simplify-fraction",
    prompt: "Simplify $\\frac{5}{10}$ to lowest terms.",
    answer: "1/2",
  },
  {
    nodeId: "fraction-meaning",
    seed: 17,
    patternId: "simplify-fraction",
    prompt: "Simplify $\\frac{10}{15}$ to lowest terms.",
    answer: "2/3",
  },
  {
    nodeId: "fraction-meaning",
    seed: 42,
    patternId: "simplify-fraction",
    prompt: "Simplify $\\frac{10}{25}$ to lowest terms.",
    answer: "2/5",
  },
  {
    nodeId: "derivatives-power-chain",
    seed: 1,
    patternId: "power-rule-at-point",
    prompt: "If $f(x) = x^{3}$, what is $f'(3)$?",
    answer: "27",
  },
  {
    nodeId: "derivatives-power-chain",
    seed: 17,
    patternId: "chain-rule-point",
    prompt: "If $f(x) = (x^2 + 3)^2$, what is $f'(1)$?",
    answer: "16",
  },
  {
    nodeId: "derivatives-power-chain",
    seed: 42,
    patternId: "power-rule-at-point",
    prompt: "If $f(x) = 2x^{4}$, what is $f'(3)$?",
    answer: "216",
  },
] as const;

function expandedTerms(n: number): string[] {
  const digits = String(n);
  const terms: string[] = [];
  for (let i = 0; i < digits.length; i += 1) {
    const digit = Number(digits[i]);
    if (digit === 0) continue;
    terms.push(String(digit * 10 ** (digits.length - 1 - i)));
  }
  return terms;
}

describe("lesson transfer pins", () => {
  it("maps every node and hits learn at difficulty 1 and core at difficulty 2", () => {
    expect(KNOWLEDGE_GRAPH).toHaveLength(63);
    expect(Object.keys(LESSON_TRANSFER_PATTERNS)).toHaveLength(63);
    expect(LESSON_TRANSFER_PATTERNS["place-value"]).toEqual({
      learn: "place-value-hundreds",
      core: "place-value-expanded",
    });
    expect(LESSON_TRANSFER_PATTERNS["fraction-meaning"]).toEqual({
      learn: "simplify-fraction-easy",
      core: "equivalent-numerator",
    });
    expect(LESSON_TRANSFER_PATTERNS["derivatives-power-chain"]?.core).toBe("chain-rule-point");
    expect(LESSON_TRANSFER_PATTERNS["product-quotient-rules"]).toEqual({
      learn: "product-rule-linear-quad",
      core: "product-rule-table-point",
    });
    expect(LESSON_TRANSFER_PATTERNS["implicit-logarithmic-diff"]).toEqual({
      learn: "implicit-circle-slope",
      core: "implicit-ellipse-slope",
    });
    expect(LESSON_TRANSFER_PATTERNS["lhopital-indeterminate-limits"]).toEqual({
      learn: "lhopital-exp-zero",
      core: "lhopital-infinity-quad",
    });
    expect(LESSON_TRANSFER_PATTERNS["u-substitution-integrals"]).toEqual({
      learn: "usub-linear-shifted-square",
      core: "usub-linear-scale-du",
    });
    expect(LESSON_TRANSFER_PATTERNS["related-rates-optimization"]).toEqual({
      learn: "related-rates-expanding-circle",
      core: "related-rates-sliding-ladder",
    });
    expect(LESSON_TRANSFER_PATTERNS["proportions"]).toEqual({
      learn: "proportion-double",
      core: "solve-proportion-scale",
    });
    expect(LESSON_TRANSFER_PATTERNS["circles"]).toEqual({
      learn: "circle-diameter",
      core: "circle-circumference",
    });
    expect(LESSON_TRANSFER_PATTERNS["domain-range-asymptotes"]).toEqual({
      learn: "vertical-asymptote-linear",
      core: "horizontal-asymptote-ratio",
    });
    expect(LESSON_TRANSFER_PATTERNS["limits-continuity"]).toEqual({
      learn: "canceled-limit",
      core: "limit-polynomial",
    });

    for (const node of KNOWLEDGE_GRAPH) {
      const pair = LESSON_TRANSFER_PATTERNS[node.id];
      expect(pair?.learn, node.id).toBeTruthy();
      expect(pair?.core, node.id).toBeTruthy();
      for (const seed of [1, quickCheckSeed(node.id)]) {
        const learn = generatePinned(node.id, seed, 1, pair!.learn);
        expect(learn.patternId, `${node.id} learn`).toBe(pair!.learn);
        expect(learn.difficulty, `${node.id} learn`).toBe(1);
        const core = generatePinned(node.id, seed, 2, pair!.core);
        expect(core.patternId, `${node.id} core`).toBe(pair!.core);
        expect(core.difficulty, `${node.id} core`).toBe(2);
      }
    }
  });

  it("keeps an omitted pattern id on the legacy pool", () => {
    for (const row of LEGACY) {
      const omitted = generateProblem(row.nodeId, row.seed);
      const explicit = generateProblem(row.nodeId, row.seed, undefined, undefined);
      expect(explicit).toEqual(omitted);
      expect(omitted.patternId).toBe(row.patternId);
      expect(omitted.prompt).toBe(row.prompt);
      expect(omitted.answer).toBe(row.answer);
      expect(omitted).not.toHaveProperty("difficulty");

      const core = generateProblem(row.nodeId, row.seed, 2);
      expect(core.patternId).toBe(row.patternId);
      expect(core.prompt).toBe(row.prompt);
      expect(core.answer).toBe(row.answer);
      expect(core.difficulty).toBe(2);
    }

    for (let seed = 1; seed <= 40; seed += 1) {
      const place = generateProblem("place-value", seed, 2);
      expect(["place-value-hundreds", "place-value-thousands"]).toContain(place.patternId);
      expect(place.prompt).toMatch(/value of the digit/);
      expect(place.patternId).not.toBe("place-value-expanded");

      const fraction = generateProblem("fraction-meaning", seed, 2);
      expect(fraction.patternId).toBe("simplify-fraction");
    }

    for (const level of [1, 2, 3] as const) {
      for (let seed = 1; seed <= 24; seed += 1) {
        expect(generateProblem("place-value", seed * 13, level).patternId).not.toBe(
          "place-value-expanded",
        );
      }
    }
  });

  it("builds a forced expanded form and a core equivalent numerator outside the pool", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const expanded = generateProblem("place-value", seed, 2, "place-value-expanded");
      expect(expanded.patternId).toBe("place-value-expanded");
      expect(expanded.formatConstraint).toBe("place-sum");
      const raw = expanded.prompt.match(/\$([^$]+)\$/)?.[1] ?? "";
      const n = Number(raw.replace(/\D/g, ""));
      const digits = String(n);
      expect(digits.length === 3 || digits.length === 4).toBe(true);
      expect(digits.includes("0")).toBe(true);
      expect(digits.split("").filter((digit) => digit !== "0").length).toBeGreaterThanOrEqual(2);
      expect(expanded.answer).toBe(expandedTerms(n).join(" + "));
      expect(expanded.mistakePatterns?.map((item) => item.id)).toEqual(["collapsed-expanded-form"]);
      expect(expanded.mistakePatterns?.[0]?.answer).toBe(String(n));

      const numerator = generateProblem("fraction-meaning", seed, 2, "equivalent-numerator");
      expect(numerator.patternId).toBe("equivalent-numerator");
      expect(numerator.prompt).toMatch(/What numerator makes/);
      expect(numerator.difficulty).toBe(2);
    }

    const expanded = generateProblem("place-value", 4, 2, "place-value-expanded");
    const twin = generateFreshTwin(expanded, 80);
    expect(twin.patternId).toBe("place-value-expanded");
    expect(twin.prompt).not.toBe(expanded.prompt);
    expect(twin.difficulty).toBe(2);
  });
});
