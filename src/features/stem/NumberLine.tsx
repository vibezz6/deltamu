import type { NumberLineSpec } from "@/features/stem/sampleLessons";

/**
 * NumberLine — a calm inline SVG number line for the teach beats.
 *
 * Renders an axis with integer ticks, an optional highlighted span (e.g. a
 * distance), and marked points with labels. Purely presentational and styled
 * with the player's Ink & Paper tokens, so it themes (light/dark) for free and
 * needs no client JS. Math teaches far better with one picture; this is that
 * picture for integers, negatives, and absolute value.
 */
export function NumberLine({ spec }: { spec: NumberLineSpec }) {
  const { min, max } = spec;
  const marks = spec.marks ?? [];
  const W = 360;
  const H = 60;
  const pad = 20;
  const span = max - min || 1;
  const x = (v: number) => pad + ((v - min) / span) * (W - 2 * pad);
  const axisY = 32;

  const ticks: number[] = [];
  const dense = span <= 20;
  if (dense) {
    for (let v = Math.ceil(min); v <= Math.floor(max); v++) ticks.push(v);
  } else {
    ticks.push(min, max);
  }
  const labelTick = (v: number) => v === 0 || v === min || v === max;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full max-w-[360px]"
      role="img"
      aria-label={`Number line from ${min} to ${max}`}
      fill="none"
    >
      <line x1={pad} y1={axisY} x2={W - pad} y2={axisY} stroke="var(--rule-strong)" strokeWidth={1.5} />

      {spec.segment ? (
        <line
          x1={x(spec.segment.from)}
          y1={axisY}
          x2={x(spec.segment.to)}
          y2={axisY}
          stroke="var(--accent)"
          strokeWidth={3}
          strokeLinecap="round"
        />
      ) : null}

      {ticks.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={axisY - 4} x2={x(v)} y2={axisY + 4} stroke="var(--text-subtle)" strokeWidth={1} />
          {labelTick(v) ? (
            <text x={x(v)} y={axisY + 18} textAnchor="middle" className="fill-[var(--text-subtle)] font-mono text-[9px]">
              {v}
            </text>
          ) : null}
        </g>
      ))}

      {marks.map((m, i) => (
        <g key={i}>
          <circle
            cx={x(m.at)}
            cy={axisY}
            r={4.5}
            fill={m.tone === "accent" ? "var(--accent)" : "var(--text-muted)"}
            stroke="var(--bg-panel)"
            strokeWidth={1.5}
          />
          {m.label ? (
            <text x={x(m.at)} y={axisY - 12} textAnchor="middle" className="fill-[var(--text-heading)] font-mono text-[10px]">
              {m.label}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}
