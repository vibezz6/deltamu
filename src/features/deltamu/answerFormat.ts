import type { FormatConstraint } from "./types";

const SIMPLIFIED_FRACTION = "Format: simplified fraction";
const DECIMAL = "Format: decimal";
const PLACE_SUM = "Format: expanded sum";
const CANCELED_QUOTIENT = "Format: canceled quotient";
const FACTORED_PRODUCT = "Format: factored product";
const EXPANDED_POLYNOMIAL = "Format: expanded polynomial";
const STANDARD_COMPLEX = "Format: standard form";
const SIMPLIFIED_RADICAL = "Format: simplified radical";
const EXACT_VALUE = "Format: exact value";
const EXACT_RADIAN = "Format: exact radian";
const EVALUATED_EXPONENT = "Format: evaluated exponent";
const EVALUATED_INTEGER = "Format: evaluated number";
const EVALUATED_DECIMAL = "Format: evaluated decimal";
const ORDERED_PAIR = "Format: ordered pair (x, y)";
const VECTOR = "Format: vector ⟨a, b⟩";
const INEQUALITY = "Format: inequality";
const EQUATION = "Format: equation";

function isDelimitedTuple(answer: string, open: string, close: string): boolean {
  const text = answer.trim();
  if (!text.startsWith(open) || !text.endsWith(close) || text.length < open.length + close.length + 1) {
    return false;
  }
  let depth = 0;
  let commas = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === open) depth += 1;
    else if (ch === close) {
      depth -= 1;
      if (depth < 0) return false;
      if (depth === 0 && i !== text.length - 1) return false;
    } else if (ch === "," && depth === 1) commas += 1;
  }
  return depth === 0 && commas === 1;
}

function hasTopLevelComma(answer: string): boolean {
  let depth = 0;
  for (const ch of answer) {
    if (ch === "(" || ch === "[" || ch === "<" || ch === "⟨") depth += 1;
    else if (ch === ")" || ch === "]" || ch === ">" || ch === "⟩") depth = Math.max(0, depth - 1);
    else if (ch === "," && depth === 0) return true;
  }
  return false;
}

/**
 * A non-spoiling format cue. Uses the format constraint and the shape of the
 * canonical answer only — never its digits, variables, or other problem text.
 */
export function describeExpectedFormat(problem: {
  answer: string;
  formatConstraint?: FormatConstraint;
}): string | null {
  if (problem.formatConstraint === "simplified-fraction") return SIMPLIFIED_FRACTION;
  if (problem.formatConstraint === "decimal") return DECIMAL;
  if (problem.formatConstraint === "place-sum") return PLACE_SUM;
  if (problem.formatConstraint === "canceled-quotient") return CANCELED_QUOTIENT;
  if (problem.formatConstraint === "factored-product") return FACTORED_PRODUCT;
  if (problem.formatConstraint === "expanded-polynomial") return EXPANDED_POLYNOMIAL;
  if (problem.formatConstraint === "standard-complex") return STANDARD_COMPLEX;
  if (problem.formatConstraint === "simplified-radical") return SIMPLIFIED_RADICAL;
  if (problem.formatConstraint === "exact-trig") return EXACT_VALUE;
  if (problem.formatConstraint === "exact-radian") return EXACT_RADIAN;
  if (problem.formatConstraint === "evaluated-exponent") return EVALUATED_EXPONENT;
  if (problem.formatConstraint === "evaluated-integer") return EVALUATED_INTEGER;
  if (problem.formatConstraint === "evaluated-decimal") return EVALUATED_DECIMAL;

  const answer = typeof problem.answer === "string" ? problem.answer : "";
  if (isDelimitedTuple(answer, "(", ")")) return ORDERED_PAIR;
  if (isDelimitedTuple(answer, "<", ">") || isDelimitedTuple(answer, "⟨", "⟩")) return VECTOR;
  if (!hasTopLevelComma(answer) && />=|<=|≥|≤|>|</.test(answer)) return INEQUALITY;
  if (answer.replace(/>=|<=|≥|≤/g, "").includes("=")) return EQUATION;
  return null;
}
