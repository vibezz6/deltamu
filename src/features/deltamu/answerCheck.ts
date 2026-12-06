import type { GeneratedProblem } from "./types";

/**
 * Smart math answer checker for DeltaMu.
 * Handles:
 *  - commas & whitespace ("4,706" == "4706")
 *  - trailing units/symbols ("$40", "25%", "18 mph", "240 miles", "55 degrees" -> numeric check)
 *  - fractions, mixed numbers, leading-dot decimals ("3/4" == "0.75" == ".75" == "6/8", "1 1/2" == "3/2")
 *  - "x = 5" == "5"
 *  - simple algebraic linear expressions ("2x + 3" == "3 + 2x", "6*x - 7" == "6x + -7")
 *  - monic factored quadratics ("(x+3)(x+2)" == "(x + 2)(x + 3)")
 *  - ordered pairs ("(2, 3)" == "2, 3"; "(3, 2)" is different)
 *  - inequalities ("x > 4" == "4 < x", "x >= -4" == "x ≥ -4" == "-4 <= x")
 *  - optional format constraints ("simplified-fraction" rejects unsimplified 6/12 or decimals;
 *    "decimal" rejects fraction inputs like 1/4)
 */

const UNIT_SUFFIX_RE =
  /\s*(?:dollars?|mph|miles?|cm\^?2|cm2|cm|degrees?|deg|\/hr)$/i;

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function stripOuter(raw: string): string {
  return raw
    .trim()
    .replaceAll("−", "-")
    .replaceAll("–", "-")
    .replaceAll("≥", ">=")
    .replaceAll("≤", "<=")
    .replaceAll("×", "*")
    .replace(/^\$+/, "")
    .replace(/[%°]+$/g, "")
    .replace(UNIT_SUFFIX_RE, "")
    .replace(/,/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseFractionOrNumber(s: string): number | null {
  const trimmed = s.trim();
  const mixed = trimmed.match(/^([+-]?\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const whole = Number(mixed[1]);
    const num = Number(mixed[2]);
    const den = Number(mixed[3]);
    if (Number.isFinite(whole) && Number.isFinite(num) && Number.isFinite(den) && den > 0) {
      const sign = mixed[1].startsWith("-") ? -1 : 1;
      return whole + sign * (num / den);
    }
  }

  const cleaned = trimmed.replace(/\s+/g, "");
  if (/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(cleaned)) {
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  const frac = cleaned.match(
    /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\/([+-]?(?:\d+(?:\.\d+)?|\.\d+))$/,
  );
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) {
      return num / den;
    }
  }
  return null;
}

/**
 * Parse simple 1-variable linear expression of the form `ax + b` into [a, b].
 * Returns null if not a simple linear expression in x.
 */
function parseLinearExpr(raw: string): [number, number] | null {
  const s = raw
    .replace(/\s+/g, "")
    .toLowerCase()
    .replace(/\*x/g, "x")
    .replace(/\+\-/g, "-")
    .replace(/\-\+/g, "-");
  if (!/^[0-9x+\-.]+$/.test(s)) return null;
  if (!s.includes("x")) return null;

  // Tokenize into signed terms
  const terms = s.match(/[+-]?[^+-]+/g);
  if (!terms || terms.join("") !== s) return null;

  let a = 0;
  let b = 0;
  for (const t of terms) {
    if (t.endsWith("x")) {
      const coeff = t.slice(0, -1);
      if (coeff === "" || coeff === "+") a += 1;
      else if (coeff === "-") a -= 1;
      else {
        const n = Number(coeff);
        if (!Number.isFinite(n)) return null;
        a += n;
      }
    } else if (!t.includes("x")) {
      const n = Number(t);
      if (!Number.isFinite(n)) return null;
      b += n;
    } else {
      return null;
    }
  }
  return [a, b];
}

const FLIP_INEQ: Record<string, string> = {
  ">": "<",
  "<": ">",
  ">=": "<=",
  "<=": ">=",
};

function normalizeInequality(raw: string): string | null {
  const s = raw.replace(/\s+/g, "").toLowerCase();
  const varFirst = s.match(
    /^([a-z])(>=|<=|>|<)([+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\/[+-]?(?:\d+(?:\.\d+)?|\.\d+))?)$/,
  );
  if (varFirst) {
    const val = parseFractionOrNumber(varFirst[3]);
    if (val === null) return null;
    return `${varFirst[1]}${varFirst[2]}${Number(val.toFixed(6))}`;
  }

  const valFirst = s.match(
    /^([+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\/[+-]?(?:\d+(?:\.\d+)?|\.\d+))?)(>=|<=|>|<)([a-z])$/,
  );
  if (valFirst) {
    const val = parseFractionOrNumber(valFirst[1]);
    if (val === null) return null;
    const flipped = FLIP_INEQ[valFirst[2]];
    return `${valFirst[3]}${flipped}${Number(val.toFixed(6))}`;
  }

  return null;
}

function satisfiesFormatConstraint(
  userRaw: string,
  canonical: string,
  constraint?: GeneratedProblem["formatConstraint"],
): boolean {
  if (!constraint) return true;
  const cleaned = stripOuter(userRaw).replace(/\s+/g, "");

  if (constraint === "decimal") {
    return !cleaned.includes("/");
  }

  if (constraint === "simplified-fraction") {
    const canonicalTrimmed = stripOuter(canonical).replace(/\s+/g, "");
    if (!canonicalTrimmed.includes("/")) {
      return /^[+-]?\d+$/.test(cleaned);
    }
    const frac = cleaned.match(/^([+-]?\d+)\/([+-]?\d+)$/);
    if (!frac) return false;
    const n = Number(frac[1]);
    const d = Number(frac[2]);
    if (!Number.isInteger(n) || !Number.isInteger(d) || d <= 1) return false;
    return gcd(n, d) === 1;
  }

  return true;
}

/** Monic binomial product (x±a)(x±b), order-insensitive. */
function parseFactoredQuadratic(raw: string): [number, number] | null {
  const s = stripOuter(raw)
    .replace(/\s+/g, "")
    .toLowerCase()
    .replace(/\\cdot|·/g, "*");
  const match = s.match(/^\(x([+-]\d+)?\)\*?\(x([+-]\d+)?\)$/);
  if (!match) return null;
  const p = match[1] ? Number(match[1]) : 0;
  const q = match[2] ? Number(match[2]) : 0;
  if (!Number.isFinite(p) || !Number.isFinite(q)) return null;
  return p <= q ? [p, q] : [q, p];
}

/**
 * (x, y) or x,y. Parentheses are optional, but a thousands group like "4,706"
 * is left for the numeric path. Order matters.
 */
function parseOrderedPair(raw: string): [number, number] | null {
  const s = raw
    .trim()
    .replaceAll("−", "-")
    .replaceAll("–", "-")
    .replace(/\s+/g, "");
  if (!s.includes(",")) return null;
  if (!s.startsWith("(") && /^-?\d{1,3},\d{3}$/.test(s)) return null;
  const match = s.match(
    /^\(?(-?\d+(?:\/\d+|\.\d+)?),(-?\d+(?:\/\d+|\.\d+)?)\)?$/,
  );
  if (!match || Boolean(s.startsWith("(")) !== Boolean(s.endsWith(")"))) return null;
  const x = parseFractionOrNumber(match[1]!);
  const y = parseFractionOrNumber(match[2]!);
  if (x === null || y === null) return null;
  return [x, y];
}

function matchesSingle(user: string, target: string): boolean {
  const u = stripOuter(user);
  const t = stripOuter(target);
  if (!u || !t) return false;

  if (u.toLowerCase() === t.toLowerCase()) return true;

  // Strip leading "x =" if canonical target is a bare number (or vice-versa)
  const uNoEq = u.replace(/^[a-zA-Z]\s*=\s*/, "");
  const tNoEq = t.replace(/^[a-zA-Z]\s*=\s*/, "");
  if (uNoEq.toLowerCase() === tNoEq.toLowerCase()) return true;

  // Inequality check
  const uIneq = normalizeInequality(u);
  const tIneq = normalizeInequality(t);
  if (uIneq && tIneq && uIneq === tIneq) return true;

  // Numeric / fraction equivalence
  const uNum = parseFractionOrNumber(uNoEq);
  const tNum = parseFractionOrNumber(tNoEq);
  if (uNum !== null && tNum !== null) {
    return Math.abs(uNum - tNum) <= 1e-4;
  }

  const uFactors = parseFactoredQuadratic(u);
  const tFactors = parseFactoredQuadratic(t);
  if (uFactors && tFactors) {
    return uFactors[0] === tFactors[0] && uFactors[1] === tFactors[1];
  }

  const uPair = parseOrderedPair(user);
  const tPair = parseOrderedPair(target);
  if (uPair && tPair) {
    return Math.abs(uPair[0] - tPair[0]) <= 1e-4 && Math.abs(uPair[1] - tPair[1]) <= 1e-4;
  }

  // Simple linear expression equivalence (e.g., "3x + 10" == "10 + 3x")
  const uLin = parseLinearExpr(u);
  const tLin = parseLinearExpr(t);
  if (uLin && tLin) {
    return (
      Math.abs(uLin[0] - tLin[0]) <= 1e-6 &&
      Math.abs(uLin[1] - tLin[1]) <= 1e-6
    );
  }

  // Fallback compact string match (e.g. "10 + 3x" without spaces)
  if (u.replace(/\s+/g, "").toLowerCase() === t.replace(/\s+/g, "").toLowerCase()) {
    return true;
  }

  return false;
}

export function checkMathAnswer(
  userInput: string,
  canonical: string,
  acceptable: string[] = [],
  formatConstraint?: GeneratedProblem["formatConstraint"],
): boolean {
  if (!userInput.trim()) return false;
  if (!satisfiesFormatConstraint(userInput, canonical, formatConstraint)) {
    return false;
  }
  if (matchesSingle(userInput, canonical)) return true;
  return acceptable.some((alt) => matchesSingle(userInput, alt));
}
