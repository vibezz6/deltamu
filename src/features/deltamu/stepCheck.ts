import {
  classifyMathExpressions,
  classifyMathResiduals,
  mathExpressionVariableNames,
  trySplitMathEquation,
} from "./answerCheck";

export type StepCheckResult =
  | { status: "note" }
  | { status: "equivalent"; message: "Equivalent" }
  | { status: "mismatch"; message: "Check this step" };

const EQUIVALENT: StepCheckResult = { status: "equivalent", message: "Equivalent" };
const MISMATCH: StepCheckResult = { status: "mismatch", message: "Check this step" };
const NOTE: StepCheckResult = { status: "note" };

const KNOWN_WORDS = new Set(["sqrt", "abs", "pi"]);

/** English notes such as "subtract 2x". Known function names stay math. */
function looksLikeProse(raw: string): boolean {
  const words = raw.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  return words.some((word) => !KNOWN_WORDS.has(word));
}

function looksLikeInequalityOrPair(raw: string): boolean {
  return /[<>≤≥,]/.test(raw);
}

function relationResult(relation: "equivalent" | "mismatch" | "unparsed"): StepCheckResult {
  if (relation === "equivalent") return EQUIVALENT;
  if (relation === "mismatch") return MISMATCH;
  return NOTE;
}

/**
 * Compare `curr` with the previous non-empty step.
 * Blank, first, prose, partial, inequality, and ordered-pair lines stay quiet.
 */
export function checkStep(prev: string, curr: string): StepCheckResult {
  if (!prev.trim() || !curr.trim()) return NOTE;
  if (looksLikeProse(prev) || looksLikeProse(curr)) return NOTE;
  if (looksLikeInequalityOrPair(prev) || looksLikeInequalityOrPair(curr)) return NOTE;

  const prevEq = trySplitMathEquation(prev);
  const currEq = trySplitMathEquation(curr);

  if (prevEq && currEq) {
    return relationResult(classifyMathResiduals(prevEq, currEq));
  }

  if (prevEq || currEq) {
    const equation = prevEq ?? currEq;
    const other = prevEq ? curr : prev;
    if (!equation || classifyMathResiduals(equation, equation) === "unparsed") return NOTE;
    if (classifyMathExpressions(other, other) === "unparsed") return NOTE;
    return MISMATCH;
  }

  return relationResult(classifyMathExpressions(prev, curr));
}

function isSingleVariableLetter(raw: string): boolean {
  return /^[A-Za-z]$/.test(raw.trim());
}

/**
 * Pull the constant side off `x = 12` / `5 = x`.
 * Variable equations and bare expressions stay as written.
 */
export function extractAnswerFromStep(step: string): string {
  const trimmed = step.trim();
  const equation = trySplitMathEquation(trimmed);
  if (!equation) return trimmed;
  const [lhs, rhs] = equation;
  const leftVars = mathExpressionVariableNames(lhs);
  const rightVars = mathExpressionVariableNames(rhs);
  if (!leftVars || !rightVars) return trimmed;
  if (isSingleVariableLetter(lhs) && rightVars.length === 0) return rhs.trim();
  if (isSingleVariableLetter(rhs) && leftVars.length === 0) return lhs.trim();
  return trimmed;
}
