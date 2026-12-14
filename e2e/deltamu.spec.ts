import { expect, test, type Locator, type Page } from "@playwright/test";

async function promptText(page: Page): Promise<string> {
  return page.locator("section div.text-lg").first().evaluate((el) => {
    const clone = el.cloneNode(true) as HTMLElement;
    clone.querySelectorAll(".katex-mathml").forEach((node) => node.remove());
    return (clone.textContent || "").replace(/\s+/g, " ").trim();
  });
}

/** Expanded-form prompts ask for the place sum of one 3- or 4-digit integer. */
async function readExpandedSum(page: Page): Promise<{ collapsed: string; expanded: string }> {
  const text = await promptText(page);
  if (!/expanded form/i.test(text)) throw new Error(`Expected expanded form: ${text}`);
  const match = text.match(/\d[\d,]*/);
  if (!match) throw new Error(`No integer in expanded prompt: ${text}`);
  const collapsed = match[0]!.replace(/,/g, "");
  const terms: string[] = [];
  for (let i = 0; i < collapsed.length; i += 1) {
    const digit = Number(collapsed[i]);
    if (digit === 0) continue;
    terms.push(String(digit * 10 ** (collapsed.length - 1 - i)));
  }
  if (terms.length < 2) throw new Error(`Not an expanded place sum: ${text}`);
  return { collapsed, expanded: terms.join(" + ") };
}

/** Core unlike-denominator sums ask for the reduced total and reject its double. */
async function readUnlikeFractionSum(page: Page): Promise<{ ans: string; doubled: string }> {
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const fracs = [...source.matchAll(/\\frac\{(\d+)\}\{(\d+)\}/g)];
  if (fracs.length !== 2) throw new Error(`Unparsed fraction sum: ${source}`);
  let numerator = Number(fracs[0]![1]) * Number(fracs[1]![2]) + Number(fracs[1]![1]) * Number(fracs[0]![2]);
  let denominator = Number(fracs[0]![2]) * Number(fracs[1]![2]);
  let x = numerator;
  let y = denominator;
  while (y !== 0) {
    const next = x % y;
    x = y;
    y = next;
  }
  const divisor = x || 1;
  numerator /= divisor;
  denominator /= divisor;
  const ans = denominator === 1 ? String(numerator) : `${numerator}/${denominator}`;
  const doubled = denominator === 1 ? `${numerator * 2}/2` : `${numerator * 2}/${denominator * 2}`;
  return { ans, doubled };
}

/** Warm-up fraction prompts ask for a fraction in lowest terms. */
async function readSimplifiedFraction(page: Page): Promise<string> {
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const match = tex.join(" ").match(/\\frac\{(\d+)\}\{(\d+)\}/);
  if (!match) throw new Error(`Unparsed fraction prompt: ${tex.join(" | ")}`);
  let numerator = Number(match[1]);
  let denominator = Number(match[2]);
  let x = numerator;
  let y = denominator;
  while (y !== 0) {
    const next = x % y;
    x = y;
    y = next;
  }
  const divisor = x || 1;
  numerator /= divisor;
  denominator /= divisor;
  return `${numerator}/${denominator}`;
}

/** Closed-interval extremum prompts ask for the absolute max or min of x^2 - sx + c on [0, s + 1]. */
async function readIntervalExtremum(page: Page): Promise<{ criticalX: string; answer: string }> {
  const text = await promptText(page);
  const ask = text.match(/absolute (maximum|minimum)/i);
  if (!ask || !/closed interval/i.test(text)) {
    throw new Error(`Expected a closed-interval extremum: ${text}`);
  }
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const fn = source.match(/x\^\{?2\}?\s*-\s*(\d+)x\s*\+\s*(\d+)/);
  const bounds = source.match(/\[\s*0\s*,\s*(\d+)\s*\]/);
  if (!fn || !bounds) throw new Error(`Unparsed interval extremum: ${source}`);
  const s = Number(fn[1]);
  const c = Number(fn[2]);
  const right = Number(bounds[1]);
  if (c !== (s * s) / 4 + s / 2 + 1) throw new Error(`Constant does not match s: ${source}`);
  if (right !== s + 1) throw new Error(`Right endpoint does not match s: ${source}`);
  const criticalVal = s / 2 + 1;
  const rightVal = right * right - s * right + c;
  const askMax = ask[1]!.toLowerCase() === "maximum";
  return {
    criticalX: String(s / 2),
    answer: String(askMax ? rightVal : criticalVal),
  };
}

/** Both-bounds FTC prompts ask for b^{n+1} - a^{n+1} with a nonzero lower limit. */
async function readBothBoundsIntegral(
  page: Page,
): Promise<{ exact: string; unfinished: string }> {
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/\\int_\{(\d+)\}\^\{(\d+)\} (\d+)x(?:\^(\d+))?\\,dx/);
  if (!match) throw new Error(`Unparsed both-bounds integral: ${source}`);
  const lower = Number(match[1]);
  const upper = Number(match[2]);
  const coeff = Number(match[3]);
  const power = match[4] ? Number(match[4]) : 1;
  if (lower === 0) throw new Error(`Lower limit is zero: ${source}`);
  if (coeff !== power + 1) throw new Error(`Integrand coefficient is not the new exponent: ${source}`);
  return {
    exact: String(upper ** (power + 1) - lower ** (power + 1)),
    unfinished: `${upper}^${power + 1}-${lower}^${power + 1}`,
  };
}

/** Warm-up radical prompts ask for the whole-number root of a perfect square. */
async function readPerfectSquareRoot(page: Page): Promise<string> {
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/\\sqrt\{(\d+)\}/);
  if (!match) throw new Error(`Unparsed perfect-square prompt: ${source}`);
  const inside = Number(match[1]);
  const root = Math.sqrt(inside);
  if (!Number.isInteger(root)) throw new Error(`Not a perfect square: ${source}`);
  return String(root);
}

/** Warm-up factoring prompts ask for (x + p)(x + q) of x^2 + bx + c. */
async function readFactoringWarmup(page: Page): Promise<{ expanded: string; factored: string }> {
  const text = await promptText(page);
  if (!/^Factor /i.test(text)) throw new Error(`Expected a factor prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/x\^\{?2\}?\s*\+\s*(\d+)x\s*\+\s*(\d+)/);
  if (!match) throw new Error(`Unparsed factoring warmup: ${source}`);
  const b = Number(match[1]);
  const c = Number(match[2]);
  let p = 0;
  let q = 0;
  for (let i = 1; i <= c; i += 1) {
    if (c % i !== 0) continue;
    if (i + c / i === b) {
      p = i;
      q = c / i;
      break;
    }
  }
  if (p < 1 || q < 1) throw new Error(`No positive factor pair for ${source}`);
  const [lo, hi] = p <= q ? [p, q] : [q, p];
  return {
    expanded: `x^2 + ${b}x + ${c}`,
    factored: `(x + ${lo})(x + ${hi})`,
  };
}

/** Warm-up polynomial prompts ask for the sum of two linear polynomials. */
async function readPolyAdd(page: Page): Promise<string> {
  const text = await promptText(page);
  if (!/^Add /i.test(text)) throw new Error(`Expected a polynomial sum: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/\((\d*)x\s*\+\s*(\d+)\)\s*\+\s*\((\d*)x\s*\+\s*(\d+)\)/);
  if (!match) throw new Error(`Unparsed polynomial sum: ${source}`);
  const left = Number(match[1] || "1") + Number(match[3] || "1");
  const constant = Number(match[2]) + Number(match[4]);
  return `${left === 1 ? "x" : `${left}x`} + ${constant}`;
}

/** Core radical prompts ask for √(k²n) written as k√n. */
async function readSimplifiedRadical(page: Page): Promise<{ unsimplified: string; simplified: string }> {
  const text = await promptText(page);
  if (!/exact radical/i.test(text)) throw new Error(`Expected a radical simplify prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/\\sqrt\{(\d+)\}/);
  if (!match) throw new Error(`Unparsed radical simplify: ${source}`);
  let radicand = Number(match[1]);
  let coeff = 1;
  for (let factor = 2; factor * factor <= radicand; factor += 1) {
    while (radicand % (factor * factor) === 0) {
      radicand /= factor * factor;
      coeff *= factor;
    }
  }
  if (coeff < 2 || radicand < 2) throw new Error(`Not a simplified radical: ${source}`);
  return {
    unsimplified: `sqrt(${match[1]})`,
    simplified: `${coeff}√${radicand}`,
  };
}

/** Warm-up limit prompts ask for the value of mx + b at x = a. A missing slope is 1. */
async function readLimitPolynomialWarmup(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/Evaluate/i.test(text)) throw new Error(`Expected a limit prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/\\lim_\{x \\to (\d+)\} \((?:(\d+)x|x) \+ (\d+)\)/);
  if (!match?.[1] || !match[3]) throw new Error(`Unparsed limit prompt: ${source}`);
  const a = Number(match[1]);
  const m = match[2] ? Number(match[2]) : 1;
  const b = Number(match[3]);
  return { unfinished: `${m}*${a}+${b}`, simplified: String(m * a + b) };
}

/** Warm-up one-step prompts ask for x in x − b = rhs. The unfinished sum is rhs + b. */
async function readOneStepSubtractWarmup(
  page: Page,
): Promise<{ unfinished: string; equation: string; answer: string; b: number; rhs: number }> {
  const text = await promptText(page);
  if (!/Solve for/i.test(text)) throw new Error(`Expected a one-step prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/x\s*-\s*(\d+)\s*=\s*(\d+)/);
  if (!match?.[1] || !match[2]) throw new Error(`Unparsed one-step subtract: ${source}`);
  const b = Number(match[1]);
  const rhs = Number(match[2]);
  const answer = String(rhs + b);
  return { unfinished: `${rhs}+${b}`, equation: `x = ${answer}`, answer, b, rhs };
}

/** Warm-up order-of-ops prompts ask for the value of a + b × c. */
async function readOrderOfOpsWarmup(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/Evaluate/i.test(text)) throw new Error(`Expected an order-of-ops prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/(\d+)\s*\+\s*(\d+)\s*\\times\s*(\d+)/);
  if (!match?.[1] || !match[2] || !match[3]) throw new Error(`Unparsed order-of-ops prompt: ${source}`);
  const a = Number(match[1]);
  const b = Number(match[2]);
  const c = Number(match[3]);
  return { unfinished: `${a}+${b}*${c}`, simplified: String(a + b * c) };
}

/** Warm-up signed-arithmetic prompts ask for the value of a + (-b). */
async function readSignedArithmeticWarmup(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/Evaluate/i.test(text)) throw new Error(`Expected a signed-arithmetic prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/(\d+)\s*\+\s*\(\s*-(\d+)\s*\)/);
  if (!match?.[1] || !match[2]) throw new Error(`Unparsed signed-arithmetic prompt: ${source}`);
  const a = Number(match[1]);
  const b = Number(match[2]);
  return { unfinished: `${a}+(-${b})`, simplified: String(a - b) };
}

/** Warm-up multi-digit prompts ask for the value of a × b or a − b. */
async function readMultiDigitWarmup(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/Compute/i.test(text)) throw new Error(`Expected a multi-digit prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const product = source.match(/(\d+)\s*\\times\s*(\d+)/);
  if (product?.[1] && product[2]) {
    const a = Number(product[1]);
    const b = Number(product[2]);
    return { unfinished: `${a}*${b}`, simplified: String(a * b) };
  }
  const difference = source.match(/(\d+)\s*-\s*(\d+)/);
  if (difference?.[1] && difference[2]) {
    const a = Number(difference[1]);
    const b = Number(difference[2]);
    return { unfinished: `${a}-${b}`, simplified: String(a - b) };
  }
  throw new Error(`Unparsed multi-digit prompt: ${source}`);
}

/** Warm-up percent prompts ask what percent of a whole is. */
async function readPercentBasicsWarmup(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/What is/i.test(text)) throw new Error(`Expected a percent prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/(\d+)\\%[\s\S]*?(\d+)/);
  if (!match?.[1] || !match[2]) throw new Error(`Unparsed percent prompt: ${source}`);
  const pct = Number(match[1]);
  const whole = Number(match[2]);
  return {
    unfinished: pct === 50 ? `${whole}/2` : `${whole}/10`,
    simplified: String((pct * whole) / 100),
  };
}

/** Warm-up algebra expression prompts ask for the value of x + added. */
async function readAlgebraExpressionsWarmup(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/Evaluate/i.test(text)) throw new Error(`Expected an algebra expressions prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const addedMatch = source.match(/x\s*\+\s*(\d+)/);
  const valueMatch = source.match(/x\s*=\s*(\d+)/);
  if (!addedMatch?.[1] || !valueMatch?.[1]) {
    throw new Error(`Unparsed algebra expressions prompt: ${source}`);
  }
  const added = Number(addedMatch[1]);
  const x = Number(valueMatch[1]);
  return { unfinished: `${x}+${added}`, simplified: String(x + added) };
}

/** Warm-up decimal place-value prompts ask for the value of 0.a + 0.b. */
async function readDecimalPlaceOpsWarmup(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/Compute/i.test(text)) throw new Error(`Expected a decimal place-value prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/0\.(\d)\s*\+\s*0\.(\d)/);
  if (!match?.[1] || !match[2]) throw new Error(`Unparsed decimal place-value prompt: ${source}`);
  const a = Number(match[1]);
  const b = Number(match[2]);
  return {
    unfinished: `0.${a}+0.${b}`,
    simplified: `${Math.trunc((a + b) / 10)}.${(a + b) % 10}`,
  };
}

/** Core circle prompts ask for area or circumference with π ≈ 3.14. */
async function readCircleCorePrompt(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/r\s*=\s*(\d+)/);
  if (!match?.[1]) throw new Error(`Unparsed circle prompt: ${source}`);
  const r = Number(match[1]);
  if (/circumference/i.test(text)) {
    return {
      unfinished: `2*3.14*${r}`,
      simplified: String(Number((2 * 3.14 * r).toFixed(2))),
    };
  }
  if (/area/i.test(text)) {
    return {
      unfinished: `3.14*${r}*${r}`,
      simplified: String(Number((3.14 * r * r).toFixed(2))),
    };
  }
  throw new Error(`Expected an area or circumference prompt: ${text}`);
}

/** Warm-up circle prompts ask for the diameter, twice the given radius. */
async function readCircleDiameterWarmup(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/diameter/i.test(text) || !/radius/i.test(text)) {
    throw new Error(`Expected a circle diameter prompt: ${text}`);
  }
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/(\d+)/);
  if (!match?.[1]) throw new Error(`Unparsed circle diameter prompt: ${source || text}`);
  const radius = Number(match[1]);
  return { unfinished: `2*${radius}`, simplified: String(radius * 2) };
}

/** Warm-up cube prompts ask for the volume, the side length cubed. */
async function readCubeVolumeWarmup(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/cube/i.test(text) || !/volume/i.test(text)) {
    throw new Error(`Expected a cube volume prompt: ${text}`);
  }
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/(\d+)/);
  if (!match?.[1]) throw new Error(`Unparsed cube volume prompt: ${source || text}`);
  const side = Number(match[1]);
  return { unfinished: `${side}^3`, simplified: String(side ** 3) };
}

/** Warm-up scientific notation prompts ask for a whole power of ten as an integer. */
async function readScientificWholePower(
  page: Page,
): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/whole number/i.test(text)) throw new Error(`Expected a scientific-notation prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/(\d+)\s*\\times\s*10\^\{(\d+)\}/);
  if (!match?.[1] || !match[2]) throw new Error(`Unparsed scientific-notation prompt: ${source || text}`);
  const coeff = Number(match[1]);
  const exp = Number(match[2]);
  return { unfinished: `${coeff}*10^${exp}`, simplified: String(coeff * 10 ** exp) };
}

/** Warm-up sequence prompts ask for the next term of an arithmetic sequence. */
async function readArithmeticNext(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  const match = text.match(/starts at\s+(\d+)\s+and adds\s+(\d+)/i);
  if (!match?.[1] || !match[2]) throw new Error(`Expected an arithmetic-next prompt: ${text}`);
  const start = Number(match[1]);
  const difference = Number(match[2]);
  return { unfinished: `${start}+${difference}`, simplified: String(start + difference) };
}

/** Warm-up exponents-roots prompts ask for the value of a perfect square root. */
async function readExponentsRootsWarmup(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/Evaluate/i.test(text)) throw new Error(`Expected an exponents-roots prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/\\sqrt\{(\d+)\}/);
  if (!match?.[1]) throw new Error(`Unparsed exponents-roots prompt: ${source}`);
  const sq = Number(match[1]);
  const root = Math.round(Math.sqrt(sq));
  if (root * root !== sq) throw new Error(`Not a perfect square: ${source}`);
  return { unfinished: `sqrt(${sq})`, simplified: String(root) };
}

/** Warm-up exponential prompts ask for the value of c · 2^2. */
async function readExponentialWarmup(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/Evaluate/i.test(text)) throw new Error(`Expected an exponential prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/(\d+)\s*\\cdot\s*2\^\{2\}/);
  if (!match?.[1]) throw new Error(`Unparsed exponential prompt: ${source}`);
  const coeff = Number(match[1]);
  return { unfinished: `${coeff}*2^2`, simplified: String(coeff * 4) };
}

/** Warm-up quadratic prompts ask for the discriminant of x^2 + bx + c = 0. */
async function readQuadraticDiscriminantWarmup(
  page: Page,
): Promise<{ unfinished: string; disc: string }> {
  const text = await promptText(page);
  if (!/discriminant/i.test(text)) throw new Error(`Expected a discriminant prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(
    /x\^\{?2\}?(?:\s*([+-])\s*(?:(\d+)x|x))?\s*([+-])\s*(\d+)\s*=\s*0/,
  );
  if (!match) throw new Error(`Unparsed discriminant: ${source}`);
  const b = match[1] ? (match[1] === "-" ? -1 : 1) * (match[2] ? Number(match[2]) : 1) : 0;
  const c = (match[3] === "-" ? -1 : 1) * Number(match[4]);
  return { unfinished: `(${b})^2-4*(${c})`, disc: String(b * b - 4 * c) };
}

/** Warm-up matrix prompts ask for the sum of the two (1,1) entries. */
async function readMatrixAdd11Warmup(page: Page): Promise<{ unfinished: string; sum: string }> {
  const text = await promptText(page);
  if (!/entry/i.test(text)) throw new Error(`Expected a matrix entry prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const matrices = [
    ...source.matchAll(
      /\\begin\{pmatrix\}\s*(-?\d+)\s*&\s*(-?\d+)\s*\\\\\s*(-?\d+)\s*&\s*(-?\d+)\s*\\end\{pmatrix\}/g,
    ),
  ];
  if (matrices.length < 2) throw new Error(`Unparsed matrix sum: ${source}`);
  const a = Number(matrices[0]?.[1]);
  const e = Number(matrices[1]?.[1]);
  return { unfinished: `${a}+${e}`, sum: String(a + e) };
}

/** Warm-up exponent prompts ask for the combined exponent of x^p * x^q. */
async function readProductOfPowers(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/exponent of/i.test(text)) throw new Error(`Expected an exponent prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const powers = [...source.matchAll(/x\^\{(\d+)\}/g)];
  if (powers.length < 2) throw new Error(`Unparsed product of powers: ${source}`);
  const left = Number(powers[0]?.[1]);
  const right = Number(powers[1]?.[1]);
  return { unfinished: `${left}+${right}`, simplified: String(left + right) };
}

/** Warm-up radian prompts ask for 180° or 360° as a reduced multiple of pi. */
async function readStraightRadians(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/radians/i.test(text)) throw new Error(`Expected a radian prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/(\d+)\^/);
  if (!match) throw new Error(`Unparsed radian prompt: ${source}`);
  if (match[1] === "180") return { unfinished: "2pi/2", simplified: "pi" };
  if (match[1] === "360") return { unfinished: "4pi/2", simplified: "2pi" };
  throw new Error(`Unexpected warm-up angle: ${source}`);
}

/** Core unit-circle prompts ask for sin or cos of an exact special angle. */
async function readExactTrig(page: Page): Promise<{ unfinished: string; simplified: string }> {
  const text = await promptText(page);
  if (!/(sin|cos)/i.test(text)) throw new Error(`Expected a sine or cosine prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const call = source.match(/\\(sin|cos)\\left\((.+?)\\right\)/);
  if (!call) throw new Error(`Unparsed exact trig prompt: ${source}`);
  const askSin = call[1] === "sin";
  const angles: Array<[string, { sin: string; cos: string }]> = [
    ["2\\pi/3", { sin: "sqrt(3)/2", cos: "-1/2" }],
    ["3\\pi/2", { sin: "-1", cos: "0" }],
    ["2\\pi", { sin: "0", cos: "1" }],
    ["\\pi/6", { sin: "1/2", cos: "sqrt(3)/2" }],
    ["\\pi/4", { sin: "sqrt(2)/2", cos: "sqrt(2)/2" }],
    ["\\pi/3", { sin: "sqrt(3)/2", cos: "1/2" }],
    ["\\pi/2", { sin: "1", cos: "0" }],
    ["\\pi", { sin: "0", cos: "-1" }],
  ];
  const angle = angles.find(([token]) => call[2] === token);
  if (!angle) throw new Error(`Unparsed exact angle: ${call[2]}`);
  const simplified = askSin ? angle[1].sin : angle[1].cos;
  const unfinishedByValue: Record<string, string> = {
    "0": "0.0",
    "1": "1.0",
    "-1": "-1.0",
    "1/2": "0.5",
    "-1/2": "-0.5",
    "sqrt(2)/2": "sqrt(8)/4",
    "sqrt(3)/2": "sqrt(12)/4",
  };
  const unfinished = unfinishedByValue[simplified];
  if (!unfinished) throw new Error(`No unfinished form for ${simplified}`);
  return { unfinished, simplified };
}

/** Warm-up inequality prompts ask for x < bound from ax < rhs. */
async function readPositiveInequality(page: Page): Promise<{ bound: number; flipped: string; solution: string }> {
  const text = await promptText(page);
  if (!/inequality/i.test(text)) throw new Error(`Expected an inequality prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/(\d+)x\s*<\s*(\d+)/);
  if (!match) throw new Error(`Unparsed positive inequality: ${source}`);
  const a = Number(match[1]);
  const rhs = Number(match[2]);
  if (a === 0 || rhs % a !== 0) throw new Error(`Non-integer bound: ${source}`);
  const bound = rhs / a;
  return { bound, flipped: `x > ${bound}`, solution: `x < ${bound}` };
}

