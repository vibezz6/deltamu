import type { GeneratedProblem } from "./types";

/**
 * Smart math answer checker for DeltaMu.
 * Handles:
 *  - commas & whitespace ("4,706" == "4706")
 *  - trailing units/symbols ("$40", "25%", "18 mph", "240 miles", "55 degrees" -> numeric check)
 *  - fractions, mixed numbers, leading-dot decimals ("3/4" == "0.75" == ".75" == "6/8", "1 1/2" == "3/2")
 *  - "x = 5" == "5", and equivalent equations ("y = 2x + 3" == "2x + 3 = y")
 *  - algebraic equivalence ("2(x + 3)" == "2x + 6", "(x+2)(x+3)" == "x^2 + 5x + 6",
 *    "3√2" == "sqrt(18)", "9π" == "9pi")
 *  - trig, logs, and Euler's number in radians ("sin(pi/2)" == "1", "ln(e)" == "1",
 *    "log(100)" == "2", "e^x" == "exp(x)"); tan near odd multiples of pi/2 is skipped
 *  - complex arithmetic once i appears ("i^2" == "-1", "(2+3i)(1+4i)" == "-10+11i",
 *    "|3+4i|" == "5"); non-integer complex powers do not match
 *  - ordered pairs and vectors ("(2, 3)" == "<2, 3>" == "⟨2, 3⟩"; "(3, 2)" is different)
 *  - infinity matches only infinity; plus-minus is not graded numerically
 *  - inequalities ("x > 4" == "4 < x", "x >= -4" == "x ≥ -4" == "-4 <= x")
 *  - optional format constraints ("simplified-fraction" accepts a reduced mixed
 *    number such as 5 1/3 or -1 1/2 when the canonical answer contains /, and
 *    rejects unsimplified 6/12, 1 2/4, 1 3/2, or 0 1/2; an integer canonical
 *    still requires a plain integer. "decimal" rejects mixed numbers and
 *    fraction inputs like 1/4 and 1÷4; ÷ counts as /. "place-sum" accepts only
 *    a reordering of the canonical place addends, each a single non-zero digit
 *    followed by zeros, so a collapsed integer or a partial collapse fails.
 *    "canceled-quotient" rejects any input that still contains /, ÷, ⁄, \frac,
 *    or \dfrac, including 4/1, before multi-variable equivalence runs.
 *    "factored-product" accepts two letter-containing factors (x+2)(x+3),
 *    or a numeric GCF of 2 or more such as 3(2x+3), and rejects the expanded
 *    polynomial, a single wrap, a factor of 1, and a power still inside a factor.
 *    "expanded-polynomial" accepts an expanded sum, including compact form,
 *    reordered terms, and one outer wrap, and rejects an unexpanded product.
 *    "standard-complex" accepts a real number, a pure imaginary, or one
 *    a+bi / bi+a term, and rejects an undistributed factor, an uncombined
 *    sum, a product, and any power such as i^2.
 *    "simplified-radical" accepts √n or k√n with k ≥ 2 and a square-free
 *    radicand, including 3*sqrt(2), √2*3, and one outer wrap. It rejects
 *    a square still inside, a product of radicals, and an explicit factor
 *    of 0 or 1. Unconstrained checks still treat sqrt(18) as 3√2.
 *    "exact-trig" accepts a whole number, a reduced fraction, or one
 *    square-free radical over an integer in lowest terms, including
 *    sqrt(2)/2, √(2)/2, and \frac{\sqrt{3}}{2}. It rejects a decimal,
 *    an unreduced fraction, an explicit factor of 1, a second wrap, and
 *    a square still inside the radical. Unconstrained checks still treat
 *    0.5 as 1/2 and sqrt(8)/4 as sqrt(2)/2.
 *    "exact-radian" accepts pi, a whole multiple such as 2pi, or a reduced
 *    kpi/n, including π and \frac{2\pi}{3}. It rejects a decimal, an
 *    unreduced multiple, an explicit factor of 1, a denominator of 1, and
 *    a second wrap. Unconstrained checks still treat 2pi/2 as pi.
 *    "evaluated-exponent" accepts one integer, n = that integer, or x
 *    raised to that integer. It rejects an uncombined sum or product,
 *    a decimal, a leading zero, and a second wrap. Unconstrained checks
 *    still treat 3+5 as 8.
 *    "evaluated-integer" accepts one integer, or one letter equal to that
 *    integer, including one outer wrap and a trailing degree or unit inside
 *    that wrap. It rejects an unevaluated sum, product, power, or logarithm,
 *    a decimal, a leading zero, a multi-letter name, and a second wrap.
 *    Unconstrained checks still treat 7*2^2 as 28, ln(e^2) as 2, and
 *    log(4)/log(2) as 2.
 *    "evaluated-decimal" accepts one decimal or whole number, including
 *    a leading dot, a leading plus, and one outer wrap. It rejects an
 *    unevaluated sum, product, or fraction, a variable equation, an
 *    integer-part leading zero, a trailing dot, scientific notation,
 *    and a second wrap. Unconstrained checks still treat 0.4+0.35 as
 *    0.75)
 *
 * Algebra is parsed by recursive descent and compared numerically at fixed sample
 * points. User input is never passed to eval or the Function constructor.
 * Step checking reuses this parser: expression identity, and equation residuals
 * `(lhs)-(rhs)` up to one nonzero constant scale.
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
    .replaceAll("÷", "/")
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

/** Place addends such as 5000, 80, and 2. Order does not matter. */
function placeSumTerms(raw: string): number[] | null {
  const text = raw.trim();
  if (!text.includes("+")) return null;
  const parts = text.split("+");
  if (parts.length < 2) return null;
  const terms: number[] = [];
  for (const part of parts) {
    const cleaned = part.replace(/[\s,]/g, "");
    if (!/^[1-9]0*$/.test(cleaned)) return null;
    terms.push(Number(cleaned));
  }
  terms.sort((left, right) => left - right);
  return terms;
}

function samePlaceSum(userRaw: string, canonical: string): boolean {
  const userTerms = placeSumTerms(userRaw);
  const canonTerms = placeSumTerms(canonical);
  if (!userTerms || !canonTerms || userTerms.length !== canonTerms.length) return false;
  return userTerms.every((term, index) => term === canonTerms[index]);
}

/** A fraction bar is still present, so the quotient has not been canceled. */
function hasUncanceledQuotient(raw: string): boolean {
  return /[/÷⁄]|\\dfrac|\\frac/.test(raw);
}

