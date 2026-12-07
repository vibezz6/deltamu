import { describe, expect, it } from "vitest";
import {
  analyzeExtremaParabola,
  analyzeLinear,
  analyzeParabola,
  analyzeRemovableLimit,
  analyzeRiemannSum,
  analyzeSecantTangent,
  analyzeUnitCircle,
  formatLabNum,
  getConceptLabKind,
  hasConceptLab,
  snapNonZeroA,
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
});
