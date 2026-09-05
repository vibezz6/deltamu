import type { RBarSpec } from "@/features/stem/sampleLessons";

export function RBar({ spec }: { spec: RBarSpec }) {
  const loss = Math.abs(spec.lossR) || 1;
  const win = Math.abs(spec.winR) || 2;
  const min = -loss;
  const max = win;
  const span = max - min || 1;
  const W = 360;
  const H = 64;
  const pad = 20;
  const axisY = 34;
  const x = (v: number) => pad + ((v - min) / span) * (W - 2 * pad);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full max-w-[360px]"
      role="img"
      aria-label={`Risk ${loss}R to the left, ${win}R to the right`}
      fill="none"
    >
      <line
        x1={x(min)}
        y1={axisY}
        x2={x(0)}
        y2={axisY}
        stroke="var(--ink)"
        strokeWidth={8}
        strokeLinecap="round"
      />
      <line
        x1={x(0)}
        y1={axisY}
        x2={x(max)}
        y2={axisY}
        stroke="var(--pos, var(--accent))"
        strokeWidth={8}
        strokeLinecap="round"
      />
      <circle cx={x(0)} cy={axisY} r={4} fill="var(--ink)" />
      <text x={x(min)} y={16} textAnchor="middle" className="fill-[var(--ink)] font-mono text-[10px]">
        −{loss}R
      </text>
      <text x={x(0)} y={16} textAnchor="middle" className="fill-[var(--text-heading)] font-mono text-[10px]">
        0
      </text>
      <text x={x(max)} y={16} textAnchor="middle" className="fill-[var(--accent)] font-mono text-[10px]">
        +{win}R
      </text>
    </svg>
  );
}
