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
  | "riemann"
  | "fraction-bars"
  | "number-line"
  | "ratio-tape"
  | "balance-scale"
  | "systems-lines"
  | "right-triangle"
  | "exp-log"
  | "composition"
  | "radical-rational";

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
  "fraction-meaning": "fraction-bars",
  "fraction-add-sub": "fraction-bars",
  "fraction-mul-div": "fraction-bars",
  "integers-negatives": "number-line",
  "signed-arithmetic": "number-line",
  "ratios-rates": "ratio-tape",
  "proportions": "ratio-tape",
  "percent-basics": "ratio-tape",
  "percent-change": "ratio-tape",
  "one-step-equations": "balance-scale",
  "two-step-equations": "balance-scale",
  "multi-step-equations": "balance-scale",
  "linear-systems": "systems-lines",
  "graphing-systems": "systems-lines",
  // Pythagorean theorem keeps its static diagram. Trig gets the interactive lab.
  "right-triangle-trig": "right-triangle",
  "exponentials-logarithms": "exp-log",
  // Composition keeps its own lab. Radicals and rationals are separate.
  // Exponents and roots keep the tape diagram. Place value, the Pythagorean
  // theorem, integer exponents, and complex numbers stay on static lessons.
  "function-composition-inverses": "composition",
  "rational-radical-expressions": "radical-rational",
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

// ============================================================================
// 7–11. FOUNDATIONS LABS (fractions, integers, ratios, equations, systems)
// ============================================================================

function clampInt(value: number, min: number, max: number, fallback: number): number {
  const raw = Number.isFinite(value) ? Math.round(value) : fallback;
  if (!Number.isFinite(raw)) return min;
  return Math.max(min, Math.min(max, raw));
}

function clampNum(value: number, min: number, max: number, fallback: number): number {
  const raw = Number.isFinite(value) ? value : fallback;
  if (!Number.isFinite(raw)) return min;
  const clamped = Math.max(min, Math.min(max, raw));
  return Object.is(clamped, -0) ? 0 : clamped;
}

function cleanNum(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const nearest = Math.round(value);
  if (Math.abs(value - nearest) < 1e-8) return Object.is(nearest, -0) ? 0 : nearest;
  const rounded = Math.round(value * 1e8) / 1e8;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x === 0 ? 1 : x;
}

function lineEquation(m: number, b: number): string {
  if (Math.abs(m) < 1e-9) return `y = ${formatLabNum(b)}`;
  const rhs = formatSignedTerm(m, "x", true) + formatSignedTerm(b, "", false);
  return `y = ${rhs || "0"}`;
}

export interface FractionBarsAnalysis {
  n: number;
  d: number;
  k: number;
  scaledN: number;
  scaledD: number;
  value: number;
  reducedN: number;
  reducedD: number;
  equationLatex: string;
  statusLabel: string;
}

export function analyzeFractionBars(rawN: number, rawD: number, rawK: number): FractionBarsAnalysis {
  const d = clampInt(rawD, 1, 12, 2);
  const n = clampInt(rawN, 0, d, 1);
  const k = clampInt(rawK, 1, 6, 2);
  const scaledN = n * k;
  const scaledD = d * k;
  const divisor = gcd(n, d);
  const reducedN = n / divisor;
  const reducedD = d / divisor;
  return {
    n,
    d,
    k,
    scaledN,
    scaledD,
    value: n / d,
    reducedN,
    reducedD,
    equationLatex: `\\frac{${n}}{${d}} = \\frac{${scaledN}}{${scaledD}}`,
    statusLabel: `${n}/${d} = ${scaledN}/${scaledD}`,
  };
}

export interface NumberLineAnalysis {
  start: number;
  jump: number;
  landing: number;
  crossesZero: boolean;
  direction: "right" | "left" | "stay";
  min: number;
  max: number;
  equationLatex: string;
  statusLabel: string;
}

export function analyzeNumberLine(rawStart: number, rawJump: number): NumberLineAnalysis {
  const start = clampInt(rawStart, -12, 12, 0);
  const jump = clampInt(rawJump, -12, 12, 0);
  const landing = start + jump;
  const crossesZero = Math.min(start, landing) < 0 && Math.max(start, landing) > 0;
  const direction: NumberLineAnalysis["direction"] = jump > 0 ? "right" : jump < 0 ? "left" : "stay";
  const min = Math.min(start, landing, 0) - 1;
  const max = Math.max(start, landing, 0) + 1;

  let equationLatex: string;
  if (jump === 0) equationLatex = `${formatLabNum(start)} = ${formatLabNum(landing)}`;
  else if (start === 0) equationLatex = `${formatSignedTerm(jump, "", true)} = ${formatLabNum(landing)}`;
  else equationLatex = `${formatSignedTerm(start, "", true)}${formatSignedTerm(jump, "", false)} = ${formatLabNum(landing)}`;

  let statusLabel = `Lands at ${formatLabNum(landing)}`;
  if (jump === 0) statusLabel = `Stays at ${formatLabNum(start)}`;
  else if (landing === 0) statusLabel = "Lands on zero";
  else if (crossesZero) statusLabel = `Crosses zero and lands at ${formatLabNum(landing)}`;

  return { start, jump, landing, crossesZero, direction, min, max, equationLatex, statusLabel };
}

