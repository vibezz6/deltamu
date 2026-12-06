import katex from "katex";

/**
 * Convert raw generated answer/choice strings (like "3/4", "x >= -4", "6x - 7")
 * into clean $-delimited LaTeX for KaTeX rendering in multiple-choice buttons.
 */
export function formatChoiceToMath(choice: string): string {
  const s = choice.trim();
  if (!s) return choice;
  if (s.includes("$")) return s;

  // Pure integer / comma-grouped number / decimal (optional leading minus)
  if (/^-?\d+(?:,\d{3})*(?:\.\d+)?$/.test(s)) {
    return `$${s}$`;
  }

  // Pure fraction: "-3/4" or "12/5"
  const frac = s.match(/^(-?\d+)\/(\d+)$/);
  if (frac) {
    const rawNum = frac[1]!;
    const den = frac[2]!;
    if (rawNum.startsWith("-")) {
      return `$-\\frac{${rawNum.slice(1)}}{${den}}$`;
    }
    return `$\\frac{${rawNum}}{${den}}$`;
  }

  // Inequality: "x >= -4", "x <= 5", "x > 3", "x < 2"
  const ineq = s.match(
    /^([a-zA-Z])\s*(>=|<=|>|<|≥|≤)\s*(-?\d+(?:\.\d+)?(?:\/\d+)?)$/,
  );
  if (ineq) {
    const v = ineq[1]!;
    const rawOp = ineq[2]!;
    const rhs = ineq[3]!;
    const op =
      rawOp === ">=" || rawOp === "≥"
        ? "\\ge"
        : rawOp === "<=" || rawOp === "≤"
          ? "\\le"
          : rawOp;
    const rhsFrac = rhs.match(/^(-?\d+)\/(\d+)$/);
    const rhsTex = rhsFrac
      ? rhsFrac[1]!.startsWith("-")
        ? `-\\frac{${rhsFrac[1]!.slice(1)}}{${rhsFrac[2]!}}`
        : `\\frac{${rhsFrac[1]!}}{${rhsFrac[2]!}}`
      : rhs;
    return `$${v} ${op} ${rhsTex}$`;
  }

  const pair = s.match(/^\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)$/);
  if (pair) {
    return `$(${pair[1]}, ${pair[2]})$`;
  }

  const factored = s.match(/^\(x\s*([+-])\s*(\d+)\)\s*\(x\s*([+-])\s*(\d+)\)$/i);
  if (factored) {
    return `$(x${factored[1]}${factored[2]})(x${factored[3]}${factored[4]})$`;
  }

  const radicalMark = s.match(/^(-?)(\d*)√(\d+)$/);
  if (radicalMark) {
    const sign = radicalMark[1] ?? "";
    const coeff = radicalMark[2] ?? "";
    return `$${sign}${coeff}\\sqrt{${radicalMark[3]}}$`;
  }

  const radicalFrac = s.match(/^(-?)sqrt\((\d+)\)\/(\d+)$/);
  if (radicalFrac) {
    const sign = radicalFrac[1] === "-" ? "-" : "";
    return `$${sign}\\frac{\\sqrt{${radicalFrac[2]}}}{${radicalFrac[3]}}$`;
  }

  const radical = s.match(/^(-?)(\d*)sqrt\((\d+)\)$/);
  if (radical) {
    const sign = radical[1] ?? "";
    const coeff = radical[2] ?? "";
    return `$${sign}${coeff}\\sqrt{${radical[3]}}$`;
  }

  const piForm = s.match(/^(-?)(\d*)pi(?:\/(\d+))?$/);
  if (piForm) {
    const sign = piForm[1] ?? "";
    const coeff = piForm[2] ?? "";
    const body = `${coeff}\\pi`;
    return piForm[3] ? `$${sign}\\frac{${body}}{${piForm[3]}}$` : `$${sign}${body}$`;
  }

  const complex = s.match(/^(-?\d+)\s*([+-])\s*(\d*)i$/);
  if (complex) {
    const imag = complex[3] ? complex[3] : "";
    return `$${complex[1]} ${complex[2]} ${imag}i$`;
  }

  // Simple algebraic expression / variable term: "6x - 7", "-2x + 5", "x^2"
  if (/^[+-]?(?:\d*[a-zA-Z](?:\^\d+)?)(?:\s*[+-]\s*(?:\d*[a-zA-Z]|\d+(?:\.\d+)?))*$/.test(s)) {
    return `$${s}$`;
  }

  return choice;
}

type BinOp = "+" | "-";
type CmpOp = ">" | "<" | ">=" | "<=" | "=";

