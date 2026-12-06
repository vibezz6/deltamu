/**
 * Numeric and one-variable expressions for the Tools tab.
 * Recursive descent only: learner text is never turned into executable code.
 * Precedence matches answerCheck: ^ is right-associative and unary minus
 * sits outside powers, so 2^3^2 is 512, -2^2 is -4, and 2^-2 is 0.25.
 */

export type AngleUnit = "deg" | "rad";

export type EvalFailure = { ok: false; error: string };

export type NumericResult = { ok: true; value: number } | EvalFailure;

export interface PlotPoint {
  x: number;
  y: number;
}

export type SampleResult = { ok: true; segments: PlotPoint[][] } | EvalFailure;

export type FunctionAtResult = { ok: true; y: number; slope: number | null } | EvalFailure;

const MAX_LENGTH = 500;
const MAX_DEPTH = 64;
const FRACTION_MAX_DEN = 1000;
const FRACTION_TOL = 1e-10;

const FUNCTIONS = ["sqrt", "floor", "ceil", "abs", "sin", "cos", "tan", "log", "ln"] as const;
const CONSTANTS = ["pi", "e"] as const;

type FnName = (typeof FUNCTIONS)[number];
type ConstName = (typeof CONSTANTS)[number];
type BinOp = "+" | "-" | "*" | "/" | "^";
type Mode = "numeric" | "function";

type Expr =
  | { kind: "num"; value: number }
  | { kind: "const"; name: ConstName }
  | { kind: "var"; name: "x" }
  | { kind: "unary"; op: "-"; arg: Expr }
  | { kind: "binary"; op: BinOp; left: Expr; right: Expr }
  | { kind: "call"; name: FnName; arg: Expr };

type Token =
  | { t: "num"; v: number }
  | { t: "id"; n: string }
  | { t: "op"; op: BinOp }
  | { t: "lp" }
  | { t: "rp" }
  | { t: "bar" };

interface Scan {
  tokens: Token[];
  i: number;
}

export interface SampleOptions {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  samples: number;
  angleUnit: AngleUnit;
}

export function evaluateNumeric(
  expr: string,
  options: { angleUnit: AngleUnit },
): NumericResult {
  try {
    const ast = parseExpression(expr, "numeric");
    const value = interpret(ast, Number.NaN, options.angleUnit);
    if (!Number.isFinite(value)) return { ok: false, error: "Undefined" };
    return { ok: true, value };
  } catch (err) {
    return failure(err);
  }
}

/** Continued-fraction convergents. Denominator stays at most 1000. */
export function toExactFraction(value: number): string {
  if (!Number.isFinite(value)) return "undefined";
  const sign = value < 0 ? -1 : 1;
  const mag = Math.abs(value);
  if (mag < 1e-12) return "0";
  if (mag <= Number.MAX_SAFE_INTEGER) {
    const nearest = Math.round(mag);
    if (Math.abs(mag - nearest) < FRACTION_TOL) return String(sign * nearest);
  }

  let hPrev = 0;
  let h = 1;
  let kPrev = 1;
  let k = 0;
  let rest = mag;

  for (let guard = 0; guard < 32; guard += 1) {
    const a = Math.floor(rest);
    if (!Number.isFinite(a)) break;
    const hNext = a * h + hPrev;
    const kNext = a * k + kPrev;
    if (!Number.isFinite(hNext) || !Number.isFinite(kNext) || kNext > FRACTION_MAX_DEN || kNext <= 0) {
      break;
    }
    hPrev = h;
    h = hNext;
    kPrev = k;
    k = kNext;
    if (Math.abs(mag - h / k) < FRACTION_TOL) {
      if (k === 1) return String(sign * h);
      return `${sign * h}/${k}`;
    }
    const frac = rest - a;
    if (frac < 1e-12) break;
    rest = 1 / frac;
  }

  return trimPrecision(value);
}

