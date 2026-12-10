import type { DifficultyLevel } from "./difficulty";
import { generatePinned as pinProblem } from "./generators";
import type { GeneratedProblem } from "./types";

/**
 * Learn Quick Check uses worked example 1 at difficulty 1.
 * The first Core problem after Knowledge Point 2 uses worked example 2
 * at difficulty 2. Two of those Core moves are forced families that the
 * random pool never draws.
 */
export const LESSON_TRANSFER_PATTERNS: Record<string, { learn: string; core: string }> = {
  "place-value": { learn: "place-value-hundreds", core: "place-value-expanded" },
  "multi-digit-ops": { learn: "multi-digit-multiply-small", core: "multi-digit-subtract" },
  "order-of-ops": { learn: "order-ops-add-mul", core: "order-ops-parens" },
  "factors-multiples": { learn: "factors-gcf-easy", core: "factors-lcm" },
  "integers-negatives": { learn: "number-line-move-right-small", core: "number-line-move-right" },
  "fraction-meaning": { learn: "simplify-fraction-easy", core: "equivalent-numerator" },
  "fraction-add-sub": { learn: "fraction-add-same", core: "fraction-add-unlike" },
  "fraction-mul-div": { learn: "fraction-multiply-unit", core: "fraction-divide" },
  "decimal-place-ops": { learn: "decimal-add-tenths", core: "decimal-place-multiply" },
  "fractions-decimals-conv": { learn: "fraction-to-decimal-easy", core: "decimal-to-fraction" },
  "signed-arithmetic": { learn: "add-a-negative", core: "negative-product-minus" },
  "ratios-rates": { learn: "unit-rate-speed", core: "unit-rate-hourly" },
  "proportions": { learn: "proportion-double", core: "solve-proportion-scale" },
  "percent-basics": { learn: "percent-of-friendly", core: "percent-of-whole" },
  "percent-change": { learn: "percent-off-ten", core: "percent-discount" },
  "word-problem-modeling": { learn: "rate-times-time", core: "constant-rate-scaling" },
  "exponents-roots": { learn: "square-root-perfect", core: "power-plus-sqrt" },
  "scientific-notation": { learn: "sci-notation-whole-power", core: "sci-notation-expand" },
  "algebra-expressions": { learn: "eval-sum", core: "eval-subtract" },
  "like-terms-distributive": { learn: "combine-like-terms", core: "distribute-linear" },
  "integer-exponents": { learn: "product-of-powers", core: "exponent-laws" },
  "one-step-equations": { learn: "one-step-subtract", core: "one-step-multiply" },
  "two-step-equations": { learn: "two-step-add", core: "two-step-subtract" },
  "multi-step-equations": { learn: "multi-step-both-sides", core: "multi-step-both-sides" },
  "linear-inequalities": { learn: "inequality-positive", core: "inequality-negative" },
  "slope-intercept": { learn: "slope-unit-run", core: "slope-two-points" },
  "linear-systems": { learn: "system-given-y", core: "system-add" },
  "perimeter-area": { learn: "square-perimeter", core: "triangle-area" },
  "circles": { learn: "circle-diameter", core: "circle-circumference" },
  "angles-triangles": { learn: "angle-complement", core: "triangle-third-angle" },
  "pythagorean-theorem": { learn: "pythagorean-hypotenuse-friendly", core: "pythagorean-leg" },
  "stats-probability": { learn: "stats-mean-three", core: "probability-simple" },
  "factoring-quadratics": { learn: "factor-monic-trinomial", core: "factor-monic-trinomial" },
  "graphing-lines": { learn: "graph-equation", core: "graph-read-y" },
  "graphing-systems": { learn: "graph-intersection", core: "graph-intersection" },
  "distance-midpoint": { learn: "horizontal-distance", core: "coordinate-midpoint" },
  "parallel-transversals": { learn: "transversal-corresponding-easy", core: "transversal-consecutive" },
  "similar-triangles": { learn: "similar-double-height", core: "similar-missing-side" },
  "surface-area-volume": { learn: "cube-volume", core: "cylinder-volume" },
  "right-triangle-trig": { learn: "trig-sine-ratio", core: "trig-thirty-sixty-hypotenuse" },
  "polynomial-operations": { learn: "poly-add", core: "poly-difference-of-squares" },
  "quadratic-formula": { learn: "quadratic-discriminant", core: "quadratic-larger-root" },
  "rational-radical-expressions": { learn: "radical-perfect-square", core: "rational-cancel" },
  "exponentials-logarithms": { learn: "exp-evaluate", core: "log-base-2" },
  "complex-numbers": { learn: "complex-scale", core: "complex-add" },
  "sequences-series": { learn: "arithmetic-next", core: "arithmetic-sum" },
  "unit-circle-radians": { learn: "straight-angle-radians", core: "unit-circle-sine" },
  "trig-identities-equations": { learn: "tangent-ratio", core: "double-angle-sine" },
  "function-composition-inverses": { learn: "compose-shifts", core: "inverse-evaluate" },
  "vectors-polar-intro": { learn: "vector-scale", core: "vector-length" },
  "domain-range-asymptotes": { learn: "vertical-asymptote-linear", core: "horizontal-asymptote-ratio" },
  "limits-continuity": { learn: "canceled-limit", core: "limit-polynomial" },
  "derivatives-power-chain": { learn: "power-rule", core: "chain-rule-point" },
  "product-quotient-rules": { learn: "product-rule-linear-quad", core: "product-rule-table-point" },
  "implicit-logarithmic-diff": { learn: "implicit-circle-slope", core: "implicit-ellipse-slope" },
  "lhopital-indeterminate-limits": { learn: "lhopital-exp-zero", core: "lhopital-infinity-quad" },
  "derivative-applications": { learn: "vertex-x", core: "vertex-max-value" },
  "definite-integrals": { learn: "definite-power", core: "definite-power" },
  "u-substitution-integrals": { learn: "usub-linear-shifted-square", core: "usub-linear-scale-du" },
  "related-rates-optimization": { learn: "related-rates-expanding-circle", core: "related-rates-sliding-ladder" },
  "matrix-operations": { learn: "matrix-add-11", core: "matrix-add-entry" },
  "determinants-inverses": { learn: "determinant-diagonal", core: "inverse-entry" },
  "eigenvalues-transformations": { learn: "scalar-eigenvalue", core: "diagonal-transform" },
};

export function generatePinned(
  nodeId: string,
  seed: number,
  difficulty: DifficultyLevel,
  patternId: string,
): GeneratedProblem {
  return pinProblem(nodeId, seed, difficulty, patternId);
}