/**
 * A product of factors, not the expanded polynomial.
 * Two parenthesized factors that each contain a letter, or a numeric GCF of 2 or more.
 * Powers, nested parentheses, and a multiplier of 0 or 1 stay unfactored.
 */
function isFactoredProduct(userRaw: string): boolean {
  let s = stripOuter(userRaw);
  s = s.replace(/\\left|\\right|\\cdot|\\times/g, "");
  s = s.replace(/[\s*·×]+/g, "");

  const two = s.match(/^\(([^()^]+)\)\(([^()^]+)\)$/);
  if (two) {
    return /[a-zA-Z]/.test(two[1] ?? "") && /[a-zA-Z]/.test(two[2] ?? "");
  }

  const prefix = s.match(/^([1-9]\d*)\(([^()^]+)\)$/);
  if (prefix) {
    const k = Number(prefix[1]);
    return k >= 2 && /[a-zA-Z]/.test(prefix[2] ?? "");
  }
  const suffix = s.match(/^\(([^()^]+)\)([1-9]\d*)$/);
  if (suffix) {
    const k = Number(suffix[2]);
    return k >= 2 && /[a-zA-Z]/.test(suffix[1] ?? "");
  }
  return false;
}

/** Peel one `(...)` only when that pair wraps the entire string. */
function peelOneBalancedOuter(value: string): string {
  if (!value.startsWith("(") || !value.endsWith(")")) return value;
  let depth = 0;
  for (let i = 0; i < value.length; i += 1) {
    const ch = value[i]!;
    if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth < 0 || (depth === 0 && i !== value.length - 1)) return value;
    }
  }
  return depth === 0 ? value.slice(1, -1) : value;
}

/**
 * An expanded polynomial, not a product of factors.
 * One balanced outer pair may wrap the whole sum. Any factor still inside is unexpanded.
 */
function isExpandedPolynomial(userRaw: string): boolean {
  let s = stripOuter(userRaw);
  s = s.replace(/\\left|\\right|\\cdot|\\times/g, "");
  s = s.replace(/[\s*·×]+/g, "");
  s = peelOneBalancedOuter(s);
  return s.length > 0 && !/[()]/.test(s);
}

/**
 * Standard form a+bi: one real number, one pure imaginary, or a single sum of the two.
 * An outer factor, a second sum, a product, or a power such as i^2 is still unfinished.
 */
function isStandardComplex(userRaw: string): boolean {
  let s = stripOuter(userRaw);
  s = s.replace(/\\left|\\right/g, "");
  s = s.replace(/\\cdot|·/g, "*");
  s = s.replace(/\s+/g, "");
  s = peelOneBalancedOuter(s);
  if (/[\^/\\√()×]/.test(s)) return false;
  s = s.replace(/(\d+(?:\.\d+)?)\*i(?![a-zA-Z0-9])/g, "$1i");
  if (s.includes("*")) return false;
  return (
    /^[+-]?\d+(?:\.\d+)?$/.test(s) ||
    /^[+-]?(?:\d+(?:\.\d+)?)?i$/.test(s) ||
    /^[+-]?\d+(?:\.\d+)?[+-](?:\d+(?:\.\d+)?)?i$/.test(s) ||
    /^[+-]?(?:\d+(?:\.\d+)?)?i[+-]\d+(?:\.\d+)?$/.test(s)
  );
}

/** No square factor other than 1. 1, 0, and non-integers are not square-free radicands. */
function isSquareFreeInteger(n: number): boolean {
  if (!Number.isInteger(n) || n < 2 || n > 999_999) return false;
  let value = n;
  for (let factor = 2; factor * factor <= value; factor += 1) {
    if (value % (factor * factor) === 0) return false;
    while (value % factor === 0) value = Math.floor(value / factor);
  }
  return true;
}

/**
 * One simplified radical: √n, or k√n with k ≥ 2.
 * The radicand is a square-free integer. An explicit 0 or 1, a second wrap,
 * and any square still inside the root stay unfinished.
 */
function isSimplifiedRadical(userRaw: string): boolean {
  let s = stripOuter(userRaw).toLowerCase();
  s = s.replace(/\\left|\\right/g, "");
  s = s.replace(/\\cdot|\\times/g, "*");
  s = s.replace(/[·⋅]/g, "*");
  s = s.replace(/\s+/g, "");
  if (s.startsWith("+")) s = s.slice(1);
  s = peelOneBalancedOuter(s);
  s = s.replace(/\\sqrt\{([1-9]\d{0,5})\}/g, "√$1");
  s = s.replace(/sqrt\(([1-9]\d{0,5})\)/g, "√$1");
  s = s.replace(/√\(([1-9]\d{0,5})\)/g, "√$1");
  if (/[(){}\\^/+-]/.test(s)) return false;
  const bare = s.match(/^√([1-9]\d{0,5})$/);
  if (bare) return isSquareFreeInteger(Number(bare[1]));
  const left = s.match(/^([1-9]\d{0,5})\*?√([1-9]\d{0,5})$/);
  if (left) {
    const coeff = Number(left[1]);
    return coeff >= 2 && isSquareFreeInteger(Number(left[2]));
  }
  const right = s.match(/^√([1-9]\d{0,5})\*([1-9]\d{0,5})$/);
  if (right) {
    const coeff = Number(right[2]);
    return coeff >= 2 && isSquareFreeInteger(Number(right[1]));
  }
  return false;
}

function isUnsignedInteger(token: string): boolean {
  return /^(?:0|[1-9]\d*)$/.test(token);
}

/**
 * An exact trig value: a whole number, a reduced fraction, or one square-free
 * radical over an integer in lowest terms.
 * A decimal, an unreduced fraction, an explicit factor of 1, a second wrap,
 * and any square still inside the radical stay unfinished.
 */
