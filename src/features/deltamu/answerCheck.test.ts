import { describe, expect, it } from "vitest";
import { checkMathAnswer } from "./answerCheck";

describe("checkMathAnswer", () => {
  it("normalizes commas, dollar signs, and percent signs", () => {
    expect(checkMathAnswer("4,706", "4706")).toBe(true);
    expect(checkMathAnswer("$40", "40")).toBe(true);
    expect(checkMathAnswer("25%", "25")).toBe(true);
  });

  it("accepts equivalent fractions and decimals", () => {
    expect(checkMathAnswer("0.75", "3/4")).toBe(true);
    expect(checkMathAnswer("6/8", "3/4")).toBe(true);
    expect(checkMathAnswer("1/2", "0.5")).toBe(true);
  });

  it("handles equation prefixes and linear expression commutativity", () => {
    expect(checkMathAnswer("x = 7", "7")).toBe(true);
    expect(checkMathAnswer("10 + 3x", "3x + 10")).toBe(true);
    expect(checkMathAnswer("-7+6x", "6x - 7")).toBe(true);
  });

  it("normalizes inequalities and rejects wrong answers", () => {
    expect(checkMathAnswer("x>= -4", "x >= -4")).toBe(true);
    expect(checkMathAnswer("x ≥ -4", "x >= -4")).toBe(true);
    expect(checkMathAnswer("x < 4", "x > 4")).toBe(false);
    expect(checkMathAnswer("12", "13")).toBe(false);
  });
});
