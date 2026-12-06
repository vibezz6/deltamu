import { describe, expect, it } from "vitest";
import { formatChoiceToMath } from "./MathFormat";

describe("formatChoiceToMath", () => {
  it("wraps plain numbers and negatives in inline TeX", () => {
    expect(formatChoiceToMath("500")).toBe("$500$");
    expect(formatChoiceToMath("-12")).toBe("$-12$");
    expect(formatChoiceToMath("0.375")).toBe("$0.375$");
    expect(formatChoiceToMath("4,706")).toBe("$4,706$");
  });

  it("formats fractions with \\frac", () => {
    expect(formatChoiceToMath("3/4")).toBe("$\\frac{3}{4}$");
    expect(formatChoiceToMath("-5/8")).toBe("$-\\frac{5}{8}$");
  });

  it("formats inequalities with \\ge and \\le", () => {
    expect(formatChoiceToMath("x >= -4")).toBe("$x \\ge -4$");
    expect(formatChoiceToMath("x <= 7")).toBe("$x \\le 7$");
    expect(formatChoiceToMath("x > 4")).toBe("$x > 4$");
  });

  it("formats ordered pairs and factored quadratics", () => {
    expect(formatChoiceToMath("(2, 3)")).toBe("$(2, 3)$");
    expect(formatChoiceToMath("(2,3)")).toBe("$(2, 3)$");
    expect(formatChoiceToMath("(x+2)(x+3)")).toBe("$(x+2)(x+3)$");
    expect(formatChoiceToMath("(x - 3)(x + 1)")).toBe("$(x-3)(x+1)$");
  });

  it("formats radicals, multiples of pi, and complex numbers", () => {
    expect(formatChoiceToMath("3√2")).toBe("$3\\sqrt{2}$");
    expect(formatChoiceToMath("3sqrt(2)")).toBe("$3\\sqrt{2}$");
    expect(formatChoiceToMath("sqrt(3)/2")).toBe("$\\frac{\\sqrt{3}}{2}$");
    expect(formatChoiceToMath("pi/2")).toBe("$\\frac{\\pi}{2}$");
    expect(formatChoiceToMath("2pi/3")).toBe("$\\frac{2\\pi}{3}$");
    expect(formatChoiceToMath("3 + 4i")).toBe("$3 + 4i$");
    expect(formatChoiceToMath("-10 + 11i")).toBe("$-10 + 11i$");
  });

  it("wraps algebraic expressions and leaves plain prose untouched", () => {
    expect(formatChoiceToMath("6x - 7")).toBe("$6x - 7$");
    expect(formatChoiceToMath("9 and -9")).toBe("9 and -9");
  });
});