type Expr =
  | { k: "num"; v: string }
  | { k: "id"; v: string }
  | { k: "sqrt"; arg: Expr }
  | { k: "neg"; arg: Expr }
  | { k: "add"; op: BinOp; left: Expr; right: Expr }
  | { k: "mul"; factors: Expr[] }
  | { k: "frac"; num: Expr; den: Expr }
  | { k: "pow"; base: Expr; exp: Expr }
  | { k: "group"; expr: Expr }
  | { k: "cmp"; op: CmpOp; left: Expr; right: Expr };

type Tok =
  | { t: "n"; v: string }
  | { t: "id"; v: string }
  | { t: "op"; v: BinOp | "*" | "/" | "^" | CmpOp }
  | { t: "lp" }
  | { t: "rp" };

class PreviewReject extends Error {}

function reject(): never {
  throw new PreviewReject();
}

function normalizeTypedAnswer(raw: string): string {
  return raw
    .replace(/[−–]/g, "-")
    .replace(/[×·⋅]/g, "*")
    .replace(/π/g, "pi")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/√/g, "sqrt");
}

function parensAreBalanced(src: string): boolean {
  let depth = 0;
  for (const ch of src) {
    if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

function tokenize(src: string): Tok[] | null {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i]!;
    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
      i += 1;
      continue;
    }
    if (ch === "(") {
      out.push({ t: "lp" });
      i += 1;
      continue;
    }
    if (ch === ")") {
      out.push({ t: "rp" });
      i += 1;
      continue;
    }
    if (ch === ">" || ch === "<") {
      if (src[i + 1] === "=") {
        out.push({ t: "op", v: ch === ">" ? ">=" : "<=" });
        i += 2;
      } else {
        out.push({ t: "op", v: ch });
        i += 1;
      }
      continue;
    }
    if (ch === "=") {
      if (src[i + 1] === "=") return null;
      out.push({ t: "op", v: "=" });
      i += 1;
      continue;
    }
    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "^") {
      out.push({ t: "op", v: ch });
      i += 1;
      continue;
    }
    if ((ch >= "0" && ch <= "9") || ch === ".") {
      const match = src.slice(i).match(/^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|^\.\d+/);
      if (!match) return null;
      out.push({ t: "n", v: match[0] });
      i += match[0].length;
      continue;
    }
    if ((ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z")) {
      if (src.startsWith("sqrt", i)) {
        out.push({ t: "id", v: "sqrt" });
        i += 4;
        continue;
      }
      if (src.startsWith("pi", i)) {
        out.push({ t: "id", v: "pi" });
        i += 2;
        continue;
      }
      out.push({ t: "id", v: ch });
      i += 1;
      continue;
    }
    return null;
  }
  return out;
}

function parsePreview(tokens: Tok[]): Expr {
  let i = 0;
  const peek = () => tokens[i];

  function consume(): Tok {
    const tok = tokens[i];
    if (!tok) reject();
    i += 1;
    return tok;
  }

  function startsAtom(tok: Tok | undefined): boolean {
    return tok?.t === "n" || tok?.t === "id" || tok?.t === "lp";
  }

  function parseExpr(): Expr {
    const left = parseSum();
    const op = peek();
    if (
      op?.t === "op" &&
      (op.v === ">" || op.v === "<" || op.v === ">=" || op.v === "<=" || op.v === "=")
    ) {
      consume();
      return { k: "cmp", op: op.v, left, right: parseSum() };
    }
    return left;
  }

  function parseSum(): Expr {
    let left = parseProduct();
    for (;;) {
      const op = peek();
      if (op?.t !== "op" || (op.v !== "+" && op.v !== "-")) break;
      consume();
      left = { k: "add", op: op.v, left, right: parseProduct() };
    }
    return left;
  }

  function parseProduct(): Expr {
    let left = parseJuxt();
    for (;;) {
      const op = peek();
      if (op?.t !== "op" || (op.v !== "*" && op.v !== "/")) break;
      consume();
      const right = parseJuxt();
      left =
        op.v === "/"
          ? { k: "frac", num: left, den: right }
          : joinMul(left, right);
    }
    return left;
  }

  function parseJuxt(): Expr {
    let left = parseSigned();
    while (startsAtom(peek())) left = joinMul(left, parseSigned());
    return left;
  }

  function parseSigned(): Expr {
    const tok = peek();
    if (tok?.t === "op" && tok.v === "-") {
      consume();
      return { k: "neg", arg: parseSigned() };
    }
    return parsePow();
  }

  function parsePow(): Expr {
    const base = parsePrimary();
    const tok = peek();
    if (tok?.t === "op" && tok.v === "^") {
      consume();
      return { k: "pow", base, exp: parseSigned() };
    }
    return base;
  }

  function parsePrimary(): Expr {
    const tok = peek();
    if (!tok) reject();
    if (tok.t === "lp") {
      consume();
      if (peek()?.t === "rp") reject();
      const expr = parseExpr();
      if (consume().t !== "rp") reject();
      return { k: "group", expr };
    }
    if (tok.t === "id" && tok.v === "sqrt") {
      consume();
      if (peek()?.t === "lp") {
        consume();
        if (peek()?.t === "rp") reject();
        const arg = parseExpr();
        if (consume().t !== "rp") reject();
        return { k: "sqrt", arg };
      }
      if (!startsAtom(peek())) reject();
      return { k: "sqrt", arg: parsePrimary() };
    }
    if (tok.t === "n" || tok.t === "id") {
      consume();
      return tok.t === "n" ? { k: "num", v: tok.v } : { k: "id", v: tok.v };
    }
    reject();
  }

  const expr = parseExpr();
  if (i !== tokens.length) reject();
  return expr;
}

