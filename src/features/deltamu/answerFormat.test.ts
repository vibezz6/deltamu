import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { describeExpectedFormat } from "./answerFormat";

const CUES = [
  "Format: simplified fraction",
  "Format: decimal",
  "Format: factored product",
  "Format: expanded polynomial",
  "Format: standard form",
  "Format: simplified radical",
  "Format: exact value",
  "Format: exact radian",
  "Format: evaluated exponent",
  "Format: evaluated number",
  "Format: evaluated decimal",
  "Format: ordered pair (x, y)",
  "Format: vector ⟨a, b⟩",
  "Format: inequality",
  "Format: equation",
] as const;

describe("describeExpectedFormat", () => {
  it("maps constraints and structural shapes onto the six fixed cues", () => {
    expect(describeExpectedFormat({ answer: "6/8", formatConstraint: "simplified-fraction" })).toBe(
      "Format: simplified fraction",
    );
    expect(describeExpectedFormat({ answer: "0.25", formatConstraint: "decimal" })).toBe(
      "Format: decimal",
    );
    expect(describeExpectedFormat({ answer: "5000 + 80 + 2", formatConstraint: "place-sum" })).toBe(
      "Format: expanded sum",
    );
    expect(describeExpectedFormat({ answer: "2x + h", formatConstraint: "canceled-quotient" })).toBe(
      "Format: canceled quotient",
    );
    expect(describeExpectedFormat({ answer: "(x+2)(x+3)", formatConstraint: "factored-product" })).toBe(
      "Format: factored product",
    );
    expect(describeExpectedFormat({ answer: "x^2 + 5x + 6", formatConstraint: "expanded-polynomial" })).toBe(
      "Format: expanded polynomial",
    );
    expect(describeExpectedFormat({ answer: "6 + 8i", formatConstraint: "standard-complex" })).toBe(
      "Format: standard form",
    );
    expect(describeExpectedFormat({ answer: "3√2", formatConstraint: "simplified-radical" })).toBe(
      "Format: simplified radical",
    );
    expect(describeExpectedFormat({ answer: "sqrt(2)/2", formatConstraint: "exact-trig" })).toBe(
      "Format: exact value",
    );
    expect(describeExpectedFormat({ answer: "pi/6", formatConstraint: "exact-radian" })).toBe(
      "Format: exact radian",
    );
    expect(describeExpectedFormat({ answer: "8", formatConstraint: "evaluated-exponent" })).toBe(
      "Format: evaluated exponent",
    );
    expect(describeExpectedFormat({ answer: "28", formatConstraint: "evaluated-integer" })).toBe(
      "Format: evaluated number",
    );
    expect(describeExpectedFormat({ answer: "0.75", formatConstraint: "evaluated-decimal" })).toBe(
      "Format: evaluated decimal",
    );
    expect(describeExpectedFormat({ answer: "(2, 3)" })).toBe("Format: ordered pair (x, y)");
    expect(describeExpectedFormat({ answer: "(2,3)" })).toBe("Format: ordered pair (x, y)");
    expect(describeExpectedFormat({ answer: "<2, 3>" })).toBe("Format: vector ⟨a, b⟩");
    expect(describeExpectedFormat({ answer: "⟨2, 3⟩" })).toBe("Format: vector ⟨a, b⟩");
    expect(describeExpectedFormat({ answer: "x > 4" })).toBe("Format: inequality");
    expect(describeExpectedFormat({ answer: "x >= -4" })).toBe("Format: inequality");
    expect(describeExpectedFormat({ answer: "x≤5" })).toBe("Format: inequality");
    expect(describeExpectedFormat({ answer: "x = 12" })).toBe("Format: equation");
    expect(describeExpectedFormat({ answer: "2x + 6 = 10" })).toBe("Format: equation");
  });

  it("stays quiet for integers, polynomials, radicals, complexes, and bare fractions", () => {
    for (const answer of ["5", "4,706", "3x + 10", "2x + h", "x^2 + 5x + 6", "5√2", "3 + 4i", "1/2", "(x-4)(x+4)"]) {
      expect(describeExpectedFormat({ answer }), answer).toBeNull();
    }
  });

  it("names an expanded sum without leaking its digits", () => {
    const cue = describeExpectedFormat({ answer: "5000 + 80 + 2", formatConstraint: "place-sum" });
    expect(cue).toBe("Format: expanded sum");
    expect(cue).not.toMatch(/\d/);
    expect(cue).not.toContain("5000");
    expect(cue).not.toContain("+");
  });

  it("names a simplified radical without leaking its digits", () => {
    const cue = describeExpectedFormat({ answer: "6√2", formatConstraint: "simplified-radical" });
    expect(cue).toBe("Format: simplified radical");
    expect(cue).not.toMatch(/\d/);
    expect(cue).not.toContain("6");
    expect(cue).not.toContain("2");
    expect(cue).not.toContain("√");
  });

  it("names an exact trig value without leaking its digits", () => {
    const cue = describeExpectedFormat({ answer: "sqrt(2)/2", formatConstraint: "exact-trig" });
    expect(cue).toBe("Format: exact value");
    expect(cue).not.toMatch(/\d/);
    expect(cue).not.toContain("sqrt");
    expect(cue).not.toContain("2");
  });

  it("names an evaluated exponent without leaking its digits", () => {
    const cue = describeExpectedFormat({ answer: "12", formatConstraint: "evaluated-exponent" });
    expect(cue).toBe("Format: evaluated exponent");
    expect(cue).not.toMatch(/\d/);
    expect(cue).not.toContain("12");
  });

  it("names an evaluated integer without leaking its digits", () => {
    const cue = describeExpectedFormat({ answer: "28", formatConstraint: "evaluated-integer" });
    expect(cue).toBe("Format: evaluated number");
    expect(cue).not.toMatch(/\d/);
    expect(cue).not.toContain("28");
  });

  it("names an evaluated decimal without leaking its digits", () => {
    const cue = describeExpectedFormat({ answer: "0.75", formatConstraint: "evaluated-decimal" });
    expect(cue).toBe("Format: evaluated decimal");
    expect(cue).not.toMatch(/\d/);
    expect(cue).not.toContain("0.75");
    expect(cue).not.toContain("75");
  });

  it("names an exact radian without leaking its digits", () => {
    const cue = describeExpectedFormat({ answer: "5pi/6", formatConstraint: "exact-radian" });
    expect(cue).toBe("Format: exact radian");
    expect(cue).not.toMatch(/\d/);
    expect(cue).not.toContain("pi");
    expect(cue).not.toContain("5");
    expect(cue).not.toContain("6");
  });

  it("names standard form without leaking its digits", () => {
    const cue = describeExpectedFormat({ answer: "-10 + 11i", formatConstraint: "standard-complex" });
    expect(cue).toBe("Format: standard form");
    expect(cue).not.toMatch(/\d/);
    expect(cue).not.toContain("10");
    expect(cue).not.toContain("11");
    expect(cue).not.toContain("i");
  });

  it("prefers an explicit constraint over the shape of the answer", () => {
    expect(describeExpectedFormat({ answer: "1/2", formatConstraint: "simplified-fraction" })).toBe(
      "Format: simplified fraction",
    );
    expect(describeExpectedFormat({ answer: "x = 2", formatConstraint: "decimal" })).toBe(
      "Format: decimal",
    );
    expect(describeExpectedFormat({ answer: "3 + 4i", formatConstraint: "standard-complex" })).toBe(
      "Format: standard form",
    );
    expect(describeExpectedFormat({ answer: "x = 2", formatConstraint: "simplified-radical" })).toBe(
      "Format: simplified radical",
    );
    expect(describeExpectedFormat({ answer: "0.5", formatConstraint: "exact-trig" })).toBe(
      "Format: exact value",
    );
  });

  it("never reads other problem fields or leaks answer text", () => {
    const problem = {
      answer: "(12, -4)",
      formatConstraint: undefined,
      get acceptableAnswers(): string[] {
        throw new Error("read acceptableAnswers");
      },
      get prompt(): string {
        throw new Error("read prompt");
      },
      get hint(): string {
        throw new Error("read hint");
      },
    };
    const cue = describeExpectedFormat(problem);
    expect(CUES).toContain(cue);
    expect(cue).not.toMatch(/\d/);
    expect(cue).not.toContain("12");
    expect(cue).not.toContain("(12, -4)");
  });

  it("does not name the fields it must ignore", () => {
    const source = readFileSync(new URL("./answerFormat.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/acceptableAnswers/);
    expect(source).not.toMatch(/\bprompt\b/);
    expect(source).not.toMatch(/\bhint\b/);
  });
});
