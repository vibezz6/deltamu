import { describe, expect, it } from "vitest";
import {
  analyzeComposition,
  analyzeExpLog,
  analyzeRadical,
  analyzeRationalCancel,
  analyzeExtremaParabola,
  analyzeFractionBars,
  analyzeLinear,
  analyzeNumberLine,
  analyzeParabola,
  analyzeRatioTape,
  analyzeRemovableLimit,
  analyzeRiemannSum,
  analyzeRightTriangle,
  analyzeSecantTangent,
  analyzeSystemsLines,
  analyzeUnitCircle,
  applyBalanceOp,
  formatLabNum,
  getConceptLabKind,
  hasConceptLab,
  RADICAL_LEFTOVERS,
  initialBalance,
  snapNonZeroA,
  type CompositionPreset,
  type ExpLogBase,
  type RationalCancelPreset,
  type RatioTapeMode,
} from "./conceptLabMath";

describe("conceptLabMath", () => {
  it("maps the 10 backbone nodes without affecting other nodes", () => {
    expect(getConceptLabKind("slope-intercept")).toBe("slope");
    expect(getConceptLabKind("graphing-lines")).toBe("slope");
    expect(getConceptLabKind("factoring-quadratics")).toBe("parabola");
    expect(getConceptLabKind("quadratic-formula")).toBe("parabola");
    expect(getConceptLabKind("unit-circle-radians")).toBe("unit-circle");
    expect(getConceptLabKind("trig-identities-equations")).toBe("unit-circle");
    expect(getConceptLabKind("limits-continuity")).toBe("limits");
    expect(getConceptLabKind("derivatives-power-chain")).toBe("secant-tangent");
    expect(getConceptLabKind("derivative-applications")).toBe("extrema");
    expect(getConceptLabKind("definite-integrals")).toBe("riemann");

    expect(hasConceptLab("place-value")).toBe(false);
    expect(getConceptLabKind("place-value")).toBeNull();
  });

  it("analyzes linear slope-intercept including horizontal m = 0", () => {
    const rising = analyzeLinear(2, -4);
    expect(rising.direction).toBe("rising");
    expect(rising.xIntercept).toBeCloseTo(2, 6);
    expect(rising.equationLatex).toBe("y = 2x - 4");

    const flat = analyzeLinear(0, 3);
    expect(flat.direction).toBe("horizontal");
    expect(flat.xIntercept).toBeNull();
    expect(flat.equationLatex).toBe("y = 3");

    const falling = analyzeLinear(-1, 2);
    expect(falling.direction).toBe("falling");
    expect(falling.xIntercept).toBeCloseTo(2, 6);
    expect(falling.equationLatex).toBe("y = -x + 2");
  });

  it("skips a = 0 cleanly in both directions on the parabola slider", () => {
    expect(snapNonZeroA(0, 0.5)).toBe(-0.5);
    expect(snapNonZeroA(0, -0.5)).toBe(0.5);
    expect(snapNonZeroA(0.1, 1)).toBe(-0.5);
    expect(snapNonZeroA(-0.1, -1)).toBe(0.5);
    expect(snapNonZeroA(1, 0.5)).toBe(1);
    expect(snapNonZeroA(-1.5, -1)).toBe(-1.5);
  });

  it("computes parabola vertex, discriminant, and all three root regimes", () => {
    const twoRoots = analyzeParabola(1, -2, -3);
    expect(twoRoots.rootStatus).toBe("two-real");
    expect(twoRoots.vertex).toEqual({ x: 1, y: -4 });
    expect(twoRoots.roots[0]).toBeCloseTo(-1, 6);
    expect(twoRoots.roots[1]).toBeCloseTo(3, 6);

    const doubleRoot = analyzeParabola(1, -4, 4);
    expect(doubleRoot.rootStatus).toBe("one-double");
    expect(doubleRoot.discriminant).toBe(0);
    expect(doubleRoot.roots).toEqual([2]);

    const noReal = analyzeParabola(1, 0, 2);
    expect(noReal.rootStatus).toBe("no-real");
    expect(noReal.discriminant).toBe(-8);
    expect(noReal.roots).toEqual([]);

    // Passing a = 0 directly never produces NaN/Infinity
    const guarded = analyzeParabola(0, 2, 1, 0.5);
    expect(guarded.a).toBe(-0.5);
    expect(Number.isFinite(guarded.vertex.x)).toBe(true);
    expect(Number.isFinite(guarded.vertex.y)).toBe(true);
  });

  it("computes unit circle coordinates, exact special radians, and undefined tan at 90°", () => {
    const a60 = analyzeUnitCircle(60);
    expect(a60.radianLatex).toBe("\\frac{\\pi}{3}");
    expect(a60.cos).toBeCloseTo(0.5, 6);
    expect(a60.sin).toBeCloseTo(Math.sqrt(3) / 2, 6);
    expect(a60.identitySum).toBeCloseTo(1, 10);
    expect(a60.quadrantLabel).toBe("Quadrant I");

    const a90 = analyzeUnitCircle(90);
    expect(a90.cos).toBe(0);
    expect(a90.sin).toBe(1);
    expect(a90.tan).toBeNull();
    expect(a90.quadrantLabel).toBe("Axis");
  });

  it("handles removable limit approach from left, right, and exact hole", () => {
    const hole = analyzeRemovableLimit(3, 3);
    expect(hole.isAtHole).toBe(true);
    expect(hole.fx).toBeNull();
    expect(hole.limit).toBe(6);
    expect(hole.side).toBe("hole");

    const left = analyzeRemovableLimit(3, 2.99);
    expect(left.isAtHole).toBe(false);
    expect(left.fx).toBeCloseTo(5.99, 6);
    expect(left.side).toBe("left");
    expect(left.distance).toBeCloseTo(0.01, 6);

    const right = analyzeRemovableLimit(3, 3.01);
    expect(right.fx).toBeCloseTo(6.01, 6);
    expect(right.side).toBe("right");
  });

  it("converges secant slope to exact derivative as h -> 0 and avoids 0/0 at h = 0", () => {
    const wide = analyzeSecantTangent(1, 1);
    expect(wide.exactSlope).toBeCloseTo(1, 6);
    expect(wide.secantSlope).toBeCloseTo(1.5, 6);
    expect(wide.isTangent).toBe(false);

    const narrow = analyzeSecantTangent(1, 0.05);
    expect(narrow.slopeError).toBeLessThan(wide.slopeError);

    const exact = analyzeSecantTangent(1, 0);
    expect(exact.isTangent).toBe(true);
    expect(exact.secantSlope).toBeCloseTo(exact.exactSlope, 8);
    expect(exact.slopeError).toBe(0);
  });

  it("tracks falling, minimum, and rising regimes along f(x) = x^2 - 6x + 5", () => {
    expect(analyzeExtremaParabola(1).state).toBe("falling");
    const min = analyzeExtremaParabola(3);
    expect(min.state).toBe("minimum");
    expect(min.slope).toBe(0);
    expect(min.y).toBe(-4);
    expect(analyzeExtremaParabola(5).state).toBe("rising");
  });

  it("converges Riemann sums toward the exact definite integral as n grows", () => {
    // Midpoint rule is exact for linear f(x) = 2x
    const linearMid = analyzeRiemannSum("2x", 0, 4, 4, "midpoint");
    expect(linearMid.exactIntegral).toBeCloseTo(16, 8);
    expect(linearMid.riemannSum).toBeCloseTo(16, 8);
    expect(linearMid.absError).toBeCloseTo(0, 8);

    // Quadratic x^2 from 0 to 3 has exact area 9; error shrinks strictly as n grows
    const coarse = analyzeRiemannSum("x2", 0, 3, 4, "left");
    const fine = analyzeRiemannSum("x2", 0, 3, 24, "left");
    expect(coarse.exactIntegral).toBeCloseTo(9, 8);
    expect(fine.absError).toBeLessThan(coarse.absError);
    expect(fine.rects).toHaveLength(24);
  });

  it("formats numbers cleanly without -0 or trailing zeroes", () => {
    expect(formatLabNum(-0)).toBe("0");
    expect(formatLabNum(2.5)).toBe("2.5");
    expect(formatLabNum(3.00001, 2)).toBe("3");
  });

  it("maps the 14 foundations nodes and leaves neighboring nodes alone", () => {
    expect(getConceptLabKind("fraction-meaning")).toBe("fraction-bars");
    expect(getConceptLabKind("fraction-add-sub")).toBe("fraction-bars");
    expect(getConceptLabKind("fraction-mul-div")).toBe("fraction-bars");
    expect(getConceptLabKind("integers-negatives")).toBe("number-line");
    expect(getConceptLabKind("signed-arithmetic")).toBe("number-line");
    expect(getConceptLabKind("ratios-rates")).toBe("ratio-tape");
    expect(getConceptLabKind("proportions")).toBe("ratio-tape");
    expect(getConceptLabKind("percent-basics")).toBe("ratio-tape");
    expect(getConceptLabKind("percent-change")).toBe("ratio-tape");
    expect(getConceptLabKind("one-step-equations")).toBe("balance-scale");
    expect(getConceptLabKind("two-step-equations")).toBe("balance-scale");
    expect(getConceptLabKind("multi-step-equations")).toBe("balance-scale");
    expect(getConceptLabKind("linear-systems")).toBe("systems-lines");
    expect(getConceptLabKind("graphing-systems")).toBe("systems-lines");

    expect(getConceptLabKind("slope-intercept")).toBe("slope");
    expect(hasConceptLab("place-value")).toBe(false);
    expect(getConceptLabKind("place-value")).toBeNull();
    expect(hasConceptLab("decimal-place-ops")).toBe(false);
    expect(hasConceptLab("fractions-decimals-conv")).toBe(false);
    expect(hasConceptLab("word-problem-modeling")).toBe(false);
    expect(hasConceptLab("linear-inequalities")).toBe(false);
  });

  it("builds equivalent fraction bars and clamps numerator, denominator, and scale", () => {
    const halves = analyzeFractionBars(1, 2, 2);
    expect(halves.statusLabel).toBe("1/2 = 2/4");
    expect(halves.value).toBeCloseTo(0.5, 8);
    expect(halves.reducedN).toBe(1);
    expect(halves.reducedD).toBe(2);
    expect(halves.equationLatex).toBe("\\frac{1}{2} = \\frac{2}{4}");

    const improper = analyzeFractionBars(10, 4, 2);
    expect(improper.n).toBe(4);
    expect(improper.d).toBe(4);
    expect(improper.scaledN).toBe(8);
    expect(improper.value).toBe(1);

    const rounded = analyzeFractionBars(1.2, 3.8, 2.2);
    expect(rounded).toMatchObject({ n: 1, d: 4, k: 2, scaledN: 2, scaledD: 8 });

    const empty = analyzeFractionBars(-3, 0, 0);
    expect(empty).toMatchObject({ n: 0, d: 1, k: 1, value: 0, scaledN: 0, scaledD: 1 });

    const fallback = analyzeFractionBars(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
    expect(fallback).toMatchObject({ n: 1, d: 2, k: 2 });
    expectFiniteNumbers(fallback);
  });

  it("lands a signed jump and reports whether the hop crosses zero", () => {
    const across = analyzeNumberLine(-4, 7);
    expect(across.landing).toBe(3);
    expect(across.crossesZero).toBe(true);
    expect(across.direction).toBe("right");
    expect(across.equationLatex).toBe("-4 + 7 = 3");
    expect(across.statusLabel).toBe("Crosses zero and lands at 3");
    expect(across.min).toBeLessThanOrEqual(Math.min(across.start, across.landing, 0));
    expect(across.max).toBeGreaterThanOrEqual(Math.max(across.start, across.landing, 0));

    const sameSide = analyzeNumberLine(5, -2);
    expect(sameSide.landing).toBe(3);
    expect(sameSide.crossesZero).toBe(false);
    expect(sameSide.direction).toBe("left");
    expect(sameSide.equationLatex).toBe("5 - 2 = 3");

    expect(analyzeNumberLine(4, -4).statusLabel).toBe("Lands on zero");
    expect(analyzeNumberLine(4, -4).crossesZero).toBe(false);
    const stay = analyzeNumberLine(2, 0);
    expect(stay.direction).toBe("stay");
    expect(stay.statusLabel).toBe("Stays at 2");
    expect(stay.equationLatex).toBe("2 = 2");

    const rounded = analyzeNumberLine(1.6, -1.4);
    expect(rounded).toMatchObject({ start: 2, jump: -1, landing: 1 });

    const fallback = analyzeNumberLine(Number.NaN, Number.POSITIVE_INFINITY);
    expect(fallback).toMatchObject({ start: 0, jump: 0, landing: 0, direction: "stay" });
    expect(fallback.equationLatex).toBe("0 = 0");
    expectFiniteNumbers(fallback);
  });

  it("scales ratios, percents, and percent change without dividing by zero", () => {
    const ratio = analyzeRatioTape(2, 3, 4, "ratio");
    expect(ratio.left).toBe(8);
    expect(ratio.right).toBe(12);
    expect(ratio.whole).toBe(20);
    expect(ratio.result).toBeCloseTo(2 / 3, 8);
    expect(ratio.statusLabel).toBe("Ratio 2:3 scales to 8:12");
    expect(ratio.equationLatex).toBe("\\frac{2}{3} = \\frac{8}{12}");

    const collapsed = analyzeRatioTape(0, 0, 0, "ratio");
    expect(collapsed).toMatchObject({ a: 1, b: 1, scale: 1, left: 1, right: 1, whole: 2, result: 1 });

    const percent = analyzeRatioTape(15, 80, 1, "percent");
    expect(percent.result).toBe(12);
    expect(percent.left).toBe(12);
    expect(percent.right).toBe(68);
    expect(percent.whole).toBe(80);
    expect(percent.statusLabel).toBe("15% of 80 is 12");
    expect(percent.equationLatex).toBe("15\\% \\times 80 = 12");

    const copies = analyzeRatioTape(15, 80, 2, "percent");
    expect(copies.result).toBe(24);
    expect(copies.whole).toBe(160);

    const discount = analyzeRatioTape(-20, 50, 1, "change");
    expect(discount.result).toBe(40);
    expect(discount.left).toBe(40);
    expect(discount.right).toBe(10);
    expect(discount.whole).toBe(50);
    expect(discount.statusLabel).toBe("20% decrease ends at 40");
    expect(discount.equationLatex).toBe("50 \\times \\left(1 + \\frac{-20}{100}\\right) = 40");

    const markup = analyzeRatioTape(20, 50, 1, "change");
    expect(markup.result).toBe(60);
    expect(markup.left).toBe(50);
    expect(markup.right).toBe(10);
    expect(markup.statusLabel).toBe("20% increase ends at 60");

    const flat = analyzeRatioTape(0, 50, 1, "change");
    expect(flat.result).toBe(50);
    expect(flat.right).toBe(0);
    expect(flat.statusLabel).toBe("0% change stays at 50");

    const wiped = analyzeRatioTape(-500, 0, 0, "change");
    expect(wiped.a).toBe(-100);
    expect(wiped.b).toBe(1);
    expect(wiped.result).toBe(0);

    const tripled = analyzeRatioTape(500, 0, 0, "change");
    expect(tripled).toMatchObject({ a: 200, b: 1, scale: 1, result: 3 });

    const percentFallback = analyzeRatioTape(Number.NaN, Number.POSITIVE_INFINITY, -3, "percent");
    expect(percentFallback).toMatchObject({ a: 10, b: 100, scale: 1, result: 10 });

    const unknown = analyzeRatioTape(2, 3, 2, "nope" as RatioTapeMode);
    expect(unknown.mode).toBe("ratio");
    expect(unknown.left).toBe(4);
    expect(unknown.right).toBe(6);
  });

  it("isolates ax + b = c and ignores divide-by-zero", () => {
    const start = initialBalance(3, -5, 16);
    expect(start.equationLatex).toBe("3x - 5 = 16");
    expect(start.isolated).toBe(false);
    expect(start.solution).toBe(7);
    expect(start.leftText).toBe("3x - 5");

    const cleared = applyBalanceOp(start, { op: "add", value: 5 });
    expect(cleared).toMatchObject({ a: 3, b: 0, c: 21, isolated: false, solution: 7 });
    expect(cleared.equationLatex).toBe("3x = 21");
    expect(start).toMatchObject({ a: 3, b: -5, c: 16 });

    const isolated = applyBalanceOp(cleared, { op: "divide", value: 3 });
    expect(isolated.isolated).toBe(true);
    expect(isolated).toMatchObject({ a: 1, b: 0, c: 7, solution: 7 });
    expect(isolated.equationLatex).toBe("x = 7");

    expect(applyBalanceOp(start, { op: "divide", value: 0 })).toBe(start);
    expect(applyBalanceOp(start, { op: "multiply", value: 0 })).toBe(start);
    expect(applyBalanceOp(start, { op: "divide", value: Number.NaN })).toBe(start);
    expect(applyBalanceOp(start, { op: "multiply", value: 1e9 })).toBe(start);
    expect(applyBalanceOp(isolated, { op: "divide", value: 0 })).toBe(isolated);

    const doubled = applyBalanceOp(start, { op: "multiply", value: 2 });
    expect(doubled).toMatchObject({ a: 6, b: -10, c: 32, solution: 7 });

    const shifted = applyBalanceOp(start, { op: "subtract", value: 5 });
    expect(shifted.solution).toBe(7);
    expect(shifted.equationLatex).toBe("3x - 10 = 11");

    const clamped = initialBalance(0, 1000, Number.NaN);
    expect(clamped.a).toBe(1);
    expect(clamped.b).toBe(30);
    expect(clamped.c).toBe(16);
    expect(clamped.solution).toBe(-14);
    expect(clamped.equationLatex).toBe("x + 30 = 16");

    const negative = initialBalance(-0.4, 0, 0);
    expect(negative.equationLatex).toBe("-x = 0");
    expect(negative.isolated).toBe(false);
    const flipped = applyBalanceOp(negative, { op: "divide", value: -1 });
    expect(flipped.isolated).toBe(true);
    expect(flipped.equationLatex).toBe("x = 0");
    expect(flipped.solution).toBe(0);
  });

  it("classifies intersecting, parallel, and coincident lines", () => {
    const cross = analyzeSystemsLines(1, 1, -1, 5);
    expect(cross.status).toBe("intersect");
    expect(cross.intersection).toEqual({ x: 2, y: 3 });
    expect(cross.equation1).toBe("y = x + 1");
    expect(cross.equation2).toBe("y = -x + 5");
    expect(cross.statusLabel).toBe("Lines intersect at (2, 3)");

    const parallel = analyzeSystemsLines(2, 1, 2, -3);
    expect(parallel.status).toBe("parallel");
    expect(parallel.intersection).toBeNull();
    expect(parallel.statusLabel).toBe("Lines are parallel");

    const same = analyzeSystemsLines(1, 2, 1, 2);
    expect(same.status).toBe("coincident");
    expect(same.intersection).toBeNull();

    const flat = analyzeSystemsLines(0, 1, 0, 4);
    expect(flat.status).toBe("parallel");
    expect(flat.equation1).toBe("y = 1");
    expect(flat.equation2).toBe("y = 4");
    expect(analyzeSystemsLines(0, 2, 0, 2).status).toBe("coincident");

    const clamped = analyzeSystemsLines(100, 100, -100, -100);
    expect(clamped).toMatchObject({ m1: 4, b1: 6, m2: -4, b2: -6, status: "intersect" });
    expect(clamped.intersection).toEqual({ x: -1.5, y: 0 });

    expect(analyzeSystemsLines(8, 0, 8, 1).status).toBe("parallel");
    expect(analyzeSystemsLines(8, 1, 9, 1).status).toBe("coincident");
    expect(analyzeSystemsLines(1, 0, 1 + 1e-8, 1).intersection).toBeNull();

    const fallback = analyzeSystemsLines(
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      Number.NaN,
    );
    expect(fallback.status).toBe("intersect");
    expect(fallback.intersection).toEqual({ x: 2, y: 3 });
    expectFiniteNumbers(fallback);
  });

  it("keeps every foundations engine finite on hostile inputs", () => {
    const hostile = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -0, 0, -1, 1, 99, -99, 0.2];
    for (const n of hostile) {
      for (const d of hostile) {
        expectFiniteNumbers(analyzeFractionBars(n, d, 0));
        expectFiniteNumbers(analyzeNumberLine(n, d));
      }
    }
    const modes: RatioTapeMode[] = ["ratio", "percent", "change"];
    for (const mode of modes) {
      for (const a of hostile) {
        for (const b of [0, Number.NaN, 1, -4, 80]) {
          const tape = analyzeRatioTape(a, b, Number.POSITIVE_INFINITY, mode);
          expectFiniteNumbers(tape);
          expect(tape.left).toBeGreaterThanOrEqual(0);
          expect(tape.right).toBeGreaterThanOrEqual(0);
        }
      }
    }
    let balance = initialBalance(Number.NaN, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY);
    expectFiniteNumbers(balance);
    expect(balance.a).not.toBe(0);
    for (const value of [0, Number.NaN, Number.POSITIVE_INFINITY, 1e9, -2, 5, -0]) {
      for (const op of ["add", "subtract", "multiply", "divide"] as const) {
        const next = applyBalanceOp(balance, { op, value });
        expectFiniteNumbers(next);
        expect(next.a).not.toBe(0);
        if (next.solution !== null) expect(Number.isFinite(next.solution)).toBe(true);
        balance = next;
      }
    }
    for (const m1 of hostile) {
      expectFiniteNumbers(analyzeSystemsLines(m1, -99, 0.5, Number.NaN));
    }
  });

  it("maps right-triangle trig and leaves the Pythagorean theorem unmapped", () => {
    expect(getConceptLabKind("right-triangle-trig")).toBe("right-triangle");
    expect(hasConceptLab("right-triangle-trig")).toBe(true);
    expect(hasConceptLab("pythagorean-theorem")).toBe(false);
    expect(getConceptLabKind("pythagorean-theorem")).toBeNull();
  });

  it("returns exact 3-4-5 and 30/45/60 ratios", () => {
    const triple = analyzeRightTriangle(90, "3-4-5");
    expect(triple.preset).toBe("3-4-5");
    expect(triple.opposite).toBe(3);
    expect(triple.adjacent).toBe(4);
    expect(triple.hypotenuse).toBe(5);
    expect(triple.sinText).toBe("3/5");
    expect(triple.cosText).toBe("4/5");
    expect(triple.tanText).toBe("3/4");
    expect(triple.sidesText).toBe("3 · 4 · 5");
    expect(triple.degrees).toBeCloseTo((Math.atan2(3, 4) * 180) / Math.PI, 8);
    expect(formatLabNum(triple.degrees, 2)).toBe("36.87");

    const deg30 = analyzeRightTriangle(0, "30");
    expect(deg30.degrees).toBe(30);
    expect(deg30.opposite).toBe(1);
    expect(deg30.hypotenuse).toBe(2);
    expect(deg30.adjacent).toBeCloseTo(Math.sqrt(3), 10);
    expect(deg30.sinText).toBe("1/2");
    expect(deg30.cosText).toBe("√3/2");
    expect(deg30.tanText).toBe("√3/3");
    expect(deg30.sidesText).toBe("1 · √3 · 2");

    const deg45 = analyzeRightTriangle(90, "45");
    expect(deg45.degrees).toBe(45);
    expect(deg45.opposite).toBe(1);
    expect(deg45.adjacent).toBe(1);
    expect(deg45.hypotenuse).toBeCloseTo(Math.SQRT2, 10);
    expect(deg45.sinText).toBe("√2/2");
    expect(deg45.cosText).toBe("√2/2");
    expect(deg45.tanText).toBe("1");
    expect(deg45.sidesText).toBe("1 · 1 · √2");

    const deg60 = analyzeRightTriangle(Number.NaN, "60");
    expect(deg60.degrees).toBe(60);
    expect(deg60.adjacent).toBe(1);
    expect(deg60.hypotenuse).toBe(2);
    expect(deg60.opposite).toBeCloseTo(Math.sqrt(3), 10);
    expect(deg60.sinText).toBe("√3/2");
    expect(deg60.cosText).toBe("1/2");
    expect(deg60.tanText).toBe("√3");
    expect(deg60.sidesText).toBe("√3 · 1 · 2");

    for (const row of [triple, deg30, deg45, deg60]) {
      expectFiniteNumbers(row);
      expect(row.sinText).not.toMatch(/NaN|Infinity|\$/);
      expect(row.cosText).not.toMatch(/NaN|Infinity|\$/);
      expect(row.tanText).not.toMatch(/NaN|Infinity|\$/);
    }
  });

  it("clamps free angles to 20..70 and keeps opposite rising while adjacent falls", () => {
    const at0 = analyzeRightTriangle(0);
    const at90 = analyzeRightTriangle(90);
    expect(at0).toMatchObject({ preset: null, degrees: 20, hypotenuse: 10 });
    expect(at90).toMatchObject({ preset: null, degrees: 70, hypotenuse: 10 });
    expect(at0.sinText).toBe(formatLabNum(at0.opposite / at0.hypotenuse));
    expect(at0.cosText).toBe(formatLabNum(at0.adjacent / at0.hypotenuse));
    expect(at0.tanText).toBe(formatLabNum(at0.opposite / at0.adjacent));
    expect(at90.sidesText).toBe(
      `${formatLabNum(at90.opposite)} · ${formatLabNum(at90.adjacent)} · 10`,
    );

    const wild = analyzeRightTriangle(Number.NaN);
    expect(wild.degrees).toBeGreaterThanOrEqual(20);
    expect(wild.degrees).toBeLessThanOrEqual(70);
    expect(wild.hypotenuse).toBe(10);
    expectFiniteNumbers(wild);

    let prev = analyzeRightTriangle(20);
    for (let deg = 21; deg <= 70; deg += 1) {
      const next = analyzeRightTriangle(deg);
      expect(next.degrees).toBe(deg);
      expect(next.hypotenuse).toBe(10);
      expect(next.opposite).toBeGreaterThan(prev.opposite);
      expect(next.adjacent).toBeLessThan(prev.adjacent);
      expectFiniteNumbers(next);
      expect(`${next.sinText}${next.cosText}${next.tanText}${next.sidesText}`).not.toMatch(
        /NaN|Infinity|\$/,
      );
      prev = next;
    }
  });

  it("maps exponentials and logarithms without taking place value or the Pythagorean theorem", () => {
    expect(getConceptLabKind("exponentials-logarithms")).toBe("exp-log");
    expect(hasConceptLab("exponentials-logarithms")).toBe(true);
    expect(getConceptLabKind("place-value")).toBeNull();
    expect(hasConceptLab("place-value")).toBe(false);
    expect(getConceptLabKind("pythagorean-theorem")).toBeNull();
    expect(hasConceptLab("pythagorean-theorem")).toBe(false);
    expect(getConceptLabKind("integer-exponents")).toBeNull();
    expect(getConceptLabKind("function-composition-inverses")).toBe("composition");
    expect(hasConceptLab("function-composition-inverses")).toBe(true);
    expect(getConceptLabKind("complex-numbers")).toBeNull();
    expect(getConceptLabKind("trig-identities-equations")).toBe("unit-circle");
  });

  it("keeps the exponential and log as inverses inside the plot window", () => {
    const xs = [-2, -1, -0.5, 0, 0.5, 1, 1.5, 2];
    const bases: ExpLogBase[] = [2, "e", 10];

    for (const base of bases) {
      for (const x of xs) {
        const row = analyzeExpLog(x, base);
        expect(row.base).toBe(base);
        expect(row.x).toBe(x);
        expect(row.identityHolds).toBe(true);
        expect(Math.abs(row.logValue - x)).toBeLessThan(1e-9);
        expect(row.powerText).not.toMatch(/NaN|Infinity|\$/);
        expect(row.inverseText).not.toMatch(/NaN|Infinity|\$/);
        expect(row.statusText).not.toMatch(/NaN|Infinity|\$/);
        expectFiniteNumbers(row);
      }

      const curves = analyzeExpLog(1, base);
      expect(curves.expCurve).toHaveLength(24);
      expect(curves.logCurve.length).toBeGreaterThan(0);
      expect(curves.logCurve.length).toBeLessThanOrEqual(24);
      for (const pt of curves.expCurve) {
        expect(Number.isFinite(pt.x)).toBe(true);
        expect(Number.isFinite(pt.y)).toBe(true);
        expect(pt.y).toBeGreaterThanOrEqual(-4);
        expect(pt.y).toBeLessThanOrEqual(8);
      }
      for (const pt of curves.logCurve) {
        expect(Number.isFinite(pt.x)).toBe(true);
        expect(Number.isFinite(pt.y)).toBe(true);
        expect(pt.x).toBeGreaterThan(0);
        expect(pt.y).toBeGreaterThanOrEqual(-4);
        expect(pt.y).toBeLessThanOrEqual(8);
      }
    }

    expect(analyzeExpLog(1, 2)).toMatchObject({
      powerText: "2^1 = 2",
      inverseText: "log₂(2) = 1",
      clipped: false,
      statusText: "Base 2 · each +1 in x doubles the height",
    });
    expect(analyzeExpLog(0, "e")).toMatchObject({
      powerText: "e^0 = 1",
      inverseText: "ln(1) = 0",
    });
    expect(analyzeExpLog(0, "e").statusText).toContain(
      "e^x matters in Calculus because its slope equals its height",
    );
    expect(analyzeExpLog(0, "e").statusText).toContain("own derivative");

    const hundred = analyzeExpLog(2, 10);
    expect(hundred.clipped).toBe(true);
    expect(hundred.y).toBe(100);
    expect(hundred.logValue).toBeCloseTo(2, 8);
    expect(hundred.powerText).toBe("10^2 = 100");
    expect(hundred.inverseText).toBe("log₁₀(100) = 2");
    expect(hundred.statusText).toContain("value above the window");
    expect(hundred.powerText).toContain("100");
    expect(hundred.inverseText).toContain("2");

    expect(analyzeExpLog(-1, 2).powerText).toBe("2^(-1) = 0.5");
    expect(analyzeExpLog(-1, 2).inverseText).toBe("log₂(0.5) = -1");
  });

  it("falls back to x = 1 and base 2 when the exponential lab is given junk", () => {
    for (const raw of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(analyzeExpLog(raw, 2).x).toBe(1);
      expect(analyzeExpLog(raw, "e").x).toBe(1);
      expect(analyzeExpLog(raw, 10).x).toBe(1);
      expect(analyzeExpLog(raw, 2).powerText).toBe("2^1 = 2");
    }

    const invalidBases = [0, 1, -2, 4, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
    for (const bad of invalidBases) {
      const row = analyzeExpLog(1, bad as ExpLogBase);
      expect(row.base).toBe(2);
      expect(row.x).toBe(1);
      expect(row.powerText).toBe("2^1 = 2");
      expect(row.inverseText).toBe("log₂(2) = 1");
    }

    expect(analyzeExpLog(9, 2).x).toBe(2);
    expect(analyzeExpLog(-9, 10).x).toBe(-2);
    expect(analyzeExpLog(1, 10).clipped).toBe(true);
    expect(analyzeExpLog(0.5, 10).clipped).toBe(false);
  });

  it("maps composition onto function composition and leaves the neighboring nodes alone", () => {
    expect(getConceptLabKind("function-composition-inverses")).toBe("composition");
    expect(hasConceptLab("function-composition-inverses")).toBe(true);
    expect(getConceptLabKind("trig-identities-equations")).toBe("unit-circle");
    expect(getConceptLabKind("place-value")).toBeNull();
    expect(getConceptLabKind("pythagorean-theorem")).toBeNull();
    expect(getConceptLabKind("integer-exponents")).toBeNull();
    expect(getConceptLabKind("complex-numbers")).toBeNull();
    expect(hasConceptLab("complex-numbers")).toBe(false);
  });

  it("composes the scale, shift, twice, and inverse presets", () => {
    const scale = analyzeComposition(1, "scale");
    expect(scale.preset).toBe("scale");
    expect(scale.x).toBe(1);
    expect(scale.inner).toBe(5);
    expect(scale.outer).toBe(13);
    expect(scale.fText).toBe("2x + 3");
    expect(scale.gText).toBe("x + 4");
    expect(scale.fgText).toBe("2x + 11");
    // g(f(x)) = (2x + 3) + 4 = 2x + 7. The orders differ.
    expect(scale.gfText).toBe("2x + 7");
    expect(scale.orderDiffers).toBe(true);
    expect(scale.summaryText).toContain("g(1) = 5");
    expect(scale.summaryText).toContain("f(5) = 13");
    expect(scale.statusText.toLowerCase()).toContain("order matters");
    expect(scale.statusText.toLowerCase()).toContain("chain rule");
    expect(scale.clipped).toBe(true);

    const shifts = analyzeComposition(1, "shifts");
    expect(shifts.fgText).toBe("x + 7");
    expect(shifts.gfText).toBe("x + 7");
    expect(shifts.orderDiffers).toBe(false);
    expect(shifts.outer).toBe(8);
    expect(shifts.clipped).toBe(false);
    for (const x of [-2, 0, 1, 4, 6]) {
      const row = analyzeComposition(x, "shifts");
      expect(row.outer).toBe(x + 7);
      expect(row.orderDiffers).toBe(false);
    }

    const twice = analyzeComposition(1, "twice");
    expect(twice.twiceText).toBe("4x + 9");
    expect(twice.trapText).toBe("4x + 6");
    expect(twice.inner).toBe(5);
    expect(twice.outer).toBe(13);
    expect(twice.statusText).toContain("dropping the outer +3");
    expect(twice.statusText).toContain("4x + 9");
    expect(twice.statusText).toContain("4x + 6");

    const inverse = analyzeComposition(4, "inverse");
    expect(inverse.y).toBe(11);
    expect(inverse.inverse).toBe(4);
    expect(inverse.identityHolds).toBe(true);
    expect(inverse.inverseText).toBe("f⁻¹(11) = 4");
    expect(inverse.statusText).toContain("y = x");
    expect(inverse.clipped).toBe(true);

    for (const row of [scale, shifts, twice, inverse]) {
      expectFiniteNumbers(row);
      const blob = [
        row.fText,
        row.gText,
        row.fgText,
        row.gfText,
        row.twiceText,
        row.trapText,
        row.inverseText,
        row.summaryText,
        row.statusText,
      ].join(" ");
      expect(blob).not.toMatch(/NaN|Infinity|\$|\bGED\b/);
    }
  });

  it("keeps a zero slope from dividing by zero", () => {
    const presets: CompositionPreset[] = ["scale", "shifts", "twice", "inverse"];
    for (const preset of presets) {
      expect(() => analyzeComposition(4, preset, 0)).not.toThrow();
      const row = analyzeComposition(4, preset, 0);
      expect(row.inverse).toBeNull();
      expect(row.identityHolds).toBe(false);
      expect(row.statusText).toContain("no inverse");
      expect(row.inverseText).toContain("no inverse");
      expectFiniteNumbers(row);
      expect(`${row.statusText} ${row.inverseText}`).not.toMatch(/NaN|Infinity|\$/);
    }

    const flat = analyzeComposition(4, "inverse", 0);
    expect(flat.y).toBe(3);
    expect(flat.secondaryCurve).toEqual([]);
    expect(flat.primaryCurve.length).toBeGreaterThan(0);
    expect(analyzeComposition(1, "scale", Number.NaN).fgText).toBe("2x + 11");
  });

  it("falls back to x = 1 and scale, and keeps sampled curves inside the window", () => {
    for (const raw of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      const row = analyzeComposition(raw, "scale");
      expect(row.x).toBe(1);
      expect(row.preset).toBe("scale");
      expect(row.fgText).toBe("2x + 11");
      expectFiniteNumbers(row);
    }

    const badPreset = analyzeComposition(3, "bogus" as CompositionPreset);
    expect(badPreset.preset).toBe("scale");
    expect(badPreset.x).toBe(3);
    expect(badPreset.fgText).toBe("2x + 11");

    expect(analyzeComposition(100, "twice").x).toBe(6);
    expect(analyzeComposition(-100, "shifts").x).toBe(-6);
    expect(analyzeComposition(-6, "scale").x).toBe(-6);
    expect(analyzeComposition(6, "inverse").x).toBe(6);

    const presets: CompositionPreset[] = ["scale", "shifts", "twice", "inverse"];
    for (const preset of presets) {
      const row = analyzeComposition(1, preset);
      expect(row.primaryCurve.length).toBeGreaterThan(1);
      const points = [...row.primaryCurve, ...row.secondaryCurve, ...row.marks];
      expect(points.length).toBeGreaterThan(0);
      for (const pt of points) {
        expect(Number.isFinite(pt.x)).toBe(true);
        expect(Number.isFinite(pt.y)).toBe(true);
        expect(pt.x).toBeGreaterThanOrEqual(-6);
        expect(pt.x).toBeLessThanOrEqual(6);
        expect(pt.y).toBeGreaterThanOrEqual(-8);
        expect(pt.y).toBeLessThanOrEqual(8);
      }
    }

    expect(analyzeComposition(1, "scale").clipped).toBe(true);
    expect(analyzeComposition(-2, "scale").clipped).toBe(false);
    expect(analyzeComposition(-2, "scale").y).toBe(7);
  });

  it("maps radicals and rationals without taking the tape diagram or static neighbors", () => {
    expect(getConceptLabKind("rational-radical-expressions")).toBe("radical-rational");
    expect(hasConceptLab("rational-radical-expressions")).toBe(true);
    // Exponents and roots keep the tape diagram, so they stay off this lab.
    expect(getConceptLabKind("exponents-roots")).toBeNull();
    expect(hasConceptLab("exponents-roots")).toBe(false);
    expect(getConceptLabKind("place-value")).toBeNull();
    expect(getConceptLabKind("integer-exponents")).toBeNull();
    expect(getConceptLabKind("pythagorean-theorem")).toBeNull();
    expect(getConceptLabKind("complex-numbers")).toBeNull();
    expect(hasConceptLab("complex-numbers")).toBe(false);
    expect(getConceptLabKind("function-composition-inverses")).toBe("composition");
  });

  it("pulls the square factor out of a radical and sanitizes junk inputs", () => {
    const root = analyzeRadical(5, 2);
    expect(root).toMatchObject({
      k: 5,
      leftover: 2,
      inside: 50,
      simplifiedText: "5√2",
      isWhole: false,
    });
    expect(root.statusText).toContain("Simplest radical");
    expect(root.simplifiedText.startsWith("5")).toBe(true);
    expect(root.simplifiedText).not.toContain("25");

    const whole = analyzeRadical(7, 1);
    expect(whole).toMatchObject({
      k: 7,
      leftover: 1,
      inside: 49,
      simplifiedText: "7",
      isWhole: true,
    });
    expect(whole.statusText).toContain("Whole number");
    expect(whole.statusText).toContain("√49 = 7");

    expect(analyzeRadical(0, 2)).toMatchObject({
      k: 2,
      leftover: 2,
      inside: 8,
      simplifiedText: "2√2",
      isWhole: false,
    });
    expect(analyzeRadical(9, 10).k).toBe(7);
    expect(analyzeRadical(1.2, 2).k).toBe(2);

    const snapped = analyzeRadical(5, 4);
    expect(snapped.k).toBe(5);
    expect(RADICAL_LEFTOVERS).toContain(snapped.leftover);
    expect(snapped.leftover).toBe(2);
    expect(snapped.inside).toBe(25 * snapped.leftover);
    expect(snapped.simplifiedText).toBe("5√2");
    expect(snapped.isWhole).toBe(false);

    for (const raw of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      const row = analyzeRadical(raw, raw);
      expect(row.k).toBe(5);
      expect(row.leftover).toBe(2);
      expect(row.inside).toBe(50);
      expect(row.simplifiedText).toBe("5√2");
      expectFiniteNumbers(row);
      expect(`${row.simplifiedText} ${row.statusText}`).not.toMatch(/NaN|Infinity|\$|\bGED\b/);
    }
  });

  it("cancels the shared factor and keeps the hole off the defined probe", () => {
    const onHole = analyzeRationalCancel(3, "difference", 3);
    expect(onHole).toMatchObject({
      preset: "difference",
      p: 3,
      probeX: 3,
      holeX: 3,
      simplifiedText: "x + 3",
      rawExprText: "(x² − 9)/(x − 3)",
      isUndefined: true,
      y: null,
    });
    expect(onHole.statusText).toContain("Undefined");
    expect(onHole.statusText).not.toContain("Defined");
    expect(onHole.hole).toEqual({ x: 3, y: 6 });

    const offHole = analyzeRationalCancel(3, "difference", 1);
    expect(offHole.isUndefined).toBe(false);
    expect(offHole.y).toBe(4);
    expect(offHole.holeX).toBe(3);
    expect(offHole.simplifiedText).toBe("x + 3");
    expect(offHole.statusText).toContain("Defined");
    expect(offHole.statusText).toContain("y = 4");
    expect(offHole.statusText).not.toContain("Undefined");

    const squareHole = analyzeRationalCancel(3, "square", -3);
    expect(squareHole).toMatchObject({
      preset: "square",
      p: 3,
      probeX: -3,
      holeX: -3,
      simplifiedText: "x + 3",
      rawExprText: "(x + 3)²/(x + 3)",
      isUndefined: true,
      y: null,
    });
    expect(squareHole.statusText).toContain("Undefined");
    expect(squareHole.hole).toEqual({ x: -3, y: 0 });

    const squareOff = analyzeRationalCancel(3, "square", 1);
    expect(squareOff.isUndefined).toBe(false);
    expect(squareOff.y).toBe(4);
    expect(squareOff.holeX).toBe(-3);

    const badPreset = analyzeRationalCancel(4, "bogus" as RationalCancelPreset, 0);
    expect(badPreset.preset).toBe("difference");
    expect(badPreset.holeX).toBe(4);
    expect(badPreset.y).toBe(4);

    expect(analyzeRationalCancel(1, "square", 9)).toMatchObject({
      p: 2,
      probeX: 8,
      holeX: -2,
      y: 10,
      isUndefined: false,
    });
    expect(analyzeRationalCancel(20, "difference", -20)).toMatchObject({
      p: 8,
      probeX: -8,
      holeX: 8,
      y: 0,
      isUndefined: false,
    });

    for (const raw of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      const row = analyzeRationalCancel(raw, "square", raw);
      expect(row.p).toBe(3);
      expect(row.probeX).toBe(3);
      expect(row.holeX).toBe(-3);
      expect(row.y).toBe(6);
      expect(row.isUndefined).toBe(false);
      expectFiniteNumbers(row);
      expect(`${row.simplifiedText} ${row.rawExprText} ${row.statusText}`).not.toMatch(
        /NaN|Infinity|\$|\bGED\b/,
      );
    }

    for (let nextP = 2; nextP <= 8; nextP += 1) {
      for (const form of ["difference", "square"] as const) {
        const row = analyzeRationalCancel(nextP, form, 0);
        expect(row.curve.length).toBeGreaterThan(1);
        expectFiniteNumbers(row);
        for (const pt of row.curve) {
          expect(pt.x).toBeGreaterThanOrEqual(-8);
          expect(pt.x).toBeLessThanOrEqual(8);
          expect(pt.y).toBeGreaterThanOrEqual(-10);
          expect(pt.y).toBeLessThanOrEqual(16);
          expect(pt.y).toBeCloseTo(pt.x + row.p, 8);
        }
        expect(row.hole.x).toBe(row.holeX);
        expect(row.hole.y).toBeCloseTo(row.holeX + row.p, 8);
        expect(row.hole.y).toBeGreaterThanOrEqual(-10);
        expect(row.hole.y).toBeLessThanOrEqual(16);
      }
    }
  });
});

function expectFiniteNumbers(value: unknown): void {
  if (typeof value === "number") {
    expect(Number.isFinite(value)).toBe(true);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) expectFiniteNumbers(item);
    return;
  }
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) {
      if (typeof child === "string") continue;
      expectFiniteNumbers(child);
    }
  }
}
