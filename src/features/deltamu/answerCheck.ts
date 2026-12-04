/**
 * Smart math answer checker for DeltaMu.
 * Handles:
 *  - commas & whitespace ("4,706" == "4706")
 *  - trailing units/symbols ("$40", "25%", "18 mph" -> numeric check)
 *  - fractions & decimals ("3/4" == "0.75" == "6/8")
 *  - "x = 5" == "5"
 *  - simple algebraic linear expressions ("2x + 3" == "3 + 2x", "6x - 7" == "-7 + 6x")
 *  - inequalities ("x > 4" == "x>4", "x >= -4" == "x ≥ -4")
 */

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
    .replace(/,/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseFractionOrNumber(s: string): number | null {
  const cleaned = s.replace(/\s+/g, "");
  if (/^[+-]?\d+(\.\d+)?$/.test(cleaned)) {
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  const frac = cleaned.match(/^([+-]?\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)$/);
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
  const s = raw.replace(/\s+/g, "").toLowerCase();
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

function normalizeInequality(raw: string): string | null {
  const s = raw.replace(/\s+/g, "").toLowerCase();
  const m = s.match(/^([a-z])(>=|<=|>|<)([+-]?\d+(?:\.\d+)?(?:\/\d+)?)$/);
  if (!m) return null;
  const val = parseFractionOrNumber(m[3]);
  if (val === null) return null;
  return `${m[1]}${m[2]}${Number(val.toFixed(6))}`;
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
    return Math.abs(uNum - tNum) <= 1e-3;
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
): boolean {
  if (!userInput.trim()) return false;
  if (matchesSingle(userInput, canonical)) return true;
  return acceptable.some((alt) => matchesSingle(userInput, alt));
}