function isExactTrig(userRaw: string): boolean {
  let s = stripOuter(userRaw).toLowerCase();
  s = s.replace(/\\left|\\right/g, "");
  s = s.replace(/\\cdot|\\times/g, "*");
  s = s.replace(/[·⋅]/g, "*");
  s = s.replace(/\s+/g, "");
  if (s.startsWith("+")) s = s.slice(1);
  const peeledWhole = peelOneBalancedOuter(s);
  const wrapped = peeledWhole !== s;
  if (wrapped) s = peeledWhole;
  s = s.replace(/\\sqrt\{([1-9]\d{0,5})\}/g, "√$1");
  s = s.replace(/sqrt\(([1-9]\d{0,5})\)/g, "√$1");
  s = s.replace(/√\(([1-9]\d{0,5})\)/g, "√$1");
  const latexFrac = s.match(/^\\d?frac\{([^{}]+)\}\{([^{}]+)\}$/);
  if (latexFrac) s = `${latexFrac[1]}/${latexFrac[2]}`;
  if (/[\\^]/.test(s) || s.length === 0) return false;
  if (/^[+-]?(?:0|[1-9]\d*)$/.test(s)) return true;

  const slash = s.indexOf("/");
  if (slash <= 0 || s.indexOf("/", slash + 1) !== -1) return false;
  const denToken = s.slice(slash + 1);
  if (!/^[1-9]\d*$/.test(denToken)) return false;
  const den = Number(denToken);
  if (den <= 1) return false;

  let num = s.slice(0, slash);
  if (num.startsWith("+") || num.startsWith("-")) num = num.slice(1);
  if (!wrapped && num.startsWith("(") && num.endsWith(")")) {
    const peeled = peelOneBalancedOuter(num);
    if (peeled === num) return false;
    num = peeled;
  }
  if (num.startsWith("+") || num.startsWith("-")) num = num.slice(1);
  if (num.length === 0 || /[()]/.test(num)) return false;

  if (isUnsignedInteger(num)) return gcd(Number(num), den) === 1;

  const radical = num.match(/^(?:([1-9]\d{0,5})\*?)?√([1-9]\d{0,5})$/);
  if (!radical) return false;
  const coeff = radical[1] ? Number(radical[1]) : 1;
  if (radical[1] && coeff < 2) return false;
  if (!isSquareFreeInteger(Number(radical[2]))) return false;
  return gcd(coeff, den) === 1;
}

/** Coefficient of a simplified pi term. An explicit 1 is unfinished. */
function piCoefficient(numerator: string, allowParen: boolean): number | null {
  let num = numerator;
  if (num.startsWith("+")) num = num.slice(1);
  if (num.startsWith("-")) return null;
  if (allowParen && num.startsWith("(") && num.endsWith(")")) {
    const peeled = peelOneBalancedOuter(num);
    if (peeled === num) return null;
    num = peeled;
  }
  if (num.length === 0 || /[()]/.test(num)) return null;
  if (num === "pi") return 1;
  const left = num.match(/^([1-9]\d*)\*?pi$/);
  if (left) {
    const coeff = Number(left[1]);
    return coeff >= 2 ? coeff : null;
  }
  const right = num.match(/^pi\*([1-9]\d*)$/);
  if (right) {
    const coeff = Number(right[1]);
    return coeff >= 2 ? coeff : null;
  }
  return null;
}

/**
 * An exact radian: pi, a whole multiple 2pi, or one reduced kpi/n.
 * A decimal, an unreduced multiple, an explicit factor of 1, a denominator
 * of 1, and a second wrap stay unfinished.
 */
function isExactRadian(userRaw: string): boolean {
  let s = stripOuter(userRaw).toLowerCase();
  s = s.replace(/\\left|\\right/g, "");
  s = s.replace(/\\cdot|\\times/g, "*");
  s = s.replace(/[·⋅]/g, "*");
  s = s.replace(/\s+/g, "");
  s = s.replace(/\\pi/g, "pi");
  s = s.replace(/π/g, "pi");
  if (s.startsWith("+")) s = s.slice(1);
  const peeledWhole = peelOneBalancedOuter(s);
  const wrapped = peeledWhole !== s;
  if (wrapped) s = peeledWhole;
  const latexFrac = s.match(/^\\d?frac\{([^{}]+)\}\{([^{}]+)\}$/);
  if (latexFrac) s = `${latexFrac[1]}/${latexFrac[2]}`;
  if (/[\\^√]/.test(s) || s.length === 0) return false;

  if (!s.includes("/")) return piCoefficient(s, false) !== null;
  const slash = s.indexOf("/");
  if (slash <= 0 || s.indexOf("/", slash + 1) !== -1) return false;
  const denToken = s.slice(slash + 1);
  if (!/^[1-9]\d*$/.test(denToken)) return false;
  const den = Number(denToken);
  if (den <= 1) return false;
  const coeff = piCoefficient(s.slice(0, slash), !wrapped);
  if (coeff === null) return false;
  return gcd(coeff, den) === 1;
}

function isPlainInteger(token: string): boolean {
  return /^[+-]?(?:0|[1-9]\d*)$/.test(token);
}

/**
 * One evaluated exponent: a plain integer, n = that integer, or x to that power.
 * An uncombined sum or product, a decimal, a leading zero, and a second wrap
 * stay unfinished.
 */
function isEvaluatedExponent(userRaw: string): boolean {
  let s = stripOuter(userRaw).toLowerCase();
  s = s.replace(/\\left|\\right/g, "");
  s = s.replace(/\s+/g, "");
  if (s.startsWith("+")) s = s.slice(1);
  const peeled = peelOneBalancedOuter(s);
  if (peeled !== s) s = peeled;
  if (s.length === 0 || (s.startsWith("(") && s.endsWith(")"))) return false;
  if (isPlainInteger(s)) return true;
  const named = s.match(/^n=([+-]?(?:0|[1-9]\d*))$/);
  if (named) return true;
  const power = s.match(/^x\^(\{)?([+-]?(?:0|[1-9]\d*))(\})?$/);
  if (!power) return false;
  return Boolean(power[1]) === Boolean(power[3]);
}

/**
 * One evaluated integer: a plain integer, or one letter equal to that integer.
 * A trailing degree or unit may sit inside one outer wrap. An unevaluated sum,
 * product, power, or logarithm, a decimal, a leading zero, a multi-letter name,
 * and a second wrap stay unfinished.
 */
function normalizeEvaluatedInteger(userRaw: string): string {
  let s = stripOuter(userRaw).toLowerCase();
  s = s.replace(/\\left|\\right/g, "");
  s = s.replace(/\s+/g, "");
  if (s.startsWith("+")) s = s.slice(1);
  const peeled = peelOneBalancedOuter(s);
  if (peeled !== s) {
    s = peeled.replace(/[%°]+$/g, "").replace(UNIT_SUFFIX_RE, "");
  }
  return s;
}

