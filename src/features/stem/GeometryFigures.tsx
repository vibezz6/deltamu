import type {
  PrismSpec,
  RightTriangleSpec,
  SimilarTrianglesSpec,
  TransversalCorner,
  TransversalSpec,
} from "@/features/stem/sampleLessons";

/**
 * Extra geometry figures for DeltaMu lessons. Same ink-and-paper SVG language
 * as AngleVisual, AreaRect, and CoordinateVisual.
 */

function bisector(corner: TransversalCorner, degrees: number): number {
  const local = corner.endsWith("ne")
    ? degrees / 2
    : corner.endsWith("nw")
      ? (degrees + 180) / 2
      : corner.endsWith("sw")
        ? degrees / 2 + 180
        : (degrees + 180) / 2 + 180;
  return local;
}

export function TransversalVisual({ spec }: { spec: TransversalSpec }) {
  const deg = Math.max(30, Math.min(75, spec.degrees));
  const rad = (d: number) => (d * Math.PI) / 180;
  const W = 240;
  const H = 168;
  const topY = 52;
  const botY = 116;
  const ix = 156;
  const dx = (botY - topY) / Math.tan(rad(deg));
  const lx = ix - dx;
  const vx = ix - lx;
  const vy = topY - botY;
  const len = Math.hypot(vx, vy) || 1;
  const ex = (vx / len) * 28;
  const ey = (vy / len) * 28;

  const labelAt = (corner: TransversalCorner, text: string) => {
    const upper = corner.startsWith("upper");
    const cx = upper ? ix : lx;
    const cy = upper ? topY : botY;
    const angle = bisector(corner, deg);
    const r = 24;
    const x = cx + r * Math.cos(rad(angle));
    const y = cy - r * Math.sin(rad(angle));
    return (
      <text
        key={corner}
        x={x.toFixed(1)}
        y={y.toFixed(1)}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-[var(--text-heading)] font-mono text-[10px]"
      >
        {text}
      </text>
    );
  };

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full max-w-[240px]"
      role="img"
      aria-label={`Parallel lines cut by a transversal, ${deg} degrees marked`}
      fill="none"
    >
      <line x1={16} y1={topY} x2={W - 16} y2={topY} stroke="var(--rule-strong)" strokeWidth={1.5} />
      <line x1={16} y1={botY} x2={W - 16} y2={botY} stroke="var(--rule-strong)" strokeWidth={1.5} />
      <line
        x1={(lx - ex).toFixed(1)}
        y1={(botY - ey).toFixed(1)}
        x2={(ix + ex).toFixed(1)}
        y2={(topY + ey).toFixed(1)}
        stroke="var(--ink)"
        strokeWidth={1.5}
      />
      <polyline
        points="28,46 34,52 28,58"
        stroke="var(--accent)"
        strokeWidth={1.25}
      />
      <polyline
        points="28,110 34,116 28,122"
        stroke="var(--accent)"
        strokeWidth={1.25}
      />
      {labelAt(spec.given, `${deg}°`)}
      {spec.ask !== spec.given ? labelAt(spec.ask, "?") : null}
    </svg>
  );
}

export function SimilarTrianglesVisual({ spec }: { spec: SimilarTrianglesSpec }) {
  return (
    <svg
      viewBox="0 0 240 120"
      className="mt-3 w-full max-w-[240px]"
      role="img"
      aria-label="Two similar right triangles"
      fill="none"
    >
      <polygon points="28,96 78,96 28,52" fill="var(--accent-bg)" stroke="var(--accent-border)" strokeWidth={1.5} />
      <polygon points="118,100 206,100 118,36" fill="var(--bg-sunken)" stroke="var(--rule-strong)" strokeWidth={1.5} />
      <text x={53} y={112} textAnchor="middle" className="fill-[var(--text-heading)] font-mono text-[10px]">
        {spec.leftBase}
      </text>
      <text x={16} y={76} textAnchor="middle" className="fill-[var(--text-heading)] font-mono text-[10px]">
        {spec.leftHeight}
      </text>
      <text x={162} y={114} textAnchor="middle" className="fill-[var(--text-heading)] font-mono text-[10px]">
        {spec.rightBase}
      </text>
      <text x={228} y={70} textAnchor="middle" className="fill-[var(--text-heading)] font-mono text-[10px]">
        {spec.rightHeight}
      </text>
    </svg>
  );
}

