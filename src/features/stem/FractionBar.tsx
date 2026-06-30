import type { FractionBarSpec } from "@/features/stem/sampleLessons";

/**
 * FractionBar — a calm inline SVG bar split into equal parts, with `filled`
 * shaded in the accent. The picture for "a/b means a of b equal pieces".
 * Themed via the Ink & Paper tokens; no client JS.
 */
export function FractionBar({ spec }: { spec: FractionBarSpec }) {
  const parts = Math.max(1, spec.parts);
  const filled = Math.max(0, Math.min(spec.filled, parts));
  const W = 280;
  const H = 36;
  const cellW = W / parts;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full max-w-[280px]"
      role="img"
      aria-label={`${filled} of ${parts} parts shaded`}
      fill="none"
    >
      {Array.from({ length: parts }).map((_, i) => (
        <rect
          key={i}
          x={i * cellW + 0.75}
          y={6}
          width={cellW - 1.5}
          height={24}
          rx={2}
          fill={i < filled ? "var(--accent-bg-strong)" : "var(--bg-sunken)"}
          stroke={i < filled ? "var(--accent-border)" : "var(--rule)"}
          strokeWidth={1}
        />
      ))}
    </svg>
  );
}
