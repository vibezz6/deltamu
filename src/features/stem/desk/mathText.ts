export type MathSegment =
  | { kind: "text"; value: string }
  | { kind: "math"; latex: string; display: boolean };

const MATH_RE = /\$\$([\s\S]+?)\$\$|\$([^$]+)\$/g;

/** Split a string into plain text and $-delimited TeX. Unmatched $ stays text. */
export function splitMath(text: string): MathSegment[] {
  if (!text.includes("$")) return [{ kind: "text", value: text }];

  const parts: MathSegment[] = [];
  let last = 0;
  MATH_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = MATH_RE.exec(text)) !== null) {
    if (match.index > last) {
      parts.push({ kind: "text", value: text.slice(last, match.index) });
    }
    const display = match[1] !== undefined;
    const latex = (display ? match[1] : match[2]).trim();
    parts.push({ kind: "math", latex, display });
    last = MATH_RE.lastIndex;
  }
  if (last < text.length) {
    parts.push({ kind: "text", value: text.slice(last) });
  }
  return parts.length > 0 ? parts : [{ kind: "text", value: text }];
}
