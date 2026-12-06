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