function isEvaluatedInteger(userRaw: string): boolean {
  const s = normalizeEvaluatedInteger(userRaw);
  if (s.length === 0 || (s.startsWith("(") && s.endsWith(")"))) return false;
  if (isPlainInteger(s)) return true;
  return /^[a-z]=([+-]?(?:0|[1-9]\d*))$/.test(s);
}

/**
 * One evaluated decimal: a plain decimal or whole number.
 * An unevaluated sum, product, or fraction, a variable equation, an
 * integer-part leading zero, a trailing dot, scientific notation, and a
 * second wrap stay unfinished.
 */
function normalizeEvaluatedDecimal(userRaw: string): string {
  let s = stripOuter(userRaw).toLowerCase();
  s = s.replace(/\\left|\\right/g, "");
  s = s.replace(/\s+/g, "");
  if (s.startsWith("+")) s = s.slice(1);
  const peeled = peelOneBalancedOuter(s);
  if (peeled !== s) s = peeled;
  return s;
}

function isEvaluatedDecimal(userRaw: string): boolean {
  const s = normalizeEvaluatedDecimal(userRaw);
  if (s.length === 0 || (s.startsWith("(") && s.endsWith(")"))) return false;
  return /^[+-]?(?:(?:0|[1-9]\d*)(?:\.\d+)?|\.\d+)$/.test(s);
}

