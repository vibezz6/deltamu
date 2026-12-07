/**
 * Pure deterministic math engine for DeltaMu's Interactive Concept Labs.
 * Zero React, zero DOM, zero eval/new Function, and zero NaN/Infinity leaks.
 */

export type ConceptLabKind =
  | "slope"
  | "parabola"
  | "unit-circle"
  | "limits"
  | "secant-tangent"
  | "extrema"
  | "riemann";

const NODE_LAB_MAP: Readonly<Record<string, ConceptLabKind>> = {
  "slope-intercept": "slope",
  "graphing-lines": "slope",
  "factoring-quadratics": "parabola",
  "quadratic-formula": "parabola",
  "unit-circle-radians": "unit-circle",
  "trig-identities-equations": "unit-circle",
  "limits-continuity": "limits",
  "derivatives-power-chain": "secant-tangent",
  "derivative-applications": "extrema",
  "definite-integrals": "riemann",
};

export function getConceptLabKind(nodeId: string): ConceptLabKind | null {
  return NODE_LAB_MAP[nodeId] ?? null;
}

export function hasConceptLab(nodeId: string): boolean {
  return getConceptLabKind(nodeId) !== null;
}

export function formatLabNum(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "—";
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  const normalized = Object.is(rounded, -0) || Math.abs(rounded) < 1e-10 ? 0 : rounded;
  if (Number.isInteger(normalized)) return String(normalized);
  return normalized.toFixed(decimals).replace(/(\.\d*?[1-9])0+$/, "$1").replace(/\.0+$/, "");
}

function formatSignedTerm(coeff: number, variable: string, isLeading: boolean): string {
  if (Math.abs(coeff) < 1e-9) return "";
  const neg = coeff < 0;
  const abs = Math.abs(coeff);
  const sign = isLeading ? (neg ? "-" : "") : neg ? " - " : " + ";
  if (!variable) return `${sign}${formatLabNum(abs)}`;
  if (Math.abs(abs - 1) < 1e-9) return `${sign}${variable}`;
  return `${sign}${formatLabNum(abs)}${variable}`;
}

// ============================================================================
// 1. LINEAR SLOPE & INTERCEPT LAB
// ============================================================================

export interface LinearAnalysis {
  m: number;
  b: number;
  equationLatex: string;
  xIntercept: number | null;
  direction: "rising" | "horizontal" | "falling";
  /** Clipped line segment inside [-bound, bound] x [-bound, bound]. */
  lineSegment: { x1: number; y1: number; x2: number; y2: number };
  /** Clean rise-over-run step triangle anchored near the y-intercept. */
  stepTriangle: { x0: number; y0: number; x1: number; y1: number };
}

export function analyzeLinear(m: number, b: number, bound = 6): LinearAnalysis {
  const safeM = Number.isFinite(m) ? Math.max(-4, Math.min(4, m)) : 1;
  const safeB = Number.isFinite(b) ? Math.max(-5, Math.min(5, b)) : 0;

  let rhs = "";
  if (Math.abs(safeM) < 1e-9) {
    rhs = formatLabNum(safeB);
  } else {
    rhs = formatSignedTerm(safeM, "x", true) + formatSignedTerm(safeB, "", false);
  }

  const xIntercept = Math.abs(safeM) < 1e-9 ? null : -safeB / safeM;
  const direction: LinearAnalysis["direction"] =
    Math.abs(safeM) < 1e-9 ? "horizontal" : safeM > 0 ? "rising" : "falling";

  // Anchor step triangle at x = 0 unless it would exit the top/bottom bound.
  let stepX = 0;
  if (safeB + safeM > bound - 0.5 || safeB + safeM < -bound + 0.5) {
    stepX = safeM > 0 ? -1 : -1;
    if (safeM * stepX + safeB < -bound + 0.5 || safeM * stepX + safeB > bound - 0.5) {
      stepX = 0;
    }
  }
  const y0 = safeM * stepX + safeB;
  const x1 = stepX + 1;
  const y1 = safeM * x1 + safeB;

  return {
    m: safeM,
    b: safeB,
    equationLatex: `y = ${rhs}`,
    xIntercept,
    direction,
    lineSegment: {
      x1: -bound,
      y1: safeM * -bound + safeB,
      x2: bound,
      y2: safeM * bound + safeB,
    },
    stepTriangle: { x0: stepX, y0, x1, y1 },
  };
}

// ============================================================================
// 2. PARABOLA & ROOTS LAB
// ============================================================================

