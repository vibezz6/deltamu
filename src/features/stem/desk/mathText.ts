export type MathSegment =
  | { kind: "text"; value: string }
  | { kind: "math"; latex: string; display: boolean };

const MATH_RE = /\$\$([\s\S]+?)\$\$|\$([^$]+)\$/g;
/** $30, $/pt, and a lone "$" after a space — not TeX delimiters. */
const MONEY_GLOBAL = /\$\d[\d,]*(?:\.\d+)?[kK]?|\$\/|(?<=^|\s)\$(?=\s|$|[.,;:)%])/g;
const TOKEN = (i: number) => `\uE000${i}\uE001`;
const TOKEN_RE = /\uE000(\d+)\uE001/g;

function restoreMoney(value: string, stash: string[]): string {
  return value.replace(TOKEN_RE, (_, n) => stash[Number(n)] ?? "");
}

/**
 * Split plain text from $-delimited TeX.
 * Money (`$30`, `$/pt`, `risk $`) is not math. Unmatched `$` stays text.
 */
export function splitMath(text: string): MathSegment[] {
  if (!text.includes("$")) return [{ kind: "text", value: text }];

  const stash: string[] = [];
  const protectedText = text.replace(MONEY_GLOBAL, (m) => {
    const i = stash.length;
    stash.push(m);
    return TOKEN(i);
  });

  const parts: MathSegment[] = [];
  let last = 0;
  MATH_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = MATH_RE.exec(protectedText)) !== null) {
    if (match.index > last) {
      parts.push({ kind: "text", value: restoreMoney(protectedText.slice(last, match.index), stash) });
    }
    const display = match[1] !== undefined;
    const latex = restoreMoney((display ? match[1] : match[2]).trim(), stash);
    parts.push({ kind: "math", latex, display });
    last = MATH_RE.lastIndex;
  }
  if (last < protectedText.length) {
    parts.push({ kind: "text", value: restoreMoney(protectedText.slice(last), stash) });
  }
  return parts.length > 0 ? parts : [{ kind: "text", value: text }];
}