export type RatioTapeMode = "ratio" | "percent" | "change";

export interface RatioTapeAnalysis {
  mode: RatioTapeMode;
  a: number;
  b: number;
  scale: number;
  left: number;
  right: number;
  leftLabel: string;
  rightLabel: string;
  whole: number;
  wholeLabel: string;
  result: number;
  equationLatex: string;
  statusLabel: string;
}

export function analyzeRatioTape(
  rawA: number,
  rawB: number,
  rawScale: number,
  rawMode: RatioTapeMode,
): RatioTapeAnalysis {
  const mode: RatioTapeMode = rawMode === "percent" || rawMode === "change" ? rawMode : "ratio";

  if (mode === "percent") {
    const a = clampInt(rawA, 0, 100, 10);
    const b = clampInt(rawB, 1, 200, 100);
    const scale = clampInt(rawScale, 1, 5, 1);
    const base = b * scale;
    const left = cleanNum((a / 100) * base);
    const right = cleanNum(base - left);
    const whole = cleanNum(left + right);
    return {
      mode,
      a,
      b,
      scale,
      left,
      right,
      leftLabel: `${a}%`,
      rightLabel: `${100 - a}%`,
      whole,
      wholeLabel: formatLabNum(whole),
      result: left,
      equationLatex: `${a}\\% \\times ${formatLabNum(base)} = ${formatLabNum(left)}`,
      statusLabel: `${a}% of ${formatLabNum(whole)} is ${formatLabNum(left)}`,
    };
  }

  if (mode === "change") {
    const a = clampInt(rawA, -100, 200, 0);
    const b = clampInt(rawB, 1, 200, 50);
    const scale = clampInt(rawScale, 1, 4, 1);
    const original = b * scale;
    const delta = cleanNum((a / 100) * original);
    const result = cleanNum(original + delta);
    const left = a >= 0 ? original : Math.max(0, result);
    const right = a >= 0 ? Math.max(0, delta) : Math.max(0, cleanNum(original - result));
    const whole = cleanNum(left + right);
    const statusLabel =
      a < 0
        ? `${Math.abs(a)}% decrease ends at ${formatLabNum(result)}`
        : a > 0
          ? `${a}% increase ends at ${formatLabNum(result)}`
          : `0% change stays at ${formatLabNum(result)}`;
    return {
      mode,
      a,
      b,
      scale,
      left,
      right,
      leftLabel: a > 0 ? "original" : a < 0 ? "kept" : "same",
      rightLabel: a > 0 ? `+${a}%` : a < 0 ? `${Math.abs(a)}% off` : "",
      whole,
      wholeLabel: formatLabNum(a >= 0 ? result : original),
      result,
      equationLatex: `${formatLabNum(original)} \\times \\left(1 + \\frac{${a}}{100}\\right) = ${formatLabNum(result)}`,
      statusLabel,
    };
  }

  const a = clampInt(rawA, 1, 12, 2);
  const b = clampInt(rawB, 1, 12, 3);
  const scale = clampInt(rawScale, 1, 8, 1);
  const left = a * scale;
  const right = b * scale;
  const whole = left + right;
  return {
    mode: "ratio",
    a,
    b,
    scale,
    left,
    right,
    leftLabel: String(left),
    rightLabel: String(right),
    whole,
    wholeLabel: String(whole),
    result: a / b,
    equationLatex: `\\frac{${a}}{${b}} = \\frac{${left}}{${right}}`,
    statusLabel: `Ratio ${a}:${b} scales to ${left}:${right}`,
  };
}

export type BalanceOpName = "add" | "subtract" | "multiply" | "divide";

export interface BalanceOp {
  op: BalanceOpName;
  value: number;
}

export interface BalanceState {
  a: number;
  b: number;
  c: number;
  isolated: boolean;
  solution: number | null;
  equationLatex: string;
  leftText: string;
  rightText: string;
}

const BALANCE_LIMIT = 1_000_000;

function formatAxPlusB(a: number, b: number): string {
  const lhs = formatSignedTerm(a, "x", true) + formatSignedTerm(b, "", false);
  return lhs || "0";
}

function makeBalance(a: number, b: number, c: number): BalanceState {
  const sa = cleanNum(a);
  const sb = cleanNum(b);
  const sc = cleanNum(c);
  const isolated = Math.abs(sa - 1) < 1e-9 && Math.abs(sb) < 1e-9;
  const solution = Math.abs(sa) < 1e-9 ? null : cleanNum((sc - sb) / sa);
  const leftText = isolated ? "x" : formatAxPlusB(sa, sb);
  const rightText = formatLabNum(sc);
  return {
    a: sa,
    b: sb,
    c: sc,
    isolated,
    solution,
    leftText,
    rightText,
    equationLatex: isolated ? `x = ${rightText}` : `${leftText} = ${rightText}`,
  };
}

function clampCoeff(value: number): number {
  if (!Number.isFinite(value)) return 3;
  const rounded = Math.round(value);
  const clamped = Math.max(-9, Math.min(9, rounded));
  if (clamped === 0) return value < 0 ? -1 : 1;
  return clamped;
}

