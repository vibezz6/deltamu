import type { CoordinateSpec } from "@/features/stem/sampleLessons";

/**
 * CoordinateVisual — simple grid for coordinate plane lessons.
 * Plots points, and optionally line segments on an equal-scale window.
 * The no-window form keeps the original centered grid.
 */
export function CoordinateVisual({ spec }: { spec: CoordinateSpec }) {
  if (!spec.window) return <LegacyCoordinate spec={spec} />;
  return <WindowCoordinate spec={spec} />;
}

function LegacyCoordinate({ spec }: { spec: CoordinateSpec }) {
  const size = 180;
  const padding = 20;
  const grid = 5;
  const step = (size - 2 * padding) / (grid - 1);
  const toX = (x: number) => size / 2 + (x * step) / 2;
  const toY = (y: number) => size / 2 - (y * step) / 2;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="mt-3 w-full max-w-[180px]"
      role="img"
      aria-label={spec.label ? `Coordinate plane, ${spec.label}` : "Coordinate plane"}
      fill="none"
    >
      {Array.from({ length: grid }).map((_, i) => {
        const pos = padding + i * step;
        return (
          <g key={i}>
            <line x1={pos} y1={padding} x2={pos} y2={size - padding} stroke="var(--rule)" strokeWidth="0.5" />
            <line x1={padding} y1={pos} x2={size - padding} y2={pos} stroke="var(--rule)" strokeWidth="0.5" />
          </g>
        );
      })}

      <line x1={padding} y1={size / 2} x2={size - padding} y2={size / 2} stroke="var(--muted)" strokeWidth="1" />
      <line x1={size / 2} y1={padding} x2={size / 2} y2={size - padding} stroke="var(--muted)" strokeWidth="1" />

      {(spec.segments ?? []).map((seg, i) => (
        <line
          key={`seg-${i}`}
          x1={toX(seg.x1)}
          y1={toY(seg.y1)}
          x2={toX(seg.x2)}
          y2={toY(seg.y2)}
          stroke={seg.tone === "ink" ? "var(--ink)" : "var(--accent)"}
          strokeWidth="1.75"
        />
      ))}

      {(spec.points || [{ x: 1, y: 2, label: "(1,2)" }]).map((p, i) => {
        const px = toX(p.x);
        const py = toY(p.y);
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
        <text x={size / 2} y={size - 4} fontSize="10" fill="var(--muted)" textAnchor="middle">
          {spec.label}
        </text>
      )}
    </svg>
  );
}

function WindowCoordinate({ spec }: { spec: CoordinateSpec }) {
  const windowBox = spec.window!;
  const size = 220;
  const pad = 32;
  const spanX = Math.max(windowBox.maxX - windowBox.minX, 1);
  const spanY = Math.max(windowBox.maxY - windowBox.minY, 1);
  const span = Math.max(spanX, spanY);
  const unit = (size - 2 * pad) / span;
  const originX = pad + ((span - spanX) * unit) / 2;
  const originY = size - pad - ((span - spanY) * unit) / 2;
  const toX = (x: number) => originX + (x - windowBox.minX) * unit;
  const toY = (y: number) => originY - (y - windowBox.minY) * unit;

  const xStart = Math.ceil(windowBox.minX);
  const xEnd = Math.floor(windowBox.maxX);
  const yStart = Math.ceil(windowBox.minY);
  const yEnd = Math.floor(windowBox.maxY);
  const verticals = span <= 14 ? range(xStart, xEnd) : [];
  const horizontals = span <= 14 ? range(yStart, yEnd) : [];

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="mt-3 w-full max-w-[220px]"
      role="img"
      aria-label={spec.label ? `Coordinate plane, ${spec.label}` : "Coordinate plane"}
      fill="none"
    >
      {verticals.map((x) => (
        <line
          key={`vx-${x}`}
          x1={toX(x)}
          y1={toY(windowBox.maxY)}
          x2={toX(x)}
          y2={toY(windowBox.minY)}
          stroke="var(--rule)"
          strokeWidth={x === 0 ? 1.25 : 0.5}
        />
      ))}
      {horizontals.map((y) => (
        <line
          key={`hy-${y}`}
          x1={toX(windowBox.minX)}
          y1={toY(y)}
          x2={toX(windowBox.maxX)}
          y2={toY(y)}
          stroke="var(--rule)"
          strokeWidth={y === 0 ? 1.25 : 0.5}
        />
      ))}

      {(spec.segments ?? []).map((seg, i) => (
        <line
          key={`seg-${i}`}
          x1={toX(seg.x1)}
          y1={toY(seg.y1)}
          x2={toX(seg.x2)}
          y2={toY(seg.y2)}
          stroke={seg.tone === "ink" ? "var(--ink)" : "var(--accent)"}
          strokeWidth="1.75"
        />
      ))}

      {(spec.points ?? []).map((p, i) => {
        const px = toX(p.x);
        const py = toY(p.y);
        const labelY = py < pad + 14 ? py + 14 : py - 8;
        return (
          <g key={i}>
            <circle cx={px} cy={py} r="3.2" fill="var(--accent)" />
            {p.label ? (
              <text x={px + 6} y={labelY} fontSize="9" fill="var(--text-heading)" fontFamily="monospace">
                {p.label}
              </text>
            ) : null}
          </g>
        );
      })}

      {spec.label ? (
        <text x={size / 2} y={size - 8} fontSize="10" fill="var(--muted)" textAnchor="middle">
          {spec.label}
        </text>
      ) : null}
    </svg>
  );
}

function range(start: number, end: number): number[] {
  const values: number[] = [];
  for (let n = start; n <= end; n++) values.push(n);
  return values;
}
