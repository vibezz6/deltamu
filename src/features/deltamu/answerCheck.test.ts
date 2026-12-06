import { describe, expect, it } from "vitest";
import { checkMathAnswer } from "./answerCheck";

describe("checkMathAnswer", () => {
  it("normalizes commas, dollar signs, percent signs, and trailing unit words", () => {
    expect(checkMathAnswer("4,706", "4706")).toBe(true);
    expect(checkMathAnswer("$40", "40")).toBe(true);
    expect(checkMathAnswer("25%", "25")).toBe(true);
    expect(checkMathAnswer("18 mph", "18")).toBe(true);
    expect(checkMathAnswer("240 miles", "240")).toBe(true);
    expect(checkMathAnswer("45 cm2", "45")).toBe(true);
    expect(checkMathAnswer("55 degrees", "55")).toBe(true);
    expect(checkMathAnswer("48 dollars", "48")).toBe(true);
  });

  it("accepts equivalent fractions, mixed numbers, and leading-dot decimals", () => {
    expect(checkMathAnswer("0.75", "3/4")).toBe(true);
    expect(checkMathAnswer(".75", "3/4")).toBe(true);
    expect(checkMathAnswer("-.5", "-0.5")).toBe(true);
    expect(checkMathAnswer("1 1/2", "3/2")).toBe(true);
    expect(checkMathAnswer("6/8", "3/4")).toBe(true);
    expect(checkMathAnswer("1/2", "0.5")).toBe(true);
    expect(checkMathAnswer("0.126", "0.125")).toBe(false);
  });

  it("handles equation prefixes and linear expression forms", () => {
    expect(checkMathAnswer("x = 7", "7")).toBe(true);
    expect(checkMathAnswer("10 + 3x", "3x + 10")).toBe(true);
    expect(checkMathAnswer("-7+6x", "6x - 7")).toBe(true);
    expect(checkMathAnswer("6*x - 7", "6x - 7")).toBe(true);
    expect(checkMathAnswer("6x + -7", "6x - 7")).toBe(true);
  });

  it("normalizes direct and reversed inequalities and rejects wrong answers", () => {
    expect(checkMathAnswer("x>= -4", "x >= -4")).toBe(true);
    expect(checkMathAnswer("x ≥ -4", "x >= -4")).toBe(true);
    expect(checkMathAnswer("-4 <= x", "x >= -4")).toBe(true);
    expect(checkMathAnswer("4 < x", "x > 4")).toBe(true);
    expect(checkMathAnswer("x < 4", "x > 4")).toBe(false);
    expect(checkMathAnswer("12", "13")).toBe(false);
  });

  it("accepts factored quadratics in either order, with spaces", () => {
    expect(checkMathAnswer("(x + 3)(x + 2)", "(x+2)(x+3)")).toBe(true);
    expect(checkMathAnswer("(x+3)(x+2)", "(x+2)(x+3)")).toBe(true);
    expect(checkMathAnswer("(x-3)(x+2)", "(x+2)(x-3)")).toBe(true);
    expect(checkMathAnswer("(x+2)*(x+3)", "(x+3)(x+2)")).toBe(true);
    expect(checkMathAnswer("(x+1)(x+6)", "(x+2)(x+3)")).toBe(false);
    expect(checkMathAnswer("(x-2)(x-3)", "(x+2)(x+3)")).toBe(false);
  });

  it("accepts ordered pairs and rejects a swap or a thousands-separator number", () => {
    expect(checkMathAnswer("(2, 3)", "(2,3)")).toBe(true);
    expect(checkMathAnswer("2, 3", "(2,3)")).toBe(true);
    expect(checkMathAnswer("(3/2, 4)", "(1.5, 4)")).toBe(true);
    expect(checkMathAnswer("(3, 2)", "(2, 3)")).toBe(false);
    expect(checkMathAnswer("4,706", "4706")).toBe(true);
    expect(checkMathAnswer("4,706", "(4, 706)")).toBe(false);
  });

  it("enforces simplified-fraction and decimal format constraints when specified", () => {
    expect(checkMathAnswer("1/2", "1/2", [], "simplified-fraction")).toBe(true);
    expect(checkMathAnswer("6/12", "1/2", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("0.5", "1/2", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("0.25", "0.25", [], "decimal")).toBe(true);
    expect(checkMathAnswer(".25", "0.25", [], "decimal")).toBe(true);
    expect(checkMathAnswer("1/4", "0.25", [], "decimal")).toBe(false);
  });
});