/** ax + b = c, with a kept nonzero so the scale always has an x term. */
export function initialBalance(rawA: number, rawB: number, rawC: number): BalanceState {
  return makeBalance(
    clampCoeff(rawA),
    clampInt(rawB, -30, 30, -5),
    clampInt(rawC, -80, 80, 16),
  );
}

/**
 * Apply the same operation to both sides.
 * Divide-by-zero and multiply-by-zero are no-ops. Non-finite or exploding
 * results return the previous state unchanged.
 */
export function applyBalanceOp(state: BalanceState, op: BalanceOp): BalanceState {
  const value = op.value;
  if (!Number.isFinite(value)) return state;
  if (op.op !== "add" && op.op !== "subtract" && op.op !== "multiply" && op.op !== "divide") {
    return state;
  }
  if ((op.op === "multiply" || op.op === "divide") && value === 0) return state;

  let a = state.a;
  let b = state.b;
  let c = state.c;
  if (op.op === "add") {
    b += value;
    c += value;
  } else if (op.op === "subtract") {
    b -= value;
    c -= value;
  } else if (op.op === "multiply") {
    a *= value;
    b *= value;
    c *= value;
  } else {
    a /= value;
    b /= value;
    c /= value;
  }

  if (![a, b, c].every(Number.isFinite)) return state;
  // cleanNum snaps anything within 1e-8 of an integer, so a tinier coefficient
  // would become 0 and erase the x term.
  if (Math.abs(a) < 1e-8) return state;
  if (Math.abs(a) > BALANCE_LIMIT || Math.abs(b) > BALANCE_LIMIT || Math.abs(c) > BALANCE_LIMIT) {
    return state;
  }
  if (!Number.isFinite((c - b) / a)) return state;
  const next = makeBalance(a, b, c);
  if (Math.abs(next.a) < 1e-8) return state;
  return next;
}

export type SystemsStatus = "intersect" | "parallel" | "coincident";

export interface SystemsLinesAnalysis {
  m1: number;
  b1: number;
  m2: number;
  b2: number;
  status: SystemsStatus;
  intersection: { x: number; y: number } | null;
  equation1: string;
  equation2: string;
  statusLabel: string;
}

export function analyzeSystemsLines(
  rawM1: number,
  rawB1: number,
  rawM2: number,
  rawB2: number,
): SystemsLinesAnalysis {
  const m1 = clampNum(rawM1, -4, 4, 1);
  const b1 = clampNum(rawB1, -6, 6, 1);
  const m2 = clampNum(rawM2, -4, 4, -1);
  const b2 = clampNum(rawB2, -6, 6, 5);
  const equation1 = lineEquation(m1, b1);
  const equation2 = lineEquation(m2, b2);
  const slopeGap = m1 - m2;

  if (Math.abs(slopeGap) < 1e-6) {
    const coincident = Math.abs(b1 - b2) < 1e-6;
    return {
      m1,
      b1,
      m2,
      b2,
      status: coincident ? "coincident" : "parallel",
      intersection: null,
      equation1,
      equation2,
      statusLabel: coincident ? "Lines are coincident" : "Lines are parallel",
    };
  }

  const x = cleanNum((b2 - b1) / slopeGap);
  const y = cleanNum(m1 * x + b1);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return {
      m1,
      b1,
      m2,
      b2,
      status: "parallel",
      intersection: null,
      equation1,
      equation2,
      statusLabel: "Lines are parallel",
    };
  }

  return {
    m1,
    b1,
    m2,
    b2,
    status: "intersect",
    intersection: { x, y },
    equation1,
    equation2,
    statusLabel: `Lines intersect at (${formatLabNum(x)}, ${formatLabNum(y)})`,
  };
}

// ============================================================================
// 12. RIGHT-TRIANGLE TRIG LAB
// ============================================================================

export type RightTrianglePreset = "3-4-5" | "30" | "45" | "60";

export interface RightTriangleAnalysis {
  preset: RightTrianglePreset | null;
  /** Acute angle at the base, in degrees. Free angles are integers in 20..70. */
  degrees: number;
  opposite: number;
  adjacent: number;
  hypotenuse: number;
  sinText: string;
  cosText: string;
  tanText: string;
  /** opp · adj · hyp, already safe to render as plain text. */
  sidesText: string;
}

const RIGHT_TRIANGLE_345_DEGREES = (Math.atan2(3, 4) * 180) / Math.PI;

function clampRightAngle(raw: number): number {
  if (!Number.isFinite(raw)) return 37;
  const rounded = Math.round(raw);
  if (!Number.isFinite(rounded)) return 37;
  if (rounded < 20) return 20;
  if (rounded > 70) return 70;
  return rounded;
}

function positiveLeg(value: number, fallback: number): number {
  if (!Number.isFinite(value) || value <= 0) return fallback;
  const rounded = Math.round(value * 1e8) / 1e8;
  return rounded > 0 ? rounded : fallback;
}

