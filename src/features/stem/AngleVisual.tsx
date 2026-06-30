import type { AngleSpec } from "@/features/stem/sampleLessons";

/**
 * AngleVisual — a calm angle diagram: two rays from a vertex, an arc sampled as
 * a polyline (no SVG arc-flag ambiguity), and a degree label in the wedge. The
 * picture for "angles are measured in degrees". Themed via Ink & Paper tokens.
 */
export function AngleVisual({ spec }: { spec: AngleSpec }) {
  const deg = Math.max(1, Math.min(359, spec.degrees));
  const rad = (d: number) => (d * Math.PI) / 180;
  const cx = 26;
  const cy = 96;
  const r = 78;
  const ar = 26;
  const lr = 44;
  const ux = cx + r * Math.cos(rad(deg));
  const uy = cy - r * Math.sin(rad(deg));
  const steps = 24;
  const arc = Array.from({ length: steps + 1 }, (_, i) => {
    const t = (deg * i) / steps;
    return `${(cx + ar * Math.cos(rad(t))).toFixed(1)},${(cy - ar * Math.sin(rad(t))).toFixed(1)}`;
  }).join(" ");
  const lx = cx + lr * Math.cos(rad(deg / 2));
  const ly = cy - lr * Math.sin(rad(deg / 2));
  const W = Math.ceil(cx + r + 14);
  const H = Math.ceil(cy + 16);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full"
      style={{ maxWidth: `${W}px` }}
      role="img"
      aria-label={`${deg} degree angle`}
      fill="none"
    >
      <line x1={cx} y1={cy} x2={cx + r} y2={cy} stroke="var(--rule-strong)" strokeWidth={1.5} />
      <line x1={cx} y1={cy} x2={ux.toFixed(1)} y2={uy.toFixed(1)} stroke="var(--rule-strong)" strokeWidth={1.5} />
      <polyline points={arc} stroke="var(--accent)" strokeWidth={1.5} />
      <text
        x={lx.toFixed(1)}
        y={ly.toFixed(1)}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-[var(--text-heading)] font-mono text-[10px]"
      >
        {spec.label ?? `${deg}°`}
      </text>
    </svg>
  );
}