export function sampleFunction(expr: string, options: SampleOptions): SampleResult {
  const { xMin, xMax, yMin, yMax, samples, angleUnit } = options;
  if (!(xMax > xMin) || !(yMax > yMin) || !Number.isFinite(samples) || samples < 2) {
    return { ok: false, error: "Invalid window" };
  }
  let ast: Expr;
  try {
    ast = parseExpression(expr, "function");
  } catch (err) {
    return failure(err);
  }

  const count = Math.floor(samples);
  const jump = Math.abs(yMax - yMin) * 2;
  const segments: PlotPoint[][] = [];
  let current: PlotPoint[] = [];

  for (let i = 0; i < count; i += 1) {
    const x = i === count - 1 ? xMax : xMin + ((xMax - xMin) * i) / (count - 1);
    const y = interpret(ast, x, angleUnit);
    if (!Number.isFinite(y)) {
      if (current.length > 0) segments.push(current);
      current = [];
      continue;
    }
    const prev = current[current.length - 1];
    if (prev && Math.abs(y - prev.y) > jump && prev.y * y < 0) {
      segments.push(current);
      current = [{ x, y }];
      continue;
    }
    current.push({ x, y });
  }
  if (current.length > 0) segments.push(current);
  return { ok: true, segments };
}

export function evaluateFunctionAt(
  expr: string,
  x: number,
  angleUnit: AngleUnit,
): FunctionAtResult {
  let ast: Expr;
  try {
    ast = parseExpression(expr, "function");
  } catch (err) {
    return failure(err);
  }
  const y = interpret(ast, x, angleUnit);
  if (!Number.isFinite(y)) return { ok: false, error: "Undefined" };
  const h = 1e-4 * Math.max(1, Math.abs(x));
  const ahead = interpret(ast, x + h, angleUnit);
  const behind = interpret(ast, x - h, angleUnit);
  if (!Number.isFinite(ahead) || !Number.isFinite(behind)) {
    return { ok: true, y, slope: null };
  }
  const slope = (ahead - behind) / (2 * h);
  if (!Number.isFinite(slope)) return { ok: true, y, slope: null };
  return { ok: true, y, slope };
}

function failure(err: unknown): EvalFailure {
  if (err instanceof Error && err.message) return { ok: false, error: err.message };
  return { ok: false, error: "Check expression" };
}

function trimPrecision(value: number): string {
  const text = value.toPrecision(10);
  if (/[eE]/.test(text)) {
    return text
      .replace(/(\.\d*?)0+(e)/i, "$1$2")
      .replace(/\.e/i, "e")
      .replace(/e\+/i, "e");
  }
  return text.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}

function parseExpression(raw: string, mode: Mode): Expr {
  if (raw.length > MAX_LENGTH) throw new Error("Expression is too long");
  const normalized = normalize(raw);
  if (!normalized) throw new Error("Expression is empty");
  const scan: Scan = { tokens: tokenize(normalized), i: 0 };
  if (scan.tokens.length === 0) throw new Error("Expression is empty");
  const expr = parseSum(scan, 0, mode, false);
  if (scan.i !== scan.tokens.length) throw new Error("Trailing input");
  return expr;
}

function normalize(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replaceAll("−", "-")
    .replaceAll("–", "-")
    .replaceAll("—", "-")
    .replaceAll("×", "*")
    .replaceAll("·", "*")
    .replaceAll("⋅", "*")
    .replaceAll("÷", "/")
    .replaceAll("π", "pi")
    .replaceAll("√", "sqrt");
}

function isDigit(char: string): boolean {
  return char >= "0" && char <= "9";
}

function isLetter(char: string): boolean {
  return char >= "a" && char <= "z";
}

function readNumber(input: string, index: number): { value: number; end: number } | null {
  let i = index;
  const start = i;
  if (input[i] === ".") {
    i += 1;
    if (!isDigit(input[i] ?? "")) return null;
    while (isDigit(input[i] ?? "")) i += 1;
  } else if (isDigit(input[i] ?? "")) {
    while (isDigit(input[i] ?? "")) i += 1;
    if (input[i] === "." && isDigit(input[i + 1] ?? "")) {
      i += 1;
      while (isDigit(input[i] ?? "")) i += 1;
    }
  } else {
    return null;
  }

  if ((input[i] === "e" || input[i] === "E") && exponentFollows(input, i + 1)) {
    i += 1;
    if (input[i] === "+" || input[i] === "-") i += 1;
    while (isDigit(input[i] ?? "")) i += 1;
  }

  const value = Number(input.slice(start, i));
  if (!Number.isFinite(value)) throw new Error("Number is too large");
  return { value, end: i };
}