function rightTriangle345(): RightTriangleAnalysis {
  return {
    preset: "3-4-5",
    degrees: RIGHT_TRIANGLE_345_DEGREES,
    opposite: 3,
    adjacent: 4,
    hypotenuse: 5,
    sinText: "3/5",
    cosText: "4/5",
    tanText: "3/4",
    sidesText: "3 · 4 · 5",
  };
}

function rightTriangleSpecial(preset: "30" | "45" | "60"): RightTriangleAnalysis {
  if (preset === "30") {
    return {
      preset,
      degrees: 30,
      opposite: 1,
      adjacent: Math.sqrt(3),
      hypotenuse: 2,
      sinText: "1/2",
      cosText: "√3/2",
      tanText: "√3/3",
      sidesText: "1 · √3 · 2",
    };
  }
  if (preset === "45") {
    return {
      preset,
      degrees: 45,
      opposite: 1,
      adjacent: 1,
      hypotenuse: Math.SQRT2,
      sinText: "√2/2",
      cosText: "√2/2",
      tanText: "1",
      sidesText: "1 · 1 · √2",
    };
  }
  return {
    preset,
    degrees: 60,
    opposite: Math.sqrt(3),
    adjacent: 1,
    hypotenuse: 2,
    sinText: "√3/2",
    cosText: "1/2",
    tanText: "√3",
    sidesText: "√3 · 1 · 2",
  };
}

function rightTriangleFree(rawDegrees: number): RightTriangleAnalysis {
  const degrees = clampRightAngle(rawDegrees);
  const radians = (degrees * Math.PI) / 180;
  const hypotenuse = 10;
  const opposite = positiveLeg(hypotenuse * Math.sin(radians), 1);
  const adjacent = positiveLeg(hypotenuse * Math.cos(radians), 1);
  return {
    preset: null,
    degrees,
    opposite,
    adjacent,
    hypotenuse,
    sinText: formatLabNum(opposite / hypotenuse),
    cosText: formatLabNum(adjacent / hypotenuse),
    tanText: formatLabNum(opposite / adjacent),
    sidesText: `${formatLabNum(opposite)} · ${formatLabNum(adjacent)} · ${formatLabNum(hypotenuse)}`,
  };
}

/**
 * Exact textbook triangles for the named presets. Any other call is a free
 * angle: degrees clamp to 20..70 and the hypotenuse stays 10.
 * Preset wins over a wild degree argument, so Reset can pass 0 or 90 safely.
 */
export function analyzeRightTriangle(
  rawDegrees: number,
  preset?: RightTrianglePreset | null,
): RightTriangleAnalysis {
  if (preset === "3-4-5") return rightTriangle345();
  if (preset === "30" || preset === "45" || preset === "60") return rightTriangleSpecial(preset);
  return rightTriangleFree(rawDegrees);
}

// ============================================================================
// 13. EXPONENTIAL & LOG MIRROR LAB
// ============================================================================

export type ExpLogBase = 2 | "e" | 10;

/** Shared plot window. Y is clipped at 8; logs only exist for positive x. */
export const EXP_LOG_WINDOW = { xMin: -4, xMax: 8, yMin: -4, yMax: 8 } as const;

const EXP_LOG_SAMPLES = 24;

export interface ExpLogAnalysis {
  base: ExpLogBase;
  x: number;
  y: number;
  logValue: number;
  identityHolds: boolean;
  clipped: boolean;
  powerText: string;
  inverseText: string;
  statusText: string;
  expCurve: Array<{ x: number; y: number }>;
  logCurve: Array<{ x: number; y: number }>;
}

function normalizeExpLogBase(base: ExpLogBase): ExpLogBase {
  if (base === "e" || base === 2 || base === 10) return base;
  return 2;
}

function expLogY(base: ExpLogBase, x: number): number {
  return base === "e" ? Math.exp(x) : Math.pow(base, x);
}

function expLogInverse(base: ExpLogBase, y: number): number {
  return base === "e" ? Math.log(y) : Math.log(y) / Math.log(base);
}

function formatPowerText(base: ExpLogBase, x: number, y: number): string {
  const xText = formatLabNum(x);
  const exponent = x < 0 ? `(${xText})` : xText;
  const head = base === "e" ? "e" : formatLabNum(base);
  return `${head}^${exponent} = ${formatLabNum(y)}`;
}

function formatInverseText(base: ExpLogBase, x: number, y: number): string {
  const result = formatLabNum(x);
  const argument = formatLabNum(y);
  if (base === "e") return `ln(${argument}) = ${result}`;
  if (base === 10) return `log₁₀(${argument}) = ${result}`;
  return `log₂(${argument}) = ${result}`;
}

function expLogStatus(base: ExpLogBase, clipped: boolean): string {
  const story =
    base === "e"
      ? "Base e · e^x matters in Calculus because its slope equals its height, so it is its own derivative"
      : base === 10
        ? "Base 10 · each +1 in x multiplies the height by 10"
        : "Base 2 · each +1 in x doubles the height";
  return clipped ? `${story} · value above the window` : story;
}

