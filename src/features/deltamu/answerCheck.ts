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
 *  - ordered pairs ("(2, 3)" == "2, 3"; "(3, 2)" is different)
 *  - inequalities ("x > 4" == "4 < x", "x >= -4" == "x ≥ -4" == "-4 <= x")
 *  - optional format constraints ("simplified-fraction" rejects unsimplified 6/12 or decimals;
 *    "decimal" rejects fraction inputs like 1/4)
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

/**
 * Symbolic equivalence.
 * Unary minus sits outside powers, so -x^2 is -(x^2) and (-x)^2 is x^2.
 * ^ is right-associative, so 2^3^2 is 512. Known words (sqrt, abs, pi) are
 * tokenized before single-letter variables, which keeps 9pi and 3sqrt(2) intact.
 */

const SYMBOLIC_TOLERANCE = 1e-5;
const MIN_SAMPLE_HITS = 3;
const MAX_PARSE_DEPTH = 64;
const SAMPLE_POINTS = [0.73, 1.37, 2.41, 3.19, -0.83, -1.61, -2.29] as const;
const KNOWN_WORDS = ["sqrt", "abs", "pi"] as const;

type BinOp = "+" | "-" | "*" | "/" | "^";

type Expr =
  | { kind: "num"; value: number }
  | { kind: "const"; name: "pi" }
  | { kind: "var"; name: string }
  | { kind: "unary"; op: "-"; arg: Expr }
  | { kind: "binary"; op: BinOp; left: Expr; right: Expr }
  | { kind: "call"; name: "sqrt" | "abs"; arg: Expr };

type Token =
  | { type: "num"; value: number }
  | { type: "id"; name: string }
  | { type: "op"; op: BinOp }
  | { type: "lp" }
  | { type: "rp" }
  | { type: "sqrt" };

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
function replaceMixedNumbers(input: string): string {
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

  if (tok.type === "sqrt") {
    scan.index += 1;
    if (!startsAtom(scan)) throw new Error("Expected a radical");
    return { kind: "call", name: "sqrt", arg: parseAtom(scan, depth + 1) };
  }

  if (tok.type === "id" && (tok.name === "sqrt" || tok.name === "abs")) {
    scan.index += 1;
    if (!startsAtom(scan)) throw new Error("Expected a function argument");
    return {
      kind: "call",
      name: tok.name,
      arg: parseAtom(scan, depth + 1),
    };
  }

  if (tok.type === "id" && tok.name === "pi") {
    scan.index += 1;
    return { kind: "const", name: "pi" };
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

function evaluate(expr: Expr, env: Readonly<Record<string, number>>): number {
  switch (expr.kind) {
    case "num":
      return expr.value;
    case "const":
      return Math.PI;
    case "var": {
      const value = env[expr.name];
      return value === undefined ? Number.NaN : value;
    }
    case "unary": {
      const value = evaluate(expr.arg, env);
      return Number.isFinite(value) ? -value : Number.NaN;
    }
    case "binary": {
      const left = evaluate(expr.left, env);
      const right = evaluate(expr.right, env);
      if (!Number.isFinite(left) || !Number.isFinite(right)) return Number.NaN;
      return applyOp(expr.op, left, right);
    }
    case "call": {
      const arg = evaluate(expr.arg, env);
      if (!Number.isFinite(arg)) return Number.NaN;
      if (expr.name === "sqrt") return arg < 0 ? Number.NaN : Math.sqrt(arg);
      return Math.abs(arg);
    }
    default:
      return Number.NaN;
  }
}

function applyOp(op: BinOp, left: number, right: number): number {
  let value: number;
  switch (op) {
    case "+":
      value = left + right;
      break;
    case "-":
      value = left - right;
      break;
    case "*":
      value = left * right;
      break;
    case "/":
      if (right === 0) return Number.NaN;
      value = left / right;
      break;
    case "^":
      if (left < 0 && !Number.isInteger(right)) return Number.NaN;
      value = Math.pow(left, right);
      break;
    default:
      return Number.NaN;
  }
  return Number.isFinite(value) ? value : Number.NaN;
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
    return nearlyEqual(evaluate(left, {}), evaluate(right, {}));
  }

  let valid = 0;
  for (let i = 0; i < SAMPLE_POINTS.length; i++) {
    const env = sampleEnv(vars, i);
    const leftValue = evaluate(left, env);
    const rightValue = evaluate(right, env);
    if (!Number.isFinite(leftValue) || !Number.isFinite(rightValue)) continue;
    if (!nearlyEqual(leftValue, rightValue)) return false;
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
  if (!satisfiesFormatConstraint(userInput, canonical, formatConstraint)) {
    return false;
  }
  if (matchesSingle(userInput, canonical)) return true;
  return acceptable.some((alt) => matchesSingle(userInput, alt));
}
