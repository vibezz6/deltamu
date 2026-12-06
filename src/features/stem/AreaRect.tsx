import type { RectangleSpec } from "@/features/stem/sampleLessons";

/**
 * AreaRect — a calm labeled rectangle for geometry beats: the shaded interior
 * is the area, the labeled sides are the dimensions (and the border the
 * perimeter). Scaled to fit; themed via the Ink & Paper tokens; no client JS.
 */
export function AreaRect({ spec }: { spec: RectangleSpec }) {
  const maxPx = 130;
  const scale = maxPx / Math.max(spec.w, spec.h, 1);
  const rw = Math.round(spec.w * scale);
  const rh = Math.round(spec.h * scale);
  const pad = 24;
  const W = rw + pad * 2;
  const H = rh + pad * 2;
  const wLabel = spec.wLabel ?? String(spec.w);
  const hLabel = spec.hLabel ?? String(spec.h);
  const ariaLabel = spec.areaLabel
    ? `Rectangle ${wLabel} by ${hLabel}, area ${spec.areaLabel}`
    : `Rectangle ${wLabel} by ${hLabel}`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full"
      style={{ maxWidth: `${W}px` }}
      role="img"
      aria-label={ariaLabel}
      fill="none"
    >
      <rect x={pad} y={pad} width={rw} height={rh} rx={2} fill="var(--accent-bg)" stroke="var(--accent-border)" strokeWidth={1.5} />
      {spec.areaLabel ? (
        <text
          x={pad + rw / 2}
          y={pad + rh / 2}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-[var(--text-heading)] font-mono text-[10px]"
        >
          {spec.areaLabel}
        </text>
      ) : null}
      <text x={pad + rw / 2} y={pad - 8} textAnchor="middle" className="fill-[var(--text-heading)] font-mono text-[10px]">
        {wLabel}
      </text>
      <text
        x={pad - 9}
        y={pad + rh / 2}
        textAnchor="middle"
        dominantBaseline="central"
        transform={`rotate(-90 ${pad - 9} ${pad + rh / 2})`}
        className="fill-[var(--text-heading)] font-mono text-[10px]"
      >
        {hLabel}
      </text>
    </svg>
  );
}