function sampleExponential(base: ExpLogBase): Array<{ x: number; y: number }> {
  const { yMin, yMax } = EXP_LOG_WINDOW;
  const atBound = base === "e" ? Math.log(yMax) : Math.log(yMax) / Math.log(base);
  const xMax = Number.isFinite(atBound) && atBound < 2 ? atBound : 2;
  const xMin = -2;
  const points: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < EXP_LOG_SAMPLES; i += 1) {
    const x = xMin + ((xMax - xMin) * i) / (EXP_LOG_SAMPLES - 1);
    let y = expLogY(base, x);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (y > yMax && y <= yMax + 1e-6) y = yMax;
    if (y < yMin || y > yMax) continue;
    points.push({ x, y });
  }
  return points;
}

function sampleLogarithm(base: ExpLogBase): Array<{ x: number; y: number }> {
  const { xMax, yMin, yMax } = EXP_LOG_WINDOW;
  const floor = base === "e" ? Math.exp(yMin) : Math.pow(base, yMin);
  const xStart = Number.isFinite(floor) && floor > 0 ? floor * 1.02 : 0.05;
  if (!(xStart > 0) || !(xMax > xStart)) return [];
  const points: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < EXP_LOG_SAMPLES; i += 1) {
    const t = i / (EXP_LOG_SAMPLES - 1);
    const x = xStart * Math.pow(xMax / xStart, t);
    if (!(x > 0) || !Number.isFinite(x) || x > xMax) continue;
    let y = expLogInverse(base, x);
    if (!Number.isFinite(y)) continue;
    if (y < yMin && y >= yMin - 1e-6) y = yMin;
    if (y > yMax && y <= yMax + 1e-6) y = yMax;
    if (y < yMin || y > yMax) continue;
    points.push({ x, y });
  }
  return points;
}

/**
 * Exponential and its inverse log. Non-finite x becomes 1. Anything other than
 * base 2, e, or 10 — including non-positive, 1, and non-finite bases — becomes 2.
 * x is clamped to [-2, 2]. The readout stays plain text; the curves stay in the window.
 */
export function analyzeExpLog(rawX: number, base: ExpLogBase): ExpLogAnalysis {
  const safeBase = normalizeExpLogBase(base);
  const x = Number.isFinite(rawX) ? Math.max(-2, Math.min(2, rawX)) : 1;
  const y = safeBase === "e" ? Math.exp(x) : Math.pow(safeBase, x);
  const logValue = safeBase === "e" ? Math.log(y) : Math.log(y) / Math.log(safeBase);
  const identityHolds = Math.abs(logValue - x) < 1e-9;
  const clipped = y > 8;

  return {
    base: safeBase,
    x,
    y,
    logValue,
    identityHolds,
    clipped,
    powerText: formatPowerText(safeBase, x, y),
    inverseText: formatInverseText(safeBase, x, y),
    statusText: expLogStatus(safeBase, clipped),
    expCurve: sampleExponential(safeBase),
    logCurve: sampleLogarithm(safeBase),
  };
}

// ============================================================================
// 14. COMPOSITION & INVERSE LAB
// ============================================================================

export type CompositionPreset = "scale" | "shifts" | "twice" | "inverse";

/** Plot window. Curves stay inside it; |y| > 8 flags the live output as clipped. */
export const COMPOSITION_WINDOW = { xMin: -6, xMax: 6, yMin: -8, yMax: 8 } as const;

const COMPOSITION_PRESETS: readonly CompositionPreset[] = ["scale", "shifts", "twice", "inverse"];
const COMPOSITION_SAMPLES = 25;

export interface CompositionPoint {
  x: number;
  y: number;
}

export interface CompositionMark extends CompositionPoint {
  tone: "accent" | "ok" | "warn";
}

export interface CompositionAnalysis {
  preset: CompositionPreset;
  x: number;
  /** Slope of f. Zero means f is constant and has no inverse. */
  m: number;
  /** Value fed into the outer function. */
  inner: number;
  /** Value coming out of the outer function. */
  outer: number;
  /** Primary output. For the inverse preset this is f(x). */
  y: number;
  /** f⁻¹(f(x)), or null when f has no inverse. */
  inverse: number | null;
  /** True when f⁻¹(f(x)) returns x. False when f has no inverse. */
  identityHolds: boolean;
  orderDiffers: boolean;
  clipped: boolean;
  fText: string;
  gText: string;
  /** Simplified f(g(x)). Scale is "2x + 11". */
  fgText: string;
  /** Simplified g(f(x)). Scale is "2x + 7", because g adds 4 after f. */
  gfText: string;
  twiceText: string;
  /** f(f(x)) with the outer constant dropped. Default trap is "4x + 6". */
  trapText: string;
  inverseText: string;
  summaryText: string;
  statusText: string;
  primaryCurve: CompositionPoint[];
  secondaryCurve: CompositionPoint[];
  marks: CompositionMark[];
}

interface Affine {
  m: number;
  b: number;
}

function normalizeCompositionPreset(preset: CompositionPreset): CompositionPreset {
  return COMPOSITION_PRESETS.includes(preset) ? preset : "scale";
}

function clampCompositionX(rawX: number): number {
  if (!Number.isFinite(rawX)) return 1;
  return Math.max(COMPOSITION_WINDOW.xMin, Math.min(COMPOSITION_WINDOW.xMax, rawX));
}