function satisfiesFormatConstraint(
  userRaw: string,
  canonical: string,
  constraint?: GeneratedProblem["formatConstraint"],
): boolean {
  if (!constraint) return true;
  if (constraint === "place-sum") return samePlaceSum(userRaw, canonical);
  if (constraint === "canceled-quotient") return !hasUncanceledQuotient(userRaw);
  if (constraint === "factored-product") return isFactoredProduct(userRaw);
  if (constraint === "expanded-polynomial") return isExpandedPolynomial(userRaw);
  if (constraint === "standard-complex") return isStandardComplex(userRaw);
  if (constraint === "simplified-radical") return isSimplifiedRadical(userRaw);
  if (constraint === "exact-trig") return isExactTrig(userRaw);
  if (constraint === "exact-radian") return isExactRadian(userRaw);
  if (constraint === "evaluated-exponent") return isEvaluatedExponent(userRaw);
  if (constraint === "evaluated-integer") return isEvaluatedInteger(userRaw);
  if (constraint === "evaluated-decimal") return isEvaluatedDecimal(userRaw);
  // stripOuter already collapses whitespace to single spaces and turns ÷ into /.
  // Match mixed numbers before removing the remaining space, or "5 1/3" becomes "51/3".
  const trimmed = stripOuter(userRaw);
  const mixed = trimmed.match(/^([+-]?\d+)\s+(\d+)\/(\d+)$/);

  if (constraint === "decimal") {
    if (mixed) return false;
    return !trimmed.replace(/\s+/g, "").includes("/");
  }

  if (constraint === "simplified-fraction") {
    const canonicalTrimmed = stripOuter(canonical).replace(/\s+/g, "");
    if (!canonicalTrimmed.includes("/")) {
      return /^[+-]?\d+$/.test(trimmed.replace(/\s+/g, ""));
    }
    if (mixed) {
      const whole = Number(mixed[1]);
      const num = Number(mixed[2]);
      const den = Number(mixed[3]);
      return whole !== 0 && den > 1 && num > 0 && num < den && gcd(num, den) === 1;
    }
    const cleaned = trimmed.replace(/\s+/g, "");
    const frac = cleaned.match(/^([+-]?\d+)\/([+-]?\d+)$/);
    if (!frac) return false;
    const n = Number(frac[1]);
    const d = Number(frac[2]);
    if (!Number.isInteger(n) || !Number.isInteger(d) || d <= 1) return false;
    return gcd(Math.abs(n), d) === 1;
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
 * (x, y), <x, y>, ⟨x, y⟩, or x,y. Brackets are optional, but a thousands group
 * like "4,706" is left for the numeric path. Order matters.
 */
function parseOrderedPair(raw: string): [number, number] | null {
  const s = raw
    .trim()
    .replaceAll("−", "-")
    .replaceAll("–", "-")
    .replace(/\s+/g, "");
  if (!s.includes(",")) return null;

  let body = s;
  if (s.startsWith("(") || s.startsWith("<") || s.startsWith("⟨")) {
    if (s.startsWith("<=")) return null;
    const close = s.startsWith("(") ? ")" : s.startsWith("⟨") ? "⟩" : ">";
    if (!s.endsWith(close) || s.length < 3) return null;
    body = s.slice(1, -1);
  } else if (s.endsWith(")") || s.endsWith(">") || s.endsWith("⟩")) {
    return null;
  } else if (/^-?\d{1,3},\d{3}$/.test(s)) {
    return null;
  }

  const match = body.match(/^(-?\d+(?:\/\d+|\.\d+)?),(-?\d+(?:\/\d+|\.\d+)?)$/);
  if (!match) return null;
  const x = parseFractionOrNumber(match[1]!);
  const y = parseFractionOrNumber(match[2]!);
  if (x === null || y === null) return null;
  return [x, y];
}

/**
 * Symbolic equivalence.
 * Unary minus sits outside powers, so -x^2 is -(x^2) and (-x)^2 is x^2.
 * ^ is right-associative, so 2^3^2 is 512. Known words are tokenized
 * longest-first before single-letter variables, so sin(x) stays a call and
 * 9pi / 3sqrt(2) stay intact. Bare e is Euler's number and bare i is imaginary.
 */

const SYMBOLIC_TOLERANCE = 1e-5;
const MIN_SAMPLE_HITS = 3;
const MAX_PARSE_DEPTH = 64;
const SAMPLE_POINTS = [0.73, 1.37, 2.41, 3.19, -0.83, -1.61, -2.29] as const;
const TAN_COS_FLOOR = 1e-6;
const KNOWN_WORDS = ["sqrt", "abs", "sin", "cos", "tan", "log", "exp", "ln", "pi"] as const;
const CALL_NAMES = new Set<string>(["sqrt", "abs", "sin", "cos", "tan", "ln", "log", "exp"]);

type CallName = "sqrt" | "abs" | "sin" | "cos" | "tan" | "ln" | "log" | "exp";
type BinOp = "+" | "-" | "*" | "/" | "^";

type Expr =
  | { kind: "num"; value: number }
  | { kind: "const"; name: "pi" | "e" | "i" }
  | { kind: "var"; name: string }
  | { kind: "unary"; op: "-"; arg: Expr }
  | { kind: "binary"; op: BinOp; left: Expr; right: Expr }
  | { kind: "call"; name: CallName; arg: Expr };

type Token =
  | { type: "num"; value: number }
  | { type: "id"; name: string }
  | { type: "op"; op: BinOp }
  | { type: "lp" }
  | { type: "rp" }
  | { type: "sqrt" }
  | { type: "bar" };

interface Scan {
  tokens: Token[];
  index: number;
}

interface BraceSpan {
  inner: string;
  end: number;
}

function readBrace(input: string, open: number): BraceSpan | null {
  if (input[open] !== "{") return null;
  let depth = 0;
  for (let i = open; i < input.length; i++) {
    if (input[i] === "{") depth += 1;
    else if (input[i] === "}") {
      depth -= 1;
      if (depth === 0) return { inner: input.slice(open + 1, i), end: i + 1 };
    }
  }
  return null;
}

/** Turn a small slice of learner-typed LaTeX into plain arithmetic. */
function replaceLatex(input: string): string {
  let out = "";
  for (let i = 0; i < input.length; ) {
    if (input.startsWith("\\frac", i)) {
      const numerator = readBrace(input, i + 5);
      const denominator = numerator ? readBrace(input, numerator.end) : null;
      if (numerator && denominator) {
        out += `(${replaceLatex(numerator.inner)})/(${replaceLatex(denominator.inner)})`;
        i = denominator.end;
        continue;
      }
    }
    if (input.startsWith("\\sqrt", i)) {
      const body = readBrace(input, i + 5);
      if (body) {
        out += `sqrt(${replaceLatex(body.inner)})`;
        i = body.end;
        continue;
      }
      out += "sqrt";
      i += 5;
      continue;
    }
    if (input.startsWith("\\times", i)) {
      out += "*";
      i += 6;
      continue;
    }
    if (input.startsWith("\\cdot", i)) {
      out += "*";
      i += 5;
      continue;
    }
    if (input.startsWith("\\div", i)) {
      out += "/";
      i += 4;
      continue;
    }
    if (input.startsWith("\\pi", i)) {
      out += "pi";
      i += 3;
      continue;
    }
    if (input.startsWith("\\left", i)) {
      i += 5;
      continue;
    }
    if (input.startsWith("\\right", i)) {
      i += 6;
      continue;
    }
    if (input[i] === "^" && input[i + 1] === "{") {
      const body = readBrace(input, i + 1);
      if (body) {
        out += `^(${replaceLatex(body.inner)})`;
        i = body.end;
        continue;
      }
    }
    out += input[i];
    i += 1;
  }
  return out;
}

function replaceBareBraces(input: string): string {
  let s = input;
  for (let pass = 0; pass < 32; pass++) {
    const start = s.lastIndexOf("{");
    if (start < 0) return s;
    const body = readBrace(s, start);
    if (!body) return s;
    s = `${s.slice(0, start)}(${body.inner})${s.slice(body.end)}`;
  }
  return s;
}

/** Mixed numbers are rewritten before juxtaposition can turn "1 1/2" into 1*(1/2). */
export function replaceMixedNumbers(input: string): string {
  return input.replace(
    /(^|[^\d.])([+-]?)(\d+)\s+(\d+)\s*\/\s*(\d+)/g,
    (_match, prefix: string, sign: string, whole: string, num: string, den: string) => {
      const body = `(${whole}+${num}/${den})`;
      if (sign === "-") return `${prefix}-${body}`;
      if (sign === "+") return `${prefix}+${body}`;
      return `${prefix}${body}`;
    },
  );
}

function normalizeExpression(raw: string): string {
  let s = replaceLatex(raw.trim().toLowerCase());
  s = s
    .replaceAll("−", "-")
    .replaceAll("–", "-")
    .replaceAll("×", "*")
    .replaceAll("·", "*")
    .replaceAll("⋅", "*")
    .replaceAll("÷", "/")
    .replaceAll("π", "pi")
    .replaceAll("²", "^2")
    .replaceAll("³", "^3");
  s = replaceBareBraces(s);
  return replaceMixedNumbers(s);
}

function readNumber(input: string, index: number): { value: number; end: number } | null {
  let i = index;
  const start = i;
  if (input[i] === ".") {
    i += 1;
    if (i >= input.length || input[i]! < "0" || input[i]! > "9") return null;
    while (i < input.length && input[i]! >= "0" && input[i]! <= "9") i += 1;
  } else if (input[i]! >= "0" && input[i]! <= "9") {
    while (i < input.length && input[i]! >= "0" && input[i]! <= "9") i += 1;
    if (input[i] === "." && i + 1 < input.length && input[i + 1]! >= "0" && input[i + 1]! <= "9") {
      i += 1;
      while (i < input.length && input[i]! >= "0" && input[i]! <= "9") i += 1;
    }
  } else {
    return null;
  }
  const value = Number(input.slice(start, i));
  if (!Number.isFinite(value)) return null;
  return { value, end: i };
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const c = input[i]!;
    if (c === " " || c === "\t" || c === "\n" || c === "\r") {
      i += 1;
      continue;
    }
    const number = readNumber(input, i);
    if (number && (c === "." || (c >= "0" && c <= "9"))) {
      tokens.push({ type: "num", value: number.value });
      i = number.end;
      continue;
    }
    if (c >= "a" && c <= "z") {
      const word = KNOWN_WORDS.find((name) => input.startsWith(name, i));
      if (word) {
        tokens.push({ type: "id", name: word });
        i += word.length;
        continue;
      }
      tokens.push({ type: "id", name: c });
      i += 1;
      continue;
    }
    if (c === "|") {
      tokens.push({ type: "bar" });
      i += 1;
      continue;
    }
    if (c === "+" || c === "-" || c === "*" || c === "/" || c === "^") {
      tokens.push({ type: "op", op: c });
      i += 1;
      continue;
    }
    if (c === "(") {
      tokens.push({ type: "lp" });
      i += 1;
      continue;
    }
    if (c === ")") {
      tokens.push({ type: "rp" });
      i += 1;
      continue;
    }
    if (c === "√") {
      tokens.push({ type: "sqrt" });
      i += 1;
      continue;
    }
    throw new Error("Unexpected character");
  }
  return tokens;
}

function peek(scan: Scan): Token | undefined {
  return scan.tokens[scan.index];
}

function consumeOp(scan: Scan, op: BinOp): boolean {
  const tok = peek(scan);
  if (tok?.type === "op" && tok.op === op) {
    scan.index += 1;
    return true;
  }
  return false;
}

function startsAtom(scan: Scan): boolean {
  const tok = peek(scan);
  // A bar starts an absolute value only when a value is required. Treating it
  // as juxtaposition would swallow the closing bar of `|x|`.
  return tok?.type === "num" || tok?.type === "id" || tok?.type === "lp" || tok?.type === "sqrt";
}

function parseExpression(raw: string): Expr {
  if (raw.length > 2500) throw new Error("Expression is too long");
  const normalized = normalizeExpression(raw);
  if (!normalized.trim() || normalized.length > 2500) throw new Error("Expression is empty");
  const scan: Scan = { tokens: tokenize(normalized), index: 0 };
  if (scan.tokens.length === 0) throw new Error("Expression is empty");
  const expr = parseSum(scan, 0);
  if (scan.index !== scan.tokens.length) throw new Error("Trailing input");
  return expr;
}

function parseSum(scan: Scan, depth: number): Expr {
  let left = parseTerm(scan, depth);
  for (;;) {
    const tok = peek(scan);
    if (tok?.type !== "op" || (tok.op !== "+" && tok.op !== "-")) break;
    const op = tok.op;
    scan.index += 1;
    left = { kind: "binary", op, left, right: parseTerm(scan, depth) };
  }
  return left;
}

function parseTerm(scan: Scan, depth: number): Expr {
  let left = parseFactor(scan, depth);
  for (;;) {
    if (consumeOp(scan, "*")) {
      left = { kind: "binary", op: "*", left, right: parseFactor(scan, depth) };
      continue;
    }
    if (consumeOp(scan, "/")) {
      left = { kind: "binary", op: "/", left, right: parseFactor(scan, depth) };
      continue;
    }
    if (!startsAtom(scan)) break;
    left = { kind: "binary", op: "*", left, right: parseFactor(scan, depth) };
  }
  return left;
}

/** Signed factor. Unary +/- bind looser than ^ and tighter than * and +. */
function parseFactor(scan: Scan, depth: number): Expr {
  if (depth > MAX_PARSE_DEPTH) throw new Error("Expression is too deep");
  if (consumeOp(scan, "+")) return parseFactor(scan, depth + 1);
  if (consumeOp(scan, "-")) {
    return { kind: "unary", op: "-", arg: parseFactor(scan, depth + 1) };
  }
  return parsePower(scan, depth);
}

function parsePower(scan: Scan, depth: number): Expr {
  const base = parseAtom(scan, depth);
  if (!consumeOp(scan, "^")) return base;
  return { kind: "binary", op: "^", left: base, right: parseFactor(scan, depth + 1) };
}

function parseAtom(scan: Scan, depth: number): Expr {
  if (depth > MAX_PARSE_DEPTH) throw new Error("Expression is too deep");
  const tok = peek(scan);
  if (!tok) throw new Error("Expected a value");

  if (tok.type === "bar") {
    scan.index += 1;
    const inner = parseSum(scan, depth + 1);
    if (peek(scan)?.type !== "bar") throw new Error("Expected closing absolute value");
    scan.index += 1;
    return { kind: "call", name: "abs", arg: inner };
  }

  if (tok.type === "sqrt") {
    scan.index += 1;
    if (!startsAtom(scan)) throw new Error("Expected a radical");
    return { kind: "call", name: "sqrt", arg: parseAtom(scan, depth + 1) };
  }

  if (tok.type === "id" && CALL_NAMES.has(tok.name)) {
    scan.index += 1;
    if (!startsAtom(scan)) throw new Error("Expected a function argument");
    return {
      kind: "call",
      name: tok.name as CallName,
      arg: parseAtom(scan, depth + 1),
    };
  }

  if (tok.type === "id" && (tok.name === "pi" || tok.name === "e" || tok.name === "i")) {
    scan.index += 1;
    return { kind: "const", name: tok.name };
  }

  if (tok.type === "id") {
    scan.index += 1;
    return { kind: "var", name: tok.name };
  }

  if (tok.type === "num") {
    scan.index += 1;
    return { kind: "num", value: tok.value };
  }

  if (tok.type === "lp") {
    scan.index += 1;
    if (peek(scan)?.type === "rp") throw new Error("Empty parentheses");
    const inner = parseSum(scan, depth + 1);
    if (peek(scan)?.type !== "rp") throw new Error("Expected closing parenthesis");
    scan.index += 1;
    return inner;
  }

  throw new Error("Expected a value");
}

type Complex = { re: number; im: number };

function complexNaN(): Complex {
  return { re: Number.NaN, im: Number.NaN };
}

function asReal(value: number): Complex {
  return Number.isFinite(value) ? { re: value, im: 0 } : complexNaN();
}

function complexFinite(value: Complex): boolean {
  return Number.isFinite(value.re) && Number.isFinite(value.im);
}

function isComplexReal(value: Complex): boolean {
  return complexFinite(value) && Math.abs(value.im) <= 1e-8;
}

function complexAdd(left: Complex, right: Complex): Complex {
  if (!complexFinite(left) || !complexFinite(right)) return complexNaN();
  return { re: left.re + right.re, im: left.im + right.im };
}

function complexSub(left: Complex, right: Complex): Complex {
  if (!complexFinite(left) || !complexFinite(right)) return complexNaN();
  return { re: left.re - right.re, im: left.im - right.im };
}

function complexMul(left: Complex, right: Complex): Complex {
  if (!complexFinite(left) || !complexFinite(right)) return complexNaN();
  return {
    re: left.re * right.re - left.im * right.im,
    im: left.re * right.im + left.im * right.re,
  };
}

function complexDiv(left: Complex, right: Complex): Complex {
  if (!complexFinite(left) || !complexFinite(right)) return complexNaN();
  const den = right.re * right.re + right.im * right.im;
  if (den === 0) return complexNaN();
  return {
    re: (left.re * right.re + left.im * right.im) / den,
    im: (left.im * right.re - left.re * right.im) / den,
  };
}

function integerPower(base: Complex, exponent: number): Complex {
  if (!complexFinite(base) || Math.abs(exponent) > 10000) return complexNaN();
  if (exponent === 0) return { re: 1, im: 0 };
  if (exponent < 0) return complexDiv({ re: 1, im: 0 }, integerPower(base, -exponent));
  let result: Complex = { re: 1, im: 0 };
  let factor = base;
  let k = exponent;
  while (k > 0) {
    if (k % 2 >= 1) result = complexMul(result, factor);
    if (k > 1) factor = complexMul(factor, factor);
    k = Math.floor(k / 2);
  }
  return result;
}

function complexPow(base: Complex, exponent: Complex): Complex {
  if (!complexFinite(base) || !isComplexReal(exponent)) return complexNaN();
  const power = exponent.re;
  if (isComplexReal(base)) {
    if (base.re < 0 && !Number.isInteger(power)) return complexNaN();
    return asReal(Math.pow(base.re, power));
  }
  if (!Number.isInteger(power)) return complexNaN();
  return integerPower(base, power);
}

function realCall(name: CallName, arg: number): number {
  if (!Number.isFinite(arg)) return Number.NaN;
  switch (name) {
    case "sqrt":
      return arg < 0 ? Number.NaN : Math.sqrt(arg);
    case "abs":
      return Math.abs(arg);
    case "sin":
      return Math.sin(arg);
    case "cos":
      return Math.cos(arg);
    case "tan":
      return Math.abs(Math.cos(arg)) < TAN_COS_FLOOR ? Number.NaN : Math.tan(arg);
    case "ln":
      return arg <= 0 ? Number.NaN : Math.log(arg);
    case "log":
      return arg <= 0 ? Number.NaN : Math.log10(arg);
    case "exp":
      return Math.exp(arg);
    default:
      return Number.NaN;
  }
}

function evaluateComplex(expr: Expr, env: Readonly<Record<string, number>>): Complex {
  switch (expr.kind) {
    case "num":
      return asReal(expr.value);
    case "const":
      if (expr.name === "pi") return asReal(Math.PI);
      if (expr.name === "e") return asReal(Math.E);
      return { re: 0, im: 1 };
    case "var": {
      const value = env[expr.name];
      return value === undefined ? complexNaN() : asReal(value);
    }
    case "unary": {
      const value = evaluateComplex(expr.arg, env);
      return complexFinite(value) ? { re: -value.re, im: -value.im } : complexNaN();
    }
    case "binary": {
      const left = evaluateComplex(expr.left, env);
      const right = evaluateComplex(expr.right, env);
      if (expr.op === "+") return complexAdd(left, right);
      if (expr.op === "-") return complexSub(left, right);
      if (expr.op === "*") return complexMul(left, right);
      if (expr.op === "/") return complexDiv(left, right);
      return complexPow(left, right);
    }
    case "call": {
      const arg = evaluateComplex(expr.arg, env);
      if (!complexFinite(arg)) return complexNaN();
      if (expr.name === "abs") return asReal(Math.hypot(arg.re, arg.im));
      if (!isComplexReal(arg)) return complexNaN();
      return asReal(realCall(expr.name, arg.re));
    }
    default:
      return complexNaN();
  }
}

function evaluate(expr: Expr, env: Readonly<Record<string, number>>): number {
  const value = evaluateComplex(expr, env);
  return isComplexReal(value) ? value.re : Number.NaN;
}

function collectVars(expr: Expr, into: Set<string>): void {
  switch (expr.kind) {
    case "num":
    case "const":
      return;
    case "var":
      into.add(expr.name);
      return;
    case "unary":
    case "call":
      collectVars(expr.arg, into);
      return;
    case "binary":
      collectVars(expr.left, into);
      collectVars(expr.right, into);
      return;
    default:
      return;
  }
}

function nearlyEqual(a: number, b: number): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  const diff = Math.abs(a - b);
  if (diff <= SYMBOLIC_TOLERANCE) return true;
  return diff <= SYMBOLIC_TOLERANCE * Math.max(Math.abs(a), Math.abs(b));
}

