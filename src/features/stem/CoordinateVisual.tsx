import type { CoordinateSpec } from "@/features/stem/sampleLessons";

/**
 * CoordinateVisual — simple grid for coordinate plane lessons.
 * Plots points with labels. Calm SVG matching other visuals.
 */
export function CoordinateVisual({ spec }: { spec: CoordinateSpec }) {
  const size = 180;
  const padding = 20;
  const grid = 5;
  const step = (size - 2 * padding) / (grid - 1);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="mt-3 w-full max-w-[180px]"
      role="img"
      aria-label="Coordinate plane"
      fill="none"
    >
      {/* Grid lines */}
      {Array.from({ length: grid }).map((_, i) => {
        const pos = padding + i * step;
        return (
          <g key={i}>
            <line x1={pos} y1={padding} x2={pos} y2={size - padding} stroke="var(--rule)" strokeWidth="0.5" />
            <line x1={padding} y1={pos} x2={size - padding} y2={pos} stroke="var(--rule)" strokeWidth="0.5" />
          </g>
        );
      })}

      {/* Axes */}
      <line x1={padding} y1={size/2} x2={size-padding} y2={size/2} stroke="var(--muted)" strokeWidth="1" />
      <line x1={size/2} y1={padding} x2={size/2} y2={size-padding} stroke="var(--muted)" strokeWidth="1" />

      {/* Points */}
      {(spec.points || [{x:1, y:2, label:"(1,2)"}]).map((p, i) => {
        const px = size/2 + (p.x * step / 2);
        const py = size/2 - (p.y * step / 2);
        return (
          <g key={i}>
            <circle cx={px} cy={py} r="3" fill="var(--accent)" />
            {p.label && (
              <text x={px + 6} y={py - 4} fontSize="9" fill="var(--text-heading)" fontFamily="monospace">
                {p.label}
              </text>
            )}
          </g>
        );
      })}

      {spec.label && (
        <text x={size/2} y={size - 4} fontSize="10" fill="var(--muted)" textAnchor="middle">
          {spec.label}
        </text>
      )}
    </svg>
  );
}