function exponentFollows(input: string, index: number): boolean {
  let i = index;
  if (input[i] === "+" || input[i] === "-") i += 1;
  return isDigit(input[i] ?? "");
}

function matchWord(input: string, index: number): string | null {
  for (const word of FUNCTIONS) {
    if (input.startsWith(word, index)) return word;
  }
  for (const word of CONSTANTS) {
    if (input.startsWith(word, index)) return word;
  }
  return null;
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const char = input[i]!;
    if (char === " " || char === "\t" || char === "\n" || char === "\r") {
      i += 1;
      continue;
    }
    if (char === "." || isDigit(char)) {
      const number = readNumber(input, i);
      if (number) {
        tokens.push({ t: "num", v: number.value });
        i = number.end;
        continue;
      }
    }
    const word = isLetter(char) ? matchWord(input, i) : null;
    if (word) {
      tokens.push({ t: "id", n: word });
      i += word.length;
      continue;
    }
    if (isLetter(char)) {
      tokens.push({ t: "id", n: char });
      i += 1;
      continue;
    }
    if (char === "+" || char === "-" || char === "*" || char === "/" || char === "^") {
      tokens.push({ t: "op", op: char });
      i += 1;
      continue;
    }
    if (char === "(") {
      tokens.push({ t: "lp" });
      i += 1;
      continue;
    }
    if (char === ")") {
      tokens.push({ t: "rp" });
      i += 1;
      continue;
    }
    if (char === "|") {
      tokens.push({ t: "bar" });
      i += 1;
      continue;
    }
    throw new Error("Unexpected character");
  }
  return tokens;
}

function peek(scan: Scan): Token | undefined {
  return scan.tokens[scan.i];
}

function startsAtom(tok: Token | undefined): boolean {
  return tok?.t === "num" || tok?.t === "id" || tok?.t === "lp" || tok?.t === "bar";
}

function parseSum(scan: Scan, depth: number, mode: Mode, stopAtBar: boolean): Expr {
  let left = parseTerm(scan, depth, mode, stopAtBar);
  for (;;) {
    const tok = peek(scan);
    if (tok?.t !== "op" || (tok.op !== "+" && tok.op !== "-")) break;
    const op = tok.op;
    scan.i += 1;
    left = { kind: "binary", op, left, right: parseTerm(scan, depth, mode, stopAtBar) };
  }
  return left;
}

function parseTerm(scan: Scan, depth: number, mode: Mode, stopAtBar: boolean): Expr {
  let left = parseFactor(scan, depth, mode, stopAtBar);
  for (;;) {
    const tok = peek(scan);
    if (tok?.t === "op" && tok.op === "*") {
      scan.i += 1;
      left = { kind: "binary", op: "*", left, right: parseFactor(scan, depth, mode, stopAtBar) };
      continue;
    }
    if (tok?.t === "op" && tok.op === "/") {
      scan.i += 1;
      left = { kind: "binary", op: "/", left, right: parseFactor(scan, depth, mode, stopAtBar) };
      continue;
    }
    // A bar inside |...| closes the group. Outside, it starts another factor.
    if (stopAtBar && tok?.t === "bar") break;
    if (!startsAtom(tok)) break;
    left = { kind: "binary", op: "*", left, right: parseFactor(scan, depth, mode, stopAtBar) };
  }
  return left;
}

/** Unary +/- bind tighter than * and looser than ^. */
function parseFactor(scan: Scan, depth: number, mode: Mode, stopAtBar: boolean): Expr {
  if (depth > MAX_DEPTH) throw new Error("Expression is too deep");
  const tok = peek(scan);
  if (tok?.t === "op" && tok.op === "+") {
    scan.i += 1;
    return parseFactor(scan, depth + 1, mode, stopAtBar);
  }
  if (tok?.t === "op" && tok.op === "-") {
    scan.i += 1;
    return { kind: "unary", op: "-", arg: parseFactor(scan, depth + 1, mode, stopAtBar) };
  }
  return parsePower(scan, depth, mode, stopAtBar);
}

function parsePower(scan: Scan, depth: number, mode: Mode, stopAtBar: boolean): Expr {
  const base = parseAtom(scan, depth, mode, stopAtBar);
  const tok = peek(scan);
  if (tok?.t !== "op" || tok.op !== "^") return base;
  scan.i += 1;
  return { kind: "binary", op: "^", left: base, right: parseFactor(scan, depth + 1, mode, stopAtBar) };
}