function nearlyEqualComplex(left: Complex, right: Complex): boolean {
  return nearlyEqual(left.re, right.re) && nearlyEqual(left.im, right.im);
}

function sampleEnv(vars: readonly string[], sampleIndex: number): Record<string, number> {
  const env: Record<string, number> = {};
  for (let i = 0; i < vars.length; i++) {
    const base = SAMPLE_POINTS[(sampleIndex + i) % SAMPLE_POINTS.length]!;
    env[vars[i]!] = i === 0 ? base : base + 0.53 * i;
  }
  return env;
}

function sameVariableSet(left: Set<string>, right: Set<string>): boolean {
  if (left.size !== right.size) return false;
  for (const name of left) {
    if (!right.has(name)) return false;
  }
  return true;
}

/**
 * Identical variable sets are required when both sides still mention variables.
 * A variable that cancels everywhere (x - x + 5) has no partner set, so it is
 * checked against the constant at every sample instead. x compared with 5 fails
 * that check; x = 5 is stripped before we get here.
 */
function treesEquivalent(left: Expr, right: Expr): boolean {
  const leftVars = new Set<string>();
  const rightVars = new Set<string>();
  collectVars(left, leftVars);
  collectVars(right, rightVars);
  if (leftVars.size > 0 && rightVars.size > 0 && !sameVariableSet(leftVars, rightVars)) {
    return false;
  }

  const vars = [...leftVars, ...[...rightVars].filter((name) => !leftVars.has(name))].sort();
  if (vars.length === 0) {
    return nearlyEqualComplex(evaluateComplex(left, {}), evaluateComplex(right, {}));
  }

  let valid = 0;
  for (let i = 0; i < SAMPLE_POINTS.length; i++) {
    const env = sampleEnv(vars, i);
    const leftValue = evaluateComplex(left, env);
    const rightValue = evaluateComplex(right, env);
    if (!complexFinite(leftValue) || !complexFinite(rightValue)) continue;
    if (!nearlyEqualComplex(leftValue, rightValue)) return false;
    valid += 1;
  }
  return valid >= MIN_SAMPLE_HITS;
}