/** Warm-up angle prompts ask for the complement of a given degree measure. */
async function readComplementAngle(page: Page): Promise<{ supplement: string; complement: number }> {
  const text = await promptText(page);
  if (!/complement/i.test(text)) throw new Error(`Expected a complement prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/(\d+)\s*\^(?:\{\s*\\circ\s*\}|\\circ)/);
  if (!match) throw new Error(`Unparsed complement prompt: ${source}`);
  const given = Number(match[1]);
  return { supplement: String(180 - given), complement: 90 - given };
}

/** Warm-up composition prompts ask for f(x) = x + a and g(x) = x + b. */
async function readShiftComposition(page: Page): Promise<string> {
  const text = await promptText(page);
  if (!/f\(g\(x\)\)/i.test(text)) throw new Error(`Expected a composition prompt: ${text}`);
  if (/1x/.test(text)) throw new Error(`Unit slope still printed as 1x: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  if (/1x/.test(source)) throw new Error(`Unit slope still printed as 1x: ${source}`);
  const shifts = [...source.matchAll(/x \+ (\d+)/g)];
  if (shifts.length !== 2) throw new Error(`Unparsed shift composition: ${source}`);
  return `x + ${Number(shifts[0]?.[1]) + Number(shifts[1]?.[1])}`;
}

/** Warm-up complex prompts ask for k(a + bi) written as a + bi. */
async function readComplexScale(page: Page): Promise<{ unsimplified: string; simplified: string }> {
  const text = await promptText(page);
  const visible = text.match(/Write (\d+)\((\d+)\+(\d+)i\) in the form a\+bi/i);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const annotated = source.match(/(\d+)\((\d+)\s*\+\s*(\d+)i\)/);
  const match = visible ?? annotated;
  if (!match) throw new Error(`Unparsed complex scale: ${text} :: ${source}`);
  const k = Number(match[1]);
  const real = Number(match[2]);
  const imag = Number(match[3]);
  return {
    unsimplified: `${k}(${real}+${imag}i)`,
    simplified: `${k * real} + ${k * imag}i`,
  };
}

/** Mastery-check prompts ask for the expanded form of (2x + p)(x + q). */
async function readNonmonicExpand(page: Page): Promise<{ product: string; expanded: string }> {
  const text = await promptText(page);
  if (!/^Expand /i.test(text)) throw new Error(`Expected an expand prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/\(2x\s*\+\s*(\d+)\)\s*\(x\s*\+\s*(\d+)\)/);
  if (!match) throw new Error(`Unparsed nonmonic expand: ${source}`);
  const p = Number(match[1]);
  const q = Number(match[2]);
  const middle = 2 * q + p;
  return {
    product: `(2x + ${p})(x + ${q})`,
    expanded: `2x^2 + ${middle}x + ${p * q}`,
  };
}

/** Core difference-of-squares prompts ask for (x - n)(x + n) of x^2 - n^2. */
async function readDifferenceOfSquares(page: Page): Promise<{ unfactored: string; factored: string }> {
  const text = await promptText(page);
  if (!/^Factor /i.test(text)) throw new Error(`Expected a factor prompt: ${text}`);
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/x\^\{?2\}?\s*-\s*(\d+)/);
  if (!match) throw new Error(`Unparsed difference of squares: ${source}`);
  const square = Number(match[1]);
  const n = Math.sqrt(square);
  if (!Number.isInteger(n)) throw new Error(`Not a perfect square: ${source}`);
  return {
    unfactored: `x^2 - ${square}`,
    factored: `(x - ${n})(x + ${n})`,
  };
}

/** Core rational-cancel prompts ask for (x^2 - p^2)/(x - p) simplified to x + p. */
async function readRationalCancel(page: Page): Promise<{ unsimplified: string; simplified: string }> {
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/\\d?frac\{x\^2\s*-\s*(\d+)\}\{x\s*-\s*(\d+)\}/);
  if (!match) throw new Error(`Unparsed rational-cancel prompt: ${source}`);
  const square = Number(match[1]);
  const p = Number(match[2]);
  if (square !== p * p) throw new Error(`Numerator is not a square: ${source}`);
  return {
    unsimplified: `(x^2 - ${square})/(x - ${p})`,
    simplified: `x + ${p}`,
  };
}

/** Place-value prompts ask for one digit's value inside a 4-digit number. */
async function readPlaceValueAnswer(page: Page): Promise<string> {
  const text = await promptText(page);
  const match = text.match(/digit\s+(\d)\s+in\s+([0-9][0-9,\s]*[0-9]|[0-9])/i);
  if (!match) throw new Error(`Unparsed place-value prompt: ${text}`);
  const digit = match[1]!;
  const num = match[2]!.replace(/[,\s]/g, "");
  const index = num.indexOf(digit);
  if (index < 0) throw new Error(`Digit ${digit} missing from ${text}`);
  return String(Number(digit) * 10 ** (num.length - 1 - index));
}

/** Warm-up place value asks for one digit's value. The unfinished product is digit × place. */
async function readPlaceValueWarmup(page: Page): Promise<{ expression: string; value: string }> {
  const text = await promptText(page);
  const match = text.match(/digit\s+(\d)\s+in\s+([0-9][0-9,\s]*[0-9]|[0-9])/i);
  if (!match) throw new Error(`Unparsed place-value prompt: ${text}`);
  const digit = match[1]!;
  const num = match[2]!.replace(/[,\s]/g, "");
  const index = num.indexOf(digit);
  if (index < 0) throw new Error(`Digit ${digit} missing from ${text}`);
  const place = 10 ** (num.length - 1 - index);
  return { expression: `${digit}*${place}`, value: String(Number(digit) * place) };
}

/** Rate-times-time warm-up asks for speed × hours. */
async function readRateTimesTime(page: Page): Promise<{ expression: string; distance: string }> {
  const text = await promptText(page);
  const match = text.match(/(\d+)\s+miles per hour[\s\S]*?(\d+)\s+hours/i);
  if (!match) throw new Error(`Unparsed rate-times-time prompt: ${text}`);
  const speed = Number(match[1]);
  const hours = Number(match[2]);
  return { expression: `${speed}*${hours}`, distance: String(speed * hours) };
}

/** Slope warm-up passes through (0, b) and (1, y1), so the unfinished slope is y1-b. */
async function readSlopeUnitRun(page: Page): Promise<{ expression: string; slope: string }> {
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/\(0,\s*(\d+)\)[\s\S]*\(1,\s*(\d+)\)/);
  if (!match) throw new Error(`Unparsed slope-unit-run prompt: ${source}`);
  const b = Number(match[1]);
  const y1 = Number(match[2]);
  return { expression: `${y1}-${b}`, slope: String(y1 - b) };
}

/** Linear-systems warm-up gives y = b and x + y = sum, so the unfinished x is sum-b. */
async function readSystemGivenY(page: Page): Promise<{ expression: string; x: string }> {
  const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
  const source = tex.join(" ");
  const match = source.match(/y\s*=\s*(\d+)[\s\S]*x\s*\+\s*y\s*=\s*(\d+)/);
  if (!match) throw new Error(`Unparsed system-given-y prompt: ${source}`);
  const y = Number(match[1]);
  const sum = Number(match[2]);
  return { expression: `${sum}-${y}`, x: String(sum - y) };
}

/**
 * multi-digit-ops is either `Compute a × b` or `Compute a − b`.
 * Read the visible prompt so the answer matches whatever the generator drew.
 */
async function readMultiDigitAnswer(page: Page): Promise<string> {
  const text = await promptText(page);
  const product = text.match(/(\d[\d,]*)\s*[×x*]\s*(\d[\d,]*)/);
  if (product) {
    return String(Number(product[1]!.replace(/,/g, "")) * Number(product[2]!.replace(/,/g, "")));
  }
  const difference = text.match(/(\d[\d,]*)\s*[−–-]\s*(\d[\d,]*)/);
  if (difference) {
    return String(Number(difference[1]!.replace(/,/g, "")) - Number(difference[2]!.replace(/,/g, "")));
  }
  throw new Error(`Unparsed multi-digit-ops prompt: ${text}`);
}

async function pageOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

/** Layout of the live answer preview: scrollbar thumb and whether `.mfrac` is inside the box. */
async function answerPreviewLayout(preview: Locator) {
  return preview.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const frac = el.querySelector(".mfrac");
    const fracBox = frac?.getBoundingClientRect();
    const unclipped =
      !!fracBox &&
      fracBox.height > 0 &&
      fracBox.width > 0 &&
      fracBox.top >= box.top - 1 &&
      fracBox.bottom <= box.bottom + 1 &&
      fracBox.left >= box.left - 1 &&
      fracBox.right <= box.right + 1;
    const style = getComputedStyle(el);
    return {
      overflowY: style.overflowY,
      verticalScrollbar: (el instanceof HTMLElement ? el.offsetWidth : el.clientWidth) - el.clientWidth,
      unclipped,
    };
  });
}

/** Metric readouts must wrap inside the narrowed Scratchpad column, never ellipsize. */
async function expectMetricFits(scope: Locator, text: string): Promise<void> {
  const cell = scope.locator("dd", { hasText: text });
  await expect(cell).toHaveCount(1);
  const fit = await cell.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      textOverflow: style.textOverflow,
    };
  });
  expect(fit.scrollWidth).toBeLessThanOrEqual(fit.clientWidth + 1);
  expect(fit.textOverflow).not.toBe("ellipsis");
}

/**
 * Controlled range inputs can drop Playwright's fill while a session route is
 * still compiling. Set the value through the native setter so React hears it,
 * and retry until the lab label catches up.
 */
async function fillRange(slider: Locator, value: string, region: Locator, text: string) {
  await expect(async () => {
    await slider.evaluate((el, next) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
      setter?.call(el, next);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }, value);
    await expect(region).toContainText(text, { timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
}

function knowledgeStrip(page: Page) {
  return page.getByRole("navigation", { name: "Knowledge points" });
}

function trackConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

async function seedLessonMastery(page: Page, nodeId: string, masteryScore: number) {
  const now = Date.now();
  await page.addInitScript((saved) => {
    localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
  }, {
    version: 1,
    dailyGoalXp: 50,
    diagnosticCompletedAt: now,
    mastery: {
      [nodeId]: {
        nodeId,
        status: "learning",
        masteryScore,
        stabilityDays: 2,
        reps: 3,
        lapses: 0,
        lastReviewedAt: now,
        dueAt: now + 86_400_000,
        avgResponseMs: 4000,
        updatedAt: now,
        everMastered: false,
      },
    },
    events: [],
    mistakeHistory: [],
    updatedAt: now,
  });
}

async function expectPointCurrent(page: Page, point: 1 | 2 | 3) {
  const strip = knowledgeStrip(page);
  const items = strip.getByRole("listitem");
  await expect(items).toHaveText(["Point 1", "Point 2", "Point 3"]);
  await expect(items.nth(point - 1)).toHaveAttribute("aria-current", "step");
  for (let index = 0; index < 3; index += 1) {
    if (index === point - 1) continue;
    await expect(items.nth(index)).not.toHaveAttribute("aria-current", "step");
  }
  await expect(strip.getByText("Core", { exact: true })).toHaveCount(0);
  await expect(strip.getByText("Warm-up", { exact: true })).toHaveCount(0);
  await expect(strip.getByText("Mastery check", { exact: true })).toHaveCount(0);
}

function unexpectedConsoleErrors(errors: string[]): string[] {
  return errors.filter((error) => !error.includes("hydrated but some attributes"));
}

async function expectQuietSession(page: Page) {
  for (const size of [
    { width: 1280, height: 800 },
    { width: 375, height: 800 },
  ]) {
    await page.setViewportSize(size);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
    expect(await page.locator("body").innerText()).not.toContain("$");
  }
}

async function revealSyllabus(page: Page) {
  const peek = page.getByRole("switch", { name: "Peek Full Syllabus" });
  if ((await peek.getAttribute("aria-checked")) !== "true") {
    await peek.click();
  }
  await expect(peek).toHaveAttribute("aria-checked", "true");
}

async function phantomMapEdges(page: Page): Promise<number> {
  return page.locator("svg.pointer-events-none.absolute path").evaluateAll((paths) => {
    return paths.filter((path) => {
      const d = path.getAttribute("d") ?? "";
      const nums = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
      return nums.length === 0 || nums.some((n) => !Number.isFinite(n) || n < -1);
    }).length;
  });
}

async function scratchpadPixels(page: Page): Promise<number> {
  return page.getByLabel("Scratchpad drawing canvas").evaluate((node) => {
    const canvas = node as HTMLCanvasElement;
    const ctx = canvas.getContext("2d");
    if (!ctx || canvas.width === 0 || canvas.height === 0) return -1;
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i] ?? 0;
      const g = data[i + 1] ?? 0;
      const b = data[i + 2] ?? 0;
      const a = data[i + 3] ?? 0;
      if (r !== 0 || g !== 0 || b !== 0 || a !== 0) count += 1;
    }
    return count;
  });
}

async function dragScratchpad(page: Page): Promise<void> {
  const canvas = page.getByLabel("Scratchpad drawing canvas");
  await expect
    .poll(() => canvas.evaluate((node) => (node as HTMLCanvasElement).width))
    .toBeGreaterThan(20);
  const box = await canvas.boundingBox();
  if (!box) throw new Error("Scratchpad canvas has no box");
  await page.mouse.move(box.x + 28, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 28, box.y + box.height - 36, { steps: 16 });
  await page.mouse.up();
}

async function openWithSavedMastery(page: Page, path: string) {
  const now = Date.now();
  const mastered = (nodeId: string) => ({
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 5,
    reps: 4,
    lapses: 0,
    lastReviewedAt: now - 86_400_000,
    dueAt: now - 60_000,
    avgResponseMs: 3000,
    updatedAt: now,
    everMastered: true,
  });
  await page.addInitScript((saved) => {
    localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
  }, {
    version: 1,
    dailyGoalXp: 50,
    diagnosticCompletedAt: now,
    mastery: {
      "place-value": mastered("place-value"),
      "multi-digit-ops": mastered("multi-digit-ops"),
    },
    events: [],
    updatedAt: now,
  });
  const sync = page.waitForResponse(
    (res) => res.url().includes("/api/deltamu/sync") && res.request().method() === "GET",
  );
  await page.goto(path);
  await sync;
}

test.describe("DeltaMu core UI", () => {
  test("header tabs update active state immediately across client navigation", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/today");

    const nav = page.locator('nav[aria-label="Primary"]');
    await expect(nav.locator('a[aria-current="page"]')).toContainText("Command Center");

    await nav.getByRole("link", { name: "Universe" }).click();
    await expect(page).toHaveURL(/\/map\?view=universe/);
    await expect(nav.locator('a[aria-current="page"]')).toContainText("Universe");

    await nav.getByRole("link", { name: "Skill Tree" }).click();
    await expect(page).toHaveURL(/\/map\?view=tree/);
    await expect(nav.locator('a[aria-current="page"]')).toContainText("Skill Tree");

    await nav.getByRole("link", { name: "Missions" }).click();
    await expect(page).toHaveURL(/\/review/);
    await expect(nav.locator('a[aria-current="page"]')).toContainText("Missions");

    await nav.getByRole("link", { name: "Character" }).click();
    await expect(page).toHaveURL(/\/character/);
    await expect(nav.locator('a[aria-current="page"]')).toContainText("Character");

    await nav.getByRole("link", { name: "AI Mentor" }).click();
    await expect(page).toHaveURL(/\/mentor/);
    await expect(nav.locator('a[aria-current="page"]')).toContainText("AI Mentor");

    await nav.getByRole("link", { name: "Codex" }).click();
    await expect(page).toHaveURL(/\/notebook/);
    await expect(nav.locator('a[aria-current="page"]')).toContainText("Codex");

    await nav.getByRole("link", { name: "Command Center" }).click();
    await expect(page).toHaveURL(/\/today/);
    await expect(nav.locator('a[aria-current="page"]')).toContainText("Command Center");
    await expect(page.getByRole("heading", { name: /today.?s feed/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /weekly standings/i })).toHaveCount(0);

    await nav.getByRole("link", { name: "Character" }).click();
    await expect(page).toHaveURL(/\/character/);
    await expect(page.getByRole("heading", { name: /weekly standings/i })).toBeVisible();
  });

  test("character, mentor, and study collapse stay grounded and quiet", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/character");
    await expect(page.getByText(/OPERATIVE \/\/ LVL/)).toBeVisible();
    for (const attribute of [
      "Algebraic Fluency",
      "Analytical Speed",
      "Retention Stability",
      "Geometric & Trig Insight",
      "Calculus Readiness",
    ]) {
      await expect(page.getByText(attribute, { exact: true })).toBeVisible();
    }
    expect(await page.locator("#main").innerText()).not.toContain("$");
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);

    await page.goto("/mentor");
    const mentorResponse = page.waitForResponse(
      (res) => res.url().includes("/api/mentor") && res.request().method() === "POST",
    );
    await page.getByRole("form", { name: "Ask AI Mentor" }).getByRole("textbox").fill("Explain place value");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    const posted = await mentorResponse;
    expect(posted.ok()).toBe(true);
    await expect(page.getByText(/Place Value/i).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Place Value · Study Studio/ }).first()).toBeVisible();
    expect(await page.locator("#main").innerText()).not.toContain("$");
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 375, height: 800 });
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);

    await page.goto("/session/place-value");
    await expect(page.locator('nav[aria-label="Primary"]')).toHaveCount(0);
    await expect(page.locator('nav[aria-label="Mobile navigation"]')).toHaveCount(0);
    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("LV 5 AI Mentor pins a topic, renders math, and saves the derivation to Codex", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/mentor?topic=place-value");
    await expect(page.getByText("Pinned: Place Value & Expanded Form")).toBeVisible();
    await page.getByRole("button", { name: "Remove pinned topic" }).click();
    await expect(page.getByText("Pinned: Place Value & Expanded Form")).toHaveCount(0);

    for (const mode of ["Socratic Hint", "Step-by-Step Walkthrough", "Diagnose My Slip", "Quiz Me"]) {
      await page.getByRole("tab", { name: mode, exact: true }).click();
      await expect(page.getByRole("tab", { name: mode, exact: true })).toHaveAttribute("aria-selected", "true");
    }

    await expect(page.getByRole("button", { name: "Formula Sheet", exact: true })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(page.locator("#mentor-formula-drawer")).toBeVisible();
    await page.getByRole("button", { name: "Formula Sheet", exact: true }).click();
    await expect(page.locator("#mentor-formula-drawer")).toHaveCount(0);
    await page.getByRole("button", { name: "Formula Sheet", exact: true }).click();
    await expect(page.locator("#mentor-formula-drawer")).toBeVisible();
    await page.getByRole("searchbox", { name: "Pin a concept" }).fill("quadratic formula");
    await page.getByRole("button", { name: "PIN Quadratic Formula", exact: true }).click();
    await expect(page.getByText("Pinned: Quadratic Formula & Discriminant")).toBeVisible();
    await expect(page.getByRole("button", { name: "PINNED Quadratic Formula", exact: true })).toBeVisible();

    await page.getByRole("tab", { name: "Step-by-Step Walkthrough", exact: true }).click();
    const mentorResponse = page.waitForResponse(
      (res) => res.url().includes("/api/mentor") && res.request().method() === "POST",
    );
    await page.getByRole("form", { name: "Ask AI Mentor" }).getByRole("textbox").fill(
      "Why does the discriminant count the roots?",
    );
    await page.getByRole("button", { name: "Send", exact: true }).click();
    expect((await mentorResponse).ok()).toBe(true);
    await expect(page.getByRole("link", { name: /Quadratic Formula · Study Studio/ }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "↗ View on Universe" }).first()).toBeVisible();
    await expect(page.locator(".katex").first()).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await page.locator("#main").innerText()).not.toContain("$");
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);

    await page.getByRole("button", { name: "★ Save to Codex", exact: true }).last().click();
    await expect(page.getByRole("button", { name: "Saved to Codex", exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Field Journal" }).click();
    await expect(page).toHaveURL(/\/notebook/);
    await expect(page.getByText(/Walk Quadratic Formula & Discriminant/)).toBeVisible();
    await expect(page.getByText(/Here a = 1/)).toBeVisible();
    expect(await page.locator(".katex-error")).toHaveCount(0);

    await page.evaluate(() => {
      document.documentElement.classList.remove("dark");
      document.documentElement.classList.add("light");
      document.documentElement.setAttribute("data-theme", "light");
    });
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/mentor");
    await expect(page.getByRole("tab", { name: "Socratic Hint", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Formula Sheet", exact: true })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await page.getByRole("button", { name: "Formula Sheet", exact: true }).click();
    await expect(page.getByRole("region", { name: "Pin curriculum topic" })).toBeVisible();
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await page.locator("#main").innerText()).not.toContain("$");
    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("LV 10 Mentor studio rail, symbols, Enter send, and quick follow-ups", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/mentor?topic=place-value");

    await expect(page.getByRole("button", { name: "Formula Sheet", exact: true })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    const rail = page.locator("#mentor-formula-drawer");
    await expect(rail).toBeVisible();
    await expect(page.locator('[aria-label="Pinned formulas"]')).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy formula" }).first()).toBeVisible();
    const worked = page.locator('[aria-label="Worked example"]');
    await expect(worked).toBeVisible();
    await expect(worked).toContainText("value of the digit");
    await expect(worked).toContainText("Multiply");
    await expect(page.locator("article").first()).not.toContainText("Multiply: 7");
    // Starter chips show while the thread is empty.
    await expect(page.getByRole("button", { name: /Why does Place Value/ })).toBeVisible();

    const questionBox = page.locator("#mentor-question");
    await questionBox.fill("");
    await page.getByRole("button", { name: "Insert square root" }).click();
    await expect(questionBox).toHaveValue("√");
    await page.getByRole("button", { name: "Insert pi" }).click();
    await expect(questionBox).toHaveValue("√π");

    await questionBox.fill("Explain place value");
    const firstResponse = page.waitForResponse(
      (res) => res.url().includes("/api/mentor") && res.request().method() === "POST",
    );
    await questionBox.press("Enter");
    expect((await firstResponse).ok()).toBe(true);
    await expect(page.getByRole("button", { name: "Show a smaller hint", exact: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Walk through next step", exact: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Give me a practice problem", exact: true }).first()).toBeVisible();
    // Once the conversation starts, starter chips hide but the pinned badge stays.
    await expect(page.getByRole("button", { name: /Why does Place Value/ })).toHaveCount(0);
    await expect(page.getByText("Pinned: Place Value & Expanded Form")).toBeVisible();

    const followUpResponse = page.waitForResponse(
      (res) => res.url().includes("/api/mentor") && res.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Walk through next step", exact: true }).first().click();
    expect((await followUpResponse).ok()).toBe(true);
    await expect(page.getByText(/Δμ Mentor · Step-by-Step Walkthrough/).last()).toBeVisible();

    for (const mode of ["Socratic Hint", "Step-by-Step Walkthrough", "Diagnose My Slip", "Quiz Me"]) {
      await page.getByRole("tab", { name: mode, exact: true }).click();
      await expect(page.getByRole("tab", { name: mode, exact: true })).toHaveAttribute("aria-selected", "true");
    }

    await page.getByRole("searchbox", { name: "Pin a concept" }).fill("quadratic formula");
    await page.getByRole("button", { name: "PIN Quadratic Formula", exact: true }).click();
    await expect(page.getByText("Pinned: Quadratic Formula & Discriminant")).toBeVisible();
    await expect(page.getByText("1 topic", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Clear thread", exact: true }).click();
    await expect(page.getByRole("button", { name: "Show a smaller hint", exact: true })).toHaveCount(0);
    // Clearing the thread returns to the empty state, so starter chips come back.
    await expect(page.getByRole("button", { name: /Quiz me on Quadratic Formula/ })).toBeVisible();

    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await page.locator("#main").innerText()).not.toContain("$");
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);

    await page.evaluate(() => {
      document.documentElement.classList.remove("light");
      document.documentElement.classList.add("dark");
      document.documentElement.setAttribute("data-theme", "dark");
    });
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/mentor");
    await expect(page.getByRole("button", { name: "Formula Sheet", exact: true })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await page.getByRole("button", { name: "Formula Sheet", exact: true }).click();
    await expect(page.locator("#mentor-formula-drawer")).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await page.locator("#main").innerText()).not.toContain("$");
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("lesson session shows right/wrong feedback cleanly with 0 KaTeX errors", async ({
    page,
  }) => {
    await page.goto("/session/place-value");
    await page.getByRole("button", { name: /start mastery practice/i }).click();

    const answer = page.getByRole("textbox", { name: "Answer input" });
    await expect(answer).toBeVisible();
    await page.getByRole("button", { name: "Insert square root" }).click();
    await expect(answer).toHaveValue("√()");
    await page.getByRole("button", { name: "Insert pi" }).click();
    await expect(answer).toHaveValue("√(π)");

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole("group", { name: "Math symbols" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Insert exponent" })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.getByRole("button", { name: "Choices", exact: true }).click();
    const firstOption = page.getByRole("button", { name: /^Option 1:/i });
    await expect(firstOption).toBeVisible();
    await firstOption.click();

    await expect(
      page
        .getByText(/^Correct$/)
        .or(page.getByText(/not quite — correct answer is/i)),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /next problem|finish session/i }),
    ).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });

  test("personal math vault shows frontier, branch depth, and upper math without overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/map");

    await expect(page.getByRole("region", { name: "Universe star atlas" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Personal Math Vault" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Show HUD" })).toContainText(/LVL 1 · 0\/63 · Frontier \d+ · Due 0/);
    await page.getByRole("button", { name: "Show HUD" }).click();
    await expect(page.getByText(/OPERATIVE \/\/ LVL/)).toBeVisible();
    await expect(page.getByText(/READY: Place Value/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Watch these slips" })).toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(desktopOverflow).toBeLessThanOrEqual(1);
    const desktopScroll = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    expect(desktopScroll).toBeLessThanOrEqual(2);

    await revealSyllabus(page);
    await expect(page.getByRole("button", { name: /^Sector IX / })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Sector VII / })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Sector V / })).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole("region", { name: "Universe star atlas" })).toBeVisible();
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(mobileOverflow).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });

  test("live answer preview stays blank on fragments and renders clean math", async ({
    page,
  }) => {
    await page.goto("/session/place-value");
    await page.getByRole("button", { name: /start mastery practice/i }).click();

    const answer = page.getByRole("textbox", { name: "Answer input" });
    const preview = page.getByTestId("answer-preview");
    await expect(preview).toBeVisible();

    for (const fragment of ["3+", "sqrt", "(", "x^", "()", "3*sqrt"]) {
      await answer.fill(fragment);
      await expect(preview.locator(".katex")).toHaveCount(0);
      await expect(page.locator(".katex-error")).toHaveCount(0);
    }

    await answer.fill("3*sqrt(2)");
    await expect(preview.locator(".katex")).not.toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/i);

    for (const size of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(size);
      for (const value of ["1 1/2", "8÷2"]) {
        await answer.fill(value);
        await expect(preview.locator(".mfrac")).toBeVisible();
        await expect(page.locator(".katex-error")).toHaveCount(0);
        const layout = await answerPreviewLayout(preview);
        expect(layout.overflowY).toBe("hidden");
        expect(layout.verticalScrollbar).toBeLessThanOrEqual(1);
        expect(layout.unclipped).toBe(true);
      }
    }

    await answer.fill("(x-2)(x+3)+sqrt(3)/2+x^12");
    await expect(preview.locator(".katex")).not.toHaveCount(0);
    for (const size of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(size);
      const layout = await answerPreviewLayout(preview);
      expect(layout.overflowY).toBe("hidden");
      expect(layout.verticalScrollbar).toBeLessThanOrEqual(1);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/diagnostic");
    const diagnostic = page.getByRole("textbox", { name: "Your answer" });
    const diagnosticPreview = page.getByTestId("answer-preview");
    await expect(diagnostic).toBeVisible();
    await diagnostic.fill("sqrt");
    await expect(diagnosticPreview.locator(".katex")).toHaveCount(0);
    await diagnostic.fill("x^2 - 9");
    await expect(diagnosticPreview.locator(".katex")).not.toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/i);

    await page.setViewportSize({ width: 390, height: 844 });
    const diagnosticOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(diagnosticOverflow).toBeLessThanOrEqual(1);
  });

  test("keyboard shortcuts type into the field and fire once", async ({ page }) => {
    await page.goto("/session/place-value");
    await page.getByRole("button", { name: /start mastery practice/i }).click();

    const answer = page.getByRole("textbox", { name: "Answer input" });
    await answer.click();
    await answer.press("h");
    await answer.press("1");
    await expect(answer).toHaveValue("h1");
    await expect(page.getByText(/^Hint:/)).toHaveCount(0);

    await answer.fill(await readPlaceValueAnswer(page));
    await answer.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await expect(page.getByText("+5 XP", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("+10 XP", { exact: true })).toHaveCount(0);

    const next = page.getByRole("button", { name: /next problem/i });
    await next.focus();
    await page.keyboard.press("Enter");
    await expect(answer).toBeVisible();
    await expect(page.getByText("+10 XP", { exact: true })).toHaveCount(0);
    await expect(page.getByText(/concept mastered/i)).toHaveCount(0);

    const hint = page.getByRole("button", { name: "Need a hint?" });
    await hint.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText(/^Hint:/)).toBeVisible();

    await page.getByRole("button", { name: "Choices", exact: true }).click();
    await page.keyboard.press("h");
    await expect(page.getByText(/^Hint:/)).toHaveCount(0);
    await page.keyboard.press("H");
    await expect(page.getByText(/^Hint:/)).toBeVisible();
    await page.keyboard.press("1");
    await expect(
      page.getByText("Correct", { exact: true }).or(page.getByText(/not quite/i)),
    ).toBeVisible();
  });

  test("review success names the refreshed memory and a miss does not", async ({ page }) => {
    await openWithSavedMastery(page, "/session/multi-digit-ops?mode=review");
    const answer = page.getByRole("textbox", { name: "Answer input" });
    await expect(answer).toBeVisible();
    await expect(page.getByText(/spaced review/i)).toBeVisible();

    await answer.fill("0");
    await answer.press("Enter");
    await expect(page.getByText(/not quite/i)).toBeVisible();
    await expect(page.getByText(/Refreshed earlier memory/)).toHaveCount(0);

    for (let attempt = 0; attempt < 3; attempt += 1) {
      await page.getByRole("button", { name: /next problem/i }).click();
      await expect(answer).toBeVisible();
      await answer.fill(await readMultiDigitAnswer(page));
      await answer.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await expect(page.getByText("Refreshed earlier memory: Place Value.")).toBeVisible();
    }

    await page.getByRole("button", { name: /finish session/i }).click();
    await expect(page.getByText(/spaced review complete/i)).toBeVisible();
    await expect(page.getByText("Refreshed earlier memory: Place Value.")).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });

  test("interleaved review stays quiet until a topic is mastered", async ({ page }) => {
    await page.goto("/session/review");
    await expect(page).toHaveTitle(/Interleaved Review/);
    await expect(page.getByRole("heading", { name: /nothing is ready to mix yet/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /back to today/i })).toHaveAttribute("href", "/today");
    await expect(page.getByText("Topic not found")).toHaveCount(0);
    await expect(page.getByText(/mixed mastery quiz/i)).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });

  test("interleaved review mixes two due topics and today offers the sitting", async ({ page }) => {
    const now = Date.now();
    const mastered = (nodeId: string, daysAgo: number) => ({
      nodeId,
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 4,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now - daysAgo * 86_400_000,
      dueAt: now - 60_000,
      avgResponseMs: 3000,
      updatedAt: now,
      everMastered: true,
    });
    await page.addInitScript((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: now,
      mastery: {
        "place-value": mastered("place-value", 6),
        "multi-digit-ops": mastered("multi-digit-ops", 2),
      },
      events: [],
      updatedAt: now,
    });

    const sync = page.waitForResponse(
      (res) => res.url().includes("/api/deltamu/sync") && res.request().method() === "GET",
    );
    await page.goto("/today");
    await sync;
    const task = page.getByRole("link", { name: /Start Interleaved Review/ });
    await expect(task).toBeVisible();
    await expect(task).toHaveAttribute("href", "/session/review");
    await expect(page.getByText("Interleaved", { exact: true })).toBeVisible();
    await task.click();
    await expect(page).toHaveURL(/\/session\/review$/);
    await expect(page.getByText("Interleaved Review · Problem 1 of 5")).toBeVisible();
    await expect(page.getByText("Place Value & Expanded Form · Foundations")).toBeVisible();
    await expect(page.getByText("Topic not found")).toHaveCount(0);

    const answer = page.getByRole("textbox", { name: "Answer input" });
    await answer.fill(await readPlaceValueAnswer(page));
    await answer.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /next problem/i }).click();
    await expect(page.getByText("Interleaved Review · Problem 2 of 5")).toBeVisible();
    await expect(page.getByText("Multi-Digit Arithmetic · Foundations")).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
  });

  test("quadratic formula lesson draws a parabola", async ({ page }) => {
    await page.goto("/session/quadratic-formula");
    const figures = page.getByRole("img", { name: /parabola/i });
    await expect(figures.first()).toBeVisible();
    expect(await figures.count()).toBeGreaterThanOrEqual(3);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);

    await page.getByRole("button", { name: /start mastery practice/i }).click();
    await expect(page.getByRole("img", { name: /parabola/i })).toBeVisible();
    const practiceText = await page.getByRole("img", { name: /parabola/i }).textContent();
    expect(practiceText ?? "").not.toMatch(/\(\d/);
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });

  test("a clean vault hides slips and a seeded history shows the top slips", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/map");
    await expect(page.getByRole("region", { name: /Universe star atlas|Skill tree/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Watch these slips" })).toHaveCount(0);

    const now = Date.now();
    await page.addInitScript((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: null,
      mastery: {},
      events: [],
      mistakeHistory: [
        {
          patternId: "tens-ones",
          nodeId: "place-value",
          diagnosis: "The digit $4$ was read from the wrong place.",
          count: 2,
          lastSeenAt: now,
        },
        {
          patternId: "sign-flip",
          nodeId: "integers-negatives",
          diagnosis: "The sign flipped before the subtraction.",
          count: 1,
          lastSeenAt: now - 1000,
        },
      ],
      updatedAt: now,
    });
    const sync = page.waitForResponse(
      (res) => res.url().includes("/api/deltamu/sync") && res.request().method() === "GET",
    );
    await page.goto("/map");
    await sync;

    await page.getByRole("button", { name: "Show HUD" }).click();
    const slips = page.getByRole("region", { name: "Watch these slips" });
    await expect(slips).toBeVisible();
    await expect(slips.getByText("Place Value")).toBeVisible();
    await expect(slips.getByText("Negatives")).toBeVisible();
    await expect(slips.getByText("Seen 2 times")).toBeVisible();
    await expect(slips.getByText("Seen 1 time")).toBeVisible();
    const practice = slips.getByRole("link", { name: "Practice" });
    await expect(practice).toHaveCount(2);
    await expect(practice.nth(0)).toHaveAttribute("href", "/session/place-value");
    await expect(practice.nth(1)).toHaveAttribute("href", "/session/integers-negatives");
    await expect(slips.locator(".katex-error")).toHaveCount(0);
    const rawDollars = await slips.evaluate((root) => {
      const clone = root.cloneNode(true) as HTMLElement;
      clone.querySelectorAll(".katex").forEach((node) => node.remove());
      return (clone.textContent ?? "").split("$").length - 1;
    });
    expect(rawDollars).toBe(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);

    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(desktopOverflow).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(slips).toBeVisible();
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(mobileOverflow).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });

  test("anonymous today keeps local save copy and does not offer a retry", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const sync = page.waitForResponse(
      (res) => res.url().includes("/api/deltamu/sync") && res.request().method() === "GET",
    );
    await page.goto("/today");
    await sync;
    await expect(page.getByText("Saved on this device")).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry sync" })).toHaveCount(0);
    await expect(page.getByText("Sync paused")).toHaveCount(0);

    const goals = page.getByRole("radiogroup", { name: "Daily XP goal" });
    const goal30 = goals.getByRole("radio", { name: "30", exact: true });
    await goal30.click();
    await expect(page.getByText("/ 30", { exact: true })).toBeVisible();
    await expect(goal30).toHaveAttribute("aria-checked", "true");

    const reloadSync = page.waitForResponse(
      (res) => res.url().includes("/api/deltamu/sync") && res.request().method() === "GET",
    );
    await page.reload();
    await reloadSync;
    await expect(page.getByText("/ 30", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("radiogroup", { name: "Daily XP goal" }).getByRole("radio", { name: "30", exact: true }),
    ).toHaveAttribute("aria-checked", "true");
    await expect(page.getByText("Saved on this device")).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry sync" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Weekly Standings" })).toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(desktopOverflow).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(mobileOverflow).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 1280, height: 800 });
    const characterSync = page.waitForResponse(
      (res) => res.url().includes("/api/deltamu/sync") && res.request().method() === "GET",
    );
    await page.goto("/character");
    await characterSync;
    await expect(page.getByRole("heading", { name: "Weekly Standings" })).toBeVisible();
  });

  test("wide display formulas stay within mobile viewport width", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/session/factoring-quadratics");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(mobileOverflow).toBeLessThanOrEqual(1);
  });

  test("scratchpad draws beside a lesson, persists paper, and ignores shortcuts", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/place-value");
    await page.getByRole("button", { name: "Scratchpad", exact: true }).click();

    const workbench = page.getByRole("region", { name: "Workbench" });
    await expect(workbench).toBeVisible();
    await expect(workbench.getByRole("tab", { name: "Draw" })).toHaveAttribute("aria-selected", "true");
    await expect(workbench.getByRole("tab", { name: "Steps" })).toBeEnabled();
    await expect(workbench.getByRole("tab", { name: "Steps" })).toHaveAttribute("aria-selected", "false");
    await expect(workbench.getByRole("tab", { name: "Tools" })).toBeEnabled();
    await expect(workbench.getByRole("tab", { name: "Tools" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    await expect(workbench.getByRole("tab", { name: "Reference" })).toBeEnabled();
    await expect(workbench.getByRole("tab", { name: "Reference" })).toHaveAttribute(
      "aria-selected",
      "false",
    );

    await expect.poll(() => scratchpadPixels(page)).toBe(0);
    await dragScratchpad(page);
    await expect.poll(() => scratchpadPixels(page)).toBeGreaterThan(0);
    await workbench.getByRole("button", { name: "Undo", exact: true }).click();
    await expect.poll(() => scratchpadPixels(page)).toBe(0);

    await workbench.getByRole("button", { name: "Dot grid", exact: true }).click();
    await expect(workbench.getByRole("button", { name: "Dot grid", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    const sync = page.waitForResponse(
      (res) => res.url().includes("/api/deltamu/sync") && res.request().method() === "GET",
    );
    await page.reload();
    await sync;
    await expect(page.getByRole("region", { name: "Workbench" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Dot grid", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByRole("button", { name: "Scratchpad", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    const stored = await page.evaluate(() => ({
      state: localStorage.getItem("deltamu_state_v1"),
      workbench: localStorage.getItem("deltamu_workbench_v1"),
    }));
    expect(JSON.parse(stored.workbench ?? "null")).toEqual({ open: true, paper: "dots" });
    if (stored.state) {
      expect(stored.state).not.toContain("deltamu_workbench");
      expect(stored.state).not.toContain("scratchpad");
      const parsed = JSON.parse(stored.state) as Record<string, unknown>;
      expect(parsed.paper).toBeUndefined();
      expect(parsed.open).toBeUndefined();
    }

    await page.getByRole("button", { name: /start mastery practice/i }).click();
    const practice = page.getByRole("region", { name: "Workbench" });
    await expect(practice).toBeVisible();
    await expect.poll(() => scratchpadPixels(page)).toBeGreaterThan(0);
    const paperPixels = await scratchpadPixels(page);

    await dragScratchpad(page);
    await expect.poll(() => scratchpadPixels(page)).toBeGreaterThan(paperPixels + 20);
    const drawn = await scratchpadPixels(page);

    await practice.getByRole("button", { name: "Undo", exact: true }).focus();
    await page.keyboard.press("h");
    await expect(page.getByText(/^Hint:/)).toHaveCount(0);
    expect(await scratchpadPixels(page)).toBeGreaterThan(paperPixels + 20);

    await page.getByRole("button", { name: "Choices", exact: true }).click();
    await practice.getByRole("button", { name: "Pen", exact: true }).focus();
    await page.keyboard.press("1");
    await expect(page.getByText("Correct", { exact: true })).toHaveCount(0);
    await expect(page.getByText(/not quite/i)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Option 1:/ })).toBeVisible();
    expect(await scratchpadPixels(page)).toBeGreaterThan(paperPixels + 20);

    await page.getByRole("button", { name: "Type", exact: true }).click();
    const answer = page.getByRole("textbox", { name: "Answer input" });
    await answer.fill(await readPlaceValueAnswer(page));
    await answer.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /next problem/i }).click();
    await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
    await expect.poll(() => scratchpadPixels(page)).toBeLessThan(drawn);
    const cleared = await scratchpadPixels(page);
    expect(Math.abs(cleared - paperPixels)).toBeLessThanOrEqual(12);
    await page.getByRole("region", { name: "Workbench" }).getByRole("button", { name: "Undo", exact: true }).click();
    expect(Math.abs((await scratchpadPixels(page)) - cleared)).toBeLessThanOrEqual(12);

    await page.setViewportSize({ width: 390, height: 844 });
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await page.setViewportSize({ width: 375, height: 800 });
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });

  test("steps check each line, send the answer, and ignore shortcuts", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/place-value");
    await page.getByRole("button", { name: /start mastery practice/i }).click();
    await page.getByRole("button", { name: "Scratchpad", exact: true }).click();

    const workbench = page.getByRole("region", { name: "Workbench" });
    await expect(workbench.getByRole("tab", { name: "Draw" })).toHaveAttribute("aria-selected", "true");
    await expect.poll(() => scratchpadPixels(page)).toBe(0);
    await dragScratchpad(page);
    await expect.poll(() => scratchpadPixels(page)).toBeGreaterThan(20);

    await workbench.getByRole("tab", { name: "Steps" }).click();
    await expect(workbench.getByRole("tab", { name: "Steps" })).toHaveAttribute("aria-selected", "true");
    await expect(workbench.getByRole("tab", { name: "Draw" })).toHaveAttribute("aria-selected", "false");
    await expect(workbench.getByRole("tab", { name: "Tools" })).toBeEnabled();
    await expect(workbench.getByRole("tab", { name: "Tools" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    await expect(workbench.getByRole("tab", { name: "Reference" })).toBeEnabled();
    await expect(workbench.getByRole("tab", { name: "Reference" })).toHaveAttribute(
      "aria-selected",
      "false",
    );

    const step1 = workbench.getByRole("textbox", { name: "Step 1" });
    await step1.fill("3x - 7 = 2x + 5");
    await workbench.getByRole("tab", { name: "Draw" }).click();
    await expect.poll(() => scratchpadPixels(page)).toBeGreaterThan(20);
    await workbench.getByRole("tab", { name: "Steps" }).click();
    await expect(step1).toHaveValue("3x - 7 = 2x + 5");

    await step1.press("Enter");
    const step2 = workbench.getByRole("textbox", { name: "Step 2" });
    await expect(step2).toBeFocused();
    await step2.fill("x - 7 = 5");
    await expect(workbench.getByText("Equivalent", { exact: true })).toHaveCount(1);

    await step2.press("Enter");
    const step3 = workbench.getByRole("textbox", { name: "Step 3" });
    await expect(step3).toBeFocused();
    await step3.fill("x = 12");
    await expect(workbench.getByText("Equivalent", { exact: true })).toHaveCount(2);

    await step3.press("Enter");
    const step4 = workbench.getByRole("textbox", { name: "Step 4" });
    await step4.fill("x = 11");
    await expect(workbench.getByText("Check this step", { exact: true })).toBeVisible();
    await expect(page.getByText("Correct", { exact: true })).toHaveCount(0);
    await expect(page.getByText(/not quite/i)).toHaveCount(0);

    await step3.focus();
    await workbench.getByRole("button", { name: "Use as answer", exact: true }).click();
    const answer = page.getByRole("textbox", { name: "Answer input" });
    await expect(answer).toBeVisible();
    await expect(answer).toHaveValue("12");
    await expect(answer).toBeFocused();
    await expect(page.getByText(/not quite/i)).toHaveCount(0);
    await expect(page.getByText("Correct", { exact: true })).toHaveCount(0);

    await step4.focus();
    await page.keyboard.press("h");
    await expect(page.getByText(/^Hint:/)).toHaveCount(0);
    await page.keyboard.press("Enter");
    await expect(workbench.getByRole("textbox", { name: "Step 5" })).toBeFocused();
    await expect(page.getByText(/not quite/i)).toHaveCount(0);
    await expect(page.getByText("Correct", { exact: true })).toHaveCount(0);

    await page.getByRole("button", { name: "Choices", exact: true }).click();
    await step4.focus();
    await page.keyboard.press("1");
    await expect(page.getByText("Correct", { exact: true })).toHaveCount(0);
    await expect(page.getByText(/not quite/i)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Option 1:/ })).toBeVisible();

    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await page.setViewportSize({ width: 375, height: 800 });
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole("button", { name: "Type", exact: true }).click();
    await answer.fill(await readPlaceValueAnswer(page));
    await answer.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /next problem/i }).click();
    await expect(workbench.getByRole("textbox", { name: "Step 1" })).toHaveValue("");
    await expect(workbench.getByRole("textbox", { name: "Step 2" })).toHaveCount(0);

    await page.goto("/diagnostic");
    await expect(page.getByText(/Question 1 of/)).toBeVisible();
    await expect(page.getByRole("tab", { name: "Reference" })).toBeDisabled();
    const scratchpad = page.getByRole("button", { name: "Scratchpad", exact: true });
    await expect.poll(async () => scratchpad.getAttribute("aria-pressed")).toBe("true");
    await page.getByRole("tab", { name: "Steps" }).click();
    await page.getByRole("button", { name: "Choices", exact: true }).click();
    const prompt = await promptText(page);
    await page.getByRole("textbox", { name: "Step 1" }).focus();
    await page.keyboard.press("1");
    await expect(page.getByText(/Question 1 of/)).toBeVisible();
    await expect(page.getByText(/Question 2 of/)).toHaveCount(0);
    expect(await promptText(page)).toBe(prompt);
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });

  test("diagnostic scratchpad ignores choice keys and stays within 375px", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/diagnostic");
    await expect(page.getByText(/Question 1 of/)).toBeVisible();
    await page.getByRole("button", { name: "Scratchpad", exact: true }).click();
    await expect(page.getByRole("region", { name: "Workbench" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Reference" })).toBeDisabled();
    await expect(page.getByRole("tab", { name: "Tools" })).toBeEnabled();
    await expect(page.getByRole("tab", { name: "Tools" })).toHaveAttribute("aria-selected", "false");

    await page.getByRole("button", { name: "Choices", exact: true }).click();
    const prompt = await promptText(page);
    await page.getByRole("region", { name: "Workbench" }).getByRole("button", { name: "Clear", exact: true }).focus();
    await page.keyboard.press("1");
    await expect(page.getByText(/Question 1 of/)).toBeVisible();
    await expect(page.getByText(/Question 2 of/)).toHaveCount(0);
    expect(await promptText(page)).toBe(prompt);

    await page.setViewportSize({ width: 375, height: 800 });
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
  });

  test("diagnostic shows Draw when a reference tab was saved", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "deltamu_workbench_v1",
        JSON.stringify({ open: true, paper: "dots", tab: "reference" }),
      );
    });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/diagnostic");
    await expect(page.getByText(/Question 1 of/)).toBeVisible();
    const workbench = page.getByRole("region", { name: "Workbench" });
    await expect(workbench).toBeVisible();
    await expect(workbench.getByRole("tab", { name: "Reference" })).toBeDisabled();
    await expect(workbench.getByRole("tab", { name: "Reference" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    await expect(workbench.getByRole("tab", { name: "Draw" })).toHaveAttribute("aria-selected", "true");
    await expect(workbench.getByRole("tab", { name: "Tools" })).toBeEnabled();
    await expect(workbench.getByRole("tab", { name: "Tools" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    const stored = await page.evaluate(() => localStorage.getItem("deltamu_workbench_v1"));
    expect(JSON.parse(stored ?? "null")).toEqual({ open: true, paper: "dots", tab: "reference" });
  });

  test("view examples opens reference in place and keeps the attempt", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/place-value");
    await page.getByRole("button", { name: /start mastery practice/i }).click();
    await page.getByRole("button", { name: "Scratchpad", exact: true }).click();

    const workbench = page.getByRole("region", { name: "Workbench" });
    await dragScratchpad(page);
    await expect.poll(() => scratchpadPixels(page)).toBeGreaterThan(20);

    await workbench.getByRole("tab", { name: "Steps" }).click();
    await workbench.getByRole("textbox", { name: "Step 1" }).fill("3 tens");

    const answer = page.getByRole("textbox", { name: "Answer input" });
    await answer.fill("70");
    await page.getByRole("button", { name: "View Examples", exact: true }).click();

    await expect(workbench.getByRole("tab", { name: "Reference" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(workbench.getByText("Core Idea", { exact: true })).toBeVisible();
    await expect(workbench.getByText("Worked Examples", { exact: true })).toBeVisible();
    await expect(answer).toHaveValue("70");
    await expect(page.getByRole("button", { name: /start mastery practice/i })).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();

    const notes = workbench.getByRole("region", { name: "Reference notes" });
    await notes.focus();
    await page.keyboard.press("h");
    await expect(page.getByText(/^Hint:/)).toHaveCount(0);

    await page.getByRole("button", { name: "Choices", exact: true }).click();
    await notes.focus();
    await page.keyboard.press("1");
    await expect(page.getByText("Correct", { exact: true })).toHaveCount(0);
    await expect(page.getByText(/not quite/i)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Option 1:/ })).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toHaveCount(0);
    await expect(page.getByText(/not quite/i)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Choices", exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Type", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Answer input" })).toHaveValue("70");

    await workbench.getByRole("tab", { name: "Steps" }).click();
    await expect(workbench.getByRole("textbox", { name: "Step 1" })).toHaveValue("3 tens");
    await workbench.getByRole("tab", { name: "Draw" }).click();
    await expect.poll(() => scratchpadPixels(page)).toBeGreaterThan(20);
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });

  test("walk me through awards guided XP and a fresh twin still scores unassisted", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/place-value");
    await page.getByRole("button", { name: /start mastery practice/i }).click();

    await expect(page.getByRole("button", { name: "Walk me through", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Choices", exact: true }).click();
    await expect(page.getByRole("button", { name: "Walk me through", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Walk me through", exact: true }).click();
    await expect(page.getByText(/Guided step 1 of/)).toBeVisible();
    await expect(page.getByRole("list", { name: "Guided steps" }).getByRole("listitem")).toHaveCount(1);

    await page.getByRole("button", { name: "Type", exact: true }).click();
    await expect(page.getByText(/Guided step 1 of/)).toBeVisible();

    for (let i = 0; i < 6; i++) {
      const reveal = page.getByRole("button", { name: "Reveal next step", exact: true });
      if ((await reveal.count()) === 0) break;
      await reveal.click();
    }
    await expect(page.getByText(/Guided step 2 of/)).toBeVisible();
    await expect(page.getByRole("list", { name: "Guided steps" }).getByRole("listitem")).toHaveCount(2);
    await expect(page.getByText(/99% cap/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Reveal next step", exact: true })).toHaveCount(0);

    const answer = page.getByRole("textbox", { name: "Answer input" });
    await answer.fill(await readPlaceValueAnswer(page));
    await answer.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await expect(
      page.getByText("Solved with guided steps — try a fresh twin on your own to build mastery"),
    ).toBeVisible();
    await expect(page.getByText(/· \+2 XP/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Try a fresh twin", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Next Problem", exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
    await expect(page.getByRole("button", { name: "Walk me through", exact: true })).toBeVisible();
    await expect(page.getByText(/Guided step/)).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Answer input" })).toHaveValue("");

    const twin = page.getByRole("textbox", { name: "Answer input" });
    await twin.fill(await readPlaceValueAnswer(page));
    await twin.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await expect(page.getByText(/· \+5 XP/)).toBeVisible();
    await expect(
      page.getByText("Solved with guided steps — try a fresh twin on your own to build mastery"),
    ).toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });

  test("factoring reference stays inside desktop and mobile viewports", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/factoring-quadratics");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("button", { name: "Scratchpad", exact: true }).click();
    const workbench = page.getByRole("region", { name: "Workbench" });
    await workbench.getByRole("tab", { name: "Reference" }).click();
    await expect(workbench.getByRole("tab", { name: "Reference" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(workbench.getByText("Core Idea", { exact: true })).toBeVisible();
    await expect(workbench.getByText("Both factors positive")).toBeVisible();
    await expect(workbench.getByText("A negative constant")).toBeVisible();

    for (const size of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
    }
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
  });

  test("tools calculator and graph stay inside the workbench", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/place-value");
    await page.getByRole("button", { name: /start mastery practice/i }).click();
    await page.getByRole("button", { name: "Scratchpad", exact: true }).click();

    const workbench = page.getByRole("region", { name: "Workbench" });
    await expect(workbench.getByRole("tab", { name: "Tools" })).toBeEnabled();
    await expect(workbench.getByRole("tab", { name: "Tools" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    await workbench.getByRole("tab", { name: "Tools" }).click();
    await expect(workbench.getByRole("tab", { name: "Tools" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(workbench.getByRole("tab", { name: "Calc" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    const expr = workbench.getByRole("textbox", { name: "Expression" });
    await expr.fill("1.25");
    await workbench.getByRole("button", { name: "Evaluate", exact: true }).click();
    await expect(workbench.getByText("1.25 = 1.25", { exact: true })).toBeVisible();
    await expect(workbench.getByRole("button", { name: "Dec", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(workbench.getByRole("button", { name: "Frac", exact: true })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await workbench.getByRole("button", { name: "Frac", exact: true }).click();
    await expect(workbench.getByRole("button", { name: "Frac", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(workbench.getByRole("button", { name: "Dec", exact: true })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await expect(workbench.getByText("1.25 = 5/4", { exact: true })).toBeVisible();

    await workbench.getByRole("button", { name: "Use as answer", exact: true }).click();
    const answer = page.getByRole("textbox", { name: "Answer input" });
    await expect(answer).toBeVisible();
    await expect(answer).toHaveValue("5/4");
    await expect(answer).toBeFocused();
    await expect(page.getByText("Correct", { exact: true })).toHaveCount(0);
    await expect(page.getByText(/not quite/i)).toHaveCount(0);

    await expr.focus();
    await expr.fill("");
    await expr.press("x");
    await expect(expr).toHaveValue("x");
    await page.keyboard.press("h");
    await expect(page.getByText(/^Hint:/)).toHaveCount(0);
    await expr.press("Enter");
    await expect(workbench.getByText("Check expression", { exact: true })).toBeVisible();
    await expect(page.getByText("Correct", { exact: true })).toHaveCount(0);
    await expect(page.getByText(/not quite/i)).toHaveCount(0);

    await page.getByRole("button", { name: "Choices", exact: true }).click();
    await expr.focus();
    await page.keyboard.press("1");
    await expect(page.getByText("Correct", { exact: true })).toHaveCount(0);
    await expect(page.getByText(/not quite/i)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Option 1:/ })).toBeVisible();

    await expr.fill("(");
    await expr.press("Enter");
    await expect(workbench.getByText("Check expression", { exact: true })).toBeVisible();
    await expect(page.getByText(/not quite/i)).toHaveCount(0);
    await expect(page.getByText("Correct", { exact: true })).toHaveCount(0);

    await expect(workbench.getByRole("button", { name: "Deg", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expr.fill("sin(90)");
    await expr.press("Enter");
    await expect(workbench.getByText("sin(90) = 1", { exact: true })).toBeVisible();
    await workbench.getByRole("button", { name: "Rad", exact: true }).click();
    await expect(workbench.getByRole("button", { name: "Rad", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(workbench.getByRole("button", { name: "Deg", exact: true })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await expr.fill("sin(90)");
    await expr.press("Enter");
    await expect(workbench.getByText("sin(90) = 0.8939966636", { exact: true })).toBeVisible();
    await expect(workbench.getByText("sin(90) = 1", { exact: true })).toBeVisible();

    await workbench.getByRole("tab", { name: "Graph" }).click();
    await expect(workbench.getByRole("tab", { name: "Graph" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    const fx = workbench.getByRole("textbox", { name: "f(x)" });
    const gx = workbench.getByRole("textbox", { name: "g(x)" });
    await fx.fill("1/x");
    await gx.fill("x");
    const svg = workbench.getByRole("img", { name: "Function graph" });
    await expect(svg).toBeVisible();
    await expect(svg).toHaveAttribute("viewBox", "0 0 320 240");
    await expect(svg.locator("clipPath rect")).toHaveAttribute("width", "320");
    await expect(svg.locator("clipPath rect")).toHaveAttribute("height", "240");
    await expect(svg.locator("path")).toHaveCount(3);
    const strokes = await svg.locator("path").evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("stroke")),
    );
    expect(strokes).toContain("var(--accent)");
    expect(strokes).toContain("var(--ok)");
    const paint = await svg.locator("[stroke], [fill]").evaluateAll((nodes) =>
      nodes.flatMap((node) => [node.getAttribute("stroke"), node.getAttribute("fill")]),
    );
    for (const value of paint) {
      if (!value || value === "none") continue;
      expect(value).toMatch(/^var\(--/);
      expect(value).not.toMatch(/#[0-9A-Fa-f]{3,8}/);
    }

    const slider = workbench.getByRole("slider", { name: "Trace x" });
    await expect(slider).toHaveAttribute("min", "-10");
    await expect(slider).toHaveAttribute("max", "10");
    await slider.fill("2");
    await expect(workbench.getByText("(2, 0.5)", { exact: true })).toBeVisible();
    await expect(workbench.getByText("slope ≈ -0.25", { exact: true })).toBeVisible();
    await workbench.getByRole("button", { name: "Zoom in", exact: true }).click();
    await expect(slider).toHaveAttribute("min", "-5");
    await expect(slider).toHaveAttribute("max", "5");
    await workbench.getByRole("button", { name: "Zoom out", exact: true }).click();
    await expect(slider).toHaveAttribute("min", "-20");
    await expect(slider).toHaveAttribute("max", "20");
    await workbench.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(slider).toHaveAttribute("min", "-10");
    await expect(slider).toHaveAttribute("max", "10");
    await expect(fx).toHaveValue("1/x");

    await workbench.getByRole("tab", { name: "Calc" }).click();
    await expect(workbench.getByText("1.25 = 5/4", { exact: true })).toBeVisible();
    await expect(expr).toHaveValue("sin(90)");
    await workbench.getByRole("tab", { name: "Graph" }).click();
    await expect(fx).toHaveValue("1/x");
    await expect(gx).toHaveValue("x");

    await workbench.getByRole("tab", { name: "Draw" }).click();
    await expect(workbench.getByRole("tab", { name: "Draw" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await workbench.getByRole("tab", { name: "Tools" }).click();
    await expect(workbench.getByRole("textbox", { name: "f(x)" })).toHaveValue("1/x");
    await workbench.getByRole("tab", { name: "Calc" }).click();
    await expect(workbench.getByText("sin(90) = 1", { exact: true })).toBeVisible();
    await expect(workbench.getByRole("textbox", { name: "Expression" })).toHaveValue("sin(90)");

    for (const size of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await workbench.getByRole("tab", { name: "Calc" }).click();
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await workbench.getByRole("tab", { name: "Graph" }).click();
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    }
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/diagnostic");
    await expect(page.getByText(/Question 1 of/)).toBeVisible();
    await expect(page.getByRole("region", { name: "Workbench" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Reference" })).toBeDisabled();
    await expect(page.getByRole("tab", { name: "Tools" })).toBeEnabled();
    const diagnosticTools = page.getByRole("tab", { name: "Tools" });
    if ((await diagnosticTools.getAttribute("aria-selected")) !== "true") {
      await diagnosticTools.click();
    }
    const diagnosticExpr = page.getByRole("textbox", { name: "Expression" });
    await diagnosticExpr.fill("2+2");
    await diagnosticExpr.press("Enter");
    await expect(page.getByText("2+2 = 4", { exact: true })).toBeVisible();
    await expect(page.getByText(/Question 1 of/)).toBeVisible();
    await expect(page.getByText(/Question 2 of/)).toHaveCount(0);

    await page.getByRole("button", { name: "Choices", exact: true }).click();
    const prompt = await promptText(page);
    await diagnosticExpr.focus();
    await diagnosticExpr.press("x");
    await page.keyboard.press("h");
    await page.keyboard.press("1");
    await diagnosticExpr.press("Enter");
    await expect(page.getByText(/Question 1 of/)).toBeVisible();
    await expect(page.getByText(/Question 2 of/)).toHaveCount(0);
    expect(await promptText(page)).toBe(prompt);
    await expect(page.getByRole("tab", { name: "Reference" })).toBeDisabled();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
  });

  test("smart keypad inserts inside templates and cues the answer format", async ({ page }) => {
    await page.goto("/session/like-terms-distributive");
    await page.getByRole("button", { name: /start mastery practice/i }).click();
    const answer = page.getByRole("textbox", { name: "Answer input" });
    const functions = page.getByRole("button", { name: "Functions" });

    await expect(functions).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("button", { name: "Insert sine" })).toHaveCount(0);
    await expect(page.locator("#answer-format-cue")).toHaveCount(0);

    await page.getByRole("button", { name: "Insert square root" }).click();
    await expect(answer).toHaveValue("√()");
    await page.getByRole("button", { name: "Insert pi" }).click();
    await expect(answer).toHaveValue("√(π)");
    await page.getByRole("button", { name: "Backspace" }).click();
    await expect(answer).toHaveValue("√()");

    await functions.click();
    await expect(functions).toHaveAttribute("aria-expanded", "true");
    await answer.fill("");
    await page.getByRole("button", { name: "Insert sine" }).click();
    await expect(answer).toHaveValue("sin()");
    await page.getByRole("button", { name: "Insert variable x" }).click();
    await expect(answer).toHaveValue("sin(x)");

    const preview = page.getByTestId("answer-preview");
    await answer.fill("1/2 x + 3");
    await expect(preview.locator(".mfrac")).toBeVisible();
    await answer.fill("sin(pi/2)");
    await expect(preview.locator(".katex")).toBeVisible();
    await answer.fill("sin(");
    await expect(preview.locator(".katex")).toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    for (const size of [
      { width: 390, height: 844 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    }

    await page.setViewportSize({ width: 375, height: 800 });
    await answer.fill("1 1/2");
    const mixedAnnotation = ((await preview.locator("annotation").textContent()) ?? "").replace(
      /\s+/g,
      "",
    );
    expect(mixedAnnotation).toContain("1+");
    expect(mixedAnnotation).toContain("\\frac");
    expect(mixedAnnotation).not.toBe("\\frac{1}{2}");
    await expect(preview.locator(".mfrac")).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);

    await answer.fill("x²");
    const squareAnnotation = ((await preview.locator("annotation").textContent()) ?? "").replace(
      /\s+/g,
      "",
    );
    expect(squareAnnotation).toMatch(/x\^\{?2\}?/);
    await expect(preview.locator(".msupsub")).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/fraction-meaning");
    await page.getByRole("button", { name: /start mastery practice/i }).click();
    await expect(page.locator("#answer-format-cue")).toHaveText("Format: simplified fraction");
    await expect(page.getByRole("textbox", { name: "Answer input" })).toHaveAttribute(
      "aria-describedby",
      "answer-format-cue",
    );

    await page.goto("/session/complex-numbers");
    await page.getByRole("button", { name: /start mastery practice/i }).click();
    await expect(page.getByRole("button", { name: "Functions" })).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("button", { name: "Insert sine" })).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await page.setViewportSize({ width: 375, height: 800 });
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
  });

  test("an empty slip repair sprint stays calm", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/slips");
    await expect(page.getByRole("heading", { name: "No recurring slips to repair" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Today.s Feed/ })).toHaveAttribute("href", "/today");
    await expect(page.getByRole("link", { name: "Knowledge Map" })).toHaveAttribute("href", "/map");
    await expect(page.getByText("Topic not found")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /start mastery practice/i })).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
  });

  test("an unassisted slip repair clears the slip from the map and review", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const now = Date.now();
    await page.goto("/today");
    await page.evaluate((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: null,
      mastery: {},
      events: [],
      mistakeHistory: [
        {
          patternId: "tens-ones",
          nodeId: "place-value",
          diagnosis: "The tens digit was read as ones.",
          count: 1,
          lastSeenAt: now,
        },
      ],
      updatedAt: now,
    });

    const sync = page.waitForResponse(
      (res) => res.url().includes("/api/deltamu/sync") && res.request().method() === "GET",
    );
    await page.goto("/map");
    await sync;
    await page.getByRole("button", { name: "Show HUD" }).click();
    const slips = page.getByRole("region", { name: "Watch these slips" });
    await expect(slips).toBeVisible();
    await expect(slips.getByText("Seen 1 time")).toBeVisible();
    await expect(slips.getByRole("link", { name: "Practice" })).toHaveAttribute(
      "href",
      "/session/place-value",
    );
    await expect(slips.getByRole("link", { name: "Repair slips" })).toHaveAttribute(
      "href",
      "/session/slips",
    );

    const reviewSync = page.waitForResponse(
      (res) => res.url().includes("/api/deltamu/sync") && res.request().method() === "GET",
    );
    await page.goto("/review");
    await reviewSync;
    await expect(page.getByRole("link", { name: "Repair slips" })).toHaveAttribute(
      "href",
      "/session/slips",
    );
    await expect(page.getByRole("link", { name: /Review Next|Start Interleaved Review/ })).toHaveCount(0);

    const sessionSync = page.waitForResponse(
      (res) => res.url().includes("/api/deltamu/sync") && res.request().method() === "GET",
    );
    await page.goto("/session/slips");
    await sessionSync;
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("Slip Repair · Problem 1 of 1")).toBeVisible();
    await expect(page.getByRole("button", { name: /start mastery practice/i })).toHaveCount(0);
    await expect(page.getByText("Topic not found")).toHaveCount(0);
    const answer = page.getByRole("textbox", { name: "Answer input" });
    await answer.fill(await readPlaceValueAnswer(page));
    await answer.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Finish Session", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Slip repair complete" })).toBeVisible();
    await expect(page.getByText("No recurring slips left")).toBeVisible();
    await expect(page.getByText("XP Earned")).toBeVisible();
    await expect(page.getByText("Accuracy")).toBeVisible();
    await expect(page.getByText("Problems")).toBeVisible();
    await expect(page.getByRole("link", { name: "Repair slips" })).toHaveCount(0);

    await page.goto("/map");
    await expect(page.getByRole("region", { name: /Universe star atlas|Skill tree/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Watch these slips" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Repair slips" })).toHaveCount(0);

    await page.goto("/review");
    await expect(page.getByRole("heading", { name: "Memory Queue Caught Up" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Repair slips" })).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
  });

  test("a guided walk-through does not clear the slip", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const now = Date.now();
    await page.goto("/today");
    await page.evaluate((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: null,
      mastery: {},
      events: [],
      mistakeHistory: [
        {
          patternId: "tens-ones",
          nodeId: "place-value",
          diagnosis: "The tens digit was read as ones.",
          count: 1,
          lastSeenAt: now,
        },
      ],
      updatedAt: now,
    });

    const sync = page.waitForResponse(
      (res) => res.url().includes("/api/deltamu/sync") && res.request().method() === "GET",
    );
    await page.goto("/session/slips");
    await sync;
    await expect(page.getByText("Slip Repair · Problem 1 of 1")).toBeVisible();
    await page.getByRole("button", { name: "Walk me through", exact: true }).click();
    await expect(page.getByText(/Guided step 1 of/)).toBeVisible();
    const answer = page.getByRole("textbox", { name: "Answer input" });
    await answer.fill(await readPlaceValueAnswer(page));
    await answer.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await expect(
      page.getByText("Solved with guided steps — try a fresh twin on your own to build mastery"),
    ).toBeVisible();
    await page.getByRole("button", { name: "Finish Session", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Slip repair complete" })).toBeVisible();
    await expect(page.getByText("1 still open")).toBeVisible();
    await expect(page.getByRole("link", { name: "Repair slips" })).toHaveAttribute(
      "href",
      "/session/slips",
    );

    await page.goto("/map");
    await page.getByRole("button", { name: "Show HUD" }).click();
    const slips = page.getByRole("region", { name: "Watch these slips" });
    await expect(slips).toBeVisible();
    await expect(slips.getByText("Seen 1 time")).toBeVisible();
    await expect(slips.getByRole("link", { name: "Repair slips" })).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
  });

  test("slip repair workbench stays inside a 375px viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    const now = Date.now();
    await page.goto("/today");
    await page.evaluate((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: null,
      mastery: {},
      events: [],
      mistakeHistory: [
        {
          patternId: "tens-ones",
          nodeId: "place-value",
          diagnosis: "The tens digit was read as ones.",
          count: 1,
          lastSeenAt: now,
        },
      ],
      updatedAt: now,
    });

    const sync = page.waitForResponse(
      (res) => res.url().includes("/api/deltamu/sync") && res.request().method() === "GET",
    );
    await page.goto("/session/slips");
    await sync;
    await expect(page.getByText("Slip Repair · Problem 1 of 1")).toBeVisible();
    await page.getByRole("button", { name: "Scratchpad", exact: true }).click();
    const workbench = page.getByRole("region", { name: "Workbench" });
    await expect(workbench).toBeVisible();
    await workbench.getByRole("tab", { name: "Reference" }).click();
    await expect(workbench.getByText("Core Idea", { exact: true })).toBeVisible();
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
  });

  test("a foundational slip shows its mentor diagnosis and the map repair", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/order-of-ops");
    await page.getByRole("button", { name: /start mastery practice/i }).click();

    const text = (await promptText(page)).replace(/\s+/g, "");
    const plain = text.match(/Evaluate(\d+)\+(\d+)[×x*](\d+)/);
    const grouped = text.match(/Evaluate\((\d+)\+(\d+)\)[×x*](\d+)[−–-](\d+)/);
    let wrong = "";
    let diagnosis: RegExp;
    if (plain) {
      const a = Number(plain[1]);
      const b = Number(plain[2]);
      const c = Number(plain[3]);
      wrong = String((a + b) * c);
      diagnosis = /Multiplication comes before addition/;
    } else if (grouped) {
      const a = Number(grouped[1]);
      const b = Number(grouped[2]);
      const d = Number(grouped[3]);
      const c = Number(grouped[4]);
      wrong = String(a + b * d - c);
      diagnosis = /Parentheses come first/;
    } else {
      throw new Error(`Unparsed order-of-ops prompt: ${text}`);
    }

    const answer = page.getByRole("textbox", { name: "Answer input" });
    await answer.fill(wrong);
    await answer.press("Enter");
    await expect(page.getByText("What likely happened.")).toBeVisible();
    await expect(page.getByText(diagnosis)).toBeVisible();
    await expect(page.getByText(/doesn't match a single common slip/)).toHaveCount(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);

    await page.goto("/map");
    await page.getByRole("button", { name: "Show HUD" }).click();
    const slips = page.getByRole("region", { name: "Watch these slips" });
    await expect(slips).toBeVisible();
    await expect(slips.getByRole("link", { name: "Repair slips" })).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
  });

  test("quick check and the calculus bridge stay optional on the learn card", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    const saved = {
      version: 1,
      dailyGoalXp: 40,
      diagnosticCompletedAt: null,
      mastery: {},
      events: [],
      mistakeHistory: [],
      updatedAt: 1,
    };
    await page.addInitScript((state) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(state));
    }, saved);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/fraction-meaning");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Why Calculus needs this").first()).toBeVisible();

    const start = page.getByRole("button", { name: /start mastery practice/i });
    await expect(start).toBeEnabled();
    const beforePractice = await page.evaluate(() => localStorage.getItem("deltamu_state_v1"));
    await start.click();
    await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Quick check" })).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem("deltamu_state_v1"))).toBe(beforePractice);

    await page.goto("/session/fraction-meaning");
    await expect(page.getByText("Why Calculus needs this").first()).toBeVisible();
    await page.getByRole("button", { name: "Scratchpad", exact: true }).click();
    const workbench = page.getByRole("region", { name: "Workbench" });
    await workbench.getByRole("tab", { name: "Reference" }).click();
    await expect(workbench.getByRole("tab", { name: "Reference" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(workbench.getByText("Why Calculus needs this")).toBeVisible();
    await expect(workbench.getByText("Core Idea", { exact: true })).toBeVisible();

    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
    }

    const quick = page.getByRole("region", { name: "Quick check" });
    await expect(quick.getByRole("button", { name: "Check" })).toBeDisabled();
    const promptTex =
      (await quick.locator(".katex-mathml annotation").first().textContent()) ?? "";
    const fraction = promptTex.match(/\\frac\{(\d+)\}\{(\d+)\}/);
    if (!fraction) throw new Error(`Unparsed quick check prompt: ${promptTex}`);
    const numerator = Number(fraction[1]);
    const denominator = Number(fraction[2]);
    let x = numerator;
    let y = denominator;
    while (y !== 0) {
      const next = x % y;
      x = y;
      y = next;
    }
    const divisor = x || 1;
    const simplified = `${numerator / divisor}/${denominator / divisor}`;

    const beforeCheck = await page.evaluate(() => localStorage.getItem("deltamu_state_v1"));
    const answer = quick.getByRole("textbox", { name: "Quick check answer" });
    await answer.fill("0");
    await quick.getByRole("button", { name: "Check" }).click();
    await expect(quick.getByText("Not quite — see why")).toBeVisible();
    await expect(quick.getByRole("listitem").first()).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("deltamu_state_v1"))).toBe(beforeCheck);
    await expect(page.getByRole("button", { name: /start mastery practice/i })).toBeEnabled();
    for (const size of [
      { width: 375, height: 800 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    }

    await page.goto("/session/fraction-meaning");
    const retry = page.getByRole("region", { name: "Quick check" });
    const retryInput = retry.getByRole("textbox", { name: "Quick check answer" });
    const retryCheck = retry.getByRole("button", { name: "Check" });
    await expect(async () => {
      await retryInput.fill(simplified);
      await expect(retryInput).toHaveValue(simplified);
      await expect(retryCheck).toBeEnabled();
    }).toPass();
    await retryCheck.click();
    await expect(retry.getByText("Spot on — ready for mastery practice")).toBeVisible();
    await expect(retry.getByText("Not quite — see why")).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem("deltamu_state_v1"))).toBe(beforeCheck);
    await expect(page.getByRole("button", { name: /start mastery practice/i })).toBeEnabled();

    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
    }
    expect(errors).toEqual([]);
  });

  test("foundational learn cards keep their figures inside the viewport", async ({ page }) => {
    for (const nodeId of ["integers-negatives", "fraction-meaning", "percent-basics"]) {
      await page.setViewportSize({ width: 375, height: 800 });
      await page.goto(`/session/${nodeId}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      for (const size of [
        { width: 375, height: 800 },
        { width: 1280, height: 800 },
      ]) {
        await page.setViewportSize(size);
        const figure = page.getByRole("img", { name: /number line|fraction bar|tape diagram/i });
        await expect(figure).toBeVisible();
        await figure.scrollIntoViewIfNeeded();
        const box = await figure.boundingBox();
        expect(box, nodeId).toBeTruthy();
        expect(box!.x).toBeGreaterThanOrEqual(-1);
        expect(box!.y).toBeGreaterThanOrEqual(-1);
        expect(box!.x + box!.width).toBeLessThanOrEqual(size.width + 1);
        expect(box!.y + box!.height).toBeLessThanOrEqual(size.height + 1);
        expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
        await expect(page.locator(".katex-error")).toHaveCount(0);
        await expect(page.locator("body")).not.toContainText(/\bGED\b/);
      }
    }
  });

  test("drill difficulty follows mastery and stays inside the viewport", async ({ page }) => {
    async function seedMastery(masteryScore: number) {
      const now = Date.now();
      await page.addInitScript((saved) => {
        localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
      }, {
        version: 1,
        dailyGoalXp: 50,
        diagnosticCompletedAt: now,
        mastery: {
          "order-of-ops": {
            nodeId: "order-of-ops",
            status: "learning",
            masteryScore,
            stabilityDays: 2,
            reps: 3,
            lapses: 0,
            lastReviewedAt: now,
            dueAt: now + 86_400_000,
            avgResponseMs: 4000,
            updatedAt: now,
            everMastered: false,
          },
        },
        events: [],
        mistakeHistory: [],
        updatedAt: now,
      });
    }

    async function openDrill(label: string) {
      await page.goto("/session/order-of-ops");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText(label, { exact: true })).toBeVisible();
      for (const size of [
        { width: 1280, height: 800 },
        { width: 375, height: 800 },
      ]) {
        await page.setViewportSize(size);
        expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
        await expect(page.locator(".katex-error")).toHaveCount(0);
        await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      }
    }

    await seedMastery(0);
    await openDrill("Warm-up");

    await seedMastery(80);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/order-of-ops");
    await page.getByRole("button", { name: /start mastery practice/i }).click();
    await expect(page.getByText("Mastery check", { exact: true })).toBeVisible();
    const before = await promptText(page);
    const answer = page.getByRole("textbox", { name: "Answer input" });
    await answer.fill("0");
    await answer.press("Enter");
    await expect(page.getByText(/not quite — correct answer is/i)).toBeVisible();
    await expect(page.getByText("Mastery check", { exact: true })).toBeVisible();
    await expect(page.getByText("Core", { exact: true })).toHaveCount(0);
    expect(await promptText(page)).toBe(before);
    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
    }
  });

  test("calculus readiness, bonus shelf, and tier checkpoints hold at both viewports", async ({
    page,
  }) => {
    const readiness =
      "0 → Calculus readiness · 0% · 0 / 60 topics · Next: Tier 1 · Foundations";
    await page.addInitScript(() => {
      localStorage.removeItem("deltamu_state_v1");
    });

    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/today");
      await expect(page.getByRole("heading", { name: /today.?s feed/i })).toBeVisible();
      await expect(page.getByText(readiness)).toBeVisible();
      await expect(page.getByRole("link", { name: /start next/i })).toBeVisible();
      await expect(page.getByText("0 / 63")).toBeVisible();
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);

      await page.goto("/map");
      await expect(page.getByRole("region", { name: "Universe star atlas" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Show HUD" })).toContainText("0/63");
      await expect(page.getByRole("button", { name: /theorems sealed/ }).first()).toBeVisible();
      await revealSyllabus(page);
      await expect(page.getByRole("button", { name: /^Sector IX / })).toBeVisible();
      await expect(page.getByRole("button", { name: /Atlas star / })).toHaveCount(63);
      await expect.poll(() => page.locator("svg.pointer-events-none.absolute path").count()).toBeGreaterThan(0);
      expect(await phantomMapEdges(page)).toBe(0);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);

      await page.goto("/map?view=tree");
      await expect(page.getByRole("region", { name: "Skill tree" })).toBeVisible();
      await revealSyllabus(page);
      for (const tier of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
        await expect(page.getByRole("link", { name: `Tier ${tier} Stage Checkpoint` })).toHaveAttribute(
          "href",
          `/session/quiz?tier=${tier}`,
        );
      }
      await expect(page.getByRole("link", { name: "Tier 10 Stage Checkpoint" })).toHaveCount(0);
      const matrix = page.getByRole("button", { name: /Matrix Operations/ });
      await expect(matrix).toBeVisible();
      await page.getByRole("button", { name: "Bonus" }).click();
      await expect(page.getByRole("button", { name: "Bonus" })).toHaveAttribute("aria-pressed", "true");
      expect(await phantomMapEdges(page)).toBe(0);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);

      await page.getByRole("button", { name: "All", exact: true }).click();
      await page.getByRole("link", { name: "Tier 5 Stage Checkpoint" }).click();
      await expect(page).toHaveURL(/\/session\/quiz\?tier=5$/);
      await expect(page.getByText("Tier 5 Checkpoint · Problem 1 of 5")).toBeVisible();
      await expect(page.getByText(/Mixed Mastery Quiz/)).toHaveCount(0);
      await expect(page.getByText("Topic not found")).toHaveCount(0);
      const answer = page.getByRole("textbox", { name: "Answer input" });
      await expect(answer).toBeVisible();
      await answer.fill("0");
      await answer.press("Enter");
      await expect(
        page.getByText("Correct", { exact: true }).or(page.getByText(/not quite/i)),
      ).toBeVisible();
      await page.getByRole("button", { name: /next problem/i }).click();
      await expect(page.getByText("Tier 5 Checkpoint · Problem 2 of 5")).toBeVisible();
      await expect(page.getByText("Topic not found")).toHaveCount(0);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
    }
  });

  test("graphing systems practice loads both graph presets and keeps an edit", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/graphing-systems");
    await page.getByRole("button", { name: /start mastery practice/i }).click();
    await page.getByRole("button", { name: "Scratchpad", exact: true }).click();
    const workbench = page.getByRole("region", { name: "Workbench" });
    await workbench.getByRole("tab", { name: "Tools" }).click();
    await workbench.getByRole("tab", { name: "Graph" }).click();
    const fx = workbench.getByRole("textbox", { name: "f(x)" });
    const gx = workbench.getByRole("textbox", { name: "g(x)" });
    await expect(fx).not.toHaveValue("");
    await expect(gx).not.toHaveValue("");
    const fValue = await fx.inputValue();
    const gValue = await gx.inputValue();
    expect(fValue).not.toMatch(/[\\#{}]/);
    expect(gValue).not.toMatch(/[\\#{}]/);
    await fx.fill(`${fValue}+0`);
    await workbench.getByRole("tab", { name: "Calc" }).click();
    await workbench.getByRole("tab", { name: "Graph" }).click();
    await expect(fx).toHaveValue(`${fValue}+0`);
    await expect(gx).toHaveValue(gValue);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
  });

  test("definite integral practice graphs the integrand only", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/definite-integrals");
    await page.getByRole("button", { name: /start mastery practice/i }).click();
    await page.getByRole("button", { name: "Scratchpad", exact: true }).click();
    const workbench = page.getByRole("region", { name: "Workbench" });
    await workbench.getByRole("tab", { name: "Tools" }).click();
    await workbench.getByRole("tab", { name: "Graph" }).click();
    await expect(workbench.getByRole("textbox", { name: "f(x)" })).toHaveValue(/^\d*x(\^\d+)?$/);
    await expect(workbench.getByRole("textbox", { name: "g(x)" })).toHaveValue("");
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
  });

  test("interactive concept labs update smoothly on limits and integrals without overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/session/limits-continuity");
    const limitLab = page.getByRole("region", { name: /interactive lab/i });
    await expect(limitLab.getByRole("img", { name: /interactive limit graph/i })).toBeVisible();
    await limitLab.getByRole("button", { name: "x = a", exact: true }).click();
    await expect(limitLab).toContainText(/undefined|hole/i);
    await limitLab.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(limitLab).toContainText(/target limit/i);
    await expect(limitLab).toContainText(/approaching from left/i);
    const limitOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(limitOverflow).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/definite-integrals");
    const riemannLab = page.getByRole("region", { name: /interactive lab/i });
    await expect(riemannLab.getByRole("img", { name: /interactive riemann sum/i })).toBeVisible();
    const midpoint = riemannLab.getByRole("button", { name: "Midpoint", exact: true });
    await midpoint.click();
    await expect(midpoint).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
  });

  test("foundations concept labs stay interactive inside the viewport contract", async ({ page }) => {
    const errors = trackConsoleErrors(page);

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const nodeId of ["integers-negatives", "fraction-meaning", "percent-basics"]) {
      await page.setViewportSize({ width: 375, height: 800 });
      await page.goto(`/session/${nodeId}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const figures = page.getByRole("img", { name: /number line|fraction bar|tape diagram/i });
      await expect(figures).toHaveCount(1);
      const lab = page.getByRole("region", { name: /interactive lab/i });
      await expect(lab.getByRole("img")).toHaveCount(1);
      for (const size of [
        { width: 375, height: 800 },
        { width: 1280, height: 800 },
      ]) {
        await page.setViewportSize(size);
        await figures.scrollIntoViewIfNeeded();
        const box = await figures.boundingBox();
        expect(box, nodeId).toBeTruthy();
        expect(box!.x).toBeGreaterThanOrEqual(-1);
        expect(box!.y).toBeGreaterThanOrEqual(-1);
        expect(box!.width).toBeGreaterThan(0);
        expect(box!.height).toBeLessThanOrEqual(241);
        expect(box!.x + box!.width).toBeLessThanOrEqual(size.width + 1);
        expect(box!.y + box!.height).toBeLessThanOrEqual(size.height + 1);
        await assertClean(size);
      }
    }

    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/session/fraction-add-sub");
    const fractionLab = page.getByRole("region", { name: /interactive lab/i });
    await expect(fractionLab.getByRole("img", { name: /fraction bar/i })).toHaveCount(1);
    await expect(fractionLab).toContainText("1/3 = 4/12");
    await fillRange(
      fractionLab.getByRole("slider", { name: "Scale (k)" }),
      "2",
      fractionLab,
      "1/3 = 2/6",
    );
    await fractionLab.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(fractionLab).toContainText("1/3 = 4/12");
    await expect(fractionLab).not.toContainText("1/3 = 2/6");
    for (const size of [
      { width: 375, height: 800 },
      { width: 1280, height: 800 },
    ]) {
      await assertClean(size);
    }

    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/session/signed-arithmetic");
    const lineLab = page.getByRole("region", { name: /interactive lab/i });
    await expect(lineLab.getByRole("img", { name: /number line/i })).toHaveCount(1);
    await expect(lineLab).toContainText("Crosses zero and lands at -3");
    const jump = lineLab.getByRole("slider", { name: "Signed jump" });
    await expect(jump).toHaveAttribute("aria-valuetext", "-8");
    await fillRange(jump, "2", lineLab, "Lands at 7");
    await lineLab.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(jump).toHaveAttribute("aria-valuetext", "-8");
    await expect(lineLab).toContainText("Crosses zero and lands at -3");

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/proportions");
    const tapeLab = page.getByRole("region", { name: /interactive lab/i });
    await expect(tapeLab.getByRole("img", { name: /tape diagram/i })).toHaveCount(1);
    await expect(tapeLab).toContainText("Ratio 5:8 scales to 20:32");
    const scale = tapeLab.getByRole("slider", { name: "Scale factor" });
    await fillRange(scale, "2", tapeLab, "Ratio 5:8 scales to 10:16");
    await tapeLab.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(tapeLab).toContainText("Ratio 5:8 scales to 20:32");

    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/session/percent-change");
    const changeLab = page.getByRole("region", { name: /interactive lab/i });
    await expect(changeLab.getByRole("img", { name: /tape diagram/i })).toHaveCount(1);
    await expect(changeLab).toContainText("20% decrease ends at 40");
    await fillRange(
      changeLab.getByRole("slider", { name: "Percent change" }),
      "20",
      changeLab,
      "20% increase ends at 60",
    );
    await changeLab.getByRole("button", { name: "Change", exact: true }).click();
    await expect(changeLab).toContainText("20% decrease ends at 40");
    await changeLab.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(changeLab).toContainText("20% decrease ends at 40");

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/two-step-equations");
    const balanceLab = page.getByRole("region", { name: /interactive lab/i });
    await expect(balanceLab.getByRole("img")).toHaveCount(1);
    await expect(balanceLab.getByRole("img", { name: /number line|fraction bar|tape diagram/i })).toHaveCount(0);
    await expect(balanceLab).toContainText("Balanced · 3x - 5 = 16");
    await balanceLab.getByRole("button", { name: "Add 5", exact: true }).click();
    await expect(balanceLab).toContainText("Balanced · 3x = 21");
    await balanceLab.getByRole("button", { name: "Divide by 3", exact: true }).click();
    await expect(balanceLab).toContainText("Isolated · x = 7");
    await balanceLab.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(balanceLab).toContainText("Balanced · 3x - 5 = 16");

    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/session/graphing-systems");
    const systemsLab = page.getByRole("region", { name: /interactive lab/i });
    await expect(systemsLab.getByRole("img")).toHaveCount(1);
    await expect(systemsLab.getByRole("img", { name: /number line|fraction bar|tape diagram/i })).toHaveCount(0);
    await expect(systemsLab).toContainText("Lines intersect at (2, 3)");
    const slope = systemsLab.getByRole("slider", { name: "Line 1 slope" });
    await expect(slope).toHaveAttribute("aria-valuetext", "1");
    await fillRange(slope, "3", systemsLab, "Lines intersect at (1, 4)");
    const parallel = systemsLab.getByRole("button", { name: "Parallel", exact: true });
    await parallel.click();
    await expect(parallel).toHaveAttribute("aria-pressed", "true");
    await expect(systemsLab).toContainText("Lines are parallel");
    await systemsLab.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(slope).toHaveAttribute("aria-valuetext", "1");
    await expect(systemsLab).toContainText("Lines intersect at (2, 3)");
    for (const size of [
      { width: 375, height: 800 },
      { width: 1280, height: 800 },
    ]) {
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("right-triangle trig lab shows exact ratios inside the viewport contract", async ({ page }) => {
    const errors = trackConsoleErrors(page);

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of [
      { width: 375, height: 800 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/session/right-triangle-trig");
      await expect(page.getByRole("heading", { level: 1, name: "Right-Triangle Trigonometry" })).toBeVisible();
      const lab = page.getByRole("region", { name: "Interactive lab: Right Triangle" });
      await expect(lab).toBeVisible();
      const figure = lab.getByRole("img");
      await expect(figure).toHaveCount(1);
      const figureLabel = (await figure.getAttribute("aria-label")) ?? "";
      expect(figureLabel).toMatch(/right triangle/i);
      expect(figureLabel).not.toMatch(/number line|fraction bar|tape diagram/i);
      await expect(lab.getByRole("button", { name: "3-4-5", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab).toContainText("3/5");
      const slider = lab.getByRole("slider", { name: "Angle (θ)" });
      await expect(slider).toHaveAttribute("min", "20");
      await expect(slider).toHaveAttribute("max", "70");
      await expect(slider).toHaveAttribute("step", "1");

      await lab.getByRole("button", { name: "30°", exact: true }).click();
      await expect(lab.getByRole("button", { name: "30°", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab).toContainText("1/2");
      await expect(lab).toContainText("√3/2");
      await expect(lab).toContainText("√3/3");

      await lab.getByRole("button", { name: "45°", exact: true }).click();
      await expect(lab).toContainText("√2/2");
      await lab.getByRole("button", { name: "60°", exact: true }).click();
      await expect(lab).toContainText("√3");
      await expect(lab).toContainText("1/2");

      await lab.getByRole("button", { name: "3-4-5", exact: true }).click();
      await expect(lab).toContainText("3/5");
      await expect(lab).toContainText("4/5");
      await expect(lab).toContainText("3/4");

      await lab.getByRole("button", { name: "30°", exact: true }).click();
      await expect(lab).toContainText("1/2");
      await lab.getByRole("button", { name: "Reset", exact: true }).click();
      await expect(lab.getByRole("button", { name: "3-4-5", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab.getByRole("button", { name: "30°", exact: true })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
      await expect(lab).toContainText("3/5");
      await expect(lab).not.toContainText("1/2");
      await expect(slider).toHaveAttribute("aria-valuetext", "36.87°");

      await figure.scrollIntoViewIfNeeded();
      const box = await figure.boundingBox();
      expect(box).toBeTruthy();
      expect(box!.x).toBeGreaterThanOrEqual(-1);
      expect(box!.y).toBeGreaterThanOrEqual(-1);
      expect(box!.width).toBeGreaterThan(0);
      expect(box!.height).toBeLessThanOrEqual(241);
      expect(box!.x + box!.width).toBeLessThanOrEqual(size.width + 1);
      expect(box!.y + box!.height).toBeLessThanOrEqual(size.height + 1);
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("a lesson pauses on worked example 2 when mastery enters the core band", async ({
    page,
  }) => {
    const errors = trackConsoleErrors(page);
    await seedLessonMastery(page, "place-value", 20);
    await page.goto("/session/place-value");
    await expectPointCurrent(page, 1);

    await page.getByRole("button", { name: /start mastery practice/i }).click();
    await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
    await expect(page.getByText("20%", { exact: true })).toBeVisible();
    await expectPointCurrent(page, 1);
    const answer = page.getByRole("textbox", { name: "Answer input" });
    await answer.fill(await readPlaceValueAnswer(page));
    await answer.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Next Problem", exact: true }).click();

    await expect(page.getByRole("heading", { name: "Worked Example 2" })).toBeVisible();
    await expect(page.getByText("Write in expanded form")).toBeVisible();
    await expect(page.getByText("Read a digit's true value")).toHaveCount(0);
    await expect(page.getByText("5000 + 80 + 2")).toBeVisible();
    await expect(page.locator("#main").getByRole("link", { name: "Today" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Scratchpad", exact: true })).toBeVisible();
    await expect(page.getByText(/Target \d+s/)).toBeVisible();
    await expect(page.getByText(/\+\d+ XP/)).toBeVisible();
    const continueCore = page.getByRole("button", { name: "Continue to Core Practice" });
    await expect(continueCore).toBeVisible();
    await expectPointCurrent(page, 2);
    await page.keyboard.press("h");
    await page.keyboard.press("1");
    await expect(continueCore).toBeVisible();
    await expectQuietSession(page);

    await page.getByRole("heading", { name: "Worked Example 2" }).click();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
    await expect(page.getByText("Core", { exact: true })).toBeVisible();
    await expectPointCurrent(page, 2);
    await expect(page.getByRole("heading", { name: "Worked Example 2" })).toHaveCount(0);
    await expectQuietSession(page);
    expect(errors).toEqual([]);
  });

  test("a lesson recaps the formula before the mastery check", async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await seedLessonMastery(page, "place-value", 60);
    await page.goto("/session/place-value");
    await page.getByRole("button", { name: /start mastery practice/i }).click();
    await expect(page.getByText("Core", { exact: true })).toBeVisible();
    await expectPointCurrent(page, 2);
    const answer = page.getByRole("textbox", { name: "Answer input" });
    await answer.fill(await readPlaceValueAnswer(page));
    await answer.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Next Problem", exact: true }).click();

    await expect(page.getByRole("heading", { name: "Key Takeaway" })).toBeVisible();
    await expect(page.getByText(/Every digit in a number/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Worked Example 2" })).toHaveCount(0);
    const formula = await page.locator(".katex-mathml annotation").allTextContents();
    expect(formula.some((line) => line.includes("\\text{digit}"))).toBe(true);
    const startCheck = page.getByRole("button", { name: "Start Mastery Check" });
    await expect(startCheck).toBeVisible();
    await expectPointCurrent(page, 3);
    await expectQuietSession(page);

    await startCheck.click();
    await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
    await expect(page.getByText("Mastery check", { exact: true })).toBeVisible();
    await expect(page.getByText("Core", { exact: true })).toHaveCount(0);
    await expectPointCurrent(page, 3);
    await expect(page.getByRole("button", { name: "Start Mastery Check" })).toHaveCount(0);
    await expectQuietSession(page);
    expect(errors).toEqual([]);
  });

  test("reaching 100 finishes a lesson without the mastery-check interlude", async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await seedLessonMastery(page, "place-value", 90);
    await page.goto("/session/place-value");
    await expectPointCurrent(page, 1);
    await page.getByRole("button", { name: /start mastery practice/i }).click();
    await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
    await expect(page.getByText("Mastery check", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start Mastery Check" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Continue to Core Practice" })).toHaveCount(0);
    await expectPointCurrent(page, 3);
    await expectQuietSession(page);

    const answer = page.getByRole("textbox", { name: "Answer input" });
    await answer.fill(await readPlaceValueAnswer(page));
    await answer.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start Mastery Check" })).toHaveCount(0);
    await page.getByRole("button", { name: "Finish Session", exact: true }).click();
    await expect(page.getByText(/concept mastered/i)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Key Takeaway" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Start Mastery Check" })).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Knowledge points" })).toHaveCount(0);
    await expectQuietSession(page);
    expect(errors).toEqual([]);
  });

  test("review and quiz sittings skip knowledge points and interludes", async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await seedLessonMastery(page, "place-value", 20);

    await page.goto("/session/place-value?mode=review");
    await expect(page.getByRole("navigation", { name: "Knowledge points" })).toHaveCount(0);
    await expect(page.getByText(/spaced review/i)).toBeVisible();
    const reviewAnswer = page.getByRole("textbox", { name: "Answer input" });
    await expect(reviewAnswer).toBeVisible();
    await reviewAnswer.fill("0");
    await reviewAnswer.press("Enter");
    await expect(
      page.getByText("Correct", { exact: true }).or(page.getByText(/not quite/i)),
    ).toBeVisible();
    await page.getByRole("button", { name: "Next Problem", exact: true }).click();
    await expect(reviewAnswer).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue to Core Practice" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Start Mastery Check" })).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Knowledge points" })).toHaveCount(0);
    await expectQuietSession(page);

    await page.goto("/session/quiz");
    await expect(page.getByText(/Mixed Mastery Quiz/)).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Knowledge points" })).toHaveCount(0);
    const quizAnswer = page.getByRole("textbox", { name: "Answer input" });
    await expect(quizAnswer).toBeVisible();
    await quizAnswer.fill("0");
    await quizAnswer.press("Enter");
    await expect(
      page.getByText("Correct", { exact: true }).or(page.getByText(/not quite/i)),
    ).toBeVisible();
    await page.getByRole("button", { name: "Next Problem", exact: true }).click();
    await expect(quizAnswer).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue to Core Practice" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Start Mastery Check" })).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Knowledge points" })).toHaveCount(0);
    await expectQuietSession(page);
    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("tier 1–8 calculus bridges and stepped worked examples stay inside the viewport", async ({
    page,
  }) => {
    const errors = trackConsoleErrors(page);

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/place-value");
    const learn = page.locator("section").filter({
      has: page.getByRole("heading", { level: 1, name: "Place Value & Expanded Form" }),
    });
    await expect(learn.getByText("Why Calculus needs this")).toBeVisible();
    await expect(learn.getByRole("heading", { name: "Worked Examples" })).toBeVisible();
    await expect(learn.getByText("Example 1")).toBeVisible();
    await expect(learn.getByText("Answer:").first()).toBeVisible();
    await expect(learn.getByRole("button", { name: "Step through" }).first()).toBeVisible();
    await expect(learn.getByRole("button", { name: "Reveal next step" })).toHaveCount(0);

    const example1 = learn
      .locator("p", { hasText: "Example 1 · Read a digit's true value" })
      .locator("..");
    await expect(example1.getByRole("button", { name: "Step through" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await example1.getByRole("button", { name: "Step through" }).click();
    await expect(example1.getByRole("button", { name: "Reveal next step" })).toBeVisible();
    await expect(example1.getByText("Answer:")).toHaveCount(0);
    await expect(example1.getByRole("button", { name: "Show all steps" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    for (let guard = 0; guard < 6; guard += 1) {
      const next = example1.getByRole("button", { name: "Reveal next step" });
      if ((await next.count()) === 0) break;
      await next.click();
    }
    await expect(example1.getByRole("button", { name: "Reveal answer" })).toBeVisible();
    await expect(example1.getByText("Answer:")).toHaveCount(0);
    await example1.getByRole("button", { name: "Reveal answer" }).click();
    await expect(example1.getByText("Answer:")).toBeVisible();
    await expect(example1.getByRole("button", { name: "Reveal answer" })).toHaveCount(0);
    await example1.getByRole("button", { name: "Show all steps" }).click();
    await expect(example1.getByRole("button", { name: "Step through" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await expect(example1.getByText("Answer:")).toBeVisible();
    await expect(example1.getByText("hundreds place")).toBeVisible();
    await expect(learn.getByRole("button", { name: "Reveal next step" })).toHaveCount(0);

    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await assertClean(size);
    }

    for (const nodeId of ["limits-continuity", "matrix-operations"]) {
      await page.goto(`/session/${nodeId}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText("Why Calculus needs this")).toHaveCount(0);
      for (const size of [
        { width: 1280, height: 800 },
        { width: 375, height: 800 },
      ]) {
        await assertClean(size);
      }
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("daily session summary ties today and review into one queue", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = trackConsoleErrors(page);
    const day = 86_400_000;

    async function expectClean() {
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    async function openPath(path: string) {
      const sync = page.waitForResponse(
        (res) => res.url().includes("/api/deltamu/sync") && res.request().method() === "GET",
      );
      await page.goto(path);
      await sync;
    }

    function mastered(nodeId: string, now: number, dueAt: number) {
      return {
        nodeId,
        status: "mastered",
        masteryScore: 100,
        stabilityDays: 40,
        reps: 5,
        lapses: 0,
        lastReviewedAt: now,
        dueAt,
        avgResponseMs: 4000,
        updatedAt: now,
        everMastered: true,
      };
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await openPath("/today");
    const session = page.getByRole("region", { name: "Daily session" });
    await expect(page.getByRole("heading", { name: /today.?s feed/i })).toBeVisible();
    await expect(session).toBeVisible();
    await expect(session).toContainText("0 / 50");
    await expect(session).toContainText(/~\d+ min/);
    await expect(session).toContainText("0 due");
    await expect(session).toContainText("0 open slips");
    await expect(session.getByRole("link", { name: "Repair slips" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Tier 1 checkpoint" })).toHaveAttribute(
      "href",
      "/session/quiz?tier=1",
    );
    await expect(page.getByRole("link", { name: /Stage Checkpoint/ })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Watch these slips" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Repair open slips/ })).toHaveCount(0);
    await expect(page.getByText("0 / 63")).toBeVisible();
    await expect(page.getByRole("radiogroup", { name: "Daily XP goal" })).toBeVisible();
    await expect(page.getByText("Saved on this device")).toBeVisible();
    await expect(page.getByRole("link", { name: /Start Next/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "Take Diagnostic" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Weekly Standings" })).toHaveCount(0);
    await expectClean();

    await page.setViewportSize({ width: 375, height: 800 });
    await expect(session).toBeVisible();
    await expect(session).toContainText("0 open slips");
    await expectClean();

    await page.setViewportSize({ width: 1280, height: 800 });
    await openPath("/character");
    await expect(page.getByRole("heading", { name: "Weekly Standings" })).toBeVisible();
    await expectClean();

    const now = Date.now();
    await page.evaluate((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: null,
      mastery: {},
      events: [],
      mistakeHistory: [
        {
          patternId: "tens-ones",
          nodeId: "place-value",
          diagnosis: "The tens digit was read as ones.",
          count: 1,
          lastSeenAt: now,
        },
      ],
      updatedAt: now,
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await openPath("/today");
    await expect(session.getByRole("link", { name: "Repair slips" })).toHaveAttribute(
      "href",
      "/session/slips",
    );
    await expect(session).toContainText("1 open slip");
    await expect(page.getByRole("link", { name: /Repair open slips/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Start Next/ })).toHaveAttribute("href", "/diagnostic");
    await expect(page.getByRole("heading", { name: "Watch these slips" })).toHaveCount(0);
    await expectClean();
    await page.setViewportSize({ width: 375, height: 800 });
    await expect(session.getByRole("link", { name: "Repair slips" })).toBeVisible();
    await expectClean();

    await page.evaluate((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: now,
      mastery: {
        "place-value": mastered("place-value", now, now + day),
        "multi-digit-ops": mastered("multi-digit-ops", now, now + 2 * day),
        "order-of-ops": mastered("order-of-ops", now, now + 3 * day),
        "factors-multiples": mastered("factors-multiples", now, now + 4 * day),
        "integers-negatives": {
          ...mastered("integers-negatives", now, now - day),
          stabilityDays: 2,
          lastReviewedAt: now - 4 * day,
        },
      },
      events: [
        {
          id: "today-xp",
          nodeId: "place-value",
          kind: "lesson",
          correct: true,
          responseMs: 4000,
          fluency: "fast",
          xpEarned: 20,
          createdAt: now,
        },
      ],
      mistakeHistory: [
        {
          patternId: "tens-ones",
          nodeId: "place-value",
          diagnosis: "The tens digit was read as ones.",
          count: 1,
          lastSeenAt: now,
        },
        {
          patternId: "sign-flip",
          nodeId: "integers-negatives",
          diagnosis: "The sign flipped before the subtraction.",
          count: 1,
          repaired: 1,
          lastSeenAt: now,
        },
      ],
      updatedAt: now,
    });

    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await openPath("/today");
      await expect(session).toContainText("20 / 50");
      await expect(session).toContainText("1 due");
      await expect(session).toContainText("1 open slip");
      await expect(session.getByRole("link", { name: "Repair slips" })).toHaveCount(0);
      await expect(page.getByRole("link", { name: "Tier 2 checkpoint" })).toHaveAttribute(
        "href",
        "/session/quiz?tier=2",
      );
      await expect(page.getByRole("link", { name: /Stage Checkpoint/ })).toHaveCount(0);
      await expect(page.getByRole("heading", { name: "Watch these slips" })).toHaveCount(0);
      const repair = page.getByRole("link", { name: /Repair open slips/ });
      await expect(repair).toHaveAttribute("href", "/session/slips");
      await expect(repair).toContainText("Slip Repair");
      await expect(repair).toContainText("~5 min");
      await expect(repair).toContainText("Start Next");
      await expect(page.getByRole("link", { name: /Start Next/ })).toHaveCount(1);
      const feed = page.locator("section").filter({
        has: page.getByRole("heading", { name: /Up Next/ }),
      });
      await expect(feed.getByRole("link", { name: /Start Next/ })).toHaveCount(0);
      await expect(feed.getByText("Open", { exact: true }).first()).toBeVisible();
      await expect(page.getByRole("radiogroup", { name: "Daily XP goal" })).toBeVisible();
      await expect(page.getByText("Saved on this device")).toBeVisible();
      await expect(page.getByRole("link", { name: "Retake Diagnostic" })).toBeVisible();
      await expect(page.getByText("5 / 63")).toBeVisible();
      await expectClean();

      await openPath("/review");
      await expect(page.getByRole("heading", { name: "1 concept ready for review" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Review Next" })).toHaveCount(0);
      await expect(page.getByRole("link", { name: "Launch Flight →" })).toHaveAttribute(
        "href",
        "/session/integers-negatives?mode=review",
      );
      await expect(page.getByRole("link", { name: /Start Interleaved Review/ })).toHaveCount(0);
      await expect(page.getByText("Due now · ~3 min", { exact: true })).toHaveCount(2);
      await expect(page.getByRole("link", { name: "Repair slips" })).toHaveAttribute(
        "href",
        "/session/slips",
      );
      await expect(page.getByRole("link", { name: /Today.s Feed/ })).toHaveAttribute("href", "/today");
      const upcoming = page.getByRole("heading", { name: "Upcoming", exact: true }).locator("..");
      await expect(upcoming.getByRole("link", { name: /Practice early/ })).toHaveCount(3);
      await expect(upcoming.getByRole("link", { name: /Practice early/ }).nth(0)).toHaveAttribute(
        "href",
        "/session/place-value?mode=review",
      );
      await expect(upcoming.getByRole("link", { name: /Practice early/ }).nth(0)).toContainText(
        "Upcoming · ~3 min",
      );
      await expect(upcoming.getByRole("link", { name: /Practice early/ }).nth(1)).toHaveAttribute(
        "href",
        "/session/multi-digit-ops?mode=review",
      );
      await expect(upcoming.getByRole("link", { name: /Practice early/ }).nth(2)).toHaveAttribute(
        "href",
        "/session/order-of-ops?mode=review",
      );
      await expect(upcoming).not.toContainText("Factors, Multiples");
      await expect(upcoming.getByRole("link", { name: /Review Next|Start Interleaved Review/ })).toHaveCount(0);
      await expect(page.getByRole("heading", { name: "Memory Queue Caught Up" })).toHaveCount(0);
      await expectClean();
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("exponentials-logarithms lab shows the exponential and log inverse inside the viewport", async ({
    page,
  }) => {
    const errors = trackConsoleErrors(page);

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of [
      { width: 375, height: 844 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/session/exponentials-logarithms");
      await expect(
        page.getByRole("heading", { level: 1, name: "Exponential & Logarithmic Functions" }),
      ).toBeVisible();
      const lab = page.getByRole("region", { name: "Interactive lab: Exponential & Log" });
      await expect(lab).toBeVisible();
      const figure = lab.getByRole("img");
      await expect(figure).toHaveCount(1);
      const figureLabel = (await figure.getAttribute("aria-label")) ?? "";
      expect(figureLabel).toMatch(/base 2/i);
      expect(figureLabel).toMatch(/x = 1/);

      await expect(lab.getByRole("button", { name: "Base 2", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab).toContainText("2^1 = 2");
      await expect(lab).toContainText("log₂(2) = 1");
      await expect(lab).toContainText("Base 2 · each +1 in x doubles the height");

      if (size.width === 1280) {
        const scratchpad = page.getByRole("button", { name: "Scratchpad", exact: true });
        await expect(scratchpad).toBeVisible();
        await expect(scratchpad).toHaveAttribute("aria-pressed", "false");
        await scratchpad.click();
        await expect(scratchpad).toHaveAttribute("aria-pressed", "true");
      }
      await expectMetricFits(lab, "log₂(2) = 1");

      const slider = lab.getByRole("slider", { name: "Input (x)" });
      await expect(slider).toHaveAttribute("min", "-2");
      await expect(slider).toHaveAttribute("max", "2");
      await expect(slider).toHaveAttribute("step", "0.5");

      await lab.getByRole("button", { name: "Base e", exact: true }).click();
      await expect(lab.getByRole("button", { name: "Base e", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await fillRange(slider, "0", lab, "e^0 = 1");
      await expect(lab).toContainText("ln(1) = 0");
      await expectMetricFits(lab, "ln(1) = 0");
      await expect(lab).toContainText("its slope equals its height");
      await expect(lab).toContainText("own derivative");

      await lab.getByRole("button", { name: "Base 10", exact: true }).click();
      await fillRange(slider, "2", lab, "log₁₀(100) = 2");
      await expectMetricFits(lab, "log₁₀(100) = 2");
      await expect(lab).toContainText("100");
      await expect(lab).toContainText("10^2 = 100");
      await expect(lab).toContainText("value above the window");

      await lab.getByRole("button", { name: "Base 2", exact: true }).click();
      await fillRange(slider, "-1", lab, "0.5");

      await lab.getByRole("button", { name: "Reset", exact: true }).click();
      await expect(lab.getByRole("button", { name: "Base 2", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab).toContainText("2^1 = 2");
      await expect(lab).not.toContainText("0.5");

      await figure.scrollIntoViewIfNeeded();
      const box = await figure.boundingBox();
      expect(box).toBeTruthy();
      expect(box!.x).toBeGreaterThanOrEqual(-1);
      expect(box!.y).toBeGreaterThanOrEqual(-1);
      expect(box!.width).toBeGreaterThan(0);
      expect(box!.height).toBeLessThanOrEqual(241);
      expect(box!.x + box!.width).toBeLessThanOrEqual(size.width + 1);
      expect(box!.y + box!.height).toBeLessThanOrEqual(size.height + 1);
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("linear-systems scratchpad keeps y = x + 1 fully visible", async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/linear-systems");
    await expect(
      page.getByRole("heading", { level: 1, name: "Systems of Two Linear Equations" }),
    ).toBeVisible();
    const scratchpad = page.getByRole("button", { name: "Scratchpad", exact: true });
    await expect(scratchpad).toBeVisible();
    await expect(scratchpad).toHaveAttribute("aria-pressed", "false");
    await scratchpad.click();
    await expect(scratchpad).toHaveAttribute("aria-pressed", "true");
    const lab = page.getByRole("region", { name: "Interactive lab: Two Lines" });
    await expect(lab).toBeVisible();
    await expectMetricFits(lab, "y = x + 1");
    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("function-composition-inverses lab shows order and the inverse inside the viewport", async ({
    page,
  }) => {
    const errors = trackConsoleErrors(page);

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of [
      { width: 375, height: 844 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/session/function-composition-inverses");
      await expect(
        page.getByRole("heading", { level: 1, name: "Function Composition & Inverses" }),
      ).toBeVisible();
      const lab = page.getByRole("region", { name: "Interactive lab: Composition & Inverse" });
      await expect(lab).toBeVisible();
      const figure = lab.getByRole("img");
      await expect(figure).toHaveCount(1);
      const figureLabel = (await figure.getAttribute("aria-label")) ?? "";
      expect(figureLabel).toMatch(/Scale/);
      expect(figureLabel).toMatch(/x = 1/);

      await expect(lab.getByRole("button", { name: "Scale", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab).toContainText("2x + 11");
      await expect(lab).toContainText("g(1) = 5");
      await expect(lab).toContainText("f(5) = 13");

      if (size.width === 1280) {
        const scratchpad = page.getByRole("button", { name: "Scratchpad", exact: true });
        await expect(scratchpad).toBeVisible();
        await expect(scratchpad).toHaveAttribute("aria-pressed", "false");
        await scratchpad.click();
        await expect(scratchpad).toHaveAttribute("aria-pressed", "true");
        await expectMetricFits(lab, "2x + 11");
      }

      const slider = lab.getByRole("slider", { name: "Input (x)" });
      await expect(slider).toHaveAttribute("min", "-2");
      await expect(slider).toHaveAttribute("max", "6");
      await expect(slider).toHaveAttribute("step", "1");
      await fillRange(slider, "2", lab, "g(2) = 6");
      await expect(lab).toContainText("2x + 11");

      await lab.getByRole("button", { name: "Twice", exact: true }).click();
      await expect(lab.getByRole("button", { name: "Twice", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab).toContainText("4x + 9");
      await expect(lab).toContainText("4x + 6");

      await lab.getByRole("button", { name: "Inverse", exact: true }).click();
      await expect(lab.getByRole("button", { name: "Inverse", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab).toContainText("11");
      await expect(lab).toContainText("4");
      await expect(lab).toContainText("f⁻¹(11) = 4");

      await lab.getByRole("button", { name: "Shifts", exact: true }).click();
      await expect(lab.getByRole("button", { name: "Shifts", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab).toContainText("x + 7");

      await lab.getByRole("button", { name: "Reset", exact: true }).click();
      await expect(lab.getByRole("button", { name: "Scale", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab).toContainText("2x + 11");
      await expect(lab).toContainText("g(1) = 5");
      await expect(lab).not.toContainText("g(2) = 6");
      await expect(lab).not.toContainText("4x + 9");

      await figure.scrollIntoViewIfNeeded();
      const box = await figure.boundingBox();
      expect(box).toBeTruthy();
      expect(box!.x).toBeGreaterThanOrEqual(-1);
      expect(box!.y).toBeGreaterThanOrEqual(-1);
      expect(box!.width).toBeGreaterThan(0);
      expect(box!.height).toBeLessThanOrEqual(241);
      expect(box!.x + box!.width).toBeLessThanOrEqual(size.width + 1);
      expect(box!.y + box!.height).toBeLessThanOrEqual(size.height + 1);
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("Personal Math Vault search, freshness, and Show next hold at both viewports", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);
    const day = 86_400_000;

    async function assertCleanMap() {
      await expect(page.getByRole("region", { name: "Universe star atlas" })).toBeVisible();
      await revealSyllabus(page);
      await expect(page.getByRole("button", { name: /Atlas star / })).toHaveCount(63);
      await expect(page.getByRole("link", { name: "Tier 10 Stage Checkpoint" })).toHaveCount(0);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    }

    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/map");
      await assertCleanMap();

      const search = page.getByRole("searchbox", { name: "Find a topic" });
      const quadStar = page.locator('[data-node-id="quadratic-formula"]');
      const placeStar = page.locator('[data-node-id="place-value"]');
      await search.fill("quadratic");
      await expect(quadStar).not.toHaveAttribute("data-star-dim", "true");
      await expect(placeStar).toHaveAttribute("data-star-dim", "true");
      await expect(page.locator('[data-node-id="matrix-operations"]')).toHaveAttribute("data-star-dim", "true");

      await search.fill("");
      await expect(placeStar).not.toHaveAttribute("data-star-dim", "true");

      const tier7 = page.getByRole("button", { name: "Tier 7", exact: true });
      await tier7.click();
      await expect(tier7).toHaveAttribute("aria-pressed", "true");
      await expect(placeStar).toHaveAttribute("data-star-dim", "true");
      await expect(quadStar).not.toHaveAttribute("data-star-dim", "true");

      const allTiers = page.getByRole("button", { name: "All", exact: true });
      await allTiers.click();
      await expect(allTiers).toHaveAttribute("aria-pressed", "true");
      await expect(placeStar).not.toHaveAttribute("data-star-dim", "true");
      await assertCleanMap();
    }

    const now = Date.now();
    const dueRetrievability = Math.exp(-5 / 2);
    expect(dueRetrievability).toBeLessThan(0.78);
    const backup = {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: now,
      mastery: {
        "place-value": {
          nodeId: "place-value",
          status: "mastered",
          masteryScore: 100,
          stabilityDays: 2,
          reps: 4,
          lapses: 0,
          lastReviewedAt: now - 5 * day,
          dueAt: now - day,
          avgResponseMs: 4000,
          updatedAt: now,
          everMastered: true,
        },
        "quadratic-formula": {
          nodeId: "quadratic-formula",
          status: "mastered",
          masteryScore: 100,
          stabilityDays: 40,
          reps: 4,
          lapses: 0,
          lastReviewedAt: now,
          dueAt: now + 6 * day,
          avgResponseMs: 4000,
          updatedAt: now,
          everMastered: true,
        },
      },
      events: [],
      mistakeHistory: [],
      updatedAt: now,
    };

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/settings");
    const mathImport = page.locator("#deltamu-import-file");
    await expect(mathImport.locator("xpath=..").getByRole("button", { name: "Import backup" })).toBeVisible();
    await mathImport.setInputFiles({
      name: "deltamu-backup.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup)),
    });
    await expect(page.getByRole("status")).toContainText(/Restored backup/);

    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/map");
      await expect(page.getByRole("region", { name: "Universe star atlas" })).toBeVisible();
      await expect(page.locator('[data-node-id="matrix-operations"]')).toHaveCount(0);

      await page.locator('[data-node-id="quadratic-formula"]').click();
      await expect(page.locator("body")).toContainText(/Fresh · \d+%/);
      await page.keyboard.press("Escape");

      await page.locator('[data-node-id="place-value"]').click();
      await expect(page.locator("body")).toContainText(/Due · \d+%/);
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: "Tier 7", exact: true }).click();
      await expect(page.getByText("Next is hidden by the current filters")).toBeVisible();
      await page.getByRole("button", { name: "Show next" }).click();
      await expect(page.getByRole("button", { name: "All", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(page.locator("body")).toContainText(/Due · \d+%/);
      await expect(page.locator('[data-node-id="matrix-operations"]')).toHaveCount(0);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("rational-radical-expressions lab shows radicals and canceled rationals inside the viewport", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of [
      { width: 375, height: 844 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/session/rational-radical-expressions");
      await expect(
        page.getByRole("heading", { level: 1, name: "Rational & Radical Expressions" }),
      ).toBeVisible();
      const lab = page.getByRole("region", { name: "Interactive lab: Radicals & Rationals" });
      await expect(lab).toBeVisible();
      const figure = lab.getByRole("img");
      await expect(figure).toHaveCount(1);
      const figureLabel = (await figure.getAttribute("aria-label")) ?? "";
      expect(figureLabel).toMatch(/Root/);
      expect(figureLabel).toMatch(/5√2/);

      await expect(lab.getByRole("button", { name: "Root", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab.getByRole("button", { name: "2", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab).toContainText("5√2");
      await expect(lab).toContainText("50");
      await expect(lab).toContainText("Simplest radical");

      if (size.width === 1280) {
        const scratchpad = page.getByRole("button", { name: "Scratchpad", exact: true });
        await expect(scratchpad).toBeVisible();
        await expect(scratchpad).toHaveAttribute("aria-pressed", "false");
        await scratchpad.click();
        await expect(scratchpad).toHaveAttribute("aria-pressed", "true");
      }
      await expectMetricFits(lab, "5√2");

      await lab.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(lab.getByRole("button", { name: "Cancel", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab.getByRole("button", { name: "Difference", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab).toContainText("x + 3");
      await expect(lab).toContainText("x = 3");
      await expect(lab).toContainText("Undefined");
      const cancelLabel = (await figure.getAttribute("aria-label")) ?? "";
      expect(cancelLabel).toMatch(/Cancel/);
      expect(cancelLabel).toMatch(/x \+ 3/);
      expect(cancelLabel).toMatch(/hole x = 3/);

      const probe = lab.getByRole("slider", { name: "Probe (x)" });
      await expect(probe).toHaveAttribute("min", "-8");
      await expect(probe).toHaveAttribute("max", "8");
      await expect(probe).toHaveAttribute("step", "1");
      await fillRange(probe, "1", lab, "y = 4");
      await expect(lab).toContainText("Defined");
      await expect(lab).toContainText("4");
      await expect(lab).not.toContainText("Undefined");

      await lab.getByRole("button", { name: "Square", exact: true }).click();
      await expect(lab.getByRole("button", { name: "Square", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab).toContainText("-3");
      await expect(lab).toContainText("x + 3");
      expect(await figure.getAttribute("aria-label")).toMatch(/hole x = -3/);

      await lab.getByRole("button", { name: "Reset", exact: true }).click();
      await expect(lab.getByRole("button", { name: "Root", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(lab).toContainText("5√2");
      await expect(lab).toContainText("50");
      await expect(lab).not.toContainText("x + 3");
      expect(await figure.getAttribute("aria-label")).toMatch(/Root/);

      await figure.scrollIntoViewIfNeeded();
      const box = await figure.boundingBox();
      expect(box).toBeTruthy();
      expect(box!.x).toBeGreaterThanOrEqual(-1);
      expect(box!.y).toBeGreaterThanOrEqual(-1);
      expect(box!.width).toBeGreaterThan(0);
      expect(box!.height).toBeLessThanOrEqual(241);
      expect(box!.x + box!.width).toBeLessThanOrEqual(size.width + 1);
      expect(box!.y + box!.height).toBeLessThanOrEqual(size.height + 1);
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("Point 2 transfers the first Core problem onto the worked example", async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await seedLessonMastery(page, "place-value", 20);
    await page.goto("/session/place-value");
    await page.getByRole("button", { name: /start mastery practice/i }).click();
    await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();

    const warm = page.getByRole("textbox", { name: "Answer input" });
    await warm.fill(await readPlaceValueAnswer(page));
    await warm.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Next Problem", exact: true }).click();

    await expect(page.getByRole("heading", { name: "Worked Example 2" })).toBeVisible();
    await expect(page.getByText("The next problems use the same move")).toBeVisible();
    await page.getByRole("button", { name: "Continue to Core Practice" }).click();

    await expect(page.getByText("Core", { exact: true })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
    const expanded = await readExpandedSum(page);
    const collapsed = page.getByRole("textbox", { name: "Answer input" });
    await collapsed.fill(expanded.collapsed);
    await collapsed.press("Enter");
    await expect(page.getByText(/Not quite/)).toBeVisible();
    await expect(page.getByText(/collapsed/i)).toBeVisible();

    await page.getByRole("button", { name: "Try a fresh twin" }).click();
    await expect(page.getByText("Core", { exact: true })).toBeVisible();
    const twin = await readExpandedSum(page);
    const retry = page.getByRole("textbox", { name: "Answer input" });
    await retry.fill(twin.expanded);
    await retry.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();

    await seedLessonMastery(page, "fraction-meaning", 20);
    await page.goto("/session/fraction-meaning");
    await page.getByRole("button", { name: /start mastery practice/i }).click();
    await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
    const fraction = page.getByRole("textbox", { name: "Answer input" });
    await fraction.fill(await readSimplifiedFraction(page));
    await fraction.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Next Problem", exact: true }).click();
    await page.getByRole("button", { name: "Continue to Core Practice" }).click();

    await expect(page.getByText("Core", { exact: true })).toBeVisible();
    const numerator = await promptText(page);
    expect(numerator.toLowerCase()).toContain("numerator");
    const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
    expect(tex.join(" ")).toMatch(/\\frac\{\?\}/);

    await expectQuietSession(page);
    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("Enter submit gesture keeps Correct and Not quite until the key is released", async ({
    page,
  }) => {
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/place-value");
    await page.getByRole("button", { name: /start mastery practice/i }).click();

    const answer = page.getByRole("textbox", { name: "Answer input" });
    await expect(answer).toBeVisible();
    const warmPrompt = await promptText(page);
    await answer.fill(await readPlaceValueAnswer(page));

    await page.keyboard.down("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Next Problem", exact: true })).toBeVisible();
    await page.keyboard.up("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await expect(page.getByText("Enter continues", { exact: true }).first()).toBeVisible();
    expect(await promptText(page)).toBe(warmPrompt);

    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve());
        }),
    );
    await page.keyboard.press("Enter");
    await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
    const secondPrompt = await promptText(page);
    expect(secondPrompt).not.toBe(warmPrompt);
    await expect(page.getByText("Correct", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Worked Example 2" })).toHaveCount(0);

    const retry = page.getByRole("textbox", { name: "Answer input" });
    await retry.fill("999999");
    await page.keyboard.down("Enter");
    await expect(page.getByText(/Not quite/)).toBeVisible();
    await expect(page.getByText(/What likely happened/)).toBeVisible();
    await page.keyboard.up("Enter");
    await expect(page.getByText(/Not quite/)).toBeVisible();
    await expect(page.getByText(/What likely happened/)).toBeVisible();
    await expect(page.getByText("Enter continues", { exact: true }).first()).toBeVisible();
    expect(await promptText(page)).toBe(secondPrompt);

    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve());
        }),
    );
    await page.getByRole("button", { name: "Next Problem", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();

    await page.getByRole("button", { name: "Choices", exact: true }).click();
    const choicePrompt = await promptText(page);
    const scoreBefore = await page.evaluate(() => {
      const raw = localStorage.getItem("deltamu_state_v1");
      const parsed = raw ? (JSON.parse(raw) as { mastery?: Record<string, { masteryScore?: number }> }) : null;
      return parsed?.mastery?.["place-value"]?.masteryScore ?? 0;
    });
    await page.keyboard.down("1");
    const correct = page.getByText("Correct", { exact: true });
    const miss = page.getByText(/Not quite/);
    await expect(correct.or(miss)).toBeVisible();
    await page.keyboard.up("1");
    await expect(correct.or(miss)).toBeVisible();
    expect(await promptText(page)).toBe(choicePrompt);
    const sawCorrect = await correct.isVisible();
    if (sawCorrect) {
      await expect(miss).toHaveCount(0);
    } else {
      await expect(miss).toBeVisible();
      await expect(page.getByText(/What likely happened/)).toBeVisible();
    }

    const scoreAfter = await page.evaluate(() => {
      const raw = localStorage.getItem("deltamu_state_v1");
      const parsed = raw ? (JSON.parse(raw) as { mastery?: Record<string, { masteryScore?: number }> }) : null;
      return parsed?.mastery?.["place-value"]?.masteryScore ?? 0;
    });
    const expectsInterlude = scoreBefore < 35 && scoreAfter >= 35 && scoreAfter < 75;

    const next = page.getByRole("button", { name: /next problem|finish session/i });
    await next.focus();
    await page.keyboard.press("Enter");

    const interlude = page.getByRole("heading", { name: "Worked Example 2" });
    if (expectsInterlude) {
      await expect(interlude).toBeVisible();
      await expect(page.getByRole("button", { name: "Continue to Core Practice" })).toBeVisible();
      await expect(page.getByRole("button", { name: /^Option 1:/ })).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toHaveCount(0);
    } else {
      await expect(interlude).toHaveCount(0);
      await expect(correct).toHaveCount(0);
      await expect(miss).toHaveCount(0);
      await expect(page.getByRole("button", { name: /^Option 1:/ })).toBeVisible();
      expect(await promptText(page)).not.toBe(choicePrompt);
    }

    const landed = expectsInterlude ? "Worked Example 2" : await promptText(page);
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
    );
    if (expectsInterlude) {
      await expect(interlude).toBeVisible();
      await expect(page.getByRole("button", { name: /^Option 1:/ })).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toHaveCount(0);
    } else {
      expect(await promptText(page)).toBe(landed);
      await expect(correct).toHaveCount(0);
      await expect(miss).toHaveCount(0);
      await expect(page.getByRole("button", { name: /^Option 1:/ })).toBeVisible();
    }

    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("derivatives-power-chain lesson and review grade a canceled difference quotient", async ({
    page,
  }) => {
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/session/derivatives-power-chain");
    await page.getByRole("button", { name: /start mastery practice/i }).click();

    const answer = page.getByRole("textbox", { name: "Answer input" });
    await expect(answer).toBeVisible();
    await expect(page.getByText("Format: canceled quotient")).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await answer.fill("0");
    await answer.press("Enter");
    await expect(page.getByText(/Not quite/)).toBeVisible();
    await expect(page.getByText(/denominator zero/i)).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await page.getByRole("button", { name: "Next Problem", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
    await expect(page.getByText("Format: canceled quotient")).toHaveCount(0);
    await expect(page.locator("section div.text-lg")).toContainText("monomial");

    await seedLessonMastery(page, "derivatives-power-chain", 40);
    await page.goto("/session/derivatives-power-chain?mode=review");
    await expect(page.getByText(/spaced review/i)).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
    await expect(page.getByText("Format: canceled quotient")).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    const review = page.getByRole("textbox", { name: "Answer input" });
    await review.fill("0");
    await review.press("Enter");
    await expect(page.getByText(/Not quite/)).toBeVisible();
    await page.getByRole("button", { name: "Next Problem", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
    await expect(page.getByText("Format: canceled quotient")).toHaveCount(0);

    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/\bGED\b/);
    expect(await page.locator("body").innerText()).not.toContain("$");
    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("limits-continuity lesson and review open on a canceled limit", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    async function missTheHole() {
      const answer = page.getByRole("textbox", { name: "Answer input" });
      await expect(answer).toBeVisible();
      await expect(page.getByText("Format: canceled quotient")).toBeVisible();
      await answer.fill("0");
      await answer.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      await expect(page.getByText(/denominator zero/i)).toBeVisible();
      await page.getByRole("button", { name: "Next Problem", exact: true }).click();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: canceled quotient")).toHaveCount(0);
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/limits-continuity");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await missTheHole();
      await assertClean(size);
    }

    await seedLessonMastery(page, "limits-continuity", 40);
    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/limits-continuity?mode=review");
      await expect(page.getByText(/spaced review/i)).toBeVisible();
      await missTheHole();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("definite-integrals lesson grades both FTC bounds at desktop and phone", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/definite-integrals");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      const answer = page.getByRole("textbox", { name: "Answer input" });
      await expect(answer).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();
      const opener = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
      expect(opener.join(" ")).toMatch(/\\int_\{[1-9]/);
      await readBothBoundsIntegral(page);

      await answer.fill("8/1");
      await answer.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      await assertClean(size);

      const missed = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin" }).click();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(missed);
      await expect(page.getByText("Format: evaluated number")).toBeVisible();
      const rejected = await readBothBoundsIntegral(page);
      const unfinished = page.getByRole("textbox", { name: "Answer input" });
      await unfinished.fill(rejected.unfinished);
      await unfinished.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      expect(await note.innerText()).not.toContain(rejected.exact);
      await assertClean(size);

      const rejectedPrompt = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin" }).click();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejectedPrompt);
      await expect(page.getByText("Format: evaluated number")).toBeVisible();
      const exact = await readBothBoundsIntegral(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(exact.exact);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("an unassisted limits lapse shows Review next for rescued prerequisites", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);
    const now = Date.now();
    const day = 86_400_000;
    const mastered = (nodeId: string) => ({
      nodeId,
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 30,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now,
      dueAt: now + 7 * day,
      avgResponseMs: 4000,
      updatedAt: now,
      everMastered: true,
    });
    const backup = {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: now,
      mastery: {
        "rational-radical-expressions": mastered("rational-radical-expressions"),
        "function-composition-inverses": mastered("function-composition-inverses"),
        "limits-continuity": mastered("limits-continuity"),
      },
      events: [],
      mistakeHistory: [],
      updatedAt: now,
    };

    await page.goto("/settings");
    const mathImport = page.locator("#deltamu-import-file");
    await expect(mathImport.locator("xpath=..").getByRole("button", { name: "Import backup" })).toBeVisible();
    await mathImport.setInputFiles({
      name: "deltamu-backup.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup)),
    });
    await expect(page.getByRole("status")).toContainText(/Restored backup/);

    await page.goto("/session/limits-continuity?mode=review");
    const answer = page.getByRole("textbox", { name: "Answer input" });
    await expect(answer).toBeVisible();
    await answer.fill("0");
    await answer.press("Enter");
    await expect(page.getByText(/Not quite/)).toBeVisible();
    await expect(
      page.getByText("Review next: Radicals & Rationals, Composition & Inverses."),
    ).toBeVisible();

    for (const size of [
      { width: 375, height: 844 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/today");
      await expect(
        page.locator('a[href="/session/rational-radical-expressions?mode=review"]'),
      ).toBeVisible();
      await expect(
        page.locator('a[href="/session/function-composition-inverses?mode=review"]'),
      ).toBeVisible();
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("derivative-applications grades an interval-extremum on the lesson opener and review item 1", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    async function missCriticalPoint() {
      const answer = page.getByRole("textbox", { name: "Answer input" });
      await expect(answer).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();
      expect(await promptText(page)).toMatch(/closed interval/i);
      expect(await promptText(page)).toMatch(/absolute (maximum|minimum)/i);
      const opener = await readIntervalExtremum(page);
      await answer.fill(opener.criticalX);
      await answer.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      await expect(page.getByText(/where the extremum happens/i)).toBeVisible();
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/derivative-applications");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await missCriticalPoint();
      await assertClean(size);

      const missed = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin" }).click();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(missed);
      await expect(page.getByText("Format: evaluated number")).toBeVisible();
      const twin = await readIntervalExtremum(page);
      const fraction = page.getByRole("textbox", { name: "Answer input" });
      await fraction.fill(`${twin.answer}/1`);
      await fraction.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      expect(await note.innerText()).not.toContain(twin.answer);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin" }).click();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Format: evaluated number")).toBeVisible();
      const exact = await readIntervalExtremum(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(exact.answer);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();

      await page.getByRole("button", { name: "Next Problem", exact: true }).click();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();
      await expect(page.getByText("Format: canceled quotient")).toHaveCount(0);
      const followed = await promptText(page);
      expect(followed).not.toMatch(/closed interval/i);
      expect(followed).toMatch(/coordinate of the minimum/i);
      await assertClean(size);
    }

    await seedLessonMastery(page, "derivative-applications", 40);
    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/derivative-applications?mode=review");
      await expect(page.getByText(/spaced review/i)).toBeVisible();
      await missCriticalPoint();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("rational-radical lesson grades an uncanceled quotient at desktop and phone", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    await seedLessonMastery(page, "rational-radical-expressions", 20);

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/rational-radical-expressions");
      await expectPointCurrent(page, 1);
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expectPointCurrent(page, 1);
      await expect(page.getByText("Format: canceled quotient")).toHaveCount(0);

      const warm = page.getByRole("textbox", { name: "Answer input" });
      await warm.fill(await readPerfectSquareRoot(page));
      await warm.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Next Problem", exact: true }).click();

      await expect(page.getByRole("heading", { name: "Worked Example 2" })).toBeVisible();
      await expectPointCurrent(page, 2);
      await page.getByRole("button", { name: "Continue to Core Practice" }).click();

      await expect(page.getByText("Core", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: canceled quotient")).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      const first = await readRationalCancel(page);
      const missed = page.getByRole("textbox", { name: "Answer input" });
      await missed.fill(first.unsimplified);
      await missed.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      await expect(page.getByText(/shared factor/i)).toBeVisible();
      await expect(page.getByText(/denominator/i)).toBeVisible();
      await expect(page.getByRole("button", { name: "Try a fresh twin", exact: true })).toBeVisible();
      await assertClean(size);

      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByText("Core", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: canceled quotient")).toBeVisible();
      const twin = await readRationalCancel(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("factoring warm-up rejects the expanded trinomial at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/factoring-quadratics");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: factored product")).toBeVisible();
      await expect(page.getByText(/product of factors/)).toHaveCount(0);

      const first = await readFactoringWarmup(page);
      const missed = page.getByRole("textbox", { name: "Answer input" });
      await missed.fill(first.expanded);
      await missed.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      await expect(page.getByText(/product of factors/)).toBeVisible();
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: factored product")).toBeVisible();

      const twin = await readFactoringWarmup(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.factored);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("polynomial-operations lesson grades an unfactored difference of squares at desktop and phone", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    await seedLessonMastery(page, "polynomial-operations", 20);

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/polynomial-operations");
      await expectPointCurrent(page, 1);
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expectPointCurrent(page, 1);
      await expect(page.getByText("Format: factored product")).toHaveCount(0);

      const warm = page.getByRole("textbox", { name: "Answer input" });
      await warm.fill(await readPolyAdd(page));
      await warm.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Next Problem", exact: true }).click();

      await expect(page.getByRole("heading", { name: "Worked Example 2" })).toBeVisible();
      await expectPointCurrent(page, 2);
      await page.getByRole("button", { name: "Continue to Core Practice" }).click();

      await expect(page.getByText("Core", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: factored product")).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      const first = await readDifferenceOfSquares(page);
      const missed = page.getByRole("textbox", { name: "Answer input" });
      await missed.fill(first.unfactored);
      await missed.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      await expect(page.getByText(/product of factors/)).toBeVisible();
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByText("Core", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: factored product")).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      const twin = await readDifferenceOfSquares(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.factored);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("polynomial-operations mastery check rejects an unexpanded product at desktop and phone", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    await seedLessonMastery(page, "polynomial-operations", 90);

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/polynomial-operations");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Mastery check", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: expanded polynomial")).toBeVisible();

      const first = await readNonmonicExpand(page);
      const missed = page.getByRole("textbox", { name: "Answer input" });
      await missed.fill(first.product);
      await missed.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      await expect(page.getByText(/still unexpanded/)).toBeVisible();
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Mastery check", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: expanded polynomial")).toBeVisible();

      const twin = await readNonmonicExpand(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.expanded);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("complex-numbers warm-up rejects an undistributed factor at desktop and phone", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/complex-numbers");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: standard form")).toBeVisible();

      const first = await readComplexScale(page);
      const missed = page.getByRole("textbox", { name: "Answer input" });
      await missed.fill(first.unsimplified);
      await missed.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      await expect(page.getByText(/outside the parentheses/)).toBeVisible();
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: standard form")).toBeVisible();

      const twin = await readComplexScale(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("radical-simplify core practice rejects an unsimplified root at desktop and phone", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    async function openRadicalSimplify() {
      for (let attempt = 0; attempt < 16; attempt += 1) {
        await page.goto("/session/rational-radical-expressions");
        await page.getByRole("button", { name: /start mastery practice/i }).click();
        await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
        await expect(page.getByText("Core", { exact: true })).toBeVisible();
        const text = await promptText(page);
        if (!/exact radical/i.test(text)) continue;
        if ((await page.getByText("Format: simplified radical").count()) === 0) continue;
        if ((await promptText(page)) === text) return;
      }
      throw new Error("radical-simplify did not appear in the core pool");
    }

    await seedLessonMastery(page, "rational-radical-expressions", 50);

    for (const size of viewports) {
      await page.setViewportSize(size);
      await openRadicalSimplify();
      await expect(page.getByText("Core", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: simplified radical")).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();

      const first = await readSimplifiedRadical(page);
      const missed = page.getByRole("textbox", { name: "Answer input" });
      await missed.fill(first.unsimplified);
      await missed.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/still inside the radical/i);
      expect(await note.innerText()).not.toContain(first.simplified);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Core", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: simplified radical")).toBeVisible();

      const twin = await readSimplifiedRadical(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("composition warm-up writes a unit slope as x at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
      expect(await page.locator("body").innerText()).not.toContain("1x");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/function-composition-inverses");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();

      const answer = await readShiftComposition(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(answer);
      await input.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("unit-circle core practice rejects a decimal for an exact value at desktop and phone", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    async function openExactTrig() {
      for (let attempt = 0; attempt < 16; attempt += 1) {
        await page.goto("/session/unit-circle-radians");
        await page.getByRole("button", { name: /start mastery practice/i }).click();
        await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
        await expect(page.getByText("Core", { exact: true })).toBeVisible();
        const text = await promptText(page);
        if (!/(sin|cos)/i.test(text)) continue;
        if ((await page.getByText("Format: exact value").count()) === 0) continue;
        if ((await promptText(page)) === text) return;
      }
      throw new Error("unit-circle sine or cosine did not appear in the core pool");
    }

    await seedLessonMastery(page, "unit-circle-radians", 50);

    for (const size of viewports) {
      await page.setViewportSize(size);
      await openExactTrig();
      const first = await readExactTrig(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/simplest exact form/i);
      expect(await note.innerText()).not.toContain(first.simplified);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Core", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: exact value")).toBeVisible();

      const twin = await readExactTrig(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("radian warm-up rejects an unreduced multiple of pi at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/unit-circle-radians");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: exact radian")).toBeVisible();

      const first = await readStraightRadians(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/lowest terms/i);
      expect(await note.innerText()).not.toContain(first.simplified);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: exact radian")).toBeVisible();

      const twin = await readStraightRadians(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("exponent warm-up rejects an uncombined sum at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/integer-exponents");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated exponent")).toBeVisible();

      const first = await readProductOfPowers(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/still an expression/i);
      expect(await note.innerText()).not.toContain(first.simplified);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated exponent")).toBeVisible();

      const twin = await readProductOfPowers(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("exponential warm-up rejects an unevaluated product at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/exponentials-logarithms");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readExponentialWarmup(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      expect(await note.innerText()).not.toContain(first.simplified);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twin = await readExponentialWarmup(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("order of operations warm-up rejects an unevaluated sum at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/order-of-ops");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readOrderOfOpsWarmup(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      expect(await note.innerText()).not.toContain(first.simplified);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twin = await readOrderOfOpsWarmup(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("one-step equation warm-up rejects an unevaluated sum at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/one-step-equations");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readOneStepSubtractWarmup(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/not finished yet/i);
      const noteText = await note.innerText();
      expect(noteText).not.toMatch(/\d/);
      expect(noteText).not.toContain(first.answer);
      expect(noteText.replace(/\s+/g, "")).not.toContain(`${first.rhs}+${first.b}`);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twin = await readOneStepSubtractWarmup(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.equation);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("limit warm-up rejects an unevaluated substitution at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/limits-continuity");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: canceled quotient")).toBeVisible();

      const openerPrompt = await promptText(page);
      const opener = page.getByRole("textbox", { name: "Answer input" });
      await opener.fill("0");
      await opener.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      await page.getByRole("button", { name: "Next Problem", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(openerPrompt);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readLimitPolynomialWarmup(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      expect(await note.innerText()).not.toContain(first.simplified);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twin = await readLimitPolynomialWarmup(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("exponents and roots warm-up rejects an unevaluated square root at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/exponents-roots");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readExponentsRootsWarmup(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      expect(await note.innerText()).not.toContain(first.simplified);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twin = await readExponentsRootsWarmup(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("signed arithmetic warm-up rejects an unevaluated sum at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/signed-arithmetic");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readSignedArithmeticWarmup(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      expect(await note.innerText()).not.toContain(first.simplified);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twin = await readSignedArithmeticWarmup(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("multi-digit arithmetic warm-up rejects an unevaluated expression at desktop and phone", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/multi-digit-ops");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readMultiDigitWarmup(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      expect(await note.innerText()).not.toContain(first.simplified);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twin = await readMultiDigitWarmup(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("decimal place-value warm-up rejects an unevaluated sum at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/decimal-place-ops");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated decimal")).toBeVisible();

      const first = await readDecimalPlaceOpsWarmup(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      expect(await note.innerText()).not.toContain(first.simplified);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated decimal")).toBeVisible();

      const twin = await readDecimalPlaceOpsWarmup(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("percent basics warm-up rejects an unevaluated quotient at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/percent-basics");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readPercentBasicsWarmup(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      expect(await note.innerText()).not.toContain(first.simplified);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twin = await readPercentBasicsWarmup(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("algebra expressions warm-up rejects an unevaluated plug-in at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/algebra-expressions");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readAlgebraExpressionsWarmup(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      expect(await note.innerText()).not.toContain(first.simplified);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twin = await readAlgebraExpressionsWarmup(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("circles core rejects an unevaluated 3.14 product at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    await seedLessonMastery(page, "circles", 40);

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/circles");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Core", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated decimal")).toBeVisible();

      const first = await readCircleCorePrompt(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      expect(await note.innerText()).not.toContain(first.simplified);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Core", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated decimal")).toBeVisible();

      const twin = await readCircleCorePrompt(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.simplified);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("circle diameter and cube volume warm-ups reject an unevaluated expression at desktop and phone", async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/circles");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const firstCircle = await readCircleDiameterWarmup(page);
      const circleInput = page.getByRole("textbox", { name: "Answer input" });
      await circleInput.fill(firstCircle.unfinished);
      await circleInput.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const circleNote = page.locator("p", { hasText: "What likely happened" });
      await expect(circleNote).toContainText(/unevaluated expression/i);
      expect(await circleNote.innerText()).not.toContain(firstCircle.simplified);
      await assertClean(size);

      const rejectedCircle = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejectedCircle);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twinCircle = await readCircleDiameterWarmup(page);
      const circleRetry = page.getByRole("textbox", { name: "Answer input" });
      await circleRetry.fill(twinCircle.simplified);
      await circleRetry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);

      await page.goto("/session/surface-area-volume");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const firstCube = await readCubeVolumeWarmup(page);
      const cubeInput = page.getByRole("textbox", { name: "Answer input" });
      await cubeInput.fill(firstCube.unfinished);
      await cubeInput.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const cubeNote = page.locator("p", { hasText: "What likely happened" });
      await expect(cubeNote).toContainText(/unevaluated expression/i);
      expect(await cubeNote.innerText()).not.toContain(firstCube.simplified);
      await assertClean(size);

      const rejectedCube = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejectedCube);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twinCube = await readCubeVolumeWarmup(page);
      const cubeRetry = page.getByRole("textbox", { name: "Answer input" });
      await cubeRetry.fill(twinCube.simplified);
      await cubeRetry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("scientific notation and sequence warm-ups reject an unevaluated expression at desktop and phone", async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/scientific-notation");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const firstScience = await readScientificWholePower(page);
      const scienceInput = page.getByRole("textbox", { name: "Answer input" });
      await scienceInput.fill(firstScience.unfinished);
      await scienceInput.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const scienceNote = page.locator("p", { hasText: "What likely happened" });
      await expect(scienceNote).toContainText(/unevaluated expression/i);
      expect(await scienceNote.innerText()).not.toContain(firstScience.simplified);
      await assertClean(size);

      const rejectedScience = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejectedScience);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twinScience = await readScientificWholePower(page);
      const scienceRetry = page.getByRole("textbox", { name: "Answer input" });
      await scienceRetry.fill(twinScience.simplified);
      await scienceRetry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);

      await page.goto("/session/sequences-series");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const firstSequence = await readArithmeticNext(page);
      const sequenceInput = page.getByRole("textbox", { name: "Answer input" });
      await sequenceInput.fill(firstSequence.unfinished);
      await sequenceInput.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const sequenceNote = page.locator("p", { hasText: "What likely happened" });
      await expect(sequenceNote).toContainText(/unevaluated expression/i);
      expect(await sequenceNote.innerText()).not.toContain(firstSequence.simplified);
      await assertClean(size);

      const rejectedSequence = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejectedSequence);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twinSequence = await readArithmeticNext(page);
      const sequenceRetry = page.getByRole("textbox", { name: "Answer input" });
      await sequenceRetry.fill(twinSequence.simplified);
      await sequenceRetry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("mentor slips stay non-spoiling for inequalities and complements at desktop and phone", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/linear-inequalities");
      await page.getByRole("button", { name: "Start Mastery Practice", exact: true }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();

      const inequality = await readPositiveInequality(page);
      const inequalityInput = page.getByRole("textbox", { name: "Answer input" });
      await inequalityInput.fill(inequality.flipped);
      await inequalityInput.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const inequalityNote = page.locator("p", { hasText: "What likely happened" });
      await expect(inequalityNote).toBeVisible();
      const inequalityText = await inequalityNote.innerText();
      expect(inequalityText).not.toMatch(/so the solution is/i);
      expect(inequalityText).not.toContain(inequality.solution);
      expect(inequalityText.replace(/\s+/g, "")).not.toContain(`x<${inequality.bound}`);
      await assertClean(size);

      await page.goto("/session/angles-triangles");
      await page.getByRole("button", { name: "Start Mastery Practice", exact: true }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();

      const angle = await readComplementAngle(page);
      const angleInput = page.getByRole("textbox", { name: "Answer input" });
      await angleInput.fill(angle.supplement);
      await angleInput.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const angleNote = page.locator("p", { hasText: "What likely happened" });
      await expect(angleNote).toBeVisible();
      const angleText = await angleNote.innerText();
      expect(angleText).toMatch(/supplement/i);
      expect(angleText).toContain("90");
      expect(angleText).not.toMatch(new RegExp(`(?<!\\d)${angle.complement}(?!\\d)`));
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("evaluated integer rejects an unevaluated complement and accepts a degree answer at desktop and phone", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/angles-triangles");
      await page.getByRole("button", { name: "Start Mastery Practice", exact: true }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const angle = await readComplementAngle(page);
      const given = 90 - angle.complement;
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(`90-${given}`);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      expect(await note.innerText()).not.toContain(String(angle.complement));
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twin = await readComplementAngle(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(`${twin.complement}°`);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("flag problem stays out of grading and lists on settings", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean() {
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    async function readState(): Promise<string | null> {
      return page.evaluate(() => localStorage.getItem("deltamu_state_v1"));
    }

    async function expectAnswersHidden(region: Locator) {
      const visible = await region.innerText();
      expect(visible).not.toMatch(/\bcorrect answer\b/i);
      const sentinel = "sentinel-hidden-answer-948271";
      await page.evaluate((token) => {
        const raw = localStorage.getItem("deltamu_flagged_problems_v1");
        const items = raw ? (JSON.parse(raw) as { answer?: string }[]) : [];
        if (items[0]) items[0].answer = token;
        localStorage.setItem("deltamu_flagged_problems_v1", JSON.stringify(items));
      }, sentinel);
      await page.reload();
      await expect(region.getByText("2 flagged", { exact: true })).toBeVisible();
      await expect(region).not.toContainText(sentinel);
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/place-value");
      await page.evaluate(() => localStorage.removeItem("deltamu_flagged_problems_v1"));
      await page.reload();
      await expect(page.getByRole("button", { name: /start mastery practice/i })).toBeVisible();
      await expect(page.getByRole("button", { name: "Flag problem", exact: true })).toHaveCount(0);

      await page.getByRole("button", { name: /start mastery practice/i }).click();
      const flag = page.getByRole("button", { name: "Flag problem", exact: true });
      await expect(flag).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      const stateBefore = await readState();
      await flag.click();
      await expect(page.getByText("Flagged", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Flag note" })).toBeVisible();
      await expect(page.getByText(/correct answer is/i)).toHaveCount(0);
      expect(await readState()).toBe(stateBefore);

      const storedAnswer = await page.evaluate(() => {
        const raw = localStorage.getItem("deltamu_flagged_problems_v1");
        const items = raw ? (JSON.parse(raw) as { answer?: string }[]) : [];
        return items[0]?.answer ?? "";
      });
      expect(storedAnswer.length).toBeGreaterThan(0);
      await expect(page.locator("[data-flag-problem]")).not.toContainText(storedAnswer);

      const answerInput = page.getByRole("textbox", { name: "Answer input" });
      await answerInput.fill("nope");
      const note = page.getByRole("textbox", { name: "Flag note" });
      await note.fill("the digit looked off");
      await note.press("Enter");
      await expect(page.getByText("Note saved", { exact: true })).toBeVisible();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByText("Correct", { exact: true })).toHaveCount(0);
      await expect(answerInput).toBeVisible();
      await expect(answerInput).toHaveValue("nope");
      expect(await readState()).toBe(stateBefore);
      await assertClean();

      await page.getByRole("button", { name: "Check Answer", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toBeVisible();
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Flag problem", exact: true })).toBeVisible();
      await expect(page.getByText("Flagged", { exact: true })).toHaveCount(0);

      await page.getByRole("textbox", { name: "Answer input" }).fill("nope");
      await page.getByRole("button", { name: "Check Answer", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toBeVisible();
      await page.getByRole("button", { name: "Next Problem", exact: true }).click();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Flag problem", exact: true })).toBeVisible();

      await page.goto("/session/place-value?mode=review");
      await expect(page.getByRole("button", { name: /start mastery practice/i })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Flag problem", exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Flag problem", exact: true }).click();
      await expect(page.getByText("Flagged", { exact: true })).toBeVisible();

      await page.goto("/session/quiz");
      await expect(page.getByRole("button", { name: /start mastery practice/i })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Flag problem", exact: true })).toBeVisible();
      await assertClean();

      await page.context().grantPermissions(["clipboard-read", "clipboard-write"], {
        origin: new URL(page.url()).origin,
      });
      await page.goto("/settings");
      const region = page.getByRole("region", { name: "Flagged problems" });
      await expect(region.getByText("2 flagged", { exact: true })).toBeVisible();
      await expect(region.locator(".katex").first()).toBeVisible();
      await expect(region).toContainText("the digit looked off");
      await expect(region.locator("time").first()).toBeVisible();
      await expect(region).toContainText("Place Value & Expanded Form");
      await expectAnswersHidden(region);
      await assertClean();

      await region.getByRole("button", { name: "Copy JSON for fixing", exact: true }).click();
      await expect(page.getByText("Copied JSON for fixing.", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Flagged problems JSON" })).toHaveCount(0);
      const copied = JSON.parse(await page.evaluate(() => navigator.clipboard.readText())) as {
        answer: string;
        seed: number | null;
        nodeId: string;
        prompt: string;
        note: string;
        createdAt: number;
      }[];
      expect(copied).toHaveLength(2);
      expect(copied.some((item) => item.note === "the digit looked off")).toBe(true);
      expect(copied[0]?.answer).toBe("sentinel-hidden-answer-948271");
      for (const item of copied) {
        expect(item.answer.length).toBeGreaterThan(0);
        expect(typeof item.seed).toBe("number");
        expect(item.nodeId).toBe("place-value");
        expect(item.prompt.length).toBeGreaterThan(0);
        expect(typeof item.createdAt).toBe("number");
      }
      expect(await page.locator("body").innerText()).not.toContain("$");

      await region.getByRole("button", { name: "Remove", exact: true }).first().click();
      await expect(region.getByText("1 flagged", { exact: true })).toBeVisible();
      await region.getByRole("button", { name: "Clear all", exact: true }).click();
      await expect(region.getByRole("button", { name: "Confirm clear", exact: true })).toBeVisible();
      await region.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(region.getByText("1 flagged", { exact: true })).toBeVisible();
      await region.getByRole("button", { name: "Clear all", exact: true }).click();
      await region.getByRole("button", { name: "Confirm clear", exact: true }).click();
      await expect(region.getByText("0 flagged", { exact: true })).toBeVisible();
      await expect(region.getByRole("button", { name: "Copy JSON for fixing" })).toHaveCount(0);
      await assertClean();
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("timed mastery quiz hides aids, accepts 1–4 outside text fields, and schedules the miss", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;
    const reviewByShort: Record<string, { title: string; rescued: string[] }> = {
      "Radicals & Rationals": {
        title: "Rational & Radical Expressions",
        rescued: [],
      },
      "Composition & Inverses": {
        title: "Function Composition & Inverses",
        rescued: [],
      },
      Limits: {
        title: "Limits & Continuity",
        rescued: [
          "Rational & Radical Expressions",
          "Function Composition & Inverses",
        ],
      },
    };

    async function assertClean() {
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    async function readTopicShort(): Promise<string> {
      const text = await page
        .locator("span")
        .filter({ hasText: /^Tier \d+ · / })
        .first()
        .textContent();
      const short = text?.split(" · ")[1]?.trim() ?? "";
      if (!reviewByShort[short]) throw new Error(`Unexpected quiz topic: ${text}`);
      return short;
    }

    async function expectDue(title: string) {
      await expect(
        page.getByRole("link", { name: new RegExp(`${title}[\\s\\S]*Due now`) }),
      ).toBeVisible();
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      const now = Date.now();
      const day = 86_400_000;
      const mastered = (nodeId: string) => ({
        nodeId,
        status: "mastered",
        masteryScore: 100,
        stabilityDays: 30,
        reps: 4,
        lapses: 0,
        lastReviewedAt: now,
        dueAt: now + 7 * day,
        avgResponseMs: 4000,
        updatedAt: now,
        everMastered: true,
      });
      await page.goto("/today");
      await page.evaluate((saved) => {
        localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
      }, {
        version: 1,
        dailyGoalXp: 50,
        diagnosticCompletedAt: now,
        mastery: {
          "rational-radical-expressions": mastered("rational-radical-expressions"),
          "function-composition-inverses": mastered("function-composition-inverses"),
          "limits-continuity": mastered("limits-continuity"),
        },
        events: [],
        mistakeHistory: [],
        updatedAt: now,
      });
      await page.goto("/session/quiz");
      await expect(page.getByText(/Mixed Mastery Quiz/)).toBeVisible();
      await expect(page.getByText(/Problem 1 of 5/)).toBeVisible();
      await expect(
        page.getByText(/Tier [789] · (Radicals & Rationals|Composition & Inverses|Limits)/),
      ).toBeVisible();

      const timer = page.getByRole("timer", { name: "Time remaining" });
      await expect(timer).toBeVisible();
      const startedAt = (await timer.innerText()).trim();
      expect(startedAt).toMatch(/^\d+:\d{2}$/);
      await expect
        .poll(async () => (await timer.innerText()).trim(), { timeout: 8_000 })
        .not.toBe(startedAt);

      await expect(page.getByText("Need a hint?", { exact: true })).toHaveCount(0);
      await expect(page.getByText("Hint", { exact: true })).toHaveCount(0);
      await expect(page.getByText("Walk me through", { exact: true })).toHaveCount(0);
      await expect(page.getByText("View Examples", { exact: true })).toHaveCount(0);
      await page.getByText(/^Tier \d+ · /).click();
      await page.keyboard.press("h");
      await page.keyboard.press("H");
      await expect(page.getByText(/Hint:/)).toHaveCount(0);

      await page.getByRole("button", { name: "Scratchpad", exact: true }).click();
      const workbench = page.getByRole("region", { name: "Workbench" });
      await expect(workbench).toBeVisible();
      const reference = workbench.getByRole("tab", { name: "Reference" });
      await expect(reference).toBeDisabled();
      await expect(workbench.getByRole("tab", { name: "Draw" })).toBeEnabled();
      await expect(workbench.getByText("Worked Examples")).toHaveCount(0);
      await expect(workbench.getByText("Core Idea")).toHaveCount(0);
      await page.getByRole("button", { name: "Scratchpad", exact: true }).click();
      await expect(workbench).toHaveCount(0);

      const choiceShort = await readTopicShort();
      await page.getByRole("button", { name: "Choices", exact: true }).click();
      await expect(page.getByText("1–4", { exact: true })).toBeVisible();
      await expect(page.getByText("Hint", { exact: true })).toHaveCount(0);
      await expect(page.getByText("Walk me through", { exact: true })).toHaveCount(0);
      await page.getByRole("button", { name: "Flag problem", exact: true }).click();
      const note = page.getByRole("textbox", { name: "Flag note" });
      await note.click();
      await note.press("1");
      await expect(note).toHaveValue("1");
      await expect(page.getByText("Correct", { exact: true })).toHaveCount(0);
      await expect(page.getByText(/Not quite/i)).toHaveCount(0);

      await page.getByText(/^Tier \d+ · /).click();
      await page.keyboard.press("1");
      const correct = page.getByText("Correct", { exact: true });
      const notQuite = page.getByText(/Not quite/i);
      await expect(correct.or(notQuite)).toBeVisible();
      const choiceMissed = (await notQuite.count()) > 0;
      await expect(page.getByText("Try a fresh twin", { exact: true })).toHaveCount(0);
      await page.getByRole("button", { name: "Next Problem", exact: true }).click();

      await page.getByRole("button", { name: "Type", exact: true }).click();
      const typedShort = await readTopicShort();
      const answer = page.getByRole("textbox", { name: "Answer input" });
      await answer.fill("not-a-number-999999");
      await page.getByRole("button", { name: "Check Answer", exact: true }).click();
      await expect(page.getByText(/not quite/i)).toBeVisible();
      await expect(page.getByText("Scheduled for review", { exact: true })).toBeVisible();
      await expect(page.getByText("Try a fresh twin", { exact: true })).toHaveCount(0);
      await assertClean();

      await page.goto("/review");
      await expect(page.getByRole("heading", { name: /ready for review/i })).toBeVisible();
      const missed = new Set<string>([typedShort]);
      if (choiceMissed) missed.add(choiceShort);
      for (const short of missed) {
        const topic = reviewByShort[short];
        if (!topic) throw new Error(`Unexpected missed topic: ${short}`);
        await expectDue(topic.title);
        for (const parent of topic.rescued) await expectDue(parent);
      }
      await assertClean();
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("triangle figures stay inside the viewport on desktop and mobile", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean() {
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    async function expectFigureFits(figure: Locator) {
      await expect(figure).toBeVisible();
      const fit = await figure.evaluate((node) => {
        const box = node.getBoundingClientRect();
        const vw = window.innerWidth;
        const texts = [...node.querySelectorAll("text")].map((text) => {
          const rect = text.getBoundingClientRect();
          const clipped =
            rect.width > 0 &&
            (rect.left < box.left - 1 ||
              rect.right > box.right + 1 ||
              rect.top < box.top - 1 ||
              rect.bottom > box.bottom + 1);
          return { clipped };
        });
        const marked = [...node.querySelectorAll("*")].some((el) =>
          [...el.attributes].some(
            (attr) => /#[0-9a-fA-F]{3,8}\b/.test(attr.value) || attr.value.includes("currentColor"),
          ),
        );
        return {
          height: box.height,
          offLeft: box.left < -1,
          offRight: box.right > vw + 1,
          clipped: texts.some((text) => text.clipped),
          marked,
        };
      });
      expect(fit.height).toBeLessThanOrEqual(241);
      expect(fit.offLeft).toBe(false);
      expect(fit.offRight).toBe(false);
      expect(fit.clipped).toBe(false);
      expect(fit.marked).toBe(false);
    }

    for (const size of viewports) {
      await page.setViewportSize(size);

      await page.goto("/session/angles-triangles");
      await expect(page.getByRole("heading", { name: "Angles & Triangle Properties" })).toBeVisible();
      const learn = page.locator("svg[aria-label='Triangle with labeled angles']");
      await expect(learn).toHaveCount(2);
      for (const figure of [learn.nth(0), learn.nth(1)]) {
        await expect(figure).toContainText("45°");
        await expect(figure).toContainText("65°");
        await expect(figure).toContainText("?");
        await expect(figure).not.toContainText("70");
        await expectFigureFits(figure);
      }
      const example1 = page
        .getByText("Example 1 · Missing angle in a triangle", { exact: true })
        .locator("xpath=..");
      await expect(example1.locator("svg[role='img']")).toBeVisible();
      await assertClean();

      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      const drill = page.locator("section svg[role='img']");
      await expect(drill).toHaveCount(1);
      await expectFigureFits(drill);
      await assertClean();

      await page.goto("/session/perimeter-area");
      await expect(page.getByRole("heading", { name: "Perimeter & Area of Polygons" })).toBeVisible();
      const areaCard = page
        .getByText("Example 2 · Triangle area", { exact: true })
        .locator("xpath=..");
      const area = areaCard.locator("svg[role='img']");
      await expect(area).toContainText("10");
      await expect(area).toContainText("6");
      await expect(area).not.toContainText("30");
      await expectFigureFits(area);
      await assertClean();

      await page.goto("/session/similar-triangles");
      await expect(page.getByRole("heading", { name: "Similar Triangles" })).toBeVisible();
      const pairs = page.locator("svg[aria-label='Two similar right triangles']");
      await expect(pairs).toHaveCount(3);
      for (let index = 0; index < 3; index += 1) {
        await expectFigureFits(pairs.nth(index));
      }
      await assertClean();
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("cylinder figures stay inside the viewport on desktop and mobile", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean() {
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    async function expectCylinderFits(figure: Locator) {
      await expect(figure).toBeVisible();
      const fit = await figure.evaluate((node) => {
        const box = node.getBoundingClientRect();
        const texts = [...node.querySelectorAll("text")].map((text) => {
          const rect = text.getBoundingClientRect();
          const clipped =
            rect.width > 0 &&
            (rect.left < box.left - 1 ||
              rect.right > box.right + 1 ||
              rect.top < box.top - 1 ||
              rect.bottom > box.bottom + 1);
          return { clipped };
        });
        const html = node.outerHTML;
        const marked = /#[0-9a-fA-F]{3,8}\b/.test(html) || html.includes("currentColor");
        return {
          height: box.height,
          width: box.width,
          clipped: texts.filter((text) => text.clipped).length,
          marked,
        };
      });
      expect(fit.height).toBeLessThanOrEqual(240);
      expect(fit.width).toBeLessThanOrEqual(245);
      expect(fit.clipped).toBe(0);
      expect(fit.marked).toBe(false);
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/surface-area-volume");
      await expect(page.getByRole("heading", { name: "Surface Area and Volume" })).toBeVisible();

      const core = page.getByText("Core Idea", { exact: true }).locator("xpath=..");
      const prism = core.locator("svg[role='img']");
      await expect(prism).toHaveAttribute(
        "aria-label",
        "Rectangular prism length 4, width 3, height 2",
      );

      const example2 = page
        .getByText("Example 2 · Cylinder volume", { exact: true })
        .locator("xpath=..");
      const cylinder = example2.locator("svg[role='img']");
      await expect(cylinder).toHaveCount(1);
      await expect(cylinder).toHaveAttribute("aria-label", "Cylinder with radius 3 and height 2");
      await expect(cylinder).toContainText("r = 3");
      await expect(cylinder).toContainText("h = 2");
      await expect(page.locator("svg[aria-label='Circle with radius 3']")).toHaveCount(0);
      await expectCylinderFits(cylinder);
      await assertClean();
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("diagnostic placement breakdown credits nothing after six skips", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    await page.addInitScript(() => {
      localStorage.removeItem("deltamu_state_v1");
    });

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/diagnostic");
      await expect(page.getByRole("textbox", { name: "Your answer" })).toBeVisible();
      await expect(page.getByTestId("answer-preview")).toBeVisible();
      await expect(page.getByText(/Question 1 of/)).toBeVisible();

      const skip = page.getByRole("button", { name: /I haven.t learned this yet/ });
      for (let step = 1; step <= 5; step += 1) {
        const nextQuestion = new RegExp(`Question ${step + 1} of`);
        await expect(async () => {
          await skip.click();
          await expect(page.getByText(nextQuestion)).toBeVisible({ timeout: 1_000 });
        }).toPass({ timeout: 8_000 });
      }
      await expect(async () => {
        await skip.click();
        await expect(page.getByText("Placement Complete")).toBeVisible({ timeout: 1_000 });
      }).toPass({ timeout: 8_000 });

      const result = page.getByRole("region", { name: "Placement result" });
      await expect(result).toBeVisible();
      await expect(
        result.getByRole("heading", { name: "Your Knowledge Frontier is Ready" }),
      ).toBeVisible();
      await expect(result).toContainText("6 of 10");
      await expect(result).toContainText(
        "Passed topics and prerequisite foundations below your first miss are credited as mastered; missed or skipped topics stay open for practice.",
      );
      const tier1 = result.getByRole("listitem").filter({ hasText: "Tier 1 ·" });
      await expect(tier1).toContainText("Tier 1");
      await expect(tier1).toContainText("0 / 5");
      const frontier = result.getByRole("link", { name: /Tier 1/ });
      await expect(frontier).toBeVisible();
      await expect(frontier).toHaveAttribute("href", /\/session\//);
      await expect(result.getByRole("link", { name: /Go to Today.s Feed/ })).toHaveAttribute(
        "href",
        "/today",
      );

      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      expect(await page.locator("body").innerText()).not.toContain("$");
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("quadratic and matrix warm-ups reject unevaluated expressions at desktop and phone", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/quadratic-formula");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("img", { name: /parabola/i })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readQuadraticDiscriminantWarmup(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.unfinished);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      const noteText = await note.innerText();
      expect(noteText).not.toContain(first.disc);
      expect(noteText.replace(/\s+/g, "")).not.toContain(first.unfinished);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("img", { name: /parabola/i })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twin = await readQuadraticDiscriminantWarmup(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.disc);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);

      await page.goto("/session/matrix-operations");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const matrix = await readMatrixAdd11Warmup(page);
      const matrixInput = page.getByRole("textbox", { name: "Answer input" });
      await matrixInput.fill(matrix.unfinished);
      await matrixInput.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const matrixNote = page.locator("p", { hasText: "What likely happened" });
      await expect(matrixNote).toContainText(/unevaluated expression/i);
      const matrixNoteText = await matrixNote.innerText();
      expect(matrixNoteText).not.toContain(matrix.sum);
      expect(matrixNoteText.replace(/\s+/g, "")).not.toContain(matrix.unfinished);
      await assertClean(size);

      const matrixRejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(matrixRejected);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const matrixTwin = await readMatrixAdd11Warmup(page);
      const matrixRetry = page.getByRole("textbox", { name: "Answer input" });
      await matrixRetry.fill(matrixTwin.sum);
      await matrixRetry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("fraction addition core rejects an unreduced sum at desktop and phone", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    await seedLessonMastery(page, "fraction-add-sub", 40);

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/fraction-add-sub");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Core", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: simplified fraction")).toBeVisible();

      const first = await readUnlikeFractionSum(page);
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.doubled);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/lowest terms/i);
      expect(await note.innerText()).not.toContain(first.ans);
      await assertClean(size);

      const rejected = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejected);
      await expect(page.getByText("Core", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: simplified fraction")).toBeVisible();

      const twin = await readUnlikeFractionSum(page);
      const retry = page.getByRole("textbox", { name: "Answer input" });
      await retry.fill(twin.ans);
      await retry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("place-value and word-problem warm-ups reject unevaluated products at desktop and phone", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/place-value");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const firstPlace = await readPlaceValueWarmup(page);
      const placeInput = page.getByRole("textbox", { name: "Answer input" });
      await placeInput.fill(firstPlace.expression);
      await placeInput.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const placeNote = page.locator("p", { hasText: "What likely happened" });
      await expect(placeNote).toContainText(/unevaluated expression/i);
      const placeNoteText = await placeNote.innerText();
      expect(placeNoteText).not.toMatch(/\d/);
      expect(placeNoteText).not.toContain(firstPlace.value);
      await assertClean(size);

      const rejectedPlace = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejectedPlace);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twinPlace = await readPlaceValueWarmup(page);
      const placeRetry = page.getByRole("textbox", { name: "Answer input" });
      await placeRetry.fill(twinPlace.value);
      await placeRetry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);

      await page.goto("/session/word-problem-modeling");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const firstRate = await readRateTimesTime(page);
      const rateInput = page.getByRole("textbox", { name: "Answer input" });
      await rateInput.fill(firstRate.expression);
      await rateInput.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const rateNote = page.locator("p", { hasText: "What likely happened" });
      await expect(rateNote).toContainText(/unevaluated expression/i);
      const rateNoteText = await rateNote.innerText();
      expect(rateNoteText).not.toMatch(/\d/);
      expect(rateNoteText).not.toContain(firstRate.distance);
      await assertClean(size);

      const rejectedRate = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Answer input" })).toBeVisible();
      await expect.poll(async () => promptText(page)).not.toBe(rejectedRate);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twinRate = await readRateTimesTime(page);
      const rateRetry = page.getByRole("textbox", { name: "Answer input" });
      await rateRetry.fill(twinRate.distance);
      await rateRetry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("Lamplight border cascade, SVG dark/light tokens, theme icon parity, and mobile header targets hold", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 375, height: 800 });
    await page.addInitScript(() => {
      localStorage.setItem("theme", "light");
    });

    await page.goto("/today");
    const brandBox = await page.getByRole("link", { name: /DeltaMu/i }).boundingBox();
    expect(brandBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    // Focal mission frame: four quiet hairline edges. Corner ticks are paint, not a second border color.
    // Wait until the client card has hydrated — the first paint is an empty shell.
    const progressCard = page.getByRole("region", { name: "Daily math progress" });
    await expect(progressCard).toBeVisible();
    const borderCheck = await progressCard.evaluate((card) => {
      const topColor = getComputedStyle(card).borderTopColor;
      const rightColor = getComputedStyle(card).borderRightColor;
      return { topColor, rightColor };
    });
    expect(borderCheck).not.toBeNull();
    expect(borderCheck!.topColor).toBe(borderCheck!.rightColor);

    // Toggling QuickThemeButton to dark must sync both tokens and Sun/Moon icon visibility
    const themeBtn = page.getByRole("button", { name: /Switch to dark theme/i });
    await themeBtn.click();
    const darkCheck = await page.evaluate(() => {
      const root = document.documentElement;
      const rs = getComputedStyle(root);
      const sun = document.querySelector("header button[aria-label*='theme'] svg.lucide-sun");
      const moon = document.querySelector("header button[aria-label*='theme'] svg.lucide-moon");
      return {
        isDark: root.classList.contains("dark"),
        accentBgStrong: rs.getPropertyValue("--accent-bg-strong").trim(),
        textSubtle: rs.getPropertyValue("--text-subtle").trim(),
        sunDisplay: sun ? getComputedStyle(sun).display : null,
        moonDisplay: moon ? getComputedStyle(moon).display : null,
      };
    });
    expect(darkCheck.isDark).toBe(true);
    expect(darkCheck.accentBgStrong).not.toBe("");
    expect(darkCheck.textSubtle).not.toBe("");
    expect(darkCheck.sunDisplay).toBe("block");
    expect(darkCheck.moonDisplay).toBe("none");

    // Fraction bar shaded cells must receive a non-transparent computed fill in dark mode
    await page.goto("/session/fraction-add-sub");
    await page.getByRole("button", { name: /Start Mastery Practice/i }).click();
    const svgCheck = await page.evaluate(() => {
      const shaded = [...document.querySelectorAll("svg rect[fill='var(--accent-bg-strong)']")];
      const fills = shaded.map((r) => getComputedStyle(r).fill);
      return { count: shaded.length, fills };
    });
    expect(svgCheck.count).toBeGreaterThan(0);
    for (const fill of svgCheck.fills) {
      expect(fill).not.toBe("none");
      expect(fill).not.toBe("rgba(0, 0, 0, 0)");
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("Active session desk preserves drill h1, >=40px mobile touch targets, Mentor framing, and disabled contrast", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/session/quadratic-formula");
    await page.getByRole("button", { name: /Start Mastery Practice/i }).click();

    // Exactly one visible h1 during active drill
    const visibleH1s = await page.locator("h1").evaluateAll((els) =>
      els.filter((el) => getComputedStyle(el).display !== "none" && el.getBoundingClientRect().height > 0).length,
    );
    expect(visibleH1s).toBe(1);

    // Keypad keys, Functions toggle, Scratchpad, Type/Choices, Flag problem all >= 40px height
    const keypadBox = await page.getByRole("button", { name: "Insert plus sign" }).boundingBox();
    const funcsBox = await page.getByRole("button", { name: "Functions" }).boundingBox();
    const scratchBox = await page.getByRole("button", { name: "Scratchpad" }).boundingBox();
    const typeBox = await page.getByRole("button", { name: "Type", exact: true }).boundingBox();
    const flagBox = await page.getByRole("button", { name: "Flag problem" }).boundingBox();
    const checkBox = await page.getByRole("button", { name: /Check Answer/i }).boundingBox();
    expect(keypadBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(keypadBox?.width ?? 0).toBeGreaterThanOrEqual(40);
    expect(funcsBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(scratchBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(typeBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(flagBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(checkBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    // Mentor feedback keeps Not quite header in viewport (no autoFocus scroll chop)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByLabel("Answer input").fill("99999");
    await page.getByRole("button", { name: /Check Answer/i }).click();
    const mentorTop = await page.getByText(/Not quite/).first().boundingBox();
    expect(mentorTop?.y ?? -1).toBeGreaterThanOrEqual(0);
    expect(mentorTop?.y ?? 999).toBeLessThan(600);

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("Today Study Desk surfaces #1 Start Next above the fold and Review keeps >=40px mobile targets", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    const now = Date.now();
    const DAY = 86_400_000;
    await page.addInitScript(({ seeded }) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(seeded));
    }, {
      seeded: {
        version: 1,
        dailyGoalXp: 50,
        diagnosticCompletedAt: now - 3 * DAY,
        mastery: {
          "place-value": { nodeId: "place-value", status: "mastered", masteryScore: 100, stabilityDays: 2, reps: 3, lapses: 0, lastReviewedAt: now - 3 * DAY, dueAt: now - 3_600_000, avgResponseMs: 9000, updatedAt: now - DAY, everMastered: true },
          "multi-digit-ops": { nodeId: "multi-digit-ops", status: "mastered", masteryScore: 100, stabilityDays: 2, reps: 3, lapses: 0, lastReviewedAt: now - 3 * DAY, dueAt: now - 3_600_000, avgResponseMs: 9000, updatedAt: now - DAY, everMastered: true },
        },
        events: [],
        mistakeHistory: [{ patternId: "tens-ones", nodeId: "place-value", diagnosis: "Check place value.", count: 1, lastSeenAt: now - 3_600_000 }],
        updatedAt: now - 3_600_000,
      },
    });

    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/today");
      const primary = page.getByRole("link", { name: /Start Next/ }).first();
      await expect(primary).toBeVisible();
      const box = await primary.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.y + box!.height).toBeLessThanOrEqual(800);
      const goal50 = page.getByRole("radio", { name: "50" });
      const goalBox = await goal50.boundingBox();
      expect(goalBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    }

    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/review");
    const reviewCta = await page.getByRole("link", { name: "Launch Flight →" }).boundingBox();
    const slipsLink = await page.getByRole("link", { name: "Repair slips" }).boundingBox();
    const todayLink = await page.getByRole("link", { name: /Today.s Feed/ }).boundingBox();
    expect(reviewCta?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(slipsLink?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(todayLink?.height ?? 0).toBeGreaterThanOrEqual(40);

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("Personal Math Vault holds zero box-shadows, full locked-node opacity, and >=40px mobile filter targets", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/map");
    await expect(page.getByRole("region", { name: /Universe star atlas|Skill tree/ })).toBeVisible();

    const searchBox = await page.getByRole("searchbox", { name: "Find a topic" }).boundingBox();
    const tier1Box = await page.getByRole("button", { name: "Tier 1" }).boundingBox();
    const allBranchesBox = await page.getByRole("switch", { name: "Peek Full Syllabus" }).boundingBox();
    expect(searchBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(tier1Box?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(tier1Box?.width ?? 0).toBeGreaterThanOrEqual(40);
    expect(allBranchesBox?.height ?? 0).toBeGreaterThanOrEqual(40);

    // Zero unexpected box-shadows on unselected/selected map buttons and no sub-1.0 opacity on locked nodes
    const styleCheck = await page.evaluate(() => {
      const buttons = [...document.querySelectorAll("main button")];
      const shadowed = buttons.filter((b) => {
        if (document.activeElement === b) return false;
        const sh = getComputedStyle(b).boxShadow;
        return sh && sh !== "none";
      }).length;
      const fadedLocked = buttons.filter((b) => (b.textContent || "").includes("Locked") && parseFloat(getComputedStyle(b).opacity) < 0.99).length;
      return { shadowed, fadedLocked };
    });
    expect(styleCheck.shadowed).toBe(0);
    expect(styleCheck.fadedLocked).toBe(0);

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("Settings keeps >=40px mobile targets on nav, theme toggle, and buttons with readable disabled states", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/settings");
    await expect(page.getByRole("heading", { name: /Preferences & account/i })).toBeVisible();

    const dataNav = await page.getByRole("link", { name: "Data", exact: true }).boundingBox();
    const darkRadio = await page.getByRole("radio", { name: "Dark" }).boundingBox();
    const exportBtn = await page.getByRole("button", { name: "Export DeltaMu backup" }).boundingBox();
    const deleteBtn = page.getByRole("button", { name: "Delete account" });
    const deleteBox = await deleteBtn.boundingBox();
    expect(dataNav?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(dataNav?.width ?? 0).toBeGreaterThanOrEqual(40);
    expect(darkRadio?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(exportBtn?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(deleteBox?.height ?? 0).toBeGreaterThanOrEqual(40);

    const deleteOpacity = await deleteBtn.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
    expect(deleteOpacity).toBe(1);

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("Diagnostic, ConceptLab, WorkedExampleCard, and QuickCheck keep >=40px mobile targets and readable disabled controls", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/diagnostic");
    await expect(page.getByRole("heading", { name: /Find your starting level/i })).toBeVisible();

    const typeBox = await page.getByRole("button", { name: "Type", exact: true }).boundingBox();
    const choicesBox = await page.getByRole("button", { name: "Choices", exact: true }).boundingBox();
    const skipBox = await page.getByRole("button", { name: /I haven.t learned this yet/i }).boundingBox();
    const submitBtn = page.getByRole("button", { name: "Submit", exact: true });
    const submitBox = await submitBtn.boundingBox();
    expect(typeBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(choicesBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(skipBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(submitBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(await submitBtn.evaluate((el) => parseFloat(getComputedStyle(el).opacity))).toBe(1);
    await expect(page.getByRole("textbox", { name: "Your answer" })).toHaveAttribute(
      "placeholder",
      "Type your answer",
    );

    await page.goto("/session/fraction-add-sub");
    await expect(page.getByRole("heading", { level: 1, name: /Adding & Subtracting Fractions/i })).toBeVisible();

    const resetBox = await page.getByRole("button", { name: "Reset", exact: true }).boundingBox();
    const stepBox = await page.getByRole("button", { name: "Step through", exact: true }).first().boundingBox();
    const sliderBox = await page.locator('input[type="range"]').first().boundingBox();
    const checkBtn = page.getByRole("button", { name: "Check", exact: true });
    const checkBox = await checkBtn.boundingBox();
    expect(resetBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(stepBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(sliderBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(checkBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(await checkBtn.evaluate((el) => parseFloat(getComputedStyle(el).opacity))).toBe(1);

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("Settings Flagged Remove and Legacy switch meet touch targets and /session/quiz hydrates cleanly", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 375, height: 800 });
    await page.addInitScript(() => {
      localStorage.setItem(
        "deltamu_flagged_problems_v1",
        JSON.stringify([
          {
            id: "flag-u7-test",
            createdAt: 1733770000000,
            nodeId: "quadratic-formula",
            seed: 1,
            prompt: "Solve $x^2 - 5x + 6 = 0$.",
            answer: "2, 3",
            difficulty: 2,
            patternId: "quad-roots",
            userAnswer: "-2, -3",
            note: "Checking touch target",
          },
        ]),
      );
    });
    await page.goto("/settings");
    const removeBox = await page.getByRole("button", { name: "Remove", exact: true }).boundingBox();
    const legacySwitch = page.getByRole("switch", { name: "Show Legacy archive" });
    const switchBox = await legacySwitch.boundingBox();
    expect(removeBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(switchBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(switchBox?.width ?? 0).toBeGreaterThanOrEqual(44);

    await page.goto("/session/quiz");
    await expect(page.getByRole("heading", { level: 1, name: /Mixed Mastery Quiz/i })).toBeVisible();
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("Opened Scratchpad Workbench (Draw, Steps, Tools) keeps >=40px mobile targets, readable disabled states, and unclipped graph ticks", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/session/quadratic-formula");
    await page.getByRole("button", { name: "Start Mastery Practice" }).click();
    await page.getByRole("button", { name: "Scratchpad" }).click();

    const workbench = page.locator("[data-workbench]");
    await expect(workbench).toBeVisible();
    const penBox = await workbench.getByRole("button", { name: "Pen", exact: true }).boundingBox();
    expect(penBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(penBox?.width ?? 0).toBeGreaterThanOrEqual(40);

    await workbench.getByRole("tab", { name: "Steps" }).click();
    const dupBtn = workbench.getByRole("button", { name: "Duplicate prev" });
    const dupBox = await dupBtn.boundingBox();
    expect(dupBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(await dupBtn.evaluate((el) => parseFloat(getComputedStyle(el).opacity))).toBe(1);

    await workbench.getByRole("tab", { name: "Tools" }).click();
    const useAnsBtn = workbench.getByRole("button", { name: "Use as answer" });
    const useAnsBox = await useAnsBtn.boundingBox();
    expect(useAnsBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect(await useAnsBtn.evaluate((el) => parseFloat(getComputedStyle(el).opacity))).toBe(1);

    await workbench.getByRole("tab", { name: "Graph" }).click();
    const traceSlider = workbench.getByRole("slider", { name: "Trace x" });
    const traceBox = await traceSlider.boundingBox();
    expect(traceBox?.height ?? 0).toBeGreaterThanOrEqual(40);
    const clippedTicks = await workbench.locator('svg[aria-label="Function graph"] text').evaluateAll((nodes) => {
      return nodes.filter((n) => {
        const b = (n as SVGTextElement).getBBox();
        return b.x < 0 || b.x + b.width > 320;
      }).length;
    });
    expect(clippedTicks).toBe(0);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("slope-intercept and linear-systems require evaluated integers with non-spoiling Mentor slips on desktop and phone", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/slope-intercept");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const firstSlope = await readSlopeUnitRun(page);
      const slopeInput = page.getByRole("textbox", { name: "Answer input" });
      await slopeInput.fill(firstSlope.expression);
      await slopeInput.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const slopeNote = page.locator("p", { hasText: "What likely happened" });
      await expect(slopeNote).toContainText(/unevaluated expression/i);
      const slopeNoteText = await slopeNote.innerText();
      expect(slopeNoteText).not.toMatch(/\d/);
      expect(slopeNoteText).not.toContain(firstSlope.slope);
      await assertClean(size);

      const rejectedSlope = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect.poll(async () => promptText(page)).not.toBe(rejectedSlope);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twinSlope = await readSlopeUnitRun(page);
      const slopeRetry = page.getByRole("textbox", { name: "Answer input" });
      await slopeRetry.fill(twinSlope.slope);
      await slopeRetry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);

      await page.goto("/session/linear-systems");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const firstSys = await readSystemGivenY(page);
      const sysInput = page.getByRole("textbox", { name: "Answer input" });
      await sysInput.fill(firstSys.expression);
      await sysInput.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const sysNote = page.locator("p", { hasText: "What likely happened" });
      await expect(sysNote).toContainText(/unevaluated expression/i);
      const sysNoteText = await sysNote.innerText();
      expect(sysNoteText).not.toMatch(/\d/);
      expect(sysNoteText).not.toContain(firstSys.x);
      await assertClean(size);

      const rejectedSys = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect(page.getByText(/Not quite/)).toHaveCount(0);
      await expect.poll(async () => promptText(page)).not.toBe(rejectedSys);
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const twinSys = await readSystemGivenY(page);
      const sysRetry = page.getByRole("textbox", { name: "Answer input" });
      await sysRetry.fill(twinSys.x);
      await sysRetry.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("determinants-inverses and rational-radical-expressions require evaluated integers with digit-free Mentor slips on desktop and phone", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function readDiagonalDet(): Promise<{ expression: string; value: string }> {
      const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
      const source = tex.join(" ");
      const match = source.match(/(\d+)\s*&\s*0\s*\\\\\s*0\s*&\s*(\d+)/);
      if (!match) throw new Error(`Unparsed determinant-diagonal prompt: ${source}`);
      const a = Number(match[1]);
      const d = Number(match[2]);
      return { expression: `${a}*${d}`, value: String(a * d) };
    }

    async function readPerfectSquareRoot(): Promise<{ expression: string; value: string }> {
      const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
      const source = tex.join(" ");
      const match = source.match(/\\sqrt\{(\d+)\}/);
      if (!match) throw new Error(`Unparsed radical-perfect-square prompt: ${source}`);
      const inside = Number(match[1]);
      return { expression: `sqrt(${inside})`, value: String(Math.round(Math.sqrt(inside))) };
    }

    async function assertClean(size: { width: number; height: number }) {
      await page.setViewportSize(size);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/determinants-inverses");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const det = await readDiagonalDet();
      const detInput = page.getByRole("textbox", { name: "Answer input" });
      await detInput.fill(det.expression);
      await detInput.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const detNote = page.locator("p", { hasText: "What likely happened" });
      await expect(detNote).toContainText(/unevaluated expression/i);
      const detNoteText = await detNote.innerText();
      expect(detNoteText).not.toMatch(/\d/);
      expect(detNoteText).not.toContain(det.value);
      await assertClean(size);

      const prevDet = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect.poll(async () => promptText(page)).not.toBe(prevDet);
      const twinDet = await readDiagonalDet();
      await page.getByRole("textbox", { name: "Answer input" }).fill(twinDet.value);
      await page.getByRole("textbox", { name: "Answer input" }).press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);

      await page.goto("/session/rational-radical-expressions");
      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const rad = await readPerfectSquareRoot();
      const radInput = page.getByRole("textbox", { name: "Answer input" });
      await radInput.fill(rad.expression);
      await radInput.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const radNote = page.locator("p", { hasText: "What likely happened" });
      await expect(radNote).toContainText(/unevaluated expression/i);
      const radNoteText = await radNote.innerText();
      expect(radNoteText).not.toMatch(/\d/);
      expect(radNoteText).not.toContain(rad.value);
      await assertClean(size);

      const prevRad = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect.poll(async () => promptText(page)).not.toBe(prevRad);
      const twinRad = await readPerfectSquareRoot();
      await page.getByRole("textbox", { name: "Answer input" }).fill(twinRad.value);
      await page.getByRole("textbox", { name: "Answer input" }).press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      await assertClean(size);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("domain-range-asymptotes Learn card, Calculus bridge, evaluated-integer practice, and fresh twin work on desktop and phone", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function readVerticalAsymptote(): Promise<{ expression: string; va: string }> {
      const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
      const source = tex.join(" ");
      const match = source.match(/\{x\s*([+-])\s*(\d+)\}/);
      if (!match) throw new Error(`Unparsed vertical-asymptote-linear prompt: ${source}`);
      const op = match[1];
      const n = Number(match[2]);
      const va = op === "-" ? n : -n;
      return { expression: op === "-" ? `0+${n}` : `0-${n}`, va: String(va) };
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/domain-range-asymptotes");
      await expect(page.getByRole("heading", { level: 1, name: /Domain, Range & Asymptotes/i })).toBeVisible();
      await expect(page.getByText("Why Calculus needs this")).toBeVisible();
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);

      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readVerticalAsymptote();
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.expression);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/unevaluated expression/i);
      const noteText = await note.innerText();
      expect(noteText).not.toMatch(/\d/);
      expect(noteText).not.toContain(first.va);

      const prevPrompt = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect.poll(async () => promptText(page)).not.toBe(prevPrompt);
      const twin = await readVerticalAsymptote();
      await page.getByRole("textbox", { name: "Answer input" }).fill(twin.va);
      await page.getByRole("textbox", { name: "Answer input" }).press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("product-quotient-rules Learn card, product-of-derivatives slip, evaluated-integer check, and fresh twin work on desktop and phone", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function readProductLinearQuad(): Promise<{ slip: string; ans: string }> {
      const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
      const source = tex.join(" ");
      const match = source.match(/\(x\s*\+\s*(\d+)\)\(x\^2\s*\+\s*(\d+)\)[\s\S]*f'\((\d+)\)/);
      if (!match) throw new Error(`Unparsed product-rule-linear-quad prompt: ${source}`);
      const a = Number(match[1]);
      const b = Number(match[2]);
      const x0 = Number(match[3]);
      const vPrime = 2 * x0;
      const ans = x0 * x0 + b + (x0 + a) * vPrime;
      return { slip: String(vPrime), ans: String(ans) };
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/product-quotient-rules");
      await expect(page.getByRole("heading", { level: 1, name: /Product & Quotient Rules/i })).toBeVisible();
      await expect(page.getByText("Why Calculus needs this")).toHaveCount(0);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);

      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readProductLinearQuad();
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.slip);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/product of the derivatives/i);
      const noteText = await note.innerText();
      expect(noteText).not.toMatch(/\d/);
      expect(noteText).not.toContain(first.ans);

      const prevPrompt = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect.poll(async () => promptText(page)).not.toBe(prevPrompt);
      const twin = await readProductLinearQuad();
      await page.getByRole("textbox", { name: "Answer input" }).fill(twin.ans);
      await page.getByRole("textbox", { name: "Answer input" }).press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("implicit-logarithmic-diff Learn card, implicit sign-flip slip, evaluated-integer check, and fresh twin work on desktop and phone", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function readImplicitCircle(): Promise<{ slip: string; ans: string }> {
      const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
      const source = tex.join(" ");
      const match = source.match(/\((-?\d+),\s*(\d+)\)/);
      if (!match) throw new Error(`Unparsed implicit-circle-slope prompt: ${source}`);
      const x0 = Number(match[1]);
      const y0 = Number(match[2]);
      const ans = -x0 / y0;
      return { slip: String(-ans), ans: String(ans) };
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/implicit-logarithmic-diff");
      await expect(page.getByRole("heading", { level: 1, name: /Implicit & Logarithmic Differentiation/i })).toBeVisible();
      await expect(page.getByText("Why Calculus needs this")).toHaveCount(0);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);

      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readImplicitCircle();
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.slip);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/flips its sign/i);
      const noteText = await note.innerText();
      expect(noteText).not.toMatch(/\d/);
      expect(noteText).not.toContain(first.ans);

      const prevPrompt = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect.poll(async () => promptText(page)).not.toBe(prevPrompt);
      const twin = await readImplicitCircle();
      await page.getByRole("textbox", { name: "Answer input" }).fill(twin.ans);
      await page.getByRole("textbox", { name: "Answer input" }).press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("lhopital-indeterminate-limits Learn card, zero-over-zero slip, evaluated-integer check, and fresh twin work on desktop and phone", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function readLhopitalExp(): Promise<{ ans: string }> {
      const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
      const source = tex.join(" ");
      const match = source.match(/e\^\{(\d+)x\}\s*-\s*1\}\{(\d+)x\}/);
      if (!match) throw new Error(`Unparsed lhopital-exp-zero prompt: ${source}`);
      const a = Number(match[1]);
      const b = Number(match[2]);
      return { ans: String(a / b) };
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/lhopital-indeterminate-limits");
      await expect(page.getByRole("heading", { level: 1, name: /L'Hôpital's Rule/i })).toBeVisible();
      await expect(page.getByText("Why Calculus needs this")).toHaveCount(0);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);

      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readLhopitalExp();
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill("0");
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/indeterminate/i);
      const noteText = await note.innerText();
      expect(noteText).not.toMatch(/\d/);
      expect(noteText).not.toContain(first.ans);

      const prevPrompt = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect.poll(async () => promptText(page)).not.toBe(prevPrompt);
      const twin = await readLhopitalExp();
      await page.getByRole("textbox", { name: "Answer input" }).fill(twin.ans);
      await page.getByRole("textbox", { name: "Answer input" }).press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("u-substitution-integrals Learn card, unadjusted-bounds slip, evaluated-integer check, and fresh twin work on desktop and phone", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function readUsubShifted(): Promise<{ slip: string; ans: string }> {
      const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
      const source = tex.join(" ");
      const match = source.match(/\int_\{0\}\^\{(\d+)\}\s*(\d+)\(x\s*\+\s*(\d+)\)\^2/);
      if (!match) throw new Error(`Unparsed usub-linear-shifted-square prompt: ${source}`);
      const b = Number(match[1]);
      const coeff = Number(match[2]);
      const c = Number(match[3]);
      const k = coeff / 3;
      const u0 = c;
      const u1 = b + c;
      return { slip: String(k * b ** 3), ans: String(k * (u1 ** 3 - u0 ** 3)) };
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/u-substitution-integrals");
      await expect(page.getByRole("heading", { level: 1, name: /Integration by u-Substitution/i })).toBeVisible();
      await expect(page.getByText("Why Calculus needs this")).toHaveCount(0);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);

      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readUsubShifted();
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.slip);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/transform both limits/i);
      const noteText = await note.innerText();
      expect(noteText).not.toMatch(/\d/);
      expect(noteText).not.toContain(first.ans);

      const prevPrompt = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect.poll(async () => promptText(page)).not.toBe(prevPrompt);
      const twin = await readUsubShifted();
      await page.getByRole("textbox", { name: "Answer input" }).fill(twin.ans);
      await page.getByRole("textbox", { name: "Answer input" }).press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("related-rates-optimization Learn card, forgot-two slip, evaluated-integer check, and fresh twin work on desktop and phone", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    const viewports = [
      { width: 1280, height: 800 },
      { width: 375, height: 844 },
    ] as const;

    async function readExpandingCircle(): Promise<{ slip: string; ans: string }> {
      const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
      const source = tex.join(" ");
      const match = source.match(/^(\d+)\s+r\s*=\s*(\d+)/);
      if (!match) throw new Error(`Unparsed related-rates-expanding-circle prompt: ${source}`);
      const dr = Number(match[1]);
      const r = Number(match[2]);
      return { slip: String(r * dr), ans: String(2 * r * dr) };
    }

    for (const size of viewports) {
      await page.setViewportSize(size);
      await page.goto("/session/related-rates-optimization");
      await expect(page.getByRole("heading", { level: 1, name: /Related Rates & Applied Optimization/i })).toBeVisible();
      await expect(page.getByText("Why Calculus needs this")).toHaveCount(0);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);

      await page.getByRole("button", { name: /start mastery practice/i }).click();
      await expect(page.getByText("Warm-up", { exact: true })).toBeVisible();
      await expect(page.getByText("Format: evaluated number")).toBeVisible();

      const first = await readExpandingCircle();
      const input = page.getByRole("textbox", { name: "Answer input" });
      await input.fill(first.slip);
      await input.press("Enter");
      await expect(page.getByText(/Not quite/)).toBeVisible();
      const note = page.locator("p", { hasText: "What likely happened" });
      await expect(note).toContainText(/factor of two/i);
      const noteText = await note.innerText();
      expect(noteText).not.toMatch(/\d/);
      expect(noteText).not.toContain(first.ans);

      const prevPrompt = await promptText(page);
      await page.getByRole("button", { name: "Try a fresh twin", exact: true }).click();
      await expect.poll(async () => promptText(page)).not.toBe(prevPrompt);
      const twin = await readExpandingCircle();
      await page.getByRole("textbox", { name: "Answer input" }).fill(twin.ans);
      await page.getByRole("textbox", { name: "Answer input" }).press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/i);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("mastery quiz breakdown names repair bands and a miss clears after repair", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);
    const now = Date.now();
    const day = 86_400_000;
    const mastered = (nodeId: string) => ({
      nodeId,
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 21,
      reps: 6,
      lapses: 0,
      lastReviewedAt: now - day,
      dueAt: now + 14 * day,
      avgResponseMs: 4000,
      updatedAt: now,
      everMastered: true,
    });

    async function solveQuizPrompt(): Promise<string> {
      const topic = await page.getByText(/Tier \d+ ·/).first().innerText();
      if (/place value/i.test(topic)) return readPlaceValueAnswer(page);
      if (/multi-digit/i.test(topic)) return (await readMultiDigitWarmup(page)).simplified;
      if (/order of ops/i.test(topic)) {
        const tex = await page.locator("section div.text-lg .katex-mathml annotation").allTextContents();
        const source = tex.join(" ");
        const match = source.match(/\((\d+)\s*\+\s*(\d+)\)\^\{?2\}?\s*-\s*(\d+)/);
        if (!match?.[1] || !match[2] || !match[3]) throw new Error(`Unparsed quiz prompt: ${source}`);
        const sum = Number(match[1]) + Number(match[2]);
        return String(sum * sum - Number(match[3]));
      }
      throw new Error(`Unexpected quiz topic: ${topic}`);
    }

    async function assertClean() {
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      await expect(page.locator("body")).not.toContainText(/\bGED\b/);
      const rawDollars = await page.evaluate(() => {
        const clone = document.body.cloneNode(true) as HTMLElement;
        clone
          .querySelectorAll(".katex, script, style, noscript, nextjs-portal")
          .forEach((node) => node.remove());
        return (clone.textContent ?? "").split("$").length - 1;
      });
      expect(rawDollars).toBe(0);
    }

    const seeded = {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: now,
      mastery: {
        "place-value": mastered("place-value"),
        "multi-digit-ops": mastered("multi-digit-ops"),
        "order-of-ops": mastered("order-of-ops"),
      },
      events: [],
      mistakeHistory: [],
      updatedAt: now,
    };

    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/today");
      await page.evaluate((saved) => {
        localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
      }, seeded);
      const sync = page.waitForResponse(
        (res) => res.url().includes("/api/deltamu/sync") && res.request().method() === "GET",
      );
      await page.goto("/session/quiz");
      await sync;
      const answer = page.getByRole("textbox", { name: "Answer input" });
      for (let step = 1; step <= 5; step += 1) {
        await expect(page.getByRole("heading", { level: 1, name: new RegExp(`Problem ${step} of 5`) })).toBeVisible();
        const solved = await solveQuizPrompt();
        await answer.fill(step === 5 ? (solved === "0" ? "1" : "0") : solved);
        await answer.press("Enter");
        if (step === 5) await expect(page.getByText(/not quite/i)).toBeVisible();
        else await expect(page.getByText("Correct", { exact: true })).toBeVisible();
        await page.getByRole("button", { name: step === 5 ? /finish session/i : /next problem/i }).click();
      }

      const breakdown = page.getByRole("region", { name: "Mastery Exam Diagnostic Breakdown" });
      await expect(breakdown).toBeVisible();
      await expect(breakdown.getByText("Needs Repair")).toBeVisible();
      await expect(breakdown.getByText(/Fast|Steady/).first()).toBeVisible();
      await expect(breakdown.locator(".tabular").first()).toBeVisible();
      await expect(page.getByText(/Refreshed earlier memory:/)).toBeVisible();
      await expect(page.getByText(/Also refreshed \d+ prerequisite topics? via FIRe/)).toBeVisible();
      await assertClean();

      await page.goto("/today");
      const repair = page.getByRole("link", { name: /Start Repair/ }).first();
      await expect(repair).toBeVisible();
      await expect(repair).toContainText("Needs Repair");
      await assertClean();

      await page.goto("/review");
      await expect(page.getByText("Needs Repair · Missed on Quiz")).toBeVisible();
      const startRepair = page.getByRole("link", { name: "Start Repair →" }).first();
      await expect(startRepair).toBeVisible();
      await assertClean();

      await startRepair.click();
      await expect(answer).toBeVisible();
      await answer.fill(await solveQuizPrompt());
      await answer.press("Enter");
      await expect(page.getByText("Correct", { exact: true })).toBeVisible();

      await page.goto("/today");
      await expect(page.getByText("Needs Repair", { exact: true })).toHaveCount(0);
      await page.goto("/review");
      await expect(page.getByText("Needs Repair · Missed on Quiz")).toHaveCount(0);
      await assertClean();
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("universe atlas, skill tree, codex pin, and landing hold with zero overflow", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);

    async function assertMapCraft() {
      const styleCheck = await page.evaluate(() => {
        const buttons = [...document.querySelectorAll("main button")];
        const shadowed = buttons.filter((button) => {
          if (document.activeElement === button) return false;
          const shadow = getComputedStyle(button).boxShadow;
          return shadow && shadow !== "none";
        }).length;
        const fadedLocked = buttons.filter(
          (button) => (button.textContent || "").includes("Locked") && parseFloat(getComputedStyle(button).opacity) < 0.99,
        ).length;
        return { shadowed, fadedLocked };
      });
      expect(styleCheck.shadowed).toBe(0);
      expect(styleCheck.fadedLocked).toBe(0);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      expect(unexpectedConsoleErrors(errors)).toEqual([]);
    }

    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/map?view=universe");
      await expect(page.getByRole("region", { name: /Universe star atlas|Skill tree/ })).toBeVisible();
      await expect(page.getByRole("region", { name: "Universe star atlas" })).toBeVisible();
      await page.getByRole("button", { name: "Atlas star 01", exact: true }).click();
      if (size.width >= 1024) {
        await expect(page.getByRole("complementary", { name: "Selected topic details" })).toBeVisible();
        await expect(page.getByRole("complementary", { name: "Selected topic details" })).toContainText("Place Value");
      } else {
        await expect(page.getByRole("dialog", { name: /Details for/ })).toBeVisible();
      }
      await assertMapCraft();

      await page.goto("/map?view=tree");
      await expect(page.getByRole("region", { name: "Skill tree" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Highlight 0 → Calculus I Path" })).toBeVisible();
      await expect(page.getByRole("button", { name: /Repair \(/ })).toBeVisible();
      await assertMapCraft();
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/notebook");
    await page.getByRole("tab", { name: "Discovered Theorems & Formulas" }).click();
    await expect(page.getByText("Place Value & Expanded Form")).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await page.locator("#main").innerText()).not.toContain("$");
    await page.getByRole("button", { name: "Pin to Notes" }).first().click();
    await expect(page.getByLabel("New note")).toBeVisible();
    await expect(page.getByText(/Place Value & Expanded Form/)).toBeVisible();
    await page.reload();
    await expect(page.getByText(/Place Value & Expanded Form/)).toBeVisible();
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    expect(unexpectedConsoleErrors(errors)).toEqual([]);

    for (const theme of ["dark", "light"] as const) {
      await page.addInitScript((mode) => {
        localStorage.setItem("theme", mode);
      }, theme);
      for (const size of [
        { width: 1280, height: 800 },
        { width: 375, height: 800 },
      ]) {
        await page.setViewportSize(size);
        await page.goto("/");
        await expect(
          page.getByRole("heading", { name: /chart mathematics from foundations to calculus i/i }),
        ).toBeVisible();
        expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      }
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("full learner journey stays quiet in dark and light on desktop and mobile", async ({ page }) => {
    test.setTimeout(240_000);
    const errors = trackConsoleErrors(page);
    const sizes = [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ] as const;

    async function assertQuiet() {
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      expect(await page.locator("body").innerText()).not.toContain("$");
      expect(errors.filter((error) => /#418|Hydration failed|did not match/i.test(error))).toEqual([]);
      expect(unexpectedConsoleErrors(errors)).toEqual([]);
    }

    for (const theme of ["dark", "light"] as const) {
      for (const size of sizes) {
        await page.setViewportSize(size);
        await page.goto("/");
        await page.evaluate((mode) => {
          localStorage.setItem("theme", mode);
        }, theme);
        await page.reload();
        await expect(
          page.getByRole("heading", { name: /chart mathematics from foundations to calculus i/i }),
        ).toBeVisible();
        await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${theme}\\b`));
        await assertQuiet();

        await page.getByRole("link", { name: "Command Center" }).first().click();
        await expect(page).toHaveURL(/\/today/);
        await expect(page.getByRole("heading", { name: /Today.s Feed/ })).toBeVisible();
        await expect(page.getByText("Diagnostic Calibrated")).toHaveCount(0);
        await expect(page.getByText("Foundations Cleared")).toHaveCount(0);
        await expect(page.getByText("Streak Orbit")).toHaveCount(0);
        await assertQuiet();

        await page.goto("/map?view=universe");
        await expect(page.getByRole("region", { name: /Universe star atlas|Skill tree/ })).toBeVisible();
        const atlas = page.getByRole("region", { name: "Universe star atlas" });
        await expect(atlas).toBeVisible();
        await expect(page.getByRole("button", { name: "Show HUD" })).toBeVisible();
        await expect(page.getByRole("button", { name: "All constellations" })).toBeVisible();
        await expect(page.getByRole("button", { name: "Frontier Only" })).toBeVisible();
        await expect(page.getByRole("button", { name: "Zoom in" })).toBeVisible();
        await expect(page.getByRole("button", { name: "Reset View" })).toBeVisible();
        const atlasBox = await atlas.boundingBox();
        expect(atlasBox).not.toBeNull();
        expect(atlasBox!.y).toBeGreaterThanOrEqual(0);
        expect(atlasBox!.y).toBeLessThan(size.height);
        if (size.width < 768) {
          const navBox = await page.locator('nav[aria-label="Mobile navigation"]').boundingBox();
          const pillsBox = await page.getByRole("button", { name: "Needs Repair" }).boundingBox();
          expect(navBox).not.toBeNull();
          expect(pillsBox).not.toBeNull();
          expect(pillsBox!.y + pillsBox!.height).toBeLessThanOrEqual(navBox!.y);
        }
        if (size.width >= 1024) {
          await expect(
            page.getByRole("complementary", { name: "Selected topic details" }),
          ).toHaveCount(0);
        }
        await page.getByRole("button", { name: "Atlas star 01", exact: true }).click();
        if (size.width >= 1024) {
          const details = page.getByRole("complementary", { name: "Selected topic details" });
          await expect(details).toBeVisible();
          const detailsBox = await details.boundingBox();
          expect(detailsBox).not.toBeNull();
          expect(Math.abs(detailsBox!.y - atlasBox!.y)).toBeLessThan(32);
          await expect(details).toContainText("Place Value");
        }
        if (size.width >= 1024) {
          await expect(page.getByRole("complementary", { name: "Selected topic details" })).toContainText(
            "Place Value",
          );
        } else {
          await expect(page.getByRole("dialog", { name: /Details for/ })).toBeVisible();
        }
        await assertQuiet();

        await page.goto("/map?view=tree");
        await expect(page.getByRole("region", { name: "Skill tree" })).toBeVisible();
        await expect(page.getByRole("searchbox", { name: "Find a topic" })).toBeVisible();
        await expect(page.getByRole("group", { name: "Tier filter" })).toBeVisible();
        await expect(page.getByLabel("Map legend")).toBeVisible();
        await expect(page.getByRole("link", { name: "Tier 1 Stage Checkpoint" })).toBeVisible();
        if (size.width < 1024) {
          const tierBox = await page.getByRole("button", { name: "Tier 1" }).boundingBox();
          expect(tierBox?.height ?? 0).toBeGreaterThanOrEqual(40);
          expect(tierBox?.width ?? 0).toBeGreaterThanOrEqual(40);
        }
        await assertQuiet();

        await page.goto("/session/place-value");
        await expect(page.getByText("Step 1 · Learn the Concept")).toBeVisible();
        await expect(page.getByRole("button", { name: "Start Mastery Practice" })).toBeVisible();
        await expect(page.locator('nav[aria-label="Primary"]')).toHaveCount(0);
        await expect(page.locator('nav[aria-label="Mobile navigation"]')).toHaveCount(0);
        await page.getByRole("button", { name: "Start Mastery Practice" }).click();
        await expect(page.getByRole("group", { name: "Math symbols" })).toBeVisible();
        const scratchpadBtn = page.getByRole("button", { name: "Scratchpad", exact: true });
        if ((await scratchpadBtn.getAttribute("aria-pressed")) !== "true") {
          await scratchpadBtn.click();
        }
        await expect(page.getByRole("region", { name: "Workbench" })).toBeVisible();
        await expect(page.locator('nav[aria-label="Primary"]')).toHaveCount(0);
        await assertQuiet();

        await page.goto("/review");
        await expect(page.getByRole("heading", { name: "Memory Queue Caught Up" })).toBeVisible();
        await expect(page.getByRole("region", { name: "Mission telemetry" })).toBeVisible();
        if (size.width >= 1024) {
          const reviewWidth = await page.locator("#main > div").first().evaluate((node) => node.getBoundingClientRect().width);
          expect(reviewWidth).toBeGreaterThan(700);
        }
        await assertQuiet();

        const telemetry = page.waitForResponse(
          (res) => res.url().includes("/api/telemetry") && res.request().method() === "GET",
        );
        await page.goto("/character");
        expect((await telemetry).ok()).toBe(true);
        await expect(page.getByText(/OPERATIVE \/\/ LVL/)).toBeVisible();
        await expect(page.getByText("Diagnostic Calibrated")).toBeVisible();
        await expect(page.getByText("Foundations Cleared")).toBeVisible();
        await expect(page.getByText("Streak Orbit")).toBeVisible();
        await assertQuiet();

        await page.goto("/mentor");
        const mentorResponse = page.waitForResponse(
          (res) => res.url().includes("/api/mentor") && res.request().method() === "POST",
        );
        await page.getByRole("form", { name: "Ask AI Mentor" }).getByRole("textbox").fill("Explain place value");
        await page.getByRole("button", { name: "Send", exact: true }).click();
        expect((await mentorResponse).ok()).toBe(true);
        await expect(page.getByText(/Place Value/i).first()).toBeVisible();
        await assertQuiet();

        await page.goto("/notebook");
        await page.getByRole("tab", { name: "Discovered Theorems & Formulas" }).click();
        await expect(page.getByText("Place Value & Expanded Form")).toBeVisible();
        await page.getByRole("tab", { name: "Personal Study Notes" }).click();
        const note = `Journey note ${theme} ${size.width}`;
        await page.getByLabel("New note").fill(note);
        await page.getByRole("button", { name: "Save note" }).click();
        await expect(page.getByText(note)).toBeVisible();
        await page.reload();
        await page.getByRole("tab", { name: "Personal Study Notes" }).click();
        await expect(page.getByText(note)).toBeVisible();
        if (size.width >= 1024) {
          const notebookWidth = await page.locator("#main > div").first().evaluate((node) => node.getBoundingClientRect().width);
          expect(notebookWidth).toBeGreaterThan(800);
        }
        await assertQuiet();

        await page.goto("/settings");
        await expect(page.getByRole("button", { name: "Export backup" })).toBeVisible();
        await expect(page.getByRole("button", { name: "Export DeltaMu backup" })).toBeVisible();
        const nextTheme = theme === "dark" ? "light" : "dark";
        await page.getByRole("radio", { name: nextTheme === "light" ? "Light" : "Dark" }).click();
        await expect.poll(() => page.evaluate(() => localStorage.getItem("theme"))).toBe(nextTheme);
        await page.reload();
        await expect.poll(() => page.evaluate(() => localStorage.getItem("theme"))).toBe(nextTheme);
        await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${nextTheme}\\b`));
        await page.getByRole("radio", { name: theme === "dark" ? "Dark" : "Light" }).click();
        await expect.poll(() => page.evaluate(() => localStorage.getItem("theme"))).toBe(theme);
        await assertQuiet();
      }
    }
  });

  test("LV 7 action desk keeps the mission and frontier queue inside the viewport", async ({ page }) => {
    const errors = trackConsoleErrors(page);

    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/today");
      const mission = page.getByRole("region", { name: "Daily math progress" });
      await expect(mission).toBeVisible();
      await expect(page.getByRole("heading", { name: /today.?s feed/i })).toBeVisible();
      await expect(page.getByText(/frontier queue/i)).toBeVisible();
      await expect(page.getByRole("link", { name: /start next/i })).toBeVisible();
      await expect(page.getByRole("img", { name: "Place value columns" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Weekly Standings" })).toHaveCount(0);
      await expect(page.getByRole("img", { name: "Tier singularity" })).toHaveCount(0);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("character dossier plots a pentagon attribute radar", async ({ page }) => {
    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/character");
      const radar = page.getByRole("group", { name: "Attribute radar" });
      await expect(radar).toBeVisible();
      await expect(radar.locator("polygon")).toHaveCount(6);
      const html = await radar.evaluate((node) => node.outerHTML);
      expect(html).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(html).not.toContain("currentColor");
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    }
  });

  test("LV 5 universe focus and spacious skill tree hold with zero box-shadow", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);

    async function assertMapShadows() {
      const shadowed = await page.evaluate(() => {
        return [...document.querySelectorAll("#main *")].filter((el) => {
          if (el === document.activeElement) return false;
          const shadow = getComputedStyle(el).boxShadow;
          return Boolean(shadow && shadow !== "none");
        }).length;
      });
      expect(shadowed).toBe(0);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      expect(await page.locator("#main").innerText()).not.toContain("$");
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/map?view=universe");
    await expect(page.getByRole("region", { name: /Universe star atlas|Skill tree/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Show HUD" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Hide HUD" })).toHaveCount(0);
    await expect(page.getByText(/OPERATIVE \/\/ LVL/)).toHaveCount(0);
    await expect(page.getByRole("complementary", { name: "Selected topic details" })).toHaveCount(0);
    await page.keyboard.press("H");
    await expect(page.getByText(/OPERATIVE \/\/ LVL/)).toBeVisible();
    await page.getByRole("searchbox", { name: "Find a topic" }).focus();
    await page.keyboard.press("H");
    await expect(page.getByText(/OPERATIVE \/\/ LVL/)).toBeVisible();
    await page.getByRole("searchbox", { name: "Find a topic" }).blur();
    await page.getByRole("searchbox", { name: "Find a topic" }).fill("");

    await revealSyllabus(page);
    const homeFrame = "0.0 55.0 1280.0 748.0";
    const frame = page.locator("svg[data-atlas-frame]");
    await page.getByRole("button", { name: "Region IX" }).click();
    await expect(page.getByRole("button", { name: "Region IX" })).toHaveAttribute("aria-pressed", "true");
    await expect(frame).not.toHaveAttribute("data-atlas-frame", homeFrame);
    await expect(page.locator("[data-star-dim='true']").first()).toBeVisible();
    await page.getByRole("button", { name: "Reset View" }).click();
    await expect(frame).toHaveAttribute("data-atlas-frame", homeFrame);
    await expect(page.locator("[data-star-dim='true']")).toHaveCount(0);

    await page.getByRole("button", { name: /^Sector VII / }).click();
    await expect(page.locator("[data-star-dim='true']").first()).toBeVisible();
    await page.getByRole("button", { name: "Reset View" }).click();

    await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(frame).not.toHaveAttribute("data-atlas-frame", homeFrame);
    await page.getByRole("button", { name: "Reset View" }).click();

    await page.getByRole("button", { name: "Frontier Only" }).click();
    await expect(page.getByRole("button", { name: "Atlas star 01", exact: true })).not.toHaveAttribute(
      "data-star-dim",
      "true",
    );
    await expect(page.locator("[data-star-dim='true']").first()).toBeVisible();
    await page.getByRole("button", { name: "Calculus Critical Path" }).click();
    await expect(page.locator("[data-trajectory='calculus']").first()).toBeAttached();
    await page.getByRole("button", { name: "Needs Repair" }).click();
    await expect(page.locator("[data-star-dim='true']")).toHaveCount(63);
    await page.getByRole("button", { name: "All constellations" }).click();
    await expect(page.locator("[data-star-dim='true']")).toHaveCount(0);
    await assertMapShadows();

    await page.goto("/map?view=tree");
    await expect(page.getByRole("region", { name: "Skill tree" })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "Find a topic" })).toHaveAttribute(
      "placeholder",
      "Search 63 nodes...",
    );
    const details = page.getByRole("complementary", { name: "Selected topic details" });
    await page.getByRole("button", { name: /Multi-Digit Arithmetic/ }).click();
    await expect(details).toContainText("Multi-Digit Arithmetic");
    await page.getByRole("button", { name: /Place Value & Expanded Form/ }).click();
    await expect(details).toContainText("Why Calculus Needs This");
    await expect(details.getByRole("link", { name: /Enter Study Studio/ })).toHaveAttribute(
      "href",
      "/session/place-value",
    );
    await expect(details.getByRole("link", { name: "Open in Codex" })).toHaveAttribute("href", "/notebook?node=place-value");
    await assertMapShadows();

    for (const theme of ["dark", "light"] as const) {
      for (const size of [
        { width: 1280, height: 800 },
        { width: 375, height: 800 },
      ]) {
        await page.setViewportSize(size);
        for (const view of ["universe", "tree"]) {
          await page.goto(`/map?view=${view}`);
          await page.evaluate((mode) => {
            localStorage.setItem("theme", mode);
          }, theme);
          await page.reload();
          await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${theme}\\b`));
          await expect(page.getByRole("region", { name: /Universe star atlas|Skill tree/ })).toBeVisible();
          await assertMapShadows();
        }
      }
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("LV 5 Missions hairline telemetry, FIRe curve, and mixed flight launch", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = trackConsoleErrors(page);

    async function assertQuiet() {
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    for (const theme of ["dark", "light"] as const) {
      for (const size of [
        { width: 1280, height: 800 },
        { width: 375, height: 800 },
      ]) {
        await page.setViewportSize(size);
        await page.addInitScript((mode) => {
          localStorage.setItem("theme", mode);
        }, theme);
        await page.goto("/review");
        const ribbon = page.getByRole("region", { name: "Mission telemetry" });
        await expect(ribbon).toContainText("FIRe STABILITY");
        await expect(ribbon).toContainText("DUE NOW");
        await expect(ribbon).toContainText("NEEDS REPAIR");
        await expect(ribbon).toContainText("RETENTION HORIZON");
        await expect(ribbon).toContainText("NEXT DECAY");
        await expect(page.getByRole("heading", { name: "Memory Queue Caught Up" })).toBeVisible();
        await expect(page.getByText("0/63 charted")).toBeVisible();
        const curve = page.getByRole("img", { name: "FIRe retention and decay horizon" });
        await expect(curve).toBeVisible();
        const html = await curve.evaluate((node) => node.outerHTML);
        expect(html).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
        expect(html).not.toContain("currentColor");
        await expect(page.getByRole("link", { name: "Launch Flight →" })).toHaveAttribute("href", "/session/quiz");
        await expect(page.getByText("5-Question Adaptive Flight")).toBeVisible();
        await assertQuiet();
      }
    }

    const now = Date.now();
    const day = 86_400_000;
    await page.goto("/today");
    await page.evaluate((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: now,
      mastery: {
        "place-value": {
          nodeId: "place-value",
          status: "mastered",
          masteryScore: 100,
          stabilityDays: 12,
          reps: 4,
          lapses: 0,
          lastReviewedAt: now - 2 * day,
          dueAt: now - 60_000,
          avgResponseMs: 4000,
          updatedAt: now,
          everMastered: true,
        },
        "multi-digit-ops": {
          nodeId: "multi-digit-ops",
          status: "mastered",
          masteryScore: 100,
          stabilityDays: 20,
          reps: 4,
          lapses: 0,
          lastReviewedAt: now - day,
          dueAt: now + 5 * day,
          avgResponseMs: 4000,
          updatedAt: now,
          everMastered: true,
        },
      },
      events: [
        {
          id: "flight-1",
          nodeId: "place-value",
          kind: "review",
          correct: true,
          responseMs: 3000,
          fluency: "fast",
          xpEarned: 8,
          createdAt: now - 60_000,
        },
      ],
      mistakeHistory: [],
      updatedAt: now,
    });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/review");
    await expect(page.getByRole("heading", { name: "1 concept ready for review" })).toBeVisible();
    const dot = page.getByRole("button", { name: /Multi-Digit Arithmetic, \d+% retrievability/ });
    await expect(dot).toBeVisible();
    await dot.click();
    const readout = page.getByRole("region", { name: "Retention readout" });
    await expect(readout).toContainText("Multi-Digit Arithmetic");
    await expect(readout).toContainText(/% retrievability/);
    await expect(readout).toContainText(/stability/);
    await expect(readout.getByRole("link", { name: "Open topic →" })).toHaveAttribute(
      "href",
      "/session/multi-digit-ops",
    );
    await expect(page.getByText("LAST FLIGHT TELEMETRY")).toBeVisible();
    await expect(page.getByRole("link", { name: "Launch Flight →" })).toBeVisible();
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("LV 9 review horizon plots clean dots, docked readout, and flight presets on mid state", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);

    async function assertQuiet() {
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    const now = Date.now();
    const day = 86_400_000;
    await page.goto("/today");
    await page.evaluate((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: now,
      mastery: {
        "place-value": {
          nodeId: "place-value",
          status: "mastered",
          masteryScore: 100,
          stabilityDays: 12,
          reps: 4,
          lapses: 0,
          lastReviewedAt: now - 2 * day,
          dueAt: now - 60_000,
          avgResponseMs: 4000,
          updatedAt: now,
          everMastered: true,
        },
        "multi-digit-ops": {
          nodeId: "multi-digit-ops",
          status: "mastered",
          masteryScore: 100,
          stabilityDays: 20,
          reps: 4,
          lapses: 0,
          lastReviewedAt: now - day,
          dueAt: now + 5 * day,
          avgResponseMs: 4000,
          updatedAt: now,
          everMastered: true,
        },
      },
      events: [],
      mistakeHistory: [
        {
          patternId: "tens-ones",
          nodeId: "place-value",
          diagnosis: "The tens digit was read as ones.",
          count: 1,
          lastSeenAt: now,
        },
      ],
      updatedAt: now,
    });

    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/review");
      await expect(page.getByRole("heading", { name: "1 concept ready for review" })).toBeVisible();

      const curve = page.getByRole("img", { name: "FIRe retention and decay horizon" });
      await expect(curve).toBeVisible();
      const curveTexts = (await curve.locator("text").allTextContents()).join(" | ");
      expect(curveTexts).not.toContain("Place");
      expect(curveTexts).not.toContain("Multi-Digit");
      expect(curveTexts).toContain("70% FLOOR");

      const dot = page.getByRole("button", { name: /Multi-Digit Arithmetic, \d+% retrievability/ });
      await expect(dot).toBeVisible();
      await dot.click();
      const readout = page.getByRole("region", { name: "Retention readout" });
      await expect(readout).toContainText("Multi-Digit Arithmetic");
      await expect(readout).toContainText(/% retrievability/);
      await expect(readout).toContainText(/S = 20\.0d stability/);
      await expect(readout).toContainText(/until 70% floor|Below 70% floor/);
      await expect(readout.getByRole("link", { name: /Review →/ })).toHaveAttribute(
        "href",
        "/session/multi-digit-ops",
      );
      await assertQuiet();
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/review");
    const manifest = page.getByRole("region", { name: "Flight manifest" });
    const launch = page.getByRole("link", { name: "Launch Flight →" });
    await expect(manifest).toContainText("Re-anchors 1 decaying topics");
    await expect(launch).toHaveAttribute("href", "/session/place-value?mode=review");

    await page.getByRole("radio", { name: /Slip Repair/ }).click();
    await expect(manifest).toContainText("Repairs 1 open slips");
    await expect(launch).toHaveAttribute("href", "/session/slips");

    await page.getByRole("radio", { name: /Mixed Mastery Check/ }).click();
    await expect(manifest).toContainText("Calibrates mixed retention");
    await expect(manifest).toContainText("5 Qs");
    await expect(manifest).toContainText("+40 XP");
    await expect(launch).toHaveAttribute("href", "/session/quiz");

    await page.getByRole("radio", { name: /Due Decay Sweep/ }).click();
    await expect(manifest).toContainText("Re-anchors 1 decaying topics");
    await expect(launch).toHaveAttribute("href", "/session/place-value?mode=review");
    await assertQuiet();

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("LV 9 forecast horizon slider projects due crossings on review", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);

    const now = Date.now();
    const day = 86_400_000;
    const mastered = (nodeId: string, stabilityDays: number, elapsedDays: number, dueAt: number) => ({
      nodeId,
      status: "mastered",
      masteryScore: 100,
      stabilityDays,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now - elapsedDays * day,
      dueAt,
      avgResponseMs: 4000,
      updatedAt: now,
      everMastered: true,
    });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/today");
    await page.evaluate((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: now,
      mastery: {
        "place-value": mastered("place-value", 12, 2, now - 60_000),
        "multi-digit-ops": mastered("multi-digit-ops", 20, 1, now + 5 * day),
        "factors-multiples": mastered("factors-multiples", 10, 1, now + 6 * day),
      },
      events: [],
      mistakeHistory: [],
      updatedAt: now,
    });
    await page.goto("/review");
    await expect(page.getByRole("heading", { name: "1 concept ready for review" })).toBeVisible();

    const summary = page.getByTestId("forecast-summary");
    await expect(summary).toHaveText("Today · 1 due");

    const slider = page.getByLabel("Forecast horizon days");
    await expect(slider).toBeVisible();
    await slider.fill("7");
    await expect(summary).toHaveText("+7d · 3 crossing 70% floor (+2 newly due)");
    await expect(page.getByLabel("Mission queue")).toContainText("AT RISK +7d");
    const readout = page.getByRole("region", { name: "Retention readout" });
    await expect(readout).toContainText(/projected at \+7d/);

    await page.getByRole("button", { name: "+14d", exact: true }).click();
    await expect(summary).toHaveText("+14d · 3 crossing 70% floor (+2 newly due)");

    await page.getByRole("button", { name: "Today", exact: true }).click();
    await expect(summary).toHaveText("Today · 1 due");
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await page.locator("body").innerText()).not.toContain("$");

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("LV 9 fresh review horizon forecast marker and Day-1 checklist hold the viewport", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);

    async function assertQuiet() {
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    const now = Date.now();
    await page.goto("/today");
    await page.evaluate((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: null,
      mastery: {},
      events: [],
      mistakeHistory: [],
      updatedAt: now,
    });

    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/review");
      await expect(page.getByRole("heading", { name: "Memory Queue Caught Up" })).toBeVisible();
      const checklist = page.getByRole("region", { name: "Day-1 flight checklist" });
      await expect(checklist.getByRole("link", { name: /Calibrate Baseline/ })).toHaveAttribute("href", "/diagnostic");
      await expect(checklist.getByRole("link", { name: /Advance Frontier/ })).toHaveAttribute("href", "/today");
      await expect(checklist.getByRole("link", { name: /Mixed Mastery Check/ })).toHaveAttribute(
        "href",
        "/session/quiz",
      );
      await expect(page.getByRole("link", { name: "Launch Flight →" })).toHaveAttribute("href", "/session/quiz");
      const readout = page.getByRole("region", { name: "Retention readout" });
      await expect(readout).toContainText("0/63 charted");
      await assertQuiet();
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/review");
    await page.getByLabel("Forecast horizon days").fill("7");
    const freshReadout = page.getByRole("region", { name: "Retention readout" });
    await expect(freshReadout).toContainText("R(+7d) 61%");
    await expect(freshReadout).toContainText("Below 70% floor");
    await expect(page.getByTestId("forecast-summary")).toHaveText("+7d · 0 crossing 70% floor (+0 newly due)");
    await assertQuiet();

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("LV 10 review horizon renders true circles, hairline scrubber, and one launch CTA", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);

    async function assertQuiet() {
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      expect(await page.locator("body").innerText()).not.toContain("$");
    }

    const now = Date.now();
    const day = 86_400_000;
    const mastered = (nodeId: string, stabilityDays: number, elapsedDays: number, dueAt: number) => ({
      nodeId,
      status: "mastered",
      masteryScore: 100,
      stabilityDays,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now - elapsedDays * day,
      dueAt,
      avgResponseMs: 4000,
      updatedAt: now,
      everMastered: true,
    });
    await page.goto("/today");
    await page.evaluate((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: now,
      mastery: {
        "place-value": mastered("place-value", 12, 2, now - 60_000),
        "multi-digit-ops": mastered("multi-digit-ops", 20, 1, now + 5 * day),
      },
      events: [],
      mistakeHistory: [
        {
          patternId: "tens-ones",
          nodeId: "place-value",
          diagnosis: "The tens digit was read as ones.",
          count: 1,
          lastSeenAt: now,
        },
      ],
      updatedAt: now,
    });

    for (const theme of ["dark", "light"] as const) {
      for (const size of [
        { width: 1280, height: 800 },
        { width: 375, height: 800 },
      ]) {
        await page.setViewportSize(size);
        await page.addInitScript((mode) => {
          localStorage.setItem("theme", mode);
        }, theme);
        await page.goto("/review");
        await expect(page.getByRole("heading", { name: "1 concept ready for review" })).toBeVisible();

        const curve = page.getByRole("img", { name: "FIRe retention and decay horizon" });
        await expect(curve).toBeVisible();
        expect(await curve.getAttribute("preserveAspectRatio")).not.toBe("none");
        const circleShape = await curve.evaluate((svg) => {
          const circles = [...svg.querySelectorAll("circle")];
          const rects = circles.map((c) => c.getBoundingClientRect());
          const maxSkew = rects.reduce((max, r) => Math.max(max, Math.abs(r.width - r.height)), 0);
          return { count: circles.length, maxSkew };
        });
        expect(circleShape.count).toBeGreaterThan(0);
        expect(circleShape.maxSkew).toBeLessThanOrEqual(1.5);

        await expect(page.getByRole("link", { name: "Start Interleaved Review" })).toHaveCount(0);
        await expect(page.getByRole("link", { name: "Review Next" })).toHaveCount(0);
        const launch = page.getByRole("link", { name: "Launch Flight →" });
        await expect(launch).toBeVisible();
        expect((await launch.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);

        const summary = page.getByTestId("forecast-summary");
        await expect(summary).toHaveText("Today · 1 due");
        const slider = page.getByLabel("Forecast horizon days");
        await expect(slider).toBeVisible();
        await slider.fill("7");
        await expect(summary).toHaveText("+7d · 2 crossing 70% floor (+1 newly due)");
        await page.getByRole("button", { name: "+14d", exact: true }).click();
        await expect(summary).toHaveText("+14d · 2 crossing 70% floor (+1 newly due)");
        await page.getByRole("button", { name: "+3d", exact: true }).click();
        await expect(summary).toContainText("+3d ·");
        await page.getByRole("button", { name: "Today", exact: true }).click();
        await expect(summary).toHaveText("Today · 1 due");
        await assertQuiet();
      }
    }

    // Fresh state: baseline readout, no duplicate CTA, still true circles.
    await page.evaluate((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: null,
      mastery: {},
      events: [],
      mistakeHistory: [],
      updatedAt: now,
    });
    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/review");
      await expect(page.getByRole("heading", { name: "Memory Queue Caught Up" })).toBeVisible();
      await expect(page.getByRole("region", { name: "Retention readout" })).toContainText("0/63 charted");
      await expect(page.getByRole("link", { name: "Start Interleaved Review" })).toHaveCount(0);
      await expect(page.getByRole("link", { name: "Launch Flight →" })).toHaveAttribute("href", "/session/quiz");
      const freshCurve = page.getByRole("img", { name: "FIRe retention and decay horizon" });
      expect(await freshCurve.getAttribute("preserveAspectRatio")).not.toBe("none");
      await assertQuiet();
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("LV 5 Codex archive filters, monograph math, and field journal preview", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackConsoleErrors(page);

    async function assertQuiet() {
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      const rawDollars = await page.evaluate(() => {
        const clone = document.body.cloneNode(true) as HTMLElement;
        clone.querySelectorAll("textarea, select, script, style, .katex, noscript").forEach((node) => node.remove());
        return (clone.textContent ?? "").split("$").length - 1;
      });
      expect(rawDollars).toBe(0);
    }

    for (const theme of ["dark", "light"] as const) {
      for (const size of [
        { width: 1280, height: 800 },
        { width: 375, height: 800 },
      ]) {
        await page.setViewportSize(size);
        await page.addInitScript((mode) => {
          localStorage.setItem("theme", mode);
        }, theme);
        await page.goto("/notebook");
        await expect(page.getByRole("heading", { name: /sitting notes/i })).toBeVisible();
        await expect(page.getByRole("tab", { name: /Discovered Theorems & Formulas/ })).toHaveAttribute(
          "aria-selected",
          "true",
        );
        await expect(page.getByRole("switch", { name: "Peek Full Syllabus" })).toHaveAttribute("aria-checked", "false");
        await expect(page.getByText(/\/ 63 Unsealed/)).toBeVisible();

        await page.getByRole("button", { name: "Power & Chain Rule Derivatives" }).click();
        const sealed = page.getByRole("region", { name: "Sealed folio plate" });
        await expect(sealed).toContainText("Master prerequisites to unseal");
        await expect(sealed.getByRole("button", { name: "Limits & Continuity" })).toBeVisible();
        await expect(sealed.getByRole("button", { name: "Polynomial Operations & Factoring" })).toBeVisible();

        await page.getByRole("button", { name: "Place Value & Expanded Form" }).click();
        const monograph = page.getByRole("region", { name: "Theorem monograph" });
        await expect(monograph).toContainText("WHY CALCULUS NEEDS THIS");
        await expect(monograph).toContainText("WORKED INTUITION");
        await expect(monograph.locator(".katex").first()).toBeVisible();
        await expect(monograph.getByRole("link", { name: "Launch Study Studio →" })).toHaveAttribute(
          "href",
          "/session/place-value",
        );
        await expect(monograph.getByRole("link", { name: "Ask AI Mentor" })).toHaveAttribute(
          "href",
          "/mentor?topic=place-value",
        );
        await assertQuiet();
      }
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole("tab", { name: /Personal Study Notes/ }).click();
    const preview = page.getByRole("region", { name: "Note preview" });
    await page.getByLabel("New note").fill("Area scales with $x^2$.");
    await expect(preview.locator(".katex")).toBeVisible();
    await expect(preview.locator(".katex-error")).toHaveCount(0);
    await page.getByLabel("Topic").selectOption("place-value");
    await page.getByRole("button", { name: "Save note" }).click();
    await expect(page.getByText("Area scales with $x^2$.")).toBeVisible();
    await expect(page.getByText("Place Value & Expanded Form").last()).toBeVisible();
    await page.getByRole("button", { name: "Pin", exact: true }).click();
    await expect(page.getByRole("button", { name: "Pinned", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Export MD" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Export JSON" })).toBeVisible();
    await page.reload();
    await page.getByRole("tab", { name: /Personal Study Notes/ }).click();
    await expect(page.getByText("Area scales with $x^2$.")).toBeVisible();
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("LV 7 codex seals a folio until peek and switches theorem and journal tabs", async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/notebook");

    const peek = page.getByRole("switch", { name: "Peek Full Syllabus" });
    await expect(peek).toHaveAttribute("aria-checked", "false");
    await expect(page.getByRole("tab", { name: "Theorem Plate" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: "Field Journal" })).toHaveAttribute("aria-selected", "false");
    await expect(page.getByText(/\/ 63 Unsealed/)).toBeVisible();

    await page.getByRole("button", { name: "Eigenvalues & Linear Transformations" }).click();
    const sealed = page.getByRole("region", { name: "Sealed folio plate" });
    await expect(sealed).toContainText(/Master prerequisites to unseal §/);
    await expect(sealed).toContainText(/to unlock/);
    await expect(page.getByRole("region", { name: "Theorem monograph" })).toHaveCount(0);

    await peek.click();
    await expect(peek).toHaveAttribute("aria-checked", "true");
    const plate = page.getByRole("region", { name: "Theorem monograph" });
    await expect(plate.getByRole("heading", { name: "Eigenvalues & Linear Transformations" })).toBeVisible();
    await expect(plate.locator(".katex").first()).toBeVisible();
    await expect(plate).toContainText("WORKED INTUITION");

    await peek.click();
    await expect(peek).toHaveAttribute("aria-checked", "false");
    await expect(sealed).toBeVisible();
    await expect(page.getByRole("region", { name: "Theorem monograph" })).toHaveCount(0);

    await page.getByRole("button", { name: "Place Value & Expanded Form" }).click();
    await expect(plate).toContainText("Place Value & Expanded Form");
    await expect(plate.locator(".katex").first()).toBeVisible();
    await expect(plate).toContainText(/Master prerequisites to unseal §/);

    await page.getByRole("tab", { name: "Field Journal" }).click();
    await expect(page.getByRole("tab", { name: "Field Journal" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("New note")).toBeVisible();
    await expect(page.getByRole("button", { name: "Export MD" })).toBeVisible();
    const journalNote = "Codex journal line";
    await page.getByLabel("New note").fill(journalNote);
    await page.getByRole("button", { name: "Save note" }).click();
    await expect(page.getByText(journalNote)).toBeVisible();

    await page.getByRole("tab", { name: "Theorem Plate" }).click();
    await expect(page.getByLabel("New note")).toHaveCount(0);
    await expect(plate).toBeVisible();

    const vertical = await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    );
    expect(vertical).toBeLessThanOrEqual(1);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("LV 7 fog of war seals future tiers until Peek Full Syllabus", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = trackConsoleErrors(page);

    async function assertMapShadows() {
      const shadowed = await page.evaluate(() => {
        return [...document.querySelectorAll("#main *")].filter((el) => {
          if (el === document.activeElement) return false;
          const shadow = getComputedStyle(el).boxShadow;
          return Boolean(shadow && shadow !== "none");
        }).length;
      });
      expect(shadowed).toBe(0);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/map?view=universe");
    const peek = page.getByRole("switch", { name: "Peek Full Syllabus" });
    await expect(peek).toHaveAttribute("aria-checked", "false");
    await expect(page.getByRole("region", { name: "Universe star atlas" })).toBeVisible();
    await expect(page.getByRole("button", { name: /theorems sealed/ }).first()).toBeVisible();
    const stars = page.getByRole("button", { name: /Atlas star / });
    const fogCount = await stars.count();
    expect(fogCount).toBeGreaterThan(0);
    expect(fogCount).toBeLessThan(63);
    await expect(page.getByRole("button", { name: "Atlas star 01", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Sector IX / })).toHaveCount(0);
    await assertMapShadows();

    await peek.click();
    await expect(peek).toHaveAttribute("aria-checked", "true");
    await expect(stars).toHaveCount(63);
    await expect(page.getByRole("button", { name: /^Sector IX / })).toBeVisible();
    await expect(page.getByRole("region", { name: "Sealed tiers" })).toHaveCount(0);
    await assertMapShadows();

    await peek.click();
    await expect(peek).toHaveAttribute("aria-checked", "false");
    await expect(stars).toHaveCount(fogCount);
    await expect(page.getByRole("button", { name: /theorems sealed/ }).first()).toBeVisible();

    await page.goto("/map?view=tree");
    await expect(page.getByRole("region", { name: "Sealed tiers" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Place Value/ })).toBeVisible();
    await expect(page.getByText("Master Place Value to unlock").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Limits\. Limits/ })).toHaveCount(0);
    await page.getByRole("switch", { name: "Peek Full Syllabus" }).click();
    await expect(page.getByRole("button", { name: /Limits\. Limits & Continuity/ })).toBeVisible();
    await expect(page.getByRole("region", { name: "Sealed tiers" })).toHaveCount(0);
    await assertMapShadows();

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("LV 7 concept labs unlock tier I and open an interactive instrument", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = trackConsoleErrors(page);

    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/labs");
      await expect(page.getByRole("heading", { name: "Concept Labs" })).toBeVisible();
      await expect(page.getByText("Interactive geometric & algebraic instruments unlocked as you advance Tiers")).toBeVisible();
      await expect(page.getByText("1 of 12 Labs Unlocked")).toBeVisible();
      const tierOne = page.getByRole("article", { name: "Negatives" });
      await expect(tierOne).toBeVisible();
      await expect(tierOne.getByText("Unlocked", { exact: true })).toBeVisible();
      await expect(tierOne.getByText(/Tier I/)).toBeVisible();
      const sealed = page.getByRole("article", { name: "Fractions Meaning" });
      await expect(sealed).toBeVisible();
      await expect(sealed.getByText("Sealed", { exact: true })).toBeVisible();
      await expect(sealed.getByText("Reach Tier II to unlock")).toBeVisible();
      await expect(sealed.getByRole("button", { name: "Open Lab →" })).toHaveCount(0);
      const preview = tierOne.locator("svg");
      const html = await preview.evaluate((node) => node.outerHTML);
      expect(html).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(html).not.toContain("currentColor");
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);

      if (size.width >= 768) {
        await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Labs" })).toBeVisible();
      } else {
        await page.getByRole("button", { name: "Open menu" }).click();
        await expect(page.getByRole("navigation", { name: "All destinations" }).getByRole("link", { name: "Labs" })).toBeVisible();
        await page.keyboard.press("Escape");
      }
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/labs");
    await page.getByRole("article", { name: "Negatives" }).getByRole("button", { name: "Open Lab →" }).click();
    const lab = page.getByRole("region", { name: "Interactive lab: Number Line" });
    await expect(lab).toBeVisible();
    await expect(lab.getByRole("slider", { name: "Start" })).toBeVisible();
    await page.getByRole("button", { name: "Back to Gallery" }).click();
    await expect(page.getByRole("heading", { name: "Concept Labs" })).toBeVisible();
    await expect(page.getByRole("switch", { name: "Peek All Labs" })).toHaveAttribute("aria-checked", "false");
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });
  test("LV9 zero-scroll universe holds the desktop viewport with zero box-shadow", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/map");
    await expect(page.getByRole("region", { name: "Universe star atlas" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Personal Math Vault" })).toHaveCount(0);
    const dims = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(dims.scrollHeight).toBeLessThanOrEqual(dims.innerHeight + 2);
    expect(dims.scrollWidth).toBeLessThanOrEqual(dims.innerWidth + 1);
    const shadowed = await page.evaluate(() =>
      [...document.querySelectorAll("#main *")].filter((el) => {
        if (el === document.activeElement) return false;
        const shadow = getComputedStyle(el).boxShadow;
        return Boolean(shadow && shadow !== "none");
      }).length,
    );
    expect(shadowed).toBe(0);
    await expect(page.getByRole("button", { name: "Show HUD" })).toContainText(/LVL \d+ · \d+\/63 · Frontier \d+ · Due \d+/);
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });

  test("LV9 universe keyboard shortcuts zoom and reset, Escape closes the inspector", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/map?view=universe");
    const frame = page.locator("svg[data-atlas-frame]");
    const homeFrame = "0.0 55.0 1280.0 748.0";
    await expect(frame).toHaveAttribute("data-atlas-frame", homeFrame);
    await page.keyboard.press("+");
    await expect(frame).not.toHaveAttribute("data-atlas-frame", homeFrame);
    await page.keyboard.press("-");
    await page.keyboard.press("0");
    await expect(frame).toHaveAttribute("data-atlas-frame", homeFrame);
    // Shortcuts must not fire while typing in search.
    await page.getByRole("searchbox", { name: "Find a topic" }).fill("+");
    await expect(frame).toHaveAttribute("data-atlas-frame", homeFrame);
    await page.getByRole("searchbox", { name: "Find a topic" }).fill("");
    await page.getByRole("button", { name: "Atlas star 01", exact: true }).click();
    const details = page.getByRole("complementary", { name: "Selected topic details" });
    await expect(details).toBeVisible();
    await expect(details).toContainText("Place Value");
    await expect(details.getByRole("link", { name: /Enter Study Studio/ })).toHaveAttribute("href", "/session/place-value");
    await expect(details.getByRole("link", { name: "Open in Codex" })).toHaveAttribute("href", "/notebook?node=place-value");
    await page.keyboard.press("Escape");
    await expect(details).toHaveCount(0);
  });

  test("LV9 Skill Tree collapsible lanes isolate dependencies with zero box-shadow", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/map?view=tree");
    await expect(page.getByRole("region", { name: "Skill tree" })).toBeVisible();
    const dims = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
    }));
    expect(dims.scrollHeight).toBeLessThanOrEqual(dims.innerHeight + 2);
    await expect(page.getByRole("button", { name: "Expand All" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Collapse All" })).toBeVisible();
    // Default edges are whisper-subtle.
    const defaultOpacity = await page.locator('path[data-corridor="none"]').first().evaluate((el) => el.getAttribute("stroke-opacity"));
    expect(defaultOpacity).toBe("0.14");
    const placeValue = page.getByRole("button", { name: /Place Value/ });
    await expect(placeValue).toBeVisible();
    await page.getByRole("button", { name: /Collapse Tier I/ }).click();
    await expect(placeValue).toHaveCount(0);
    await page.getByRole("button", { name: "Expand All" }).click();
    await expect(placeValue).toBeVisible();
    // Hover isolates the prerequisite corridor.
    await page.getByRole("button", { name: /Multi-Digit Arithmetic/ }).hover();
    await expect(page.locator('path[data-corridor="upstream"]').first()).toBeAttached();
    await expect(page.locator('path[data-corridor="upstream"]').first()).toHaveAttribute("stroke", "var(--ok)");
    await expect(page.getByText("PREREQ -1").first()).toBeVisible();
    await page.getByRole("button", { name: /Place Value/ }).hover();
    await expect(page.getByText("UNLOCKS +1").first()).toBeVisible();
    // Selection opens the slide-over inspector inside the viewport.
    await page.getByRole("button", { name: /Multi-Digit Arithmetic/ }).click();
    const details = page.getByRole("complementary", { name: "Selected topic details" });
    await expect(details).toBeVisible();
    await expect(details.getByRole("link", { name: /Enter Study Studio/ })).toHaveAttribute("href", "/session/multi-digit-ops");
    await expect(details.getByRole("link", { name: "Open in Codex" })).toHaveAttribute("href", "/notebook?node=multi-digit-ops");
    await page.keyboard.press("Escape");
    await expect(details).toHaveCount(0);
    const shadowed = await page.evaluate(() =>
      [...document.querySelectorAll("#main *")].filter((el) => {
        if (el === document.activeElement) return false;
        const shadow = getComputedStyle(el).boxShadow;
        return Boolean(shadow && shadow !== "none");
      }).length,
    );
    expect(shadowed).toBe(0);
  });

  test("character dossier: radar and attribute rows reveal training recommendation and live badge progress", async ({ page }) => {
    test.setTimeout(90_000);
    for (const size of [
      { width: 1280, height: 800 },
      { width: 375, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/character");
      await expect(page.getByRole("group", { name: "Attribute radar" })).toBeVisible();

      const badges = page.getByRole("region", { name: "Mastery badges" });
      await expect(badges).toBeVisible();
      await expect(badges).toContainText("/");
      await expect(badges).not.toContainText("Locked");
      await expect(badges.getByRole("progressbar").first()).toBeVisible();

      const strip = page.getByRole("region", { name: "Training recommendation" });
      await expect(strip).toBeVisible();
      const train = strip.getByRole("link", { name: /Train/ });
      await expect(train).toBeVisible();
      expect(await train.getAttribute("href")).toMatch(/^\/session\//);

      // Attribute row drill-down swaps the recommendation.
      await page
        .getByRole("region", { name: "Mathematical attributes" })
        .getByRole("button", { name: /Geometric & Trig Insight/ })
        .click();
      await expect(strip).toContainText("Geometric & Trig Insight");
      expect(await train.getAttribute("href")).toMatch(/^\/session\//);

      // Radar vertex drill-down swaps it back (keyboard path).
      const vertex = page.getByRole("button", { name: /Fluency — Algebraic Fluency/ });
      await vertex.focus();
      await page.keyboard.press("Enter");
      await expect(strip).toContainText("Algebraic Fluency");
      await expect(vertex).toHaveAttribute("aria-pressed", "true");

      // Clicking a vertex by pointer also selects it.
      const geoVertex = page.getByRole("button", { name: /Geometry — Geometric & Trig Insight/ });
      await geoVertex.focus();
      await page.keyboard.press("Enter");
      await expect(strip).toContainText("Geometric & Trig Insight");

      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
    }
  });

  test("global Command Palette: keyboard open, fuzzy search, jumps, and escape", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/today");
    await expect(page.getByRole("heading", { name: /today.?s feed/i })).toBeVisible();

    const dialog = page.getByRole("dialog", { name: "Command palette" });
    await expect(dialog).toHaveCount(0);

    // Nav trigger opens the palette.
    await page.getByRole("button", { name: /Search/ }).first().click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Launch Next Frontier")).toBeVisible();
    await expect(dialog.getByText("Toggle Light / Dark Theme")).toBeVisible();

    // Escape closes it.
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);

    // Control+K opens it; fuzzy search surfaces Place Value with all jumps.
    await page.keyboard.press("Control+k");
    await expect(dialog).toBeVisible();
    const input = dialog.getByRole("searchbox", { name: /Search commands and concepts/ });
    await input.fill("Place Value");
    const placeRow = dialog
      .locator("[data-palette-index]")
      .filter({ hasText: "Place Value & Expanded Form" })
      .filter({ has: page.locator('a[href="/notebook?node=place-value"]') })
      .first();
    await expect(placeRow).toBeVisible();
    await expect(placeRow.getByRole("link", { name: "Codex" })).toHaveAttribute(
      "href",
      "/notebook?node=place-value",
    );
    await expect(placeRow.getByRole("link", { name: "Mentor" })).toHaveAttribute(
      "href",
      /\/mentor\?node=place-value/,
    );
    await expect(placeRow).toContainText("Frontier");

    // ArrowDown + Enter leaves the palette for Study Studio via the top match path.
    await input.fill("Slope");
    await expect(dialog.locator("[data-palette-index]").first()).toBeVisible();
    await input.fill("Place Value");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);

    // Meta+K toggles open, ArrowDown + Enter executes the active item.
    await page.keyboard.press("Meta+k");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("searchbox", { name: /Search commands and concepts/ }).fill("Place Value");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/session\/place-value/);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
  });

  test("Command Palette respects fog of war for sealed concepts", async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/today");
    await expect(page.getByRole("heading", { name: /today.?s feed/i })).toBeVisible();
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog", { name: "Command palette" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("searchbox", { name: /Search commands and concepts/ }).fill("Eigenvalues");
    await expect(dialog.getByText("Sealed", { exact: true }).first()).toBeVisible();
    await expect(dialog.locator("[data-palette-index]").filter({ hasText: "Eigenvalues" })).toHaveCount(0);
    const shadowed = await page.evaluate(() => {
      return [...document.querySelectorAll("body *")].filter((el) => {
        if (el === document.activeElement) return false;
        const shadow = getComputedStyle(el).boxShadow;
        return Boolean(shadow && shadow !== "none");
      }).length;
    });
    expect(shadowed).toBe(0);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("LV10 PR3 Command Palette focus ring and Today factors plate with interleaved row", async ({ page }) => {
    test.setTimeout(180_000);
    const now = Date.now();
    const day = 86_400_000;
    const masteredRecord = (nodeId: string, dueAt: number) => ({
      nodeId,
      status: "mastered",
      masteryScore: 100,
      stabilityDays: 4,
      reps: 4,
      lapses: 0,
      lastReviewedAt: now - day,
      dueAt,
      avgResponseMs: 3000,
      updatedAt: now,
      everMastered: true,
    });
    const seedState = (mastery: Record<string, ReturnType<typeof masteredRecord>>) => ({
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: now,
      mastery,
      events: [],
      mistakeHistory: [],
      updatedAt: now,
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/today");
    await expect(page.getByRole("heading", { name: /today.?s feed/i })).toBeVisible();

    // Command Palette: no native blue outline; focus shows on the header hairline.
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog", { name: "Command palette" });
    await expect(dialog).toBeVisible();
    const input = dialog.getByRole("searchbox", { name: /Search commands and concepts/ });
    const focusPaint = await input.evaluate((el) => {
      const header = el.parentElement;
      return {
        inputClasses: el.className,
        headerClasses: header?.className ?? "",
        outlineStyle: getComputedStyle(el).outlineStyle,
      };
    });
    expect(focusPaint.inputClasses).toContain("focus:outline-none");
    expect(focusPaint.inputClasses).toContain("focus-visible:outline-none");
    expect(focusPaint.inputClasses).toContain("focus:ring-0");
    expect(focusPaint.headerClasses).toContain("focus-within:border-[var(--accent)]");
    expect(focusPaint.outlineStyle).toBe("none");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);

    // Today hero: factors-multiples gets its own plate, never place-value tiles.
    await page.evaluate((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, seedState({
      "place-value": masteredRecord("place-value", now + 5 * day),
      "multi-digit-ops": masteredRecord("multi-digit-ops", now + 5 * day),
      "order-of-ops": masteredRecord("order-of-ops", now + 5 * day),
    }));
    await page.reload();
    await expect(page.getByRole("heading", { name: /Factors, Multiples/ })).toBeVisible();
    await expect(page.getByRole("img", { name: /Prime factorization/ })).toBeVisible();
    await expect(page.getByRole("img", { name: "Place value columns" })).toHaveCount(0);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await page.locator("body").innerText()).not.toContain("$");

    // Today feed: interleaved row title keeps the full accessible text untruncated.
    // Seed a quiz-miss repair on order-of-ops so it becomes the featured task
    // (priority 120); the interleaved task (98) then lands in the Frontier
    // Queue instead of being consumed as the hero CTA (whose title span is
    // sr-only). The row locator is scoped to the queue section so it cannot
    // match the hero link.
    await page.evaluate((saved) => {
      localStorage.setItem("deltamu_state_v1", JSON.stringify(saved));
    }, {
      ...seedState({
        "place-value": masteredRecord("place-value", now - 60_000),
        "multi-digit-ops": masteredRecord("multi-digit-ops", now - 60_000),
        "order-of-ops": masteredRecord("order-of-ops", now - 60_000),
      }),
      events: [{
        id: `quiz-order-of-ops-${now - 1_000}`,
        nodeId: "order-of-ops",
        kind: "quiz",
        correct: false,
        responseMs: 9000,
        fluency: "slow",
        xpEarned: 0,
        createdAt: now - 1_000,
      }],
    });
    await page.reload();
    const queue = page.locator('section[aria-label="Frontier queue"]');
    const task = queue.getByRole("link", { name: /Start Interleaved Review/ });
    await expect(task).toBeVisible();
    await expect(task).toHaveAttribute("href", "/session/review");
    // Visible title span: the block truncate line ("Due Review · Start
    // Interleaved Review"), not the hero CTA's sr-only title span.
    const titleSpan = task.locator("span.truncate", { hasText: "Start Interleaved Review" });
    await expect(titleSpan).toBeVisible();
    const rowFit = await titleSpan.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      text: (el.textContent ?? "").replace(/\s+/g, " ").trim(),
    }));
    expect(rowFit.text).toContain("Start Interleaved Review");
    expect(rowFit.clientWidth).toBeGreaterThan(0);
    expect(rowFit.scrollWidth).toBeLessThanOrEqual(rowFit.clientWidth + 1);
    await expect(page.getByText("Interleaved", { exact: true })).toBeVisible();
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await page.locator("body").innerText()).not.toContain("$");
  });

  test("LV10 PR3 Codex mobile visibility, Universe clearance, and Character badges", async ({ page }) => {
    test.setTimeout(180_000);

    // Universe: I · FOUNDATIONS sits above the floating filter bar, zero shadow.
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/map?view=universe");
    await expect(page.getByRole("region", { name: "Universe star atlas" })).toBeVisible();
    const sectorBox = await page.getByRole("button", { name: /^Sector I / }).boundingBox();
    const filterBox = await page.getByRole("button", { name: "All constellations" }).boundingBox();
    expect(sectorBox).not.toBeNull();
    expect(filterBox).not.toBeNull();
    expect(sectorBox!.y + sectorBox!.height).toBeLessThanOrEqual(filterBox!.y + 1);
    const shadowed = await page.evaluate(() =>
      [...document.querySelectorAll("#main *")].filter((el) => {
        if (el === document.activeElement) return false;
        const shadow = getComputedStyle(el).boxShadow;
        return Boolean(shadow && shadow !== "none");
      }).length,
    );
    expect(shadowed).toBe(0);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await page.locator("#main").innerText()).not.toContain("$");

    // Character: every mastery badge clears the 800px fold on desktop.
    await page.goto("/character");
    await expect(page.getByText("FIRe Steward")).toBeVisible();
    const badgeBottoms = await page
      .locator('section[aria-label="Mastery badges"]')
      .evaluate((el) =>
        [...el.querySelectorAll("ul li")].map((item) => item.getBoundingClientRect().bottom),
      );
    expect(badgeBottoms.length).toBeGreaterThanOrEqual(4);
    for (const bottom of badgeBottoms) {
      expect(bottom).toBeLessThanOrEqual(801);
    }
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await page.locator("body").innerText()).not.toContain("$");

    // Codex on mobile: capped topic index, Theorem Plate above the fold.
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/notebook");
    await expect(page.getByRole("tab", { name: /Theorem Plate/ })).toBeVisible();
    const codexLayout = await page.evaluate(() => {
      const list = [...document.querySelectorAll("div")].find((el) =>
        el.className.includes("max-h-[210px]"),
      );
      const plate = [...document.querySelectorAll('[role="tab"]')].find((el) =>
        (el.textContent ?? "").includes("Theorem Plate"),
      );
      return {
        listClientHeight: list?.clientHeight ?? 0,
        listScrollHeight: list?.scrollHeight ?? 0,
        plateTop: plate?.getBoundingClientRect().top ?? -1,
      };
    });
    expect(codexLayout.listClientHeight).toBeGreaterThan(0);
    expect(codexLayout.listClientHeight).toBeLessThanOrEqual(210);
    expect(codexLayout.listScrollHeight).toBeGreaterThan(codexLayout.listClientHeight + 50);
    expect(codexLayout.plateTop).toBeGreaterThanOrEqual(0);
    expect(codexLayout.plateTop).toBeLessThan(800);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
  });

  test("LV 11 Skill Tree mobile height, Universe sealed badges, and zero box-shadow", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackConsoleErrors(page);
    const overlaps = (
      a: { x: number; y: number; width: number; height: number },
      b: { x: number; y: number; width: number; height: number },
    ) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

    // Mobile Skill Tree: the canvas keeps a usable height instead of collapsing.
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/map?view=tree");
    await expect(page.getByRole("region", { name: "Skill tree" })).toBeVisible();
    const scrollBox = await page.getByTestId("skill-tree-scroll").boundingBox();
    expect(scrollBox).not.toBeNull();
    expect(scrollBox!.height).toBeGreaterThanOrEqual(300);
    const tierOne = page.getByRole("button", { name: "Tier 1", exact: true });
    await expect(tierOne).toBeVisible();
    const tierOneBox = await tierOne.boundingBox();
    expect(tierOneBox).not.toBeNull();
    expect(tierOneBox!.height).toBeGreaterThanOrEqual(40);
    const placeValue = page.getByRole("button", { name: /Place Value/ });
    await expect(placeValue).toBeVisible();
    const placeBox = await placeValue.boundingBox();
    expect(placeBox).not.toBeNull();
    expect(placeBox!.y).toBeGreaterThanOrEqual(0);
    expect(placeBox!.y).toBeLessThan(800);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await page.locator("#main").innerText()).not.toContain("$");

    // Desktop Universe: sealed Tier VIII and Tier IX badges never overlap,
    // and the active-node pill clears the Fractions cluster title.
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/map?view=universe");
    await expect(page.getByRole("region", { name: "Universe star atlas" })).toBeVisible();
    const tierEight = page.locator('[data-sealed-tier="8"]');
    const tierNine = page.locator('[data-sealed-tier="9"]');
    await expect(tierEight).toBeVisible();
    await expect(tierNine).toBeVisible();
    const eightBox = await tierEight.boundingBox();
    const nineBox = await tierNine.boundingBox();
    expect(eightBox).not.toBeNull();
    expect(nineBox).not.toBeNull();
    expect(overlaps(nineBox!, eightBox!)).toBe(false);
    // Factors & GCF/LCM is fog-sealed on a fresh vault; peek to reveal its star.
    await page.getByRole("switch", { name: "Peek Full Syllabus" }).click();
    await expect(page.locator('button[data-node-id="factors-multiples"]')).toBeVisible();
    await page.locator('button[data-node-id="factors-multiples"]').click();
    const badge = page.locator('[data-active-node-badge="factors-multiples"]');
    await expect(badge).toBeVisible();
    const badgeBox = await badge.boundingBox();
    const sectorTwoBox = await page.getByRole("button", { name: /^Sector II / }).boundingBox();
    expect(badgeBox).not.toBeNull();
    expect(sectorTwoBox).not.toBeNull();
    expect(overlaps(badgeBox!, sectorTwoBox!)).toBe(false);
    await page.keyboard.press("Escape");
    const shadowed = await page.evaluate(() =>
      [...document.querySelectorAll("#main *")].filter((el) => {
        if (el === document.activeElement) return false;
        const shadow = getComputedStyle(el).boxShadow;
        return Boolean(shadow && shadow !== "none");
      }).length,
    );
    expect(shadowed).toBe(0);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    expect(await page.locator("#main").innerText()).not.toContain("$");
    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("LV 11 PR2 labs diagnostic settings codex Atelier surfaces light and dark", async ({ page }) => {
    test.setTimeout(240_000);
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    for (const theme of ["light", "dark"] as const) {
      await page.addInitScript((mode) => {
        localStorage.setItem("theme", mode);
        localStorage.removeItem("deltamu_state_v1");
      }, theme);

      // Concept Labs: sealed cards carry a surface plate over the softened diagram.
      await page.goto("/labs");
      await expect(page.getByRole("heading", { name: "Concept Labs" })).toBeVisible();
      await page.getByRole("button", { name: "Sealed", exact: true }).click();
      const plates = page.locator('[data-testid="labs-sealed-plate"]');
      await expect(plates.first()).toBeVisible();
      expect(await plates.count()).toBeGreaterThan(0);
      await expect(plates.first()).toContainText(/Reach Tier .* to unlock/);
      const plateBg = await plates.first().evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(plateBg).not.toBe("rgba(0, 0, 0, 0)");
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      expect(await page.locator("#main").innerText()).not.toContain("$");

      // Diagnostic: serif heading, right-aligned header group, hairline field.
      await page.goto("/diagnostic");
      const diagHeading = page.getByRole("heading", { name: "Find your starting level" });
      await expect(diagHeading).toBeVisible();
      const diagFont = await diagHeading.evaluate((el) => getComputedStyle(el).fontFamily);
      expect(diagFont).toContain("Newsreader");
      const pillBox = await page.getByText(/Question 1 of 10/).boundingBox();
      const headingBox = await diagHeading.boundingBox();
      expect(pillBox).not.toBeNull();
      expect(headingBox).not.toBeNull();
      // Pill sits on the right side of the header row, beside the heading.
      expect(pillBox!.x).toBeGreaterThan(headingBox!.x + headingBox!.width);
      const answer = page.getByRole("textbox", { name: "Your answer" });
      await expect(answer).toBeVisible();
      await expect(page.getByTestId("answer-preview")).toBeVisible();
      const submit = page.getByRole("button", { name: "Submit", exact: true });
      await expect(submit).toBeDisabled();
      await expect(submit).toHaveAttribute("data-can-submit", "false");
      const emptyBg = await submit.evaluate((el) => getComputedStyle(el).backgroundColor);
      await answer.fill("2");
      await expect(submit).toBeEnabled();
      await expect(submit).toHaveAttribute("data-can-submit", "true");
      const accentBg = theme === "light" ? "rgb(29, 78, 216)" : "rgb(37, 99, 235)";
      let filledBg = emptyBg;
      await expect
        .poll(async () => {
          filledBg = await submit.evaluate((el) => getComputedStyle(el).backgroundColor);
          return filledBg;
        })
        .toBe(accentBg);
      expect(filledBg).not.toBe(emptyBg);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      expect(await page.locator("#main").innerText()).not.toContain("$");

      // Settings: centered max-w-4xl column, serif heading, sharp segmented theme.
      await page.goto("/settings");
      const settingsHeading = page.getByRole("heading", { name: /Preferences & account/ });
      await expect(settingsHeading).toBeVisible();
      const settingsFont = await settingsHeading.evaluate((el) => getComputedStyle(el).fontFamily);
      expect(settingsFont).toContain("Newsreader");
      for (const name of ["Appearance", "Account", "Data", "Flagged", "Archive", "About"] as const) {
        await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
      }
      for (const name of ["Light", "System", "Dark"] as const) {
        await expect(page.getByRole("radio", { name })).toBeVisible();
      }
      const centered = await page.evaluate(() => {
        const main = document.querySelector("#main")?.getBoundingClientRect();
        const column = [...document.querySelectorAll("#main div")].find((el) =>
          (el as HTMLElement).className?.toString?.().includes("max-w-4xl"),
        );
        if (!main || !column) return null;
        const box = column.getBoundingClientRect();
        return {
          leftGap: box.left - main.left,
          rightGap: main.right - box.right,
          width: box.width,
        };
      });
      expect(centered).not.toBeNull();
      expect(centered!.width).toBeLessThanOrEqual(897);
      expect(Math.abs(centered!.leftGap - centered!.rightGap)).toBeLessThanOrEqual(2);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      expect(await page.locator("#main").innerText()).not.toContain("$");

      // Codex Field Journal: hairline textarea/select, cobalt save when text present.
      await page.goto("/notebook?tab=journal");
      const draft = page.locator("#notebook-draft");
      await expect(draft).toBeVisible();
      await expect(page.locator("#note-topic")).toBeVisible();
      const saveNote = page.getByRole("button", { name: "Save note", exact: true });
      await expect(saveNote).toBeDisabled();
      const saveEmptyBg = await saveNote.evaluate((el) => getComputedStyle(el).backgroundColor);
      await draft.fill("LV11 PR2 journal line");
      await expect(saveNote).toBeEnabled();
      const saveAccentBg = theme === "light" ? "rgb(29, 78, 216)" : "rgb(37, 99, 235)";
      let saveFilledBg = saveEmptyBg;
      await expect
        .poll(async () => {
          saveFilledBg = await saveNote.evaluate((el) => getComputedStyle(el).backgroundColor);
          return saveFilledBg;
        })
        .toBe(saveAccentBg);
      expect(saveFilledBg).not.toBe(saveEmptyBg);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
      await expect(page.locator(".katex-error")).toHaveCount(0);
      expect(await page.locator("#main").innerText()).not.toContain("$");
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

  test("LV 12 auth landing theme switcher and labs deep link light and dark", async ({ page }) => {
    test.setTimeout(300_000);
    const errors = trackConsoleErrors(page);

    for (const theme of ["light", "dark"] as const) {
      await page.addInitScript((mode) => {
        localStorage.setItem("theme", mode);
        localStorage.removeItem("deltamu_state_v1");
      }, theme);

      for (const size of [
        { width: 1280, height: 800 },
        { width: 375, height: 800 },
      ]) {
        await page.setViewportSize(size);

        // Auth: serif headings inside one sharp hairline frame, no nested card.
        for (const [path, headingName, submitName] of [
          ["/login", "Sign in", "Sign in"],
          ["/signup", "Create your account", "Create account"],
        ] as const) {
          await page.goto(path);
          const heading = page.getByRole("heading", { name: headingName });
          await expect(heading).toBeVisible();
          const headingFont = await heading.evaluate((el) => getComputedStyle(el).fontFamily);
          expect(headingFont).toContain("Newsreader");
          const frame = await heading.evaluate((el) => {
            const frameEl = el.parentElement;
            if (!frameEl) return null;
            const style = getComputedStyle(frameEl);
            return { radius: style.borderTopLeftRadius, borderWidth: style.borderTopWidth };
          });
          expect(frame?.radius).toBe("0px");
          expect(frame?.borderWidth).toBe("1px");
          await expect(page.getByRole("link", { name: /continue as a guest/i })).toBeVisible();
          const identifier = page.getByLabel(/username or email/i);
          if ((await identifier.count()) > 0) {
            await expect(identifier).toBeVisible();
            const inputBox = await identifier.evaluate((el) => {
              const style = getComputedStyle(el);
              return { radius: style.borderTopLeftRadius, height: el.getBoundingClientRect().height };
            });
            expect(inputBox.radius).toBe("0px");
            expect(inputBox.height).toBeGreaterThanOrEqual(43);
            const submit = page.getByRole("button", { name: submitName, exact: true });
            await expect(submit).toBeVisible();
            const submitRadius = await submit.evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
            expect(submitRadius).toBe("0px");
          }
          expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
          await expect(page.locator(".katex-error")).toHaveCount(0);
        }

        // Landing: intact copy, working compact theme toggle, clean header rows.
        await page.goto("/");
        await expect(
          page.getByRole("heading", { name: /chart mathematics from foundations to calculus i/i }),
        ).toBeVisible();
        await expect(page.getByText(/obsidian mathematical operating system/i)).toBeVisible();
        await expect(page.getByRole("link", { name: /start free diagnostic/i })).toBeVisible();
        await expect(page.getByRole("link", { name: /enter command center/i })).toBeVisible();
        await expect(page.getByRole("link", { name: /explore universe/i })).toBeVisible();
        const diagnosticCta = page.getByRole("link", { name: "Start Diagnostic", exact: true });
        await expect(diagnosticCta).toBeVisible();
        const themeToggle = page.getByRole("button", { name: /switch to .* theme/i });
        await expect(themeToggle).toBeVisible();
        if (size.width < 600) {
          const brand = page.getByRole("link", { name: /deltamu os/i });
          const brandBox = await brand.boundingBox();
          const ctaBox = await diagnosticCta.boundingBox();
          const toggleBox = await themeToggle.boundingBox();
          const atlasBox = await page.getByRole("link", { name: "Atlas", exact: true }).boundingBox();
          expect(brandBox).not.toBeNull();
          expect(ctaBox).not.toBeNull();
          expect(toggleBox).not.toBeNull();
          expect(atlasBox).not.toBeNull();
          // Row 1: brand left, toggle + CTA right on the same baseline.
          expect(Math.abs(ctaBox!.y - brandBox!.y)).toBeLessThanOrEqual(44);
          expect(ctaBox!.x).toBeGreaterThan(brandBox!.x + brandBox!.width);
          expect(toggleBox!.x).toBeLessThan(ctaBox!.x);
          // Row 2: nav links sit below the brand row.
          expect(atlasBox!.y).toBeGreaterThan(brandBox!.y + brandBox!.height - 1);
        }
        const themeBefore = await page.evaluate(() => document.documentElement.className);
        await themeToggle.click();
        await expect
          .poll(async () =>
            page.evaluate(() => document.documentElement.className),
          )
          .not.toBe(themeBefore);
        await page.getByRole("button", { name: /switch to .* theme/i }).click();
        await expect
          .poll(async () =>
            page.evaluate(() => document.documentElement.className),
          )
          .toBe(themeBefore);
        expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
        await expect(page.locator(".katex-error")).toHaveCount(0);

        // Labs deep link: ?lab= opens the unlocked Negatives lab directly.
        await page.goto("/labs?lab=integers-negatives");
        const lab = page.getByRole("region", { name: "Interactive lab: Number Line" });
        await expect(lab).toBeVisible();
        await expect(lab.getByRole("slider", { name: "Start" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Concept Labs" })).toHaveCount(0);
        expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
        await expect(page.locator(".katex-error")).toHaveCount(0);
        expect(await page.locator("#main").innerText()).not.toContain("$");
        await page.getByRole("button", { name: "Back to Gallery" }).click();
        await expect(page.getByRole("heading", { name: "Concept Labs" })).toBeVisible();
        await expect
          .poll(() => new URL(page.url()).searchParams.get("lab"))
          .toBeNull();
        expect(await pageOverflow(page)).toBeLessThanOrEqual(1);
        await expect(page.locator(".katex-error")).toHaveCount(0);
      }
    }

    expect(unexpectedConsoleErrors(errors)).toEqual([]);
  });

});