export const PARABOLA_A_VALUES = [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2] as const;

/**
 * Smoothly skips a = 0 when dragging across zero so the quadratic never
 * degenerates or divides by zero in vertex/root formulas.
 */
export function snapNonZeroA(value: number, prevA = 1): number {
  if (!Number.isFinite(value)) return prevA < 0 ? -0.5 : 0.5;
  if (Math.abs(value) < 0.25) {
    return prevA >= 0 ? -0.5 : 0.5;
  }
  let closest: number = PARABOLA_A_VALUES[0];
  let bestDist = Infinity;
  for (const candidate of PARABOLA_A_VALUES) {
    const dist = Math.abs(candidate - value);
    if (dist < bestDist) {
      bestDist = dist;
      closest = candidate;
    }
  }
  return closest;
}

export interface ParabolaAnalysis {
  a: number;
  b: number;
  c: number;
  vertex: { x: number; y: number };
  discriminant: number;
  roots: number[];
  rootStatus: "two-real" | "one-double" | "no-real";
  rootStatusLabel: string;
  opens: "up" | "down";
  equationLatex: string;
  points: Array<{ x: number; y: number }>;
}

export function analyzeParabola(
  rawA: number,
  rawB: number,
  rawC: number,
  prevA = 1,
): ParabolaAnalysis {
  const a = snapNonZeroA(rawA, prevA);
  const b = Number.isFinite(rawB) ? Math.max(-6, Math.min(6, rawB)) : 0;
  const c = Number.isFinite(rawC) ? Math.max(-6, Math.min(6, rawC)) : 0;

  const vx = -b / (2 * a);
  const vy = a * vx * vx + b * vx + c;
  const discriminant = b * b - 4 * a * c;

  let roots: number[] = [];
  let rootStatus: ParabolaAnalysis["rootStatus"] = "no-real";
  let rootStatusLabel = "0 real roots (complex)";

  if (discriminant > 1e-7) {
    const sqrtD = Math.sqrt(discriminant);
    const r1 = (-b - sqrtD) / (2 * a);
    const r2 = (-b + sqrtD) / (2 * a);
    roots = [Math.min(r1, r2), Math.max(r1, r2)];
    rootStatus = "two-real";
    rootStatusLabel = "2 real roots";
  } else if (Math.abs(discriminant) <= 1e-7) {
    roots = [vx];
    rootStatus = "one-double";
    rootStatusLabel = "1 double root (touches x-axis)";
  }

  const terms =
    formatSignedTerm(a, "x^2", true) +
    formatSignedTerm(b, "x", false) +
    formatSignedTerm(c, "", false);

  const minX = -6;
  const maxX = 6;
  const samples = 72;
  const points = Array.from({ length: samples + 1 }, (_, i) => {
    const x = minX + ((maxX - minX) * i) / samples;
    return { x, y: a * x * x + b * x + c };
  });

  return {
    a,
    b,
    c,
    vertex: { x: vx, y: vy },
    discriminant,
    roots,
    rootStatus,
    rootStatusLabel,
    opens: a > 0 ? "up" : "down",
    equationLatex: `y = ${terms}`,
    points,
  };
}

// ============================================================================
// 3. UNIT CIRCLE EXPLORER LAB
// ============================================================================

const SPECIAL_RADIAN_LATEX: Readonly<Record<number, string>> = {
  0: "0",
  30: "\\frac{\\pi}{6}",
  45: "\\frac{\\pi}{4}",
  60: "\\frac{\\pi}{3}",
  90: "\\frac{\\pi}{2}",
  120: "\\frac{2\\pi}{3}",
  135: "\\frac{3\\pi}{4}",
  150: "\\frac{5\\pi}{6}",
  180: "\\pi",
  210: "\\frac{7\\pi}{6}",
  225: "\\frac{5\\pi}{4}",
  240: "\\frac{4\\pi}{3}",
  270: "\\frac{3\\pi}{2}",
  300: "\\frac{5\\pi}{3}",
  315: "\\frac{7\\pi}{4}",
  330: "\\frac{11\\pi}{6}",
  360: "2\\pi",
};

export const UNIT_CIRCLE_PRESETS = [0, 30, 45, 60, 90, 135, 180, 270] as const;

export interface UnitCircleAnalysis {
  degrees: number;
  radians: number;
  radianLatex: string;
  cos: number;
  sin: number;
  tan: number | null;
  identitySum: number;
  quadrantLabel: string;
}