export function PrismVisual({ spec }: { spec: PrismSpec }) {
  const x = 46;
  const y = 48;
  const fw = 86;
  const fh = 58;
  const ox = 28;
  const oy = -20;
  return (
    <svg
      viewBox="0 0 200 150"
      className="mt-3 w-full max-w-[200px]"
      role="img"
      aria-label={`Rectangular prism length ${spec.length}, width ${spec.width}, height ${spec.height}`}
      fill="none"
    >
      <polygon
        points={`${x + ox},${y + oy} ${x + fw + ox},${y + oy} ${x + fw},${y} ${x},${y}`}
        fill="var(--bg-sunken)"
        stroke="var(--rule-strong)"
        strokeWidth={1.4}
      />
      <polygon
        points={`${x + fw},${y} ${x + fw + ox},${y + oy} ${x + fw + ox},${y + fh + oy} ${x + fw},${y + fh}`}
        fill="var(--accent-bg)"
        stroke="var(--accent-border)"
        strokeWidth={1.4}
      />
      <rect
        x={x}
        y={y}
        width={fw}
        height={fh}
        fill="var(--surface)"
        stroke="var(--rule-strong)"
        strokeWidth={1.5}
      />
      <text x={x + fw / 2} y={y + fh + 16} textAnchor="middle" className="fill-[var(--text-heading)] font-mono text-[10px]">
        {spec.length}
      </text>
      <text x={x - 12} y={y + fh / 2} textAnchor="middle" className="fill-[var(--text-heading)] font-mono text-[10px]">
        {spec.height}
      </text>
      <text x={x + fw + ox / 2 + 8} y={y + oy / 2 - 4} textAnchor="middle" className="fill-[var(--text-heading)] font-mono text-[10px]">
        {spec.width}
      </text>
    </svg>
  );
}

export function RightTriangleVisual({ spec }: { spec: RightTriangleSpec }) {
  const x = 36;
  const y = 108;
  const leg = 108;
  const rise = 72;
  return (
    <svg
      viewBox="0 0 200 140"
      className="mt-3 w-full max-w-[200px]"
      role="img"
      aria-label="Right triangle"
      fill="none"
    >
      <polygon
        points={`${x},${y} ${x + leg},${y} ${x},${y - rise}`}
        fill="var(--accent-bg)"
        stroke="var(--rule-strong)"
        strokeWidth={1.5}
      />
      <polyline
        points={`${x + 12},${y} ${x + 12},${y - 12} ${x},${y - 12}`}
        stroke="var(--accent)"
        strokeWidth={1.25}
      />
      {spec.adjacent ? (
        <text x={x + leg / 2} y={y + 16} textAnchor="middle" className="fill-[var(--text-heading)] font-mono text-[10px]">
          {spec.adjacent}
        </text>
      ) : null}
      {spec.opposite ? (
        <text x={x - 14} y={y - rise / 2} textAnchor="middle" className="fill-[var(--text-heading)] font-mono text-[10px]">
          {spec.opposite}
        </text>
      ) : null}
      {spec.hypotenuse ? (
        <text
          x={x + leg / 2 + 8}
          y={y - rise / 2 - 6}
          textAnchor="middle"
          className="fill-[var(--text-heading)] font-mono text-[10px]"
        >
          {spec.hypotenuse}
        </text>
      ) : null}
      {spec.angle ? (
        <text x={x + leg - 22} y={y - 14} textAnchor="middle" className="fill-[var(--accent)] font-mono text-[10px]">
          {spec.angle}
        </text>
      ) : null}
    </svg>
  );
}