function expressionsEquivalent(left: string, right: string): boolean {
  try {
    return treesEquivalent(parseExpression(left), parseExpression(right));
  } catch {
    return false;
  }
}

/** One `=` with both sides present. Inequalities stay on their own path. */
export function trySplitMathEquation(raw: string): [string, string] | null {
  if (raw.includes(">") || raw.includes("<")) return null;
  const parts = raw.split("=");
  if (parts.length !== 2) return null;
  const left = parts[0]?.trim() ?? "";
  const right = parts[1]?.trim() ?? "";
  if (!left || !right) return null;
  return [left, right];
}

/** null when the side does not parse. Names are the variables the tree still mentions. */
export function mathExpressionVariableNames(raw: string): string[] | null {
  try {
    if (!raw.trim()) return null;
    const names = new Set<string>();
    collectVars(parseExpression(raw), names);
    return [...names].sort();
  } catch {
    return null;
  }
}

export type MathRelation = "equivalent" | "mismatch" | "unparsed";

export function classifyMathExpressions(a: string, b: string): MathRelation {
  try {
    if (!a.trim() || !b.trim()) return "unparsed";
    return treesEquivalent(parseExpression(a), parseExpression(b)) ? "equivalent" : "mismatch";
  } catch {
    return "unparsed";
  }
}