export function analyzeUnitCircle(rawDegrees: number): UnitCircleAnalysis {
  const clamped = Number.isFinite(rawDegrees) ? Math.max(0, Math.min(360, Math.round(rawDegrees))) : 45;
  const radians = (clamped * Math.PI) / 180;
  const rawCos = Math.cos(radians);
  const rawSin = Math.sin(radians);
  const cos = Math.abs(rawCos) < 1e-10 ? 0 : rawCos;
  const sin = Math.abs(rawSin) < 1e-10 ? 0 : rawSin;
  const tan = Math.abs(cos) < 1e-9 ? null : sin / cos;
  const identitySum = cos * cos + sin * sin;

  const radianLatex = SPECIAL_RADIAN_LATEX[clamped] ?? `${formatLabNum(radians, 2)}\\text{ rad}`;

  let quadrantLabel = "Axis";
  if (clamped > 0 && clamped < 90) quadrantLabel = "Quadrant I";
  else if (clamped > 90 && clamped < 180) quadrantLabel = "Quadrant II";
  else if (clamped > 180 && clamped < 270) quadrantLabel = "Quadrant III";
  else if (clamped > 270 && clamped < 360) quadrantLabel = "Quadrant IV";

  return {
    degrees: clamped,
    radians,
    radianLatex,
    cos,
    sin,
    tan,
    identitySum,
    quadrantLabel,
  };
}

// ============================================================================
// 4. LIMITS & REMOVABLE HOLE LAB
// ============================================================================

export interface LimitAnalysis {
  a: number;
  x: number;
  limit: number;
  fx: number | null;
  isAtHole: boolean;
  distance: number;
  side: "left" | "right" | "hole";
  sideLabel: string;
  formulaLatex: string;
}

export function analyzeRemovableLimit(rawA: number, rawX: number): LimitAnalysis {
  const a = Number.isFinite(rawA) ? Math.max(-3, Math.min(3, Math.round(rawA))) : 3;
  const minX = a - 2;
  const maxX = a + 2;
  const x = Number.isFinite(rawX) ? Math.max(minX, Math.min(maxX, rawX)) : a - 0.5;

  const diff = x - a;
  const isAtHole = Math.abs(diff) < 1e-4;
  const limit = 2 * a;
  const fx = isAtHole ? null : x + a;
  const distance = isAtHole ? 0 : Math.abs(diff);
  const side: LimitAnalysis["side"] = isAtHole ? "hole" : diff < 0 ? "left" : "right";
  const sideLabel =
    side === "hole"
      ? "Hole (0/0 undefined)"
      : side === "left"
        ? "Approaching from left (x → a⁻)"
        : "Approaching from right (x → a⁺)";

  const aSq = a * a;
  const num = aSq === 0 ? "x^2" : `x^2 - ${aSq}`;
  const den = a === 0 ? "x" : a > 0 ? `x - ${a}` : `x + ${Math.abs(a)}`;

  return {
    a,
    x: isAtHole ? a : x,
    limit,
    fx,
    isAtHole,
    distance,
    side,
    sideLabel,
    formulaLatex: `f(x) = \\frac{${num}}{${den}}`,
  };
}

// ============================================================================
// 5A. SECANT → TANGENT DERIVATIVE LAB (f(x) = 0.5 x²)
// ============================================================================

export interface SecantTangentAnalysis {
  x0: number;
  y0: number;
  h: number;
  x1: number;
  y1: number;
  isTangent: boolean;
  exactSlope: number;
  secantSlope: number;
  slopeError: number;
  statusLabel: string;
  points: Array<{ x: number; y: number }>;
}

export function analyzeSecantTangent(rawX0: number, rawH: number): SecantTangentAnalysis {
  const x0 = Number.isFinite(rawX0) ? Math.max(-2.5, Math.min(2.5, rawX0)) : 1;
  const h = Number.isFinite(rawH) ? Math.max(-2, Math.min(2, rawH)) : 1.5;
  const isTangent = Math.abs(h) < 1e-4;

  const f = (x: number) => 0.5 * x * x;
  const y0 = f(x0);
  const exactSlope = x0;
  const x1 = isTangent ? x0 : x0 + h;
  const y1 = f(x1);
  const secantSlope = isTangent ? exactSlope : (y1 - y0) / h;
  const slopeError = Math.abs(secantSlope - exactSlope);

  const statusLabel = isTangent
    ? "Exact tangent (h = 0)"
    : Math.abs(h) <= 0.15
      ? "Nearly tangent (h → 0)"
      : "Secant line across Δx = h";

  const points = Array.from({ length: 65 }, (_, i) => {
    const x = -4 + (8 * i) / 64;
    return { x, y: f(x) };
  });

  return {
    x0,
    y0,
    h: isTangent ? 0 : h,
    x1,
    y1,
    isTangent,
    exactSlope,
    secantSlope,
    slopeError,
    statusLabel,
    points,
  };
}

