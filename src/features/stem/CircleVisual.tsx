import type { CircleSpec } from "@/features/stem/sampleLessons";

/**
 * CircleVisual — calm inline SVG for circle lessons (circumference = 2πr, area = πr²).
 * Shows a circle with optional radius line, arc highlight, or diameter.
 * Themed via Ink & Paper tokens. Matches style of NumberLine/FractionBar etc.
 */
export function CircleVisual({ spec }: { spec: CircleSpec }) {
  const r = Math.max(10, Math.min(spec.radius, 80));
  const size = r * 2 + 40;
  const cx = size / 2;
  const cy = size / 2;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="mt-3 w-full max-w-[220px]"
      role="img"
      aria-label={`Circle with radius ${r}`}
      fill="none"
    >
      {/* Circle */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="var(--bg-sunken)"
        stroke="var(--rule)"
        strokeWidth="1.5"
      />

      {/* Radius line */}
      <line
        x1={cx}
        y1={cy}
        x2={cx + r}
        y2={cy}
        stroke="var(--accent)"
        strokeWidth="1.5"
        strokeDasharray="3 2"
      />

      {/* Label for radius */}
      <text
        x={cx + r / 2}
        y={cy - 6}
        fontSize="10"
        fill="var(--accent)"
        fontFamily="monospace"
      >
        r={r}
      </text>

      {/* Optional arc highlight */}
      {spec.highlight === "arc" && (
        <path
          d={`M ${cx + r} ${cy} A ${r} ${r} 0 0 1 ${cx} ${cy - r}`}
          stroke="var(--accent-border)"
          strokeWidth="2"
          fill="none"
        />
      )}

      {/* Optional diameter */}
      {spec.highlight === "diameter" && (
        <line
          x1={cx - r}
          y1={cy}
          x2={cx + r}
          y2={cy}
          stroke="var(--accent)"
          strokeWidth="1"
          strokeDasharray="2 2"
        />
      )}

      {spec.label && (
        <text
          x={cx}
          y={cy + r + 14}
          fontSize="11"
          fill="var(--muted)"
          textAnchor="middle"
          fontFamily="system-ui"
        >
          {spec.label}
        </text>
      )}
    </svg>
  );
}