function compositionSlope(preset: CompositionPreset, customM: number | undefined): number {
  if (customM !== undefined && Number.isFinite(customM)) return customM;
  return preset === "shifts" ? 1 : 2;
}

function formatAffine(fn: Affine): string {
  if (Math.abs(fn.m) < 1e-9) return formatLabNum(fn.b);
  return formatSignedTerm(fn.m, "x", true) + formatSignedTerm(fn.b, "", false);
}

function applyAffine(fn: Affine, x: number): number {
  const y = fn.m * x + fn.b;
  return Number.isFinite(y) ? y : 0;
}

function composeAffine(outer: Affine, inner: Affine): Affine {
  const m = outer.m * inner.m;
  const b = outer.m * inner.b + outer.b;
  if (!Number.isFinite(m) || !Number.isFinite(b)) return { m: 0, b: 0 };
  return { m, b };
}

/** Null when the slope is 0, so the inverse formula never divides by zero. */
function inverseAffine(fn: Affine): Affine | null {
  if (!(Math.abs(fn.m) >= 1e-9)) return null;
  const m = 1 / fn.m;
  const b = -fn.b / fn.m;
  if (!Number.isFinite(m) || !Number.isFinite(b)) return null;
  return { m, b };
}

function trapAffine(fn: Affine): Affine {
  const m = fn.m * fn.m;
  const b = fn.m * fn.b;
  if (!Number.isFinite(m) || !Number.isFinite(b)) return { m: 0, b: 0 };
  return { m, b };
}

function inCompositionWindow(x: number, y: number): boolean {
  const { xMin, xMax, yMin, yMax } = COMPOSITION_WINDOW;
  return x >= xMin - 1e-6 && x <= xMax + 1e-6 && y >= yMin - 1e-6 && y <= yMax + 1e-6;
}

function snapComposition(value: number, min: number, max: number): number {
  const clamped = value < min ? min : value > max ? max : value;
  return Math.abs(clamped) < 1e-10 ? 0 : clamped;
}

function clipAffine(fn: Affine): CompositionPoint[] {
  const { xMin, xMax, yMin, yMax } = COMPOSITION_WINDOW;
  const found: CompositionPoint[] = [];
  const push = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !inCompositionWindow(x, y)) return;
    const point = {
      x: snapComposition(x, xMin, xMax),
      y: snapComposition(y, yMin, yMax),
    };
    if (found.some((item) => Math.abs(item.x - point.x) < 1e-6 && Math.abs(item.y - point.y) < 1e-6)) {
      return;
    }
    found.push(point);
  };

  push(xMin, fn.m * xMin + fn.b);
  push(xMax, fn.m * xMax + fn.b);
  if (Math.abs(fn.m) >= 1e-9) {
    push((yMin - fn.b) / fn.m, yMin);
    push((yMax - fn.b) / fn.m, yMax);
  }
  found.sort((a, b) => a.x - b.x || a.y - b.y);
  return found;
}

function sampleAffine(fn: Affine): CompositionPoint[] {
  const ends = clipAffine(fn);
  if (ends.length === 0) return [];
  const start = ends[0];
  const end = ends[ends.length - 1];
  if (!start || !end) return [];
  if (Math.abs(end.x - start.x) < 1e-8 && Math.abs(end.y - start.y) < 1e-8) return [start];

  const { xMin, xMax, yMin, yMax } = COMPOSITION_WINDOW;
  const points: CompositionPoint[] = [];
  for (let i = 0; i < COMPOSITION_SAMPLES; i += 1) {
    const t = i / (COMPOSITION_SAMPLES - 1);
    const x = start.x + (end.x - start.x) * t;
    const y = start.y + (end.y - start.y) * t;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !inCompositionWindow(x, y)) continue;
    points.push({
      x: snapComposition(x, xMin, xMax),
      y: snapComposition(y, yMin, yMax),
    });
  }
  return points;
}

function pushCompositionMark(
  marks: CompositionMark[],
  x: number,
  y: number,
  tone: CompositionMark["tone"],
) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !inCompositionWindow(x, y)) return;
  marks.push({
    x: snapComposition(x, COMPOSITION_WINDOW.xMin, COMPOSITION_WINDOW.xMax),
    y: snapComposition(y, COMPOSITION_WINDOW.yMin, COMPOSITION_WINDOW.yMax),
    tone,
  });
}

function compositionStatus(
  preset: CompositionPreset,
  orderDiffers: boolean,
  clipped: boolean,
  noInverse: boolean,
  fgText: string,
  twiceText: string,
  trapText: string,
): string {
  if (noInverse) return "A slope of 0 is flat, so this rule has no inverse.";

  let text: string;
  if (preset === "twice") {
    text = `f(f(x)) equals ${twiceText}. Avoid dropping the outer +3, which leaves the trap ${trapText}.`;
  } else if (preset === "inverse") {
    text = "The inverse reflects the graph across y = x.";
  } else if (orderDiffers) {
    text =
      "Order matters, so f(g(x)) and g(f(x)) differ. The chain rule multiplies derivatives in that same inside-out order.";
  } else if (preset === "shifts") {
    text = `These shifts commute, so both orders equal ${fgText}.`;
  } else {
    text = `Both orders match: ${fgText}.`;
  }
  return clipped ? `${text} This output sits outside the window.` : text;
}