function parseAtom(scan: Scan, depth: number, mode: Mode, stopAtBar: boolean): Expr {
  if (depth > MAX_DEPTH) throw new Error("Expression is too deep");
  const tok = peek(scan);
  if (!tok) throw new Error("Expected a value");

  if (tok.t === "bar") {
    scan.i += 1;
    const inner = parseSum(scan, depth + 1, mode, true);
    if (peek(scan)?.t !== "bar") throw new Error("Expected closing bar");
    scan.i += 1;
    return { kind: "call", name: "abs", arg: inner };
  }

  if (tok.t === "id" && isFnName(tok.n)) {
    scan.i += 1;
    if (!startsAtom(peek(scan))) throw new Error("Expected a function argument");
    return { kind: "call", name: tok.n, arg: parseAtom(scan, depth + 1, mode, stopAtBar) };
  }

  if (tok.t === "id" && isConstName(tok.n)) {
    scan.i += 1;
    return { kind: "const", name: tok.n };
  }

  if (tok.t === "id") {
    if (tok.n !== "x") {
      throw new Error(mode === "numeric" ? "Variables are not allowed" : "Unknown name");
    }
    if (mode === "numeric") throw new Error("Variables are not allowed");
    scan.i += 1;
    return { kind: "var", name: "x" };
  }

  if (tok.t === "num") {
    scan.i += 1;
    return { kind: "num", value: tok.v };
  }

  if (tok.t === "lp") {
    scan.i += 1;
    if (peek(scan)?.t === "rp") throw new Error("Expected a value");
    const inner = parseSum(scan, depth + 1, mode, false);
    if (peek(scan)?.t !== "rp") throw new Error("Expected closing parenthesis");
    scan.i += 1;
    return inner;
  }

  throw new Error("Expected a value");
}

function isFnName(name: string): name is FnName {
  return (FUNCTIONS as readonly string[]).includes(name);
}

function isConstName(name: string): name is ConstName {
  return (CONSTANTS as readonly string[]).includes(name);
}

function interpret(expr: Expr, xValue: number, unit: AngleUnit): number {
  switch (expr.kind) {
    case "num":
      return expr.value;
    case "const":
      return expr.name === "pi" ? Math.PI : Math.E;
    case "var":
      return expr.name === "x" && Number.isFinite(xValue) ? xValue : Number.NaN;
    case "unary": {
      const value = interpret(expr.arg, xValue, unit);
      return Number.isFinite(value) ? -value : Number.NaN;
    }
    case "binary": {
      const left = interpret(expr.left, xValue, unit);
      const right = interpret(expr.right, xValue, unit);
      if (!Number.isFinite(left) || !Number.isFinite(right)) return Number.NaN;
      return applyOp(expr.op, left, right);
    }
    case "call":
      return applyCall(expr.name, interpret(expr.arg, xValue, unit), unit);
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

function applyCall(name: FnName, arg: number, unit: AngleUnit): number {
  if (!Number.isFinite(arg)) return Number.NaN;
  switch (name) {
    case "sqrt":
      return arg < 0 ? Number.NaN : Math.sqrt(arg);
    case "abs":
      return Math.abs(arg);
    case "sin":
      return Math.sin(toRadians(arg, unit));
    case "cos":
      return Math.cos(toRadians(arg, unit));
    case "tan":
      return tangent(toRadians(arg, unit));
    case "ln":
      return arg > 0 ? Math.log(arg) : Number.NaN;
    case "log":
      return arg > 0 ? Math.log10(arg) : Number.NaN;
    case "floor":
      return Math.floor(arg);
    case "ceil":
      return Math.ceil(arg);
    default:
      return Number.NaN;
  }
}

function toRadians(value: number, unit: AngleUnit): number {
  return unit === "deg" ? (value * Math.PI) / 180 : value;
}

/** Odd multiples of π/2 are undefined, even when floating point returns a huge finite value. */
function tangent(radians: number): number {
  const cycles = radians / Math.PI;
  const mod = ((cycles % 1) + 1) % 1;
  if (Math.abs(mod - 0.5) < 1e-10) return Number.NaN;
  const value = Math.tan(radians);
  return Number.isFinite(value) ? value : Number.NaN;
}