/** Largest-|r2| pivot must sit clearly off zero so a near-root cannot set the scale. */
const RESIDUAL_PIVOT_MIN = 1e-4;

function residualSamples(left: Expr, right: Expr): { r1: number; r2: number }[] {
  const names = new Set<string>();
  collectVars(left, names);
  collectVars(right, names);
  const vars = [...names].sort();
  const samples: { r1: number; r2: number }[] = [];
  for (let i = 0; i < SAMPLE_POINTS.length; i++) {
    const env = vars.length === 0 ? {} : sampleEnv(vars, i);
    const r1 = evaluate(left, env);
    const r2 = evaluate(right, env);
    if (!Number.isFinite(r1) || !Number.isFinite(r2)) continue;
    samples.push({ r1, r2 });
  }
  return samples;
}

/**
 * Equation steps may scale both sides by a nonzero constant.
 * `r1 ≈ c · r2` on the shared finite samples. A residual that is ~0 everywhere
 * is an identity; only one identity means a side was multiplied by zero.
 */
export function classifyMathResiduals(
  a: [string, string],
  b: [string, string],
): MathRelation {
  let left: Expr;
  let right: Expr;
  try {
    left = parseExpression(`(${a[0]})-(${a[1]})`);
    right = parseExpression(`(${b[0]})-(${b[1]})`);
  } catch {
    return "unparsed";
  }

  const samples = residualSamples(left, right);
  if (samples.length === 0) return "mismatch";

  const leftZero = samples.every((sample) => nearlyEqual(sample.r1, 0));
  const rightZero = samples.every((sample) => nearlyEqual(sample.r2, 0));
  if (leftZero && rightZero) {
    return samples.length >= MIN_SAMPLE_HITS ? "equivalent" : "mismatch";
  }
  if (leftZero || rightZero) return "mismatch";

  let pivot = samples[0]!;
  for (const sample of samples) {
    if (Math.abs(sample.r2) > Math.abs(pivot.r2)) pivot = sample;
  }
  if (Math.abs(pivot.r2) < RESIDUAL_PIVOT_MIN) return "mismatch";
  const scale = pivot.r1 / pivot.r2;
  if (!Number.isFinite(scale)) return "mismatch";

  let hits = 0;
  for (const sample of samples) {
    if (nearlyEqual(sample.r1, 0) && nearlyEqual(sample.r2, 0)) continue;
    if (!nearlyEqual(sample.r1, scale * sample.r2)) return "mismatch";
    hits += 1;
  }
  return hits >= MIN_SAMPLE_HITS ? "equivalent" : "mismatch";
}

function equationsEquivalent(left: [string, string], right: [string, string]): boolean {
  const [leftSide, leftValue] = left;
  const [rightSide, rightValue] = right;
  if (expressionsEquivalent(leftSide, rightSide) && expressionsEquivalent(leftValue, rightValue)) {
    return true;
  }
  if (expressionsEquivalent(leftSide, rightValue) && expressionsEquivalent(leftValue, rightSide)) {
    return true;
  }
  const leftDiff = `(${leftSide})-(${leftValue})`;
  if (expressionsEquivalent(leftDiff, `(${rightSide})-(${rightValue})`)) return true;
  if (expressionsEquivalent(leftDiff, `(${rightValue})-(${rightSide})`)) return true;
  return false;
}

function symbolicMatch(left: string, right: string): boolean {
  try {
    if (left.length > 1000 || right.length > 1000) return false;
    const leftEq = trySplitMathEquation(left);
    const rightEq = trySplitMathEquation(right);
    if (leftEq && rightEq) return equationsEquivalent(leftEq, rightEq);
    const leftExpr = left.replace(/^[a-zA-Z]\s*=\s*/, "");
    const rightExpr = right.replace(/^[a-zA-Z]\s*=\s*/, "");
    if (leftExpr.includes("=") || rightExpr.includes("=")) return false;
    return expressionsEquivalent(leftExpr, rightExpr);
  } catch {
    return false;
  }
}

function matchesSingle(user: string, target: string): boolean {
  const u = stripOuter(user);
  const t = stripOuter(target);
  if (!u || !t) return false;

  if (u === "∞" || t === "∞") return u === "∞" && t === "∞";
  if (u.includes("±") || t.includes("±")) {
    return u.replace(/\s+/g, "").toLowerCase() === t.replace(/\s+/g, "").toLowerCase();
  }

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
  // A thousands separator such as "4,706" is not a pair. Once commas are
  // removed, "(4, 706)" would otherwise look like the number 4706.
  if (uPair || tPair) return false;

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

  return symbolicMatch(u, t);
}

export function checkMathAnswer(
  userInput: string,
  canonical: string,
  acceptable: string[] = [],
  formatConstraint?: GeneratedProblem["formatConstraint"],
): boolean {
  if (!userInput.trim()) return false;
  if (formatConstraint === "place-sum") {
    return satisfiesFormatConstraint(userInput, canonical, formatConstraint);
  }
  if (!satisfiesFormatConstraint(userInput, canonical, formatConstraint)) {
    return false;
  }
  // Peel one wrap only after the constraint has accepted "(x = 6)".
  // Unconstrained equivalence still sees the original text.
  const graded =
    formatConstraint === "evaluated-integer"
      ? normalizeEvaluatedInteger(userInput)
      : formatConstraint === "evaluated-decimal"
        ? normalizeEvaluatedDecimal(userInput)
        : userInput;
  if (matchesSingle(graded, canonical)) return true;
  return acceptable.some((alt) => matchesSingle(graded, alt));
}