/**
 * Composition pipeline and inverse reflection.
 * Non-finite x becomes 1. An unknown preset becomes "scale". x is clamped to [-6, 6].
 * Pass customM = 0 to test a flat rule: the inverse stays null and nothing divides by zero.
 * Two-argument calls use each preset's textbook slope.
 *
 * Scale uses f(x) = 2x + 3 and g(x) = x + 4, so f(g(x)) = 2x + 11 and g(f(x)) = 2x + 7.
 */
export function analyzeComposition(
  rawX: number,
  preset: CompositionPreset,
  customM?: number,
): CompositionAnalysis {
  const safePreset = normalizeCompositionPreset(preset);
  const x = clampCompositionX(rawX);
  const m = compositionSlope(safePreset, customM);
  const f: Affine = { m, b: 3 };
  const undo = inverseAffine(f);
  const partner: Affine =
    safePreset === "twice" ? f : safePreset === "inverse" ? (undo ?? { m: 0, b: 0 }) : { m: 1, b: 4 };

  const fg = composeAffine(f, partner);
  const gf = composeAffine(partner, f);
  const twice = composeAffine(f, f);
  const trap = trapAffine(f);
  const fx = applyAffine(f, x);
  const inverse = undo ? applyAffine(undo, fx) : null;
  const identityHolds = inverse !== null && Math.abs(inverse - x) < 1e-8;
  const orderDiffers = Math.abs(fg.m - gf.m) > 1e-8 || Math.abs(fg.b - gf.b) > 1e-8;

  const gx = applyAffine(partner, x);
  const fgx = applyAffine(f, gx);
  const gfx = applyAffine(partner, fx);
  const ffx = applyAffine(twice, x);
  const trapY = applyAffine(trap, x);

  const inner = safePreset === "inverse" ? x : safePreset === "twice" ? fx : gx;
  const outer = safePreset === "inverse" ? fx : safePreset === "twice" ? ffx : fgx;
  const y = Number.isFinite(outer) ? outer : 0;
  const clipped = Math.abs(y) > 8;
  const noInverse = undo === null;

  const fText = formatAffine(f);
  const gText =
    safePreset === "inverse" ? (undo ? formatAffine(undo) : "no inverse") : formatAffine(partner);
  const fgText = formatAffine(fg);
  const gfText = formatAffine(gf);
  const twiceText = formatAffine(twice);
  const trapText = formatAffine(trap);
  const xText = formatLabNum(x);
  const inverseText =
    inverse === null ? "no inverse" : `f⁻¹(${formatLabNum(fx)}) = ${formatLabNum(inverse)}`;

  let summaryText: string;
  if (safePreset === "inverse") {
    summaryText = `f(x) = ${fText}. f(${xText}) = ${formatLabNum(fx)}.`;
  } else if (safePreset === "twice") {
    summaryText = `f(x) = ${fText}. f(${xText}) = ${formatLabNum(fx)}, then f(${formatLabNum(fx)}) = ${formatLabNum(ffx)}.`;
  } else {
    summaryText = `f(x) = ${fText}, g(x) = ${gText}. g(${xText}) = ${formatLabNum(gx)}, then f(${formatLabNum(gx)}) = ${formatLabNum(fgx)}.`;
  }

  const marks: CompositionMark[] = [];
  if (safePreset === "inverse") {
    pushCompositionMark(marks, x, fx, "accent");
    if (inverse !== null) pushCompositionMark(marks, fx, x, "ok");
    pushCompositionMark(marks, x, x, "warn");
  } else if (safePreset === "twice") {
    pushCompositionMark(marks, x, fx, "ok");
    pushCompositionMark(marks, x, ffx, "accent");
    pushCompositionMark(marks, x, trapY, "warn");
  } else if (safePreset === "shifts") {
    pushCompositionMark(marks, x, fx, "warn");
    pushCompositionMark(marks, x, gx, "ok");
    pushCompositionMark(marks, x, fgx, "accent");
  } else {
    pushCompositionMark(marks, x, gx, "warn");
    pushCompositionMark(marks, x, fgx, "accent");
    pushCompositionMark(marks, x, gfx, "ok");
  }

  const primaryRule = safePreset === "inverse" ? f : safePreset === "twice" ? twice : fg;
  const secondaryRule: Affine | null =
    safePreset === "inverse" ? undo : safePreset === "twice" ? f : safePreset === "shifts" ? partner : gf;

  return {
    preset: safePreset,
    x,
    m,
    inner,
    outer,
    y,
    inverse,
    identityHolds,
    orderDiffers,
    clipped,
    fText,
    gText,
    fgText,
    gfText,
    twiceText,
    trapText,
    inverseText,
    summaryText,
    statusText: compositionStatus(
      safePreset,
      orderDiffers,
      clipped,
      noInverse,
      fgText,
      twiceText,
      trapText,
    ),
    primaryCurve: sampleAffine(primaryRule),
    secondaryCurve: secondaryRule ? sampleAffine(secondaryRule) : [],
    marks,
  };
}