function joinMul(left: Expr, right: Expr): Expr {
  return {
    k: "mul",
    factors: [
      ...(left.k === "mul" ? left.factors : [left]),
      ...(right.k === "mul" ? right.factors : [right]),
    ],
  };
}

function render(expr: Expr, spaced: boolean): string {
  switch (expr.k) {
    case "num":
      return expr.v;
    case "id":
      return expr.v === "pi" ? "\\pi" : expr.v;
    case "sqrt":
      return `\\sqrt{${render(expr.arg, true)}}`;
    case "neg": {
      const inner = render(expr.arg, false);
      if (expr.arg.k === "add" || expr.arg.k === "cmp" || expr.arg.k === "neg") {
        return `-(${inner})`;
      }
      return `-${inner}`;
    }
    case "group":
      return `(${render(expr.expr, false)})`;
    case "pow": {
      const exp = expr.exp.k === "group" ? expr.exp.expr : expr.exp;
      return `${render(expr.base, false)}^{${render(exp, false)}}`;
    }
    case "mul":
      return expr.factors.reduce((out, factor, index) => {
        if (index === 0) return render(factor, false);
        if (factor.k === "neg") return `${out} \\cdot (${render(factor, false)})`;
        if (factor.k === "num") return `${out} \\cdot ${render(factor, false)}`;
        return out + render(factor, false);
      }, "");
    case "frac":
      if (expr.num.k === "neg") {
        return `-\\frac{${render(expr.num.arg, true)}}{${render(expr.den, true)}}`;
      }
      return `\\frac{${render(expr.num, true)}}{${render(expr.den, true)}}`;
    case "add": {
      const left = render(expr.left, spaced);
      if (expr.right.k === "neg") {
        const wrapped = `(${render(expr.right, false)})`;
        return spaced ? `${left} ${expr.op} ${wrapped}` : `${left}${expr.op}${wrapped}`;
      }
      const right = render(expr.right, false);
      return spaced ? `${left} ${expr.op} ${right}` : `${left}${expr.op}${right}`;
    }
    case "cmp": {
      const op = expr.op === ">=" ? "\\ge" : expr.op === "<=" ? "\\le" : expr.op;
      return `${render(expr.left, true)} ${op} ${render(expr.right, true)}`;
    }
  }
}

/**
 * Live preview for a typed answer. Returns one `$...$` math string, or null
 * while the fragment is empty, partial, or unsafe to render.
 * `formatChoiceToMath` is unchanged and still used for generated choices.
 */
export function previewTypedAnswer(raw: string): string | null {
  if (typeof raw !== "string" || raw.length > 200) return null;
  if (/[$\\{}]/.test(raw)) return null;

  const normalized = normalizeTypedAnswer(raw);
  if (!normalized.trim()) return null;
  if (/\(\s*\)/.test(normalized)) return null;
  if (!parensAreBalanced(normalized)) return null;
  if (/(?:>=|<=|=|[+\-*/^<>])\s*$/.test(normalized)) return null;

  try {
    const tokens = tokenize(normalized);
    if (!tokens || tokens.length === 0) return null;
    const tex = render(parsePreview(tokens), true);
    if (!tex || tex.includes("$")) return null;
    const html = katex.renderToString(tex, { throwOnError: false });
    if (html.includes("katex-error")) return null;
    return `$${tex}$`;
  } catch {
    return null;
  }
}
