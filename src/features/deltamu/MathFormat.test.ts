import katex from "katex";
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatChoiceToMath, previewTypedAnswer } from "./MathFormat";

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

describe("previewTypedAnswer", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the required atoms as one clean math string", () => {
    expect(previewTypedAnswer("3*sqrt(2)")).toBe("$3\\sqrt{2}$");
    expect(previewTypedAnswer("3√2")).toBe("$3\\sqrt{2}$");
    expect(previewTypedAnswer("3 × sqrt(2)")).toBe("$3\\sqrt{2}$");
    expect(previewTypedAnswer("9pi")).toBe("$9\\pi$");
    expect(previewTypedAnswer("9π")).toBe("$9\\pi$");
    expect(previewTypedAnswer("9·pi")).toBe("$9\\pi$");
    expect(previewTypedAnswer("9⋅π")).toBe("$9\\pi$");
    expect(previewTypedAnswer("x^2 - 9")).toBe("$x^{2} - 9$");
    expect(previewTypedAnswer("x^12")).toBe("$x^{12}$");
    expect(previewTypedAnswer("x^(12)")).toBe("$x^{12}$");
    expect(previewTypedAnswer("(x-2)(x+3)")).toBe("$(x-2)(x+3)$");
    expect(previewTypedAnswer("3/4")).toBe("$\\frac{3}{4}$");
    expect(previewTypedAnswer("sqrt(3)/2")).toBe("$\\frac{\\sqrt{3}}{2}$");
    expect(previewTypedAnswer("2pi/3")).toBe("$\\frac{2\\pi}{3}$");
    expect(previewTypedAnswer("x >= -4")).toBe("$x \\ge -4$");
    expect(previewTypedAnswer("x ≥ −4")).toBe("$x \\ge -4$");
    expect(previewTypedAnswer("x <= 5")).toBe("$x \\le 5$");
    expect(previewTypedAnswer("x≤5")).toBe("$x \\le 5$");
    expect(previewTypedAnswer("−4")).toBe("$-4$");
    expect(previewTypedAnswer("-2x")).toBe("$-2x$");
    expect(previewTypedAnswer("x = 12")).toBe("$x = 12$");
    expect(previewTypedAnswer("x=12")).toBe("$x = 12$");
    expect(previewTypedAnswer("2x + 6 = 10")).toBe("$2x + 6 = 10$");
    expect(previewTypedAnswer("5 = x")).toBe("$5 = x$");
    expect(previewTypedAnswer("1/2 x + 3")).toBe("$\\frac{1}{2}x + 3$");
    expect(previewTypedAnswer("sin(x)")).toBe("$\\sin(x)$");
    expect(previewTypedAnswer("cos(x)")).toBe("$\\cos(x)$");
    expect(previewTypedAnswer("tan(x)")).toBe("$\\tan(x)$");
    expect(previewTypedAnswer("ln(x)")).toBe("$\\ln(x)$");
    expect(previewTypedAnswer("log(x)")).toBe("$\\log(x)$");
    expect(previewTypedAnswer("exp(x)")).toBe("$e^{x}$");
    expect(previewTypedAnswer("e^x")).toBe("$e^{x}$");
    expect(previewTypedAnswer("(2, 3)")).toBe("$(2, 3)$");
    expect(previewTypedAnswer("<2, 3>")).toBe("$\\langle 2, 3 \\rangle$");
    expect(previewTypedAnswer("⟨2, 3⟩")).toBe("$\\langle 2, 3 \\rangle$");
    expect(previewTypedAnswer("|x|")).toBe("$\\left|x\\right|$");
    expect(previewTypedAnswer("∞")).toBe("$\\infty$");
    expect(previewTypedAnswer("3 ± 2")).toBe("$3 \\pm 2$");
  });

  it("previews mixed numbers as a sum and keeps lookalikes intact", () => {
    expect(previewTypedAnswer("1 1/2")).toBe("$(1+\\frac{1}{2})$");
    expect(previewTypedAnswer("-1 1/2")).toBe("$-(1+\\frac{1}{2})$");
    expect(previewTypedAnswer("2 1/2")).toBe("$(2+\\frac{1}{2})$");
    for (const raw of ["1 1/2", "-1 1/2", "2 1/2"]) {
      const preview = previewTypedAnswer(raw);
      expect(preview, raw).toMatch(/^\$[^$]+\$$/);
      expect(preview, raw).not.toContain("1 \\cdot 1");
      const html = katex.renderToString(preview!.slice(1, -1), { throwOnError: false });
      expect(html, raw).not.toContain("katex-error");
    }
    expect(previewTypedAnswer("11/2")).toBe("$\\frac{11}{2}$");
    expect(previewTypedAnswer("1/2")).toBe("$\\frac{1}{2}$");
    expect(previewTypedAnswer("x 1/2")).toBe("$\\frac{x \\cdot 1}{2}$");
    expect(previewTypedAnswer("1 1/")).toBeNull();
  });

  it("previews unicode squares, cubes, and division without katex errors", () => {
    expect(previewTypedAnswer("x²+1")).toBe("$x^{2} + 1$");
    expect(previewTypedAnswer("x³")).toBe("$x^{3}$");
    expect(previewTypedAnswer("8÷2")).toBe("$\\frac{8}{2}$");
    for (const raw of ["x²+1", "x³", "8÷2"]) {
      const preview = previewTypedAnswer(raw);
      expect(preview, raw).toMatch(/^\$[^$]+\$$/);
      const html = katex.renderToString(preview!.slice(1, -1), { throwOnError: false });
      expect(html, raw).not.toContain("katex-error");
    }
  });

  it("rejects empty, oversized, raw TeX, broken groups, and partial operators", () => {
    expect(previewTypedAnswer("")).toBeNull();
    expect(previewTypedAnswer("   ")).toBeNull();
    expect(previewTypedAnswer("x".repeat(201))).toBeNull();
    expect(previewTypedAnswer(`${" ".repeat(199)}3`)).toBe("$3$");
    expect(previewTypedAnswer(`${" ".repeat(200)}3`)).toBeNull();
    for (const raw of ["$3$", "3\\frac{1}{2}", "x^{2}", "x_{2}", "a$b"]) {
      expect(previewTypedAnswer(raw)).toBeNull();
    }
    for (const raw of [
      "(",
      ")",
      "()",
      "( )",
      "(x+1",
      "x+1)",
      "3+",
      "3-",
      "3*",
      "3/",
      "3^",
      "x >=",
      "x <=",
      "x >",
      "x <",
      "x >= -",
      "x =",
      "x = ",
      "x=",
      "= 12",
      "x = 12 = 13",
      "x == 12",
      "sqrt",
      "√",
      "3*sqrt",
      "sqrt()",
      "3++4",
      "3**2",
      "sin(",
      "<2,",
      "e^",
      "sin()",
      "||",
      "| |",
      "()",
    ]) {
      expect(previewTypedAnswer(raw), raw).toBeNull();
    }
  });

  it("returns null when KaTeX flags the render", () => {
    vi.spyOn(katex, "renderToString").mockReturnValue(
      '<span class="katex-error">broken</span>',
    );
    expect(previewTypedAnswer("3")).toBeNull();
  });

  it("never emits a katex error for an accepted preview", () => {
    for (const raw of [
      "3*sqrt(2)",
      "x^12",
      "sqrt(3)/2",
      "(x-2)(x+3)",
      "x >= -4",
      "x = 12",
      "2x + 6 = 10",
      "1/2 x + 3",
      "sin(x)",
      "exp(x)",
      "e^x",
      "(2, 3)",
      "<2, 3>",
      "|x|",
      "∞",
      "3 ± 2",
    ]) {
      const preview = previewTypedAnswer(raw);
      expect(preview, raw).toMatch(/^\$[^$]+\$$/);
      const html = katex.renderToString(preview!.slice(1, -1), { throwOnError: false });
      expect(html, raw).not.toContain("katex-error");
    }
  });
});