// ============================================================================
// 15. RADICALS & RATIONALS
// ============================================================================

/** Square-free leftovers that can stay inside a simplified square root. */
export const RADICAL_LEFTOVERS = [1, 2, 3, 5, 6, 7, 10] as const;

/** Line window for the canceled rational. y = x + p stays inside it for p in [2, 8]. */
export const RATIONAL_WINDOW = { xMin: -8, xMax: 8, yMin: -10, yMax: 16 } as const;

export type RationalCancelPreset = "difference" | "square";

export interface RadicalAnalysis {
  k: number;
  leftover: number;
  /** k² · leftover. The factor pulled out is k, never k². */
  inside: number;
  simplifiedText: string;
  isWhole: boolean;
  statusText: string;
}

export interface RationalCurvePoint {
  x: number;
  y: number;
}

export interface RationalCancelAnalysis {
  preset: RationalCancelPreset;
  p: number;
  probeX: number;
  holeX: number;
  simplifiedText: string;
  rawExprText: string;
  isUndefined: boolean;
  /** Null on the hole. Otherwise probeX + p. */
  y: number | null;
  statusText: string;
  /** Samples of y = x + p from x = -8 to x = 8. All finite and inside the window. */
  curve: RationalCurvePoint[];
  /** Open circle on the simplified line at x = holeX. */
  hole: RationalCurvePoint;
}

function clampRounded(raw: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(raw)) return fallback;
  const rounded = Math.round(raw);
  if (!Number.isFinite(rounded)) return fallback;
  if (rounded < min) return min;
  if (rounded > max) return max;
  return rounded;
}

function normalizeLeftover(raw: number): number {
  if (!Number.isFinite(raw)) return 2;
  const rounded = Math.round(raw);
  if ((RADICAL_LEFTOVERS as readonly number[]).includes(rounded)) return rounded;
  // 4 and every other integer fall back to the default square-free leftover.
  return 2;
}

function rationalCurve(p: number): RationalCurvePoint[] {
  const { xMin, xMax, yMin, yMax } = RATIONAL_WINDOW;
  const samples = 17;
  const points: RationalCurvePoint[] = [];
  for (let i = 0; i < samples; i += 1) {
    const x = xMin + ((xMax - xMin) * i) / (samples - 1);
    const y = x + p;
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (x < xMin || x > xMax || y < yMin || y > yMax) continue;
    points.push({ x, y });
  }
  return points;
}

/**
 * Simplify √(k² · n). k rounds into [2, 7] and defaults to 5.
 * n stays in {1, 2, 3, 5, 6, 7, 10}; anything else, including 4, becomes 2.
 * The pulled-out factor is k, never k².
 */
export function analyzeRadical(rawK: number, rawLeftover: number): RadicalAnalysis {
  const k = clampRounded(rawK, 2, 7, 5);
  const leftover = normalizeLeftover(rawLeftover);
  const inside = k * k * leftover;
  const isWhole = leftover === 1;
  const simplifiedText = isWhole
    ? formatLabNum(k)
    : `${formatLabNum(k)}√${formatLabNum(leftover)}`;
  const statusText = isWhole
    ? `Whole number · √${formatLabNum(inside)} = ${simplifiedText}`
    : `Simplest radical · √${formatLabNum(inside)} = ${simplifiedText}`;

  return { k, leftover, inside, simplifiedText, isWhole, statusText };
}

/**
 * Cancel a shared factor in (x² − p²)/(x − p) or (x + p)²/(x + p).
 * The graph is the line y = x + p, with a hole where the original expression
 * is undefined. Non-finite p becomes 3. Non-finite probe x becomes 3.
 * An unknown preset becomes "difference".
 */
export function analyzeRationalCancel(
  rawP: number,
  preset: RationalCancelPreset,
  rawProbeX: number,
): RationalCancelAnalysis {
  const safePreset: RationalCancelPreset = preset === "square" ? "square" : "difference";
  const p = clampRounded(rawP, 2, 8, 3);
  const probeX = clampRounded(rawProbeX, -8, 8, 3);
  const holeX = safePreset === "square" ? -p : p;
  const simplifiedText = `x + ${formatLabNum(p)}`;
  const rawExprText =
    safePreset === "square"
      ? `(x + ${p})²/(x + ${p})`
      : `(x² − ${p * p})/(x − ${p})`;
  const isUndefined = probeX === holeX;
  const lineY = probeX + p;
  const definedY = Number.isFinite(lineY) ? lineY : 0;
  const y = isUndefined ? null : definedY;
  const holeY = holeX + p;
  const statusText = isUndefined
    ? `Undefined at x = ${formatLabNum(holeX)}`
    : `Defined · y = ${formatLabNum(definedY)}`;

  return {
    preset: safePreset,
    p,
    probeX,
    holeX,
    simplifiedText,
    rawExprText,
    isUndefined,
    y,
    statusText,
    curve: rationalCurve(p),
    hole: {
      x: holeX,
      y: Number.isFinite(holeY) ? holeY : 0,
    },
  };
}
