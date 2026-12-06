import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  evaluateFunctionAt,
  evaluateNumeric,
  sampleFunction,
  toExactFraction,
  type AngleUnit,
} from "./mathEval";

function valueOf(expr: string, angleUnit: AngleUnit = "rad"): number {
  const result = evaluateNumeric(expr, { angleUnit });
  expect(result.ok, `${expr} -> ${result.ok ? "" : result.error}`).toBe(true);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

function expectFail(expr: string, angleUnit: AngleUnit = "rad"): void {
  expect(() => evaluateNumeric(expr, { angleUnit })).not.toThrow();
  const result = evaluateNumeric(expr, { angleUnit });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.length).toBeGreaterThan(0);
}

describe("evaluateNumeric", () => {
  it("matches answer-check precedence, including right-associative powers", () => {
    expect(valueOf("2+3*4")).toBe(14);
    expect(valueOf("2*3+4")).toBe(10);
    expect(valueOf("(2+3)*4")).toBe(20);
    expect(valueOf("8/2/2")).toBe(2);
    expect(valueOf("2*3^2")).toBe(18);
    expect(valueOf("2^3^2")).toBe(512);
    expect(valueOf("-2^2")).toBe(-4);
    expect(valueOf("(-2)^2")).toBe(4);
    expect(valueOf("2^-2")).toBe(0.25);
    expect(valueOf("2^+3")).toBe(8);
  });

  it("multiplies implicit factors, constants, nested bars, and named functions", () => {
    expect(valueOf("2pi")).toBeCloseTo(2 * Math.PI, 10);
    expect(valueOf("2π")).toBeCloseTo(2 * Math.PI, 10);
    expect(valueOf("3(4+1)")).toBe(15);
    expect(valueOf("(2)(3)")).toBe(6);
    expect(valueOf("2|-3|")).toBe(6);
    expect(valueOf("||-3||")).toBe(3);
    expect(valueOf("|2-5|")).toBe(3);
    expect(valueOf("|| -3 | - 1|")).toBe(2);
    expect(valueOf("|2||3|")).toBe(6);
    expect(valueOf("abs(-3)")).toBe(3);
    expect(valueOf("sqrt(9)")).toBe(3);
    expect(valueOf("√9")).toBe(3);
    expect(valueOf("3sqrt(4)")).toBe(6);
    expect(valueOf("ln(e)")).toBeCloseTo(1, 10);
    expect(valueOf("log(100)")).toBeCloseTo(2, 10);
    expect(valueOf("log(1000)")).toBeCloseTo(3, 10);
    expect(valueOf("floor(3.2)")).toBe(3);
    expect(valueOf("ceil(3.2)")).toBe(4);
    expect(valueOf("floor(-1.2)")).toBe(-2);
    expect(valueOf("ceil(-1.2)")).toBe(-1);
    expect(valueOf("2e")).toBeCloseTo(2 * Math.E, 10);
    expect(valueOf("1e-2")).toBeCloseTo(0.01, 12);
  });

  it("respects degrees and radians for sin, cos, and tan", () => {
    expect(valueOf("sin(90)", "deg")).toBeCloseTo(1, 10);
    expect(valueOf("sin(90)", "rad")).toBeCloseTo(Math.sin(90), 10);
    expect(valueOf("cos(180)", "deg")).toBeCloseTo(-1, 10);
    expect(valueOf("tan(45)", "deg")).toBeCloseTo(1, 10);
    expect(valueOf("sin(pi/2)", "rad")).toBeCloseTo(1, 10);
    expect(valueOf("cos(0)", "deg")).toBeCloseTo(1, 10);
    expectFail("tan(90)", "deg");
  });

  it("rejects variables, unknown names, domain errors, and oversized input without throwing", () => {
    expectFail("2x");
    expectFail("x");
    expectFail("foo(1)");
    expectFail("sqrt(-1)");
    expectFail("ln(0)");
    expectFail("ln(-1)");
    expectFail("log(0)");
    expectFail("1/0");
    expectFail("(");
    expectFail("1+");
    expectFail("");
    expectFail("   ");
    expectFail("|2");
    expectFail(`${"1".repeat(501)}`);
    expect(valueOf(`${"(".repeat(64)}1${")".repeat(64)}`)).toBe(1);
    expectFail(`${"(".repeat(65)}1${")".repeat(65)}`);
    expect(() => evaluateNumeric("sqrt(-1)", { angleUnit: "rad" })).not.toThrow();
    expect(() => evaluateNumeric("1/0", { angleUnit: "deg" })).not.toThrow();
  });
});

describe("toExactFraction", () => {
  it("prints signed rationals, integers, and trimmed decimals", () => {
    expect(toExactFraction(1.25)).toBe("5/4");
    expect(toExactFraction(-1.25)).toBe("-5/4");
    expect(toExactFraction(-0.5)).toBe("-1/2");
    expect(toExactFraction(0.3333333333)).toBe("1/3");
    expect(toExactFraction(1 / 3)).toBe("1/3");
    expect(toExactFraction(4)).toBe("4");
    expect(toExactFraction(-4)).toBe("-4");
    expect(toExactFraction(22 / 7)).toBe("22/7");
    expect(toExactFraction(0.1)).toBe("1/10");
    expect(toExactFraction(Math.PI)).toBe("3.141592654");
    expect(toExactFraction(Math.sqrt(2))).toBe("1.414213562");
    expect(toExactFraction(1.25e-7)).toBe("1.25e-7");
    expect(toExactFraction(Number.NaN)).toBe("undefined");
    expect(toExactFraction(Number.POSITIVE_INFINITY)).toBe("undefined");
  });
});

