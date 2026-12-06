import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkMathAnswer } from "./answerCheck";
import { checkStep, extractAnswerFromStep } from "./stepCheck";

describe("checkStep", () => {
  it("stays quiet for a blank line, the first line, prose, partials, inequalities, and pairs", () => {
    expect(checkStep("", "2x + 6")).toEqual({ status: "note" });
    expect(checkStep("   ", "x = 5")).toEqual({ status: "note" });
    expect(checkStep("x = 5", "   ")).toEqual({ status: "note" });
    expect(checkStep("2x + 6", "subtract 2x")).toEqual({ status: "note" });
    expect(checkStep("subtract 2x", "x - 2")).toEqual({ status: "note" });
    expect(checkStep("2(x + 3)", "2x+")).toEqual({ status: "note" });
    expect(checkStep("2(x + 3)", "(x+1")).toEqual({ status: "note" });
    expect(checkStep("x = 5", "x =")).toEqual({ status: "note" });
    expect(checkStep("x > 4", "4 < x")).toEqual({ status: "note" });
    expect(checkStep("x >= -4", "x ≥ -4")).toEqual({ status: "note" });
    expect(checkStep("(2, 3)", "(3, 2)")).toEqual({ status: "note" });
    expect(checkStep("2, 3", "3, 2")).toEqual({ status: "note" });
  });

  it("marks equivalent expression rewrites", () => {
    expect(checkStep("2(x + 3)", "2x + 6")).toEqual({
      status: "equivalent",
      message: "Equivalent",
    });
    expect(checkStep("2x + 6", "2(x + 3)")).toEqual({
      status: "equivalent",
      message: "Equivalent",
    });
    expect(checkStep("(x+2)(x+3)", "x^2 + 5x + 6")).toEqual({
      status: "equivalent",
      message: "Equivalent",
    });
    expect(checkStep("3*sqrt(2)", "sqrt(18)")).toEqual({
      status: "equivalent",
      message: "Equivalent",
    });
  });

  it("marks unequal expressions", () => {
    expect(checkStep("2x + 6", "2x + 7")).toEqual({
      status: "mismatch",
      message: "Check this step",
    });
    expect(checkStep("x + y", "x + z")).toEqual({
      status: "mismatch",
      message: "Check this step",
    });
  });

  it("follows legal equation steps, including scale, swap, and two variables", () => {
    expect(checkStep("3x - 7 = 2x + 5", "x - 7 = 5")).toEqual({
      status: "equivalent",
      message: "Equivalent",
    });
    expect(checkStep("x - 7 = 5", "x = 12")).toEqual({
      status: "equivalent",
      message: "Equivalent",
    });
    expect(checkStep("2x + 6 = 10", "x + 3 = 5")).toEqual({
      status: "equivalent",
      message: "Equivalent",
    });
    expect(checkStep("x + 3 = 5", "x = 2")).toEqual({
      status: "equivalent",
      message: "Equivalent",
    });
    expect(checkStep("2x = 6", "x = 3")).toEqual({
      status: "equivalent",
      message: "Equivalent",
    });
    expect(checkStep("5 = x", "x = 5")).toEqual({
      status: "equivalent",
      message: "Equivalent",
    });
    expect(checkStep("x = 5", "5 = x")).toEqual({
      status: "equivalent",
      message: "Equivalent",
    });
    expect(checkStep("x + y = 5", "2x + 2y = 10")).toEqual({
      status: "equivalent",
      message: "Equivalent",
    });
    expect(checkStep("y = 2x + 3", "2x + 3 = y")).toEqual({
      status: "equivalent",
      message: "Equivalent",
    });
    expect(checkStep("2x + 6 = 10", "-2x - 6 = -10")).toEqual({
      status: "equivalent",
      message: "Equivalent",
    });
  });

  it("rejects sign flips, squaring, zeroing, lost roots, and expression/equation jumps", () => {
    expect(checkStep("x = 5", "-x = 5")).toEqual({
      status: "mismatch",
      message: "Check this step",
    });
    expect(checkStep("x = 2", "x^2 = 4")).toEqual({
      status: "mismatch",
      message: "Check this step",
    });
    expect(checkStep("2x = 6", "0 = 0")).toEqual({
      status: "mismatch",
      message: "Check this step",
    });
    expect(checkStep("x(x-1) = 0", "x - 1 = 0")).toEqual({
      status: "mismatch",
      message: "Check this step",
    });
    expect(checkStep("x = 12", "x = 11")).toEqual({
      status: "mismatch",
      message: "Check this step",
    });
    expect(checkStep("2x + 6", "2x + 6 = 10")).toEqual({
      status: "mismatch",
      message: "Check this step",
    });
    expect(checkStep("x = 12", "12")).toEqual({
      status: "mismatch",
      message: "Check this step",
    });
    expect(checkMathAnswer("2x = 6", "x = 3")).toBe(false);
    expect(checkMathAnswer("x = 1/2", "1/2", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("x = 5", "5")).toBe(true);
  });
});

describe("extractAnswerFromStep", () => {
  it("lifts a constant off a single-variable equation", () => {
    expect(extractAnswerFromStep("x = 12")).toBe("12");
    expect(extractAnswerFromStep("x=12")).toBe("12");
    expect(extractAnswerFromStep("  5 = x  ")).toBe("5");
    expect(extractAnswerFromStep("x = 3/4")).toBe("3/4");
    expect(extractAnswerFromStep("X = 12")).toBe("12");
    expect(extractAnswerFromStep("1/2 = x")).toBe("1/2");
  });

  it("leaves variable equations and bare expressions intact", () => {
    expect(extractAnswerFromStep("y = 2x + 3")).toBe("y = 2x + 3");
    expect(extractAnswerFromStep("2x + 6")).toBe("2x + 6");
    expect(extractAnswerFromStep("x = 2x + 3")).toBe("x = 2x + 3");
    expect(extractAnswerFromStep("x = y")).toBe("x = y");
    expect(extractAnswerFromStep("  2(x + 3)  ")).toBe("2(x + 3)");
  });
});

describe("stepCheck source", () => {
  it("has no eval or Function, and reuses the answer checker", () => {
    const source = readFileSync(new URL("./stepCheck.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/\beval\s*\(/);
    expect(source).not.toMatch(/\bnew\s+Function\b/);
    expect(source).not.toMatch(/\bFunction\s*\(/);
    expect(source).toContain('from "./answerCheck"');
    expect(source).not.toMatch(/function parse/);
    expect(source).not.toMatch(/function tokenize/);
  });
});