// ============================================================================
// 5B. GLIDING TANGENT & EXTREMA LAB (f(x) = x² - 6x + 5)
// ============================================================================

export interface ExtremaAnalysis {
  x: number;
  y: number;
  slope: number;
  state: "falling" | "minimum" | "rising";
  statusLabel: string;
  vertex: { x: number; y: number };
  roots: [number, number];
  points: Array<{ x: number; y: number }>;
}

export function analyzeExtremaParabola(rawX: number): ExtremaAnalysis {
  const x = Number.isFinite(rawX) ? Math.max(0, Math.min(6, rawX)) : 1.5;
  const f = (v: number) => v * v - 6 * v + 5;
  const y = f(x);
  const slope = 2 * x - 6;
  const isMin = Math.abs(slope) < 1e-4;
  const state: ExtremaAnalysis["state"] = isMin ? "minimum" : slope < 0 ? "falling" : "rising";
  const statusLabel = isMin
    ? "Horizontal tangent · Minimum at x = 3"
    : slope < 0
      ? "Falling (f'(x) < 0)"
      : "Rising (f'(x) > 0)";

  const points = Array.from({ length: 65 }, (_, i) => {
    const px = -0.5 + (7 * i) / 64;
    return { x: px, y: f(px) };
  });

  return {
    x: isMin ? 3 : x,
    y: isMin ? -4 : y,
    slope: isMin ? 0 : slope,
    state,
    statusLabel,
    vertex: { x: 3, y: -4 },
    roots: [1, 5],
    points,
  };
}

// ============================================================================
// 6. RIEMANN SUMS → DEFINITE INTEGRAL LAB
// ============================================================================

export type RiemannCurveId = "2x" | "x2";
export type RiemannRule = "left" | "midpoint" | "right";

export interface RiemannRect {
  x: number;
  width: number;
  sampleX: number;
  height: number;
}

export interface RiemannAnalysis {
  curveId: RiemannCurveId;
  rule: RiemannRule;
  a: number;
  b: number;
  n: number;
  rects: RiemannRect[];
  riemannSum: number;
  exactIntegral: number;
  absError: number;
  integralLatex: string;
  curvePoints: Array<{ x: number; y: number }>;
}

function evalRiemannCurve(curveId: RiemannCurveId, x: number): number {
  return curveId === "2x" ? 2 * x : x * x;
}

export function analyzeRiemannSum(
  curveId: RiemannCurveId,
  rawA: number,
  rawB: number,
  rawN: number,
  rule: RiemannRule,
): RiemannAnalysis {
  const a = Number.isFinite(rawA) ? Math.max(0, Math.min(3, rawA)) : 0;
  const b = Number.isFinite(rawB) ? Math.max(a + 0.5, Math.min(4, rawB)) : 3;
  const n = Number.isFinite(rawN) ? Math.max(2, Math.min(32, Math.round(rawN))) : 6;

  const dx = (b - a) / n;
  const rects: RiemannRect[] = [];
  let riemannSum = 0;

  for (let i = 0; i < n; i += 1) {
    const xLeft = a + i * dx;
    const sampleX =
      rule === "left" ? xLeft : rule === "right" ? xLeft + dx : xLeft + dx / 2;
    const height = evalRiemannCurve(curveId, sampleX);
    rects.push({ x: xLeft, width: dx, sampleX, height });
    riemannSum += height * dx;
  }

  const exactIntegral =
    curveId === "2x" ? b * b - a * a : (b * b * b - a * a * a) / 3;
  const absError = Math.abs(riemannSum - exactIntegral);

  const fnLatex = curveId === "2x" ? "2x" : "x^2";
  const integralLatex = `\\int_{${formatLabNum(a)}}^{${formatLabNum(b)}} ${fnLatex}\\,dx`;

  const curvePoints = Array.from({ length: 65 }, (_, i) => {
    const px = (4.2 * i) / 64;
    return { x: px, y: evalRiemannCurve(curveId, px) };
  });

  return {
    curveId,
    rule,
    a,
    b,
    n,
    rects,
    riemannSum,
    exactIntegral,
    absError,
    integralLatex,
    curvePoints,
  };
}