describe("sampleFunction", () => {
  const window = { xMin: -10, xMax: 10, yMin: -10, yMax: 10, samples: 320, angleUnit: "rad" as const };

  it("parses once and splits segments at gaps and vertical asymptotes", () => {
    const reciprocal = sampleFunction("1/x", window);
    expect(reciprocal.ok).toBe(true);
    if (!reciprocal.ok) return;
    expect(reciprocal.segments.length).toBe(2);
    expect(reciprocal.segments[0]!.every((point) => point.x < 0)).toBe(true);
    expect(reciprocal.segments[1]!.every((point) => point.x > 0)).toBe(true);
    for (const segment of reciprocal.segments) {
      expect(segment.length).toBeGreaterThan(1);
      expect(segment.every((point) => Number.isFinite(point.y))).toBe(true);
    }

    const root = sampleFunction("sqrt(x)", window);
    expect(root.ok).toBe(true);
    if (!root.ok) return;
    expect(root.segments).toHaveLength(1);
    expect(root.segments[0]!.every((point) => point.x >= -1e-9)).toBe(true);
    expect(root.segments[0]!.some((point) => point.x > 5)).toBe(true);

    const log = sampleFunction("ln(x)", window);
    expect(log.ok).toBe(true);
    if (!log.ok) return;
    expect(log.segments).toHaveLength(1);
    expect(log.segments[0]!.every((point) => point.x > 0)).toBe(true);

    const tangent = sampleFunction("tan(x)", {
      xMin: -Math.PI,
      xMax: Math.PI,
      yMin: -10,
      yMax: 10,
      samples: 400,
      angleUnit: "rad",
    });
    expect(tangent.ok).toBe(true);
    if (!tangent.ok) return;
    expect(tangent.segments.length).toBeGreaterThanOrEqual(3);
    for (const segment of tangent.segments) {
      const xs = segment.map((point) => point.x);
      const crossesHalfPi =
        xs.some((x) => x < Math.PI / 2 - 0.05) && xs.some((x) => x > Math.PI / 2 + 0.05);
      const crossesNeg =
        xs.some((x) => x < -Math.PI / 2 - 0.05) && xs.some((x) => x > -Math.PI / 2 + 0.05);
      expect(crossesHalfPi).toBe(false);
      expect(crossesNeg).toBe(false);
    }
  });

  it("allows x in function mode and still rejects other names", () => {
    const line = sampleFunction("2x+1", window);
    expect(line.ok).toBe(true);
    if (line.ok) {
      const atFour = line.segments.flat().find((point) => Math.abs(point.x - 4) < 0.05);
      expect(atFour).toBeDefined();
      expect(atFour!.y).toBeCloseTo(2 * atFour!.x + 1, 6);
    }
    expect(sampleFunction("2y", window).ok).toBe(false);
    expect(sampleFunction("foo(x)", window).ok).toBe(false);
    expect(() => sampleFunction("1/x", window)).not.toThrow();
  });
});

describe("evaluateFunctionAt", () => {
  it("returns y and a central-difference slope, or a null slope at a one-sided edge", () => {
    const parabola = evaluateFunctionAt("x^2", 3, "rad");
    expect(parabola.ok).toBe(true);
    if (parabola.ok) {
      expect(parabola.y).toBeCloseTo(9, 8);
      expect(parabola.slope).toBeCloseTo(6, 4);
    }

    const scaled = evaluateFunctionAt("2x", 4, "rad");
    expect(scaled.ok).toBe(true);
    if (scaled.ok) {
      expect(scaled.y).toBeCloseTo(8, 8);
      expect(scaled.slope).toBeCloseTo(2, 4);
    }

    const sine = evaluateFunctionAt("sin(x)", 0, "rad");
    expect(sine.ok).toBe(true);
    if (sine.ok) {
      expect(sine.y).toBeCloseTo(0, 8);
      expect(sine.slope).toBeCloseTo(1, 4);
    }

    const degrees = evaluateFunctionAt("sin(x)", 90, "deg");
    expect(degrees.ok).toBe(true);
    if (degrees.ok) {
      expect(degrees.y).toBeCloseTo(1, 8);
      expect(degrees.slope).toBeCloseTo(0, 4);
    }

    const root = evaluateFunctionAt("sqrt(x)", 0, "rad");
    expect(root.ok).toBe(true);
    if (root.ok) {
      expect(root.y).toBeCloseTo(0, 8);
      expect(root.slope).toBeNull();
    }

    expect(evaluateFunctionAt("1/x", 0, "rad")).toEqual({ ok: false, error: "Undefined" });
    expect(() => evaluateFunctionAt("ln(x)", 0, "rad")).not.toThrow();
    expect(evaluateFunctionAt("foo(x)", 1, "rad").ok).toBe(false);
  });
});

describe("mathEval and ToolsPad source", () => {
  it("has no eval, no Function constructor, and no hardcoded hex colors", () => {
    const evalSource = readFileSync(new URL("./mathEval.ts", import.meta.url), "utf8");
    const padSource = readFileSync(new URL("./ToolsPad.tsx", import.meta.url), "utf8");
    for (const source of [evalSource, padSource]) {
      expect(source).not.toMatch(/\beval\s*\(/);
      expect(source).not.toMatch(/\bnew\s+Function\b/);
      expect(source).not.toMatch(/\bFunction\s*\(/);
      expect(source).not.toMatch(/#[0-9A-Fa-f]{3,8}\b/);
    }
    expect(padSource).toContain('stroke="var(--accent)"');
    expect(padSource).toContain('stroke="var(--ok)"');
    expect(padSource).toContain('aria-label="Expression"');
    expect(padSource).toContain('"f(x)"');
    expect(padSource).toContain('"g(x)"');
    expect(padSource).toContain('aria-label="Trace x"');
  });
});
