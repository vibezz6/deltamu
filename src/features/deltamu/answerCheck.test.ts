import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  checkMathAnswer,
  classifyMathExpressions,
  classifyMathResiduals,
  trySplitMathEquation,
} from "./answerCheck";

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

  it("accepts a reordered place sum and rejects a collapsed integer", () => {
    const canonical = "5000 + 80 + 2";
    expect(checkMathAnswer("80 + 5000 + 2", canonical, [], "place-sum")).toBe(true);
    expect(checkMathAnswer("5,000 + 80 + 2", canonical, [], "place-sum")).toBe(true);
    expect(checkMathAnswer("5000+80+2", canonical, [], "place-sum")).toBe(true);
    expect(checkMathAnswer("5082", canonical, [], "place-sum")).toBe(false);
    expect(checkMathAnswer("5,082", canonical, [], "place-sum")).toBe(false);
    expect(checkMathAnswer("5000 + 0 + 80 + 2", canonical, [], "place-sum")).toBe(false);
    expect(checkMathAnswer("5000 + 82", canonical, [], "place-sum")).toBe(false);
    expect(checkMathAnswer("5000 - 80 + 2", canonical, [], "place-sum")).toBe(false);
    expect(checkMathAnswer("5082", canonical)).toBe(true);
  });

  it("rejects an uncanceled quotient and still grades a canceled multi-variable quotient", () => {
    const m = 4;
    expect(checkMathAnswer(String(m), String(m), [], "canceled-quotient")).toBe(true);
    expect(checkMathAnswer(`${m}/1`, String(m), [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer(`${m}÷1`, String(m), [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer(`${m}⁄1`, String(m), [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer(`\\frac{${m}}{1}`, String(m), [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer(`\\dfrac{${m}}{1}`, String(m), [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer(`${m}/1`, String(m))).toBe(true);

    const canonical = "2x + h";
    for (const accepted of ["2x+h", "h+2x", "2*x+h", "(2x+h)", "2x + h"]) {
      expect(checkMathAnswer(accepted, canonical, [], "canceled-quotient"), accepted).toBe(true);
    }
    expect(checkMathAnswer("((2x+h)*h)/h", canonical, [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("(2xh + h^2)/h", canonical, [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("\\frac{2x+h}{1}", canonical, [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("\\dfrac{((2x+h)*h)}{h}", canonical, [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("2x", canonical, [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("0", canonical, [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("4/1", canonical, [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("2x+b", canonical, [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("((2x+h)*h)/h", canonical)).toBe(true);
  });

  it("keeps an equivalent radical or uncanceled rational when no format is required", () => {
    expect(checkMathAnswer("\\frac{x^2-9}{x-3}", "x+3")).toBe(true);
    expect(checkMathAnswer("sqrt(18)", "3√2")).toBe(true);
    expect(checkMathAnswer("sqrt(18)", "3√2", [], "simplified-radical")).toBe(false);
    expect(checkMathAnswer("\\frac{x^2-9}{x-3}", "x+3", [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("(x-3)(x+3)/(x-3)", "x+3", [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("(x+3)/1", "x+3", [], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("x+3", "x+3", [], "canceled-quotient")).toBe(true);
  });

  it("grades a canceled limit integer and rejects the hole, the input, and a leftover fraction", () => {
    expect(checkMathAnswer("12", "12", ["12"], "canceled-quotient")).toBe(true);
    expect(checkMathAnswer("12.0", "12", ["12"], "canceled-quotient")).toBe(true);
    expect(checkMathAnswer("0", "12", ["12"], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("6", "12", ["12"], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("x + 6", "12", ["12"], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("12/1", "12", ["12"], "canceled-quotient")).toBe(false);
    expect(checkMathAnswer("\\frac{12}{1}", "12", ["12"], "canceled-quotient")).toBe(false);
  });

  it("requires a product of factors and still accepts the expanded polynomial unconstrained", () => {
    expect(checkMathAnswer("(x+2)(x+3)", "(x+2)(x+3)", [], "factored-product")).toBe(true);
    expect(checkMathAnswer("(x+3)(x+2)", "(x+2)(x+3)", [], "factored-product")).toBe(true);
    expect(checkMathAnswer("(x + 3)*(x + 2)", "(x+2)(x+3)", [], "factored-product")).toBe(true);
    expect(checkMathAnswer("(2x+1)(x+2)", "(2x+1)(x+2)", [], "factored-product")).toBe(true);
    expect(checkMathAnswer("(x-4)(x+4)", "(x-4)(x+4)", [], "factored-product")).toBe(true);
    expect(checkMathAnswer("3(2x+3)", "3(2x+3)", [], "factored-product")).toBe(true);
    expect(checkMathAnswer("(2x+3)3", "3(2x+3)", [], "factored-product")).toBe(true);
    expect(checkMathAnswer("3*(2x+3)", "3(2x+3)", [], "factored-product")).toBe(true);

    const rejected = [
      ["x^2+5x+6", "(x+2)(x+3)"],
      ["2x^2+5x+2", "(2x+1)(x+2)"],
      ["x^2-16", "(x-4)(x+4)"],
      ["6x+9", "3(2x+3)"],
      ["(x^2+5x+6)", "(x+2)(x+3)"],
      ["1(6x+9)", "3(2x+3)"],
      ["(1)(x^2+5x+6)", "(x+2)(x+3)"],
      ["((x+2)(x+3))", "(x+2)(x+3)"],
      ["2(x^2+5x+6)", "(x+2)(x+3)"],
      ["0(6x+9)", "6x+9"],
    ] as const;
    for (const [input, canonical] of rejected) {
      expect(checkMathAnswer(input, canonical, [], "factored-product"), input).toBe(false);
    }
    expect(checkMathAnswer("x^2+5x+6", "(x+2)(x+3)")).toBe(true);
    expect(checkMathAnswer("2x^2+5x+2", "(2x+1)(x+2)")).toBe(true);
    expect(checkMathAnswer("x^2-16", "(x-4)(x+4)")).toBe(true);
    expect(checkMathAnswer("6x+9", "3(2x+3)")).toBe(true);
    expect(checkMathAnswer("(x^2+5x+6)", "(x+2)(x+3)")).toBe(true);
    expect(checkMathAnswer("1(6x+9)", "6x+9")).toBe(true);
    expect(checkMathAnswer("(1)(x^2+5x+6)", "x^2+5x+6")).toBe(true);
    expect(checkMathAnswer("((x+2)(x+3))", "(x+2)(x+3)")).toBe(true);
  });

  it("requires an expanded polynomial and still accepts an unexpanded product unconstrained", () => {
    const accepted = [
      ["x^2 + 5x + 6", "x^2 + 5x + 6"],
      ["2x^2 + 7x + 3", "2x^2 + 7x + 3"],
      ["x^2 - 2x - 8", "x^2 - 2x - 8"],
      ["x^2+5x+6", "x^2 + 5x + 6"],
      ["5x + x^2 + 6", "x^2 + 5x + 6"],
      ["(x^2 + 5x + 6)", "x^2 + 5x + 6"],
      ["\\left(x^2 + 5x + 6\\right)", "x^2 + 5x + 6"],
    ] as const;
    for (const [input, canonical] of accepted) {
      expect(checkMathAnswer(input, canonical, [], "expanded-polynomial"), input).toBe(true);
    }

    const rejected = [
      ["(x+2)(x+3)", "x^2 + 5x + 6"],
      ["(x+3)*(x+2)", "x^2 + 5x + 6"],
      ["(2x+1)(x+2)", "2x^2 + 5x + 2"],
      ["((x+2)(x+3))", "x^2 + 5x + 6"],
      ["(x+2)^2", "x^2 + 4x + 4"],
      ["2(x+1)(x+3)", "2x^2 + 8x + 6"],
      ["2(x^2+2x+1)", "2x^2 + 4x + 2"],
      ["1(x^2+5x+6)", "x^2 + 5x + 6"],
      ["x(x+5)+6", "x^2 + 5x + 6"],
    ] as const;
    for (const [input, canonical] of rejected) {
      expect(checkMathAnswer(input, canonical, [], "expanded-polynomial"), input).toBe(false);
      expect(checkMathAnswer(input, canonical), input).toBe(true);
    }
    expect(checkMathAnswer("(x+2)(x+3)", "x^2+5x+6")).toBe(true);
  });

  it("requires standard form and still accepts an unsimplified complex unconstrained", () => {
    const accepted = [
      ["6+8i", "6 + 8i"],
      ["8i+6", "6 + 8i"],
      ["6+8*i", "6 + 8i"],
      ["(6+8i)", "6 + 8i"],
      ["6 + 8i", "6 + 8i"],
      ["\\left(6+8i\\right)", "6 + 8i"],
      ["6+8\\cdot i", "6 + 8i"],
      ["25", "25"],
      ["0", "0"],
      ["-3", "-3"],
      ["-i", "-i"],
      ["i", "i"],
      ["4i", "4i"],
      ["-10+11i", "-10 + 11i"],
      ["6-i", "6 - i"],
      ["3+0i", "3"],
      ["11i-10", "-10 + 11i"],
      ["i+6", "6 + i"],
    ] as const;
    for (const [input, canonical] of accepted) {
      expect(checkMathAnswer(input, canonical, [], "standard-complex"), input).toBe(true);
    }

    const rejected = [
      ["2(3+4i)", "6+8i"],
      ["(2+3i)+(1+4i)", "3+7i"],
      ["(2+3i)(1+4i)", "-10+11i"],
      ["i^2", "-1"],
      ["9-16i^2", "25"],
      ["2+8i+3i", "2+11i"],
      ["(6+8i)(1)", "6+8i"],
      ["((6+8i))", "6+8i"],
    ] as const;
    for (const [input, canonical] of rejected) {
      expect(checkMathAnswer(input, canonical, [], "standard-complex"), input).toBe(false);
      expect(checkMathAnswer(input, canonical), input).toBe(true);
    }
  });

  it("requires a simplified radical and still accepts an unsimplified radical unconstrained", () => {
    const accepted = [
      ["3√2", "3√2"],
      ["3√(2)", "3√2"],
      ["3*sqrt(2)", "3√2"],
      ["3sqrt(2)", "3√2"],
      ["√2*3", "3√2"],
      ["(3√2)", "3√2"],
      ["\\left(3\\sqrt{2}\\right)", "3√2"],
      ["3 \\cdot \\sqrt{2}", "3√2"],
      ["+3√2", "3√2"],
      ["6√10", "6√10"],
      ["2√6", "2√6"],
      ["√5", "√5"],
      ["√(6)", "√6"],
    ] as const;
    for (const [input, canonical] of accepted) {
      expect(checkMathAnswer(input, canonical, [], "simplified-radical"), input).toBe(true);
    }

    const rejected = [
      ["sqrt(18)", "3√2"],
      ["√18", "3√2"],
      ["\\sqrt{18}", "3√2"],
      ["√(18)", "3√2"],
      ["3√8", "6√2"],
      ["2√18", "6√2"],
      ["√4*√2", "2√2"],
      ["√9*√2", "3√2"],
      ["√(4*2)", "2√2"],
      ["1√2", "√2"],
      ["1*√2", "√2"],
      ["√2*1", "√2"],
      ["0√5", "0"],
      ["((3√2))", "3√2"],
      ["√4", "2"],
      ["3√4", "6"],
      ["3√12", "6√3"],
      ["3√1", "3"],
      ["9√2", "3√2"],
    ] as const;
    for (const [input, canonical] of rejected) {
      expect(checkMathAnswer(input, canonical, [], "simplified-radical"), input).toBe(false);
    }
    for (const [input, canonical] of rejected) {
      if (input === "9√2") {
        expect(checkMathAnswer(input, canonical), input).toBe(false);
        continue;
      }
      expect(checkMathAnswer(input, canonical), input).toBe(true);
    }
  });

  it("requires an exact trig value and still accepts a decimal unconstrained", () => {
    const accepted = [
      ["0", "0"],
      ["1", "1"],
      ["-1", "-1"],
      ["1/2", "1/2"],
      ["-1/2", "-1/2"],
      ["sqrt(2)/2", "sqrt(2)/2"],
      ["√2/2", "sqrt(2)/2"],
      ["√(2)/2", "sqrt(2)/2"],
      ["(sqrt(2))/2", "sqrt(2)/2"],
      ["\\frac{\\sqrt{2}}{2}", "sqrt(2)/2"],
      ["\\frac{1}{2}", "1/2"],
      ["+1/2", "1/2"],
      ["(1)/2", "1/2"],
      ["-(1)/2", "-1/2"],
      ["sqrt(3)/2", "sqrt(3)/2"],
    ] as const;
    for (const [input, canonical] of accepted) {
      expect(checkMathAnswer(input, canonical, [], "exact-trig"), input).toBe(true);
    }

    const rejected = [
      ["0.5", "1/2"],
      ["-0.5", "-1/2"],
      ["0.7071", "sqrt(2)/2"],
      ["0.86603", "sqrt(3)/2"],
      ["1.0", "1"],
      ["0.0", "0"],
      ["-1.0", "-1"],
      ["2/4", "1/2"],
      ["2/2", "1"],
      ["sqrt(8)/4", "sqrt(2)/2"],
      ["√8/4", "sqrt(2)/2"],
      ["sqrt(12)/4", "sqrt(3)/2"],
      ["1*sqrt(2)/2", "sqrt(2)/2"],
      ["1√2/2", "sqrt(2)/2"],
      ["((sqrt(2))/2)", "sqrt(2)/2"],
      ["((sqrt(2)/2))", "sqrt(2)/2"],
      ["sqrt(4)/2", "1"],
      ["2√2/4", "sqrt(2)/2"],
      ["00", "0"],
      ["sqrt(2)/1", "sqrt(2)"],
    ] as const;
    for (const [input, canonical] of rejected) {
      expect(checkMathAnswer(input, canonical, [], "exact-trig"), input).toBe(false);
      expect(checkMathAnswer(input, canonical), input).toBe(true);
    }
  });

  it("requires an exact radian and still accepts an unreduced multiple unconstrained", () => {
    const accepted = [
      ["pi", "pi"],
      ["π", "pi"],
      ["\\pi", "pi"],
      ["2pi", "2pi"],
      ["2*pi", "2pi"],
      ["2π", "2pi"],
      ["pi*2", "2pi"],
      ["pi/2", "pi/2"],
      ["pi/6", "pi/6"],
      ["2pi/3", "2pi/3"],
      ["5pi/6", "5pi/6"],
      ["11pi/6", "11pi/6"],
      ["3pi/2", "3pi/2"],
      ["(pi)/6", "pi/6"],
      ["(2pi)/3", "2pi/3"],
      ["\\frac{\\pi}{6}", "pi/6"],
      ["\\frac{2\\pi}{3}", "2pi/3"],
      ["\\frac{5\\pi}{6}", "5pi/6"],
      ["(2pi)", "2pi"],
      ["+pi/6", "pi/6"],
    ] as const;
    for (const [input, canonical] of accepted) {
      expect(checkMathAnswer(input, canonical, [], "exact-radian"), input).toBe(true);
    }

    const rejected = [
      ["2pi/2", "pi"],
      ["4pi/2", "2pi"],
      ["2pi/4", "pi/2"],
      ["2pi/12", "pi/6"],
      ["4pi/6", "2pi/3"],
      ["10pi/12", "5pi/6"],
      ["6pi/4", "3pi/2"],
      ["22pi/12", "11pi/6"],
      ["1pi", "pi"],
      ["1*pi", "pi"],
      ["pi/1", "pi"],
      ["2pi/1", "2pi"],
      ["((pi/6))", "pi/6"],
      ["((pi))/6", "pi/6"],
      ["3.1416", "pi"],
      ["0.5236", "pi/6"],
    ] as const;
    for (const [input, canonical] of rejected) {
      expect(checkMathAnswer(input, canonical, [], "exact-radian"), input).toBe(false);
      expect(checkMathAnswer(input, canonical), input).toBe(true);
    }
  });

  it("requires an evaluated exponent and still accepts an uncombined sum unconstrained", () => {
    const accepted = [
      ["8", "8"],
      ["-2", "-2"],
      ["0", "0"],
      ["+8", "8"],
      ["(8)", "8"],
      ["n = 8", "8"],
      ["n=8", "8"],
      ["x^8", "x^8"],
      ["x^{8}", "x^8"],
      ["x^{-2}", "x^-2"],
    ] as const;
    for (const [input, canonical] of accepted) {
      expect(checkMathAnswer(input, canonical, [], "evaluated-exponent"), input).toBe(true);
    }

    const rejected = [
      ["3+5", "8"],
      ["3 + 5", "8"],
      ["2*4", "8"],
      ["1*8", "8"],
      ["x^{3+5}", "x^8"],
      ["x^(8)", "x^8"],
      ["((8))", "8"],
      ["08", "8"],
      ["8.0", "8"],
    ] as const;
    for (const [input, canonical] of rejected) {
      expect(checkMathAnswer(input, canonical, [], "evaluated-exponent"), input).toBe(false);
      expect(checkMathAnswer(input, canonical), input).toBe(true);
    }
  });

  it("requires an evaluated integer and still accepts an unevaluated expression unconstrained", () => {
    const accepted = [
      ["28", "28"],
      ["(28)", "28"],
      ["-4", "-4"],
      ["0", "0"],
      ["+6", "6"],
      ["x = 6", "6"],
      ["n = 6", "6"],
      ["n=6", "6"],
      ["(x = 6)", "6"],
      ["\\left(28\\right)", "28"],
      ["115°", "115"],
      ["(115)°", "115"],
      ["(115°)", "115"],
      ["72 degrees", "72"],
      ["72 deg", "72"],
      ["(72 degrees)", "72"],
      ["48 cm^2", "48"],
      ["(48 cm^2)", "48"],
      ["x = 72°", "72"],
      ["(x = 72°)", "72"],
      ["c = 5", "5"],
      ["b = 13", "13"],
    ] as const;
    for (const [input, canonical] of accepted) {
      expect(checkMathAnswer(input, canonical, [], "evaluated-integer"), input).toBe(true);
    }

    const rejected = [
      ["7*2^2", "28"],
      ["7*4", "28"],
      ["7-1", "6"],
      ["2+4", "6"],
      ["ln(e^2)", "2"],
      ["log(4)/log(2)", "2"],
      ["28.0", "28"],
      ["028", "28"],
      ["((28))", "28"],
      ["x^6", "x^6"],
      ["180-65°", "115"],
      ["(180-65)°", "115"],
      ["90-25 degrees", "65"],
      ["12*4 cm^2", "48"],
      ["sqrt(25)", "5"],
      ["c = sqrt(25)", "5"],
      ["4*4*4", "64"],
    ] as const;
    for (const [input, canonical] of rejected) {
      expect(checkMathAnswer(input, canonical, [], "evaluated-integer"), input).toBe(false);
      expect(checkMathAnswer(input, canonical), input).toBe(true);
    }

    const unfinishedWraps = [
      ["cm = 48", "48"],
      ["side = 48", "48"],
      ["((115°))", "115"],
      ["(180-65°)", "115"],
      ["(12*4 cm^2)", "48"],
    ] as const;
    for (const [input, canonical] of unfinishedWraps) {
      expect(checkMathAnswer(input, canonical, [], "evaluated-integer"), input).toBe(false);
    }
  });

  it("requires an evaluated decimal and still accepts an unevaluated expression unconstrained", () => {
    const accepted = [
      ["0.75", "0.75"],
      [".75", "0.75"],
      ["+0.75", "0.75"],
      ["-0.75", "-0.75"],
      ["(0.75)", "0.75"],
      ["\\left(0.75\\right)", "0.75"],
      ["0.750", "0.75"],
      ["1.0", "1"],
      ["2", "2.0"],
    ] as const;
    for (const [input, canonical] of accepted) {
      expect(checkMathAnswer(input, canonical, [], "evaluated-decimal"), input).toBe(true);
    }

    const rejected = [
      ["0.4+0.35", "0.75"],
      ["0.4*0.35", "0.14"],
      ["75/100", "0.75"],
      ["1 1/2", "1.5"],
      ["x=0.75", "0.75"],
      ["n=0.75", "0.75"],
      ["00.75", "0.75"],
      ["02", "2"],
      ["((0.75))", "0.75"],
    ] as const;
    for (const [input, canonical] of rejected) {
      expect(checkMathAnswer(input, canonical, [], "evaluated-decimal"), input).toBe(false);
      expect(checkMathAnswer(input, canonical), input).toBe(true);
    }
    expect(checkMathAnswer("5.", "5", [], "evaluated-decimal")).toBe(false);
    expect(checkMathAnswer("1e-2", "0.01", [], "evaluated-decimal")).toBe(false);
    expect(checkMathAnswer("0.25", "0.25", [], "decimal")).toBe(true);
    expect(checkMathAnswer("1/4", "0.25", [], "decimal")).toBe(false);
  });

  it("enforces simplified-fraction and decimal format constraints when specified", () => {
    expect(checkMathAnswer("1/2", "1/2", [], "simplified-fraction")).toBe(true);
    expect(checkMathAnswer("6/12", "1/2", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("0.5", "1/2", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("0.25", "0.25", [], "decimal")).toBe(true);
    expect(checkMathAnswer(".25", "0.25", [], "decimal")).toBe(true);
    expect(checkMathAnswer("1/4", "0.25", [], "decimal")).toBe(false);
    expect(checkMathAnswer("2÷3", "2/3", [], "simplified-fraction")).toBe(true);
    expect(checkMathAnswer("6÷8", "3/4", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("1÷4", "0.25", [], "decimal")).toBe(false);
  });

  it("grades reduced mixed numbers under simplified-fraction and rejects them as decimals", () => {
    expect(checkMathAnswer("5 1/3", "16/3", [], "simplified-fraction")).toBe(true);
    expect(checkMathAnswer("+5 1/3", "16/3", [], "simplified-fraction")).toBe(true);
    expect(checkMathAnswer("-1 1/2", "-3/2", [], "simplified-fraction")).toBe(true);
    expect(checkMathAnswer("−1 1/2", "-3/2", [], "simplified-fraction")).toBe(true);
    expect(checkMathAnswer("5 1÷3", "16/3", [], "simplified-fraction")).toBe(true);
    expect(checkMathAnswer("1 1/2", "3/2", [], "simplified-fraction")).toBe(true);
    expect(checkMathAnswer("16/3", "5 1/3", [], "simplified-fraction")).toBe(true);

    expect(checkMathAnswer("1 2/4", "3/2", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("5 2/6", "16/3", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("1 3/6", "3/2", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("1 3/9", "4/3", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("-1 3/6", "-3/2", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("1 3/2", "5/2", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("0 1/2", "1/2", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("2 2/2", "3", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("51/3", "16/3", [], "simplified-fraction")).toBe(false);

    expect(checkMathAnswer("5 1/3", "16/3", [], "decimal")).toBe(false);
    expect(checkMathAnswer("1 1/2", "1.5", [], "decimal")).toBe(false);
    expect(checkMathAnswer("-1 1/2", "-1.5", [], "decimal")).toBe(false);
    expect(checkMathAnswer("1÷2", "0.5", [], "decimal")).toBe(false);
    expect(checkMathAnswer("1.5", "1.5", [], "decimal")).toBe(true);
    expect(checkMathAnswer(".5", ".5", [], "decimal")).toBe(true);
    expect(checkMathAnswer("5", "5", [], "decimal")).toBe(true);

    expect(checkMathAnswer("1 3/6", "3/2")).toBe(true);
    expect(checkMathAnswer("5 1/3", "16/3")).toBe(true);
  });

  it("grades equivalent algebraic expressions", () => {
    expect(checkMathAnswer("2x + 6", "2(x + 3)")).toBe(true);
    expect(checkMathAnswer("2(x+3)", "2x+6")).toBe(true);
    expect(checkMathAnswer("3(x - 2) + 4", "3x - 2")).toBe(true);
    expect(checkMathAnswer("(x+1)2", "2x + 2")).toBe(true);
    expect(checkMathAnswer("xy", "x*y")).toBe(true);
    expect(checkMathAnswer("yx", "x*y")).toBe(true);
    expect(checkMathAnswer("2x", "x + x")).toBe(true);
    expect(checkMathAnswer("y = 2(x + 3)", "2x + 6")).toBe(true);
    expect(checkMathAnswer("2x + 1", "2x + 2")).toBe(false);
  });

  it("grades factored quadratics in either order, including expanded form", () => {
    expect(checkMathAnswer("(x-2)(x+3)", "(x+3)(x-2)")).toBe(true);
    expect(checkMathAnswer("(2x-1)(x+4)", "(x+4)(2x-1)")).toBe(true);
    expect(checkMathAnswer("(2x - 1)(x + 4)", "2x^2 + 7x - 4")).toBe(true);
    expect(checkMathAnswer("(x+2)(x+3)", "x^2 + 5x + 6")).toBe(true);
    expect(checkMathAnswer("(x+3)^2", "(x+3)(x+3)")).toBe(true);
    expect(checkMathAnswer("(x+1)(x+6)", "x^2 + 5x + 6")).toBe(false);
    expect(checkMathAnswer("(2x-1)(x+4)", "(2x+1)(x+4)")).toBe(false);
  });

  it("grades polynomials, right-associative exponents, and unary minus", () => {
    expect(checkMathAnswer("x^3 * x^2", "x^5")).toBe(true);
    expect(checkMathAnswer("2^3^2", "512")).toBe(true);
    expect(checkMathAnswer("2^3^2", "64")).toBe(false);
    expect(checkMathAnswer("(2^3)^2", "64")).toBe(true);
    expect(checkMathAnswer("2^-3", "1/8")).toBe(true);
    expect(checkMathAnswer("-x^2", "-(x^2)")).toBe(true);
    expect(checkMathAnswer("-x^2", "-1 * x^2")).toBe(true);
    expect(checkMathAnswer("-2^2", "-4")).toBe(true);
    expect(checkMathAnswer("(-2)^2", "4")).toBe(true);
    expect(checkMathAnswer("-x^2", "(-x)^2")).toBe(false);
    expect(checkMathAnswer("(-x)^2", "x^2")).toBe(true);
    expect(checkMathAnswer("x² - 9", "(x-3)(x+3)")).toBe(true);
    expect(checkMathAnswer("x^{2}", "x^2")).toBe(true);
    expect(checkMathAnswer("(x+1)^5", "x^5 + 5x^4 + 10x^3 + 10x^2 + 5x + 1")).toBe(true);
    expect(checkMathAnswer("x^5 + 1", "x^5")).toBe(false);
    expect(checkMathAnswer("x^5 - x^5 + 3", "3")).toBe(true);
  });

  it("grades simplified radicals and exact pi forms", () => {
    expect(checkMathAnswer("3*sqrt(2)", "3√2")).toBe(true);
    expect(checkMathAnswer("3√2", "3√(2)")).toBe(true);
    expect(checkMathAnswer("3√(2)", "sqrt(18)")).toBe(true);
    expect(checkMathAnswer("\\sqrt{18}", "3*sqrt(2)")).toBe(true);
    expect(checkMathAnswer("sqrt(x^2)", "abs(x)")).toBe(true);
    expect(checkMathAnswer("abs(-5)", "5")).toBe(true);
    expect(checkMathAnswer("abs(x)", "abs(-x)")).toBe(true);
    expect(checkMathAnswer("3*sqrt(3)", "3*sqrt(2)")).toBe(false);
    expect(checkMathAnswer("sqrt(x)", "x")).toBe(false);
    expect(checkMathAnswer("9pi", "9π")).toBe(true);
    expect(checkMathAnswer("9π", "9 * pi")).toBe(true);
    expect(checkMathAnswer("9\\pi", "9pi")).toBe(true);
    expect(checkMathAnswer("2πr", "2*pi*r")).toBe(true);
    expect(checkMathAnswer("2\\cdot\\pi\\cdot r", "2πr")).toBe(true);
    expect(checkMathAnswer("\\frac{1}{2}", "0.5")).toBe(true);
    expect(checkMathAnswer("0.5", "1/2")).toBe(true);
    expect(checkMathAnswer("0.7071", "sqrt(2)/2")).toBe(true);
    expect(checkMathAnswer("sqrt(8)/4", "sqrt(2)/2")).toBe(true);
    expect(checkMathAnswer("2pi/2", "pi")).toBe(true);
    expect(checkMathAnswer("2pi/12", "pi/6")).toBe(true);
    expect(checkMathAnswer("3+5", "8")).toBe(true);
    expect(checkMathAnswer("x^{3+5}", "x^8")).toBe(true);
    expect(checkMathAnswer("3+5", "8", [], "evaluated-exponent")).toBe(false);
    expect(checkMathAnswer("x^{3+5}", "x^8", [], "evaluated-exponent")).toBe(false);
    expect(checkMathAnswer("7*2^2", "28")).toBe(true);
    expect(checkMathAnswer("7*4", "28")).toBe(true);
    expect(checkMathAnswer("ln(e^2)", "2")).toBe(true);
    expect(checkMathAnswer("log(4)/log(2)", "2")).toBe(true);
    expect(checkMathAnswer("7*2^2", "28", [], "evaluated-integer")).toBe(false);
    expect(checkMathAnswer("7*4", "28", [], "evaluated-integer")).toBe(false);
    expect(checkMathAnswer("ln(e^2)", "2", [], "evaluated-integer")).toBe(false);
    expect(checkMathAnswer("log(4)/log(2)", "2", [], "evaluated-integer")).toBe(false);
    expect(checkMathAnswer("0.5", "1/2", [], "exact-trig")).toBe(false);
    expect(checkMathAnswer("sqrt(8)/4", "sqrt(2)/2", [], "exact-trig")).toBe(false);
    expect(checkMathAnswer("2pi/2", "pi", [], "exact-radian")).toBe(false);
    expect(checkMathAnswer("2pi/12", "pi/6", [], "exact-radian")).toBe(false);
    expect(checkMathAnswer("\\frac{x^2-9}{x-3}", "x+3")).toBe(true);
    expect(checkMathAnswer("28.27", "9pi")).toBe(false);
    expect(checkMathAnswer("3.14", "pi")).toBe(false);
    expect(checkMathAnswer("22/7", "pi")).toBe(false);
  });

  it("keeps equations, mixed numbers, pairs, inequalities, and format constraints distinct", () => {
    expect(checkMathAnswer("x = 5", "5")).toBe(true);
    expect(checkMathAnswer("x", "5")).toBe(false);
    expect(checkMathAnswer("x^5", "5")).toBe(false);
    expect(checkMathAnswer("x - x + 5", "5")).toBe(true);
    expect(checkMathAnswer("2x - 2x", "0")).toBe(true);
    expect(checkMathAnswer("2x", "2y")).toBe(false);
    expect(checkMathAnswer("y = 2x + 3", "y = 3 + 2x")).toBe(true);
    expect(checkMathAnswer("y = 2x + 3", "2x + 3")).toBe(true);
    expect(checkMathAnswer("2x + 3 = y", "y = 3 + 2x")).toBe(true);
    expect(checkMathAnswer("y - (2x + 3) = 0", "y = 2x + 3")).toBe(true);
    expect(checkMathAnswer("y = 2x + 3", "y = 2x + 4")).toBe(false);
    expect(checkMathAnswer("1 1/2", "3/2")).toBe(true);
    expect(checkMathAnswer("1 1/2", "1 + 1/2")).toBe(true);
    expect(checkMathAnswer("1 1/2", "1/2")).toBe(false);
    expect(checkMathAnswer("1 1/2", "1 * 1/2")).toBe(false);
    expect(checkMathAnswer("-1 1/2", "-3/2")).toBe(true);
    expect(checkMathAnswer("(2, 3)", "2, 3")).toBe(true);
    expect(checkMathAnswer("(3/2, 4)", "(1.5, 4)")).toBe(true);
    expect(checkMathAnswer("(3, 2)", "(2, 3)")).toBe(false);
    expect(checkMathAnswer("4,706", "4706")).toBe(true);
    expect(checkMathAnswer("4,706", "(4, 706)")).toBe(false);
    expect(checkMathAnswer("x > 4", "4 < x")).toBe(true);
    expect(checkMathAnswer("x >= -4", "-4 <= x")).toBe(true);
    expect(checkMathAnswer("x < 4", "x > 4")).toBe(false);
    expect(checkMathAnswer("6/12", "1/2", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("1/4", "0.25", [], "decimal")).toBe(false);
    expect(checkMathAnswer("1/2", "1/2", [], "simplified-fraction")).toBe(true);
    expect(checkMathAnswer("0.25", "0.25", [], "decimal")).toBe(true);
  });

  it("keeps solved equations distinct from the unsolved line when grading", () => {
    expect(checkMathAnswer("2x = 6", "x = 3")).toBe(false);
    expect(checkMathAnswer("x = 1/2", "1/2", [], "simplified-fraction")).toBe(false);
    expect(checkMathAnswer("x = 5", "5")).toBe(true);
  });

  it("grades trig, logs, Euler's number, and absolute value without splitting function names", () => {
    expect(checkMathAnswer("sin(pi/2)", "1")).toBe(true);
    expect(checkMathAnswer("SIN(PI/2)", "1")).toBe(true);
    expect(checkMathAnswer("cos(0)", "1")).toBe(true);
    expect(checkMathAnswer("tan(pi/4)", "1")).toBe(true);
    expect(checkMathAnswer("tan(x)", "sin(x)/cos(x)")).toBe(true);
    expect(checkMathAnswer("tan(pi/2)", "0")).toBe(false);
    expect(checkMathAnswer("tan(pi/2)", "1000000")).toBe(false);
    expect(checkMathAnswer("sin(x)", "s*i*n*x")).toBe(false);
    expect(checkMathAnswer("ln(e)", "1")).toBe(true);
    expect(checkMathAnswer("log(100)", "2")).toBe(true);
    expect(checkMathAnswer("log(1000)", "3")).toBe(true);
    expect(checkMathAnswer("log(e)", "1")).toBe(false);
    expect(checkMathAnswer("ln(x)", "log(x)")).toBe(false);
    expect(checkMathAnswer("log(x)", "ln(x)/ln(10)")).toBe(true);
    expect(checkMathAnswer("e^x", "exp(x)")).toBe(true);
    expect(checkMathAnswer("e^0", "1")).toBe(true);
    expect(checkMathAnswer("exp(1)", "e")).toBe(true);
    expect(checkMathAnswer("|x|", "abs(x)")).toBe(true);
    expect(checkMathAnswer("||x||", "abs(x)")).toBe(true);
    expect(checkMathAnswer("||", "0")).toBe(false);
    expect(checkMathAnswer("| |", "0")).toBe(false);
  });

  it("grades complex values, vectors, infinity, and leaves plus-minus unmatched", () => {
    expect(checkMathAnswer("i^2", "-1")).toBe(true);
    expect(checkMathAnswer("i^3", "-i")).toBe(true);
    expect(checkMathAnswer("(2+3i)(1+4i)", "-10+11i")).toBe(true);
    expect(checkMathAnswer("(2 + 3i)(1 + 4i)", "-10 + 11i")).toBe(true);
    expect(checkMathAnswer("|3+4i|", "5")).toBe(true);
    expect(checkMathAnswer("||3+4i||", "5")).toBe(true);
    expect(checkMathAnswer("abs(3+4i)", "5")).toBe(true);
    expect(checkMathAnswer("3+4i", "4i+3")).toBe(true);
    expect(checkMathAnswer("i^(1/2)", "1")).toBe(false);
    expect(checkMathAnswer("(1+i)^(0.5)", "1")).toBe(false);
    expect(checkMathAnswer("<2, 3>", "(2, 3)")).toBe(true);
    expect(checkMathAnswer("⟨2, 3⟩", "(2,3)")).toBe(true);
    expect(checkMathAnswer("<3, 2>", "(2, 3)")).toBe(false);
    expect(checkMathAnswer("<4, 706>", "4706")).toBe(false);
    expect(checkMathAnswer("4,706", "4706")).toBe(true);
    expect(checkMathAnswer("∞", "∞")).toBe(true);
    expect(checkMathAnswer(" ∞ ", "∞")).toBe(true);
    expect(checkMathAnswer("∞", "1000000")).toBe(false);
    expect(checkMathAnswer("∞", "0")).toBe(false);
    expect(checkMathAnswer("3 ± 2", "5")).toBe(false);
    expect(checkMathAnswer("3 ± 2", "1")).toBe(false);
    expect(checkMathAnswer("3 ± 2", "3±2")).toBe(true);
  });

  it("rejects malformed expressions instead of guessing", () => {
    expect(checkMathAnswer("(x+1", "x+1")).toBe(false);
    expect(checkMathAnswer("()", "0")).toBe(false);
    expect(checkMathAnswer("2x+", "2x")).toBe(false);
    expect(checkMathAnswer("((", "1")).toBe(false);
    expect(checkMathAnswer("sqrt", "0")).toBe(false);
    expect(() => checkMathAnswer("((", "1")).not.toThrow();
    expect(() => checkMathAnswer("2x+", "2x")).not.toThrow();
  });
});

describe("step engine exports", () => {
  it("splits one equation and leaves partials, chains, and inequalities alone", () => {
    expect(trySplitMathEquation("x = 12")).toEqual(["x", "12"]);
    expect(trySplitMathEquation("  2x + 6 = 10  ")).toEqual(["2x + 6", "10"]);
    expect(trySplitMathEquation("x =")).toBeNull();
    expect(trySplitMathEquation("= 5")).toBeNull();
    expect(trySplitMathEquation("a = b = c")).toBeNull();
    expect(trySplitMathEquation("x > 4")).toBeNull();
    expect(trySplitMathEquation("x >= -4")).toBeNull();
  });

  it("classifies expressions without a second parser", () => {
    expect(classifyMathExpressions("2(x + 3)", "2x + 6")).toBe("equivalent");
    expect(classifyMathExpressions("2x + 6", "2x + 7")).toBe("mismatch");
    expect(classifyMathExpressions("x + y", "y + x")).toBe("equivalent");
    expect(classifyMathExpressions("2x+", "2x")).toBe("unparsed");
    expect(classifyMathExpressions("(x+1", "x+1")).toBe("unparsed");
    expect(classifyMathExpressions("", "1")).toBe("unparsed");
  });

  it("accepts scaled, swapped, and multi-variable equation residuals", () => {
    expect(classifyMathResiduals(["3x - 7", "2x + 5"], ["x - 7", "5"])).toBe("equivalent");
    expect(classifyMathResiduals(["x - 7", "5"], ["x", "12"])).toBe("equivalent");
    expect(classifyMathResiduals(["2x + 6", "10"], ["x + 3", "5"])).toBe("equivalent");
    expect(classifyMathResiduals(["x + 3", "5"], ["x", "2"])).toBe("equivalent");
    expect(classifyMathResiduals(["2x", "6"], ["x", "3"])).toBe("equivalent");
    expect(classifyMathResiduals(["5", "x"], ["x", "5"])).toBe("equivalent");
    expect(classifyMathResiduals(["x + y", "5"], ["2x + 2y", "10"])).toBe("equivalent");
    expect(classifyMathResiduals(["2x + 6", "10"], ["-2x - 6", "-10"])).toBe("equivalent");
    expect(classifyMathResiduals(["y", "2x + 3"], ["2x + 3", "y"])).toBe("equivalent");
  });

  it("rejects sign flips, squaring, zero multiplication, and lost roots", () => {
    expect(classifyMathResiduals(["x", "5"], ["-x", "5"])).toBe("mismatch");
    expect(classifyMathResiduals(["x", "2"], ["x^2", "4"])).toBe("mismatch");
    expect(classifyMathResiduals(["2x", "6"], ["0", "0"])).toBe("mismatch");
    expect(classifyMathResiduals(["x(x-1)", "0"], ["x-1", "0"])).toBe("mismatch");
    expect(classifyMathResiduals(["x", "12"], ["x", "11"])).toBe("mismatch");
    expect(classifyMathResiduals(["2x+", "5"], ["x", "1"])).toBe("unparsed");
  });

  it("never evaluates learner input", () => {
    const source = readFileSync(new URL("./answerCheck.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/\beval\s*\(/);
    expect(source).not.toMatch(/\bnew\s+Function\b/);
    expect(source).not.toMatch(/\bFunction\s*\(/);
    expect(source).not.toMatch(/mathEval/);
  });
});
