import type {
  IntegralAreaSpec,
  ParabolaSpec,
  UnitCircleSpec,
  VectorSpec,
} from "@/features/stem/sampleLessons";

/**
 * Inline figures for Algebra II through Linear Algebra.
 * Server-safe: no hooks, no client boundary. Ink comes from lamplight tokens.
 */

function clampDegrees(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(360, Math.max(0, value));
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "";
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function Label({
  x,
  y,
  children,
  anchor = "middle",
}: {
  x: number;
  y: number;
  children: string;
  anchor?: "middle" | "start" | "end";
}) {
  if (!children) return null;
  return (
    <text
      x={x.toFixed(1)}
      y={y.toFixed(1)}
      textAnchor={anchor}
      dominantBaseline="central"
      className="fill-[var(--text-heading)] font-mono text-[11px]"
    >
      {children}
    </text>
  );
}

export function UnitCircleVisual({ spec }: { spec: UnitCircleSpec }) {
  const degrees = clampDegrees(spec.degrees);
  const showLabels = spec.showLabels !== false;
  const W = 240;
  const H = 240;
  const cx = 120;
  const cy = 120;
  const r = 78;
  const rad = (degrees * Math.PI) / 180;
  const px = cx + r * Math.cos(rad);
  const py = cy - r * Math.sin(rad);
  const steps = Math.max(12, Math.round(degrees / 8));
  const wedge =
    degrees > 0 && degrees < 360
      ? Array.from({ length: steps + 1 }, (_, index) => {
          const t = (degrees * index) / steps;
          const a = (t * Math.PI) / 180;
          return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy - r * Math.sin(a)).toFixed(1)}`;
        }).join(" ")
      : "";
  const labelAngle = degrees >= 360 ? 0 : degrees / 2;
  const labelRad = (labelAngle * Math.PI) / 180;
  const lx = cx + (r + 18) * Math.cos(labelRad);
  const ly = cy - (r + 18) * Math.sin(labelRad);
  const sine = showLabels ? spec.sineLabel?.trim() ?? "" : "";
  const cosine = showLabels ? spec.cosineLabel?.trim() ?? "" : "";
  const cosineY = cy + (py >= cy ? -20 : 20);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full max-w-[240px]"
      role="img"
      aria-label={`Unit circle with a ${degrees} degree angle in standard position`}
      fill="none"
    >
      {wedge ? (
        <polygon points={`${cx},${cy} ${wedge}`} fill="var(--accent-bg)" />
      ) : null}
      <circle cx={cx} cy={cy} r={r} stroke="var(--ink)" strokeWidth={1.5} />
      <line x1={28} y1={cy} x2={212} y2={cy} stroke="var(--rule)" strokeWidth={1} />
      <line x1={cx} y1={28} x2={cx} y2={212} stroke="var(--rule)" strokeWidth={1} />
      <line x1={cx} y1={cy} x2={px.toFixed(1)} y2={py.toFixed(1)} stroke="var(--accent)" strokeWidth={1.75} />
      {sine ? (
        <line
          x1={px.toFixed(1)}
          y1={py.toFixed(1)}
          x2={cx}
          y2={py.toFixed(1)}
          stroke="var(--accent)"
          strokeWidth={1}
          strokeDasharray="3 2"
        />
      ) : null}
      {cosine ? (
        <line
          x1={px.toFixed(1)}
          y1={py.toFixed(1)}
          x2={px.toFixed(1)}
          y2={cy}
          stroke="var(--accent)"
          strokeWidth={1}
          strokeDasharray="3 2"
        />
      ) : null}
      <circle cx={px.toFixed(1)} cy={py.toFixed(1)} r={3.5} fill="var(--accent)" />
      <Label x={lx} y={ly}>
        {`${degrees}°`}
      </Label>
      {cosine ? (
        <Label x={(cx + px) / 2} y={cosineY}>
          {cosine}
        </Label>
      ) : null}
      {sine ? (
        <Label x={cx + (px >= cx ? -18 : 18)} y={(cy + py) / 2} anchor={px >= cx ? "end" : "start"}>
          {sine}
        </Label>
      ) : null}
    </svg>
  );
}

function plottedVertex(spec: ParabolaSpec): { x: number; y: number } | null {
  const passedX = spec.vertexX !== undefined;
  const passedY = spec.vertexY !== undefined;
  if (passedX || passedY) {
    if (!Number.isFinite(spec.vertexX) || !Number.isFinite(spec.vertexY)) return null;
    return { x: spec.vertexX as number, y: spec.vertexY as number };
  }
  if (!Number.isFinite(spec.a) || spec.a === 0 || !Number.isFinite(spec.b) || !Number.isFinite(spec.c)) {
    return null;
  }
  const x = -spec.b / (2 * spec.a);
  const y = spec.a * x * x + spec.b * x + spec.c;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x, y };
}

export function ParabolaVisual({ spec }: { spec: ParabolaSpec }) {
  const showLabels = spec.showLabels === true;
  const vertex = plottedVertex(spec);
  const roots = (spec.roots ?? []).filter((root) => Number.isFinite(root));
  const uniqueRoots = [...new Set(roots.map((root) => Math.round(root * 1000) / 1000))];
  const W = 240;
  const H = 168;
  const pad = 28;
  const a = Number.isFinite(spec.a) ? spec.a : 0;
  const b = Number.isFinite(spec.b) ? spec.b : 0;
  const c = Number.isFinite(spec.c) ? spec.c : 0;
  const anchors = [0, ...uniqueRoots];
  if (vertex) anchors.push(vertex.x);
  let minX = Math.min(...anchors) - 1.25;
  let maxX = Math.max(...anchors) + 1.25;
  if (maxX - minX < 2) {
    minX -= 1;
    maxX += 1;
  }
  const samples = 48;
  const pts = Array.from({ length: samples + 1 }, (_, index) => {
    const x = minX + ((maxX - minX) * index) / samples;
    return { x, y: a * x * x + b * x + c };
  }).filter((point) => Number.isFinite(point.y));
  const ys = [0, ...pts.map((point) => point.y)];
  if (vertex) ys.push(vertex.y);
  let minY = Math.min(...ys);
  let maxY = Math.max(...ys);
  if (maxY - minY < 1) {
    minY -= 1;
    maxY += 1;
  }
  const xTo = (x: number) => pad + ((x - minX) / (maxX - minX)) * (W - 2 * pad);
  const yTo = (y: number) => H - pad - ((y - minY) / (maxY - minY)) * (H - 2 * pad);
  const path = pts
    .map((point, index) => `${index === 0 ? "M" : "L"} ${xTo(point.x).toFixed(1)} ${yTo(point.y).toFixed(1)}`)
    .join(" ");
  const axisY = yTo(0);
  const aria = vertex
    ? uniqueRoots.length > 0
      ? "Parabola with its vertex and roots marked"
      : "Parabola with its vertex marked"
    : uniqueRoots.length > 0
      ? "Parabola with its roots marked"
      : "Parabola";

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full max-w-[240px]"
      role="img"
      aria-label={aria}
      fill="none"
    >
      <line x1={pad} y1={axisY.toFixed(1)} x2={W - pad} y2={axisY.toFixed(1)} stroke="var(--ink)" strokeWidth={1.25} />
      <line x1={xTo(0).toFixed(1)} y1={pad} x2={xTo(0).toFixed(1)} y2={H - pad} stroke="var(--rule)" strokeWidth={1} />
      {path ? <path d={path} stroke="var(--accent)" strokeWidth={1.75} /> : null}
      {uniqueRoots.map((root) => (
        <circle key={`root-${root}`} cx={xTo(root).toFixed(1)} cy={axisY.toFixed(1)} r={3.25} fill="var(--ink)" />
      ))}
      {vertex ? (
        <circle cx={xTo(vertex.x).toFixed(1)} cy={yTo(vertex.y).toFixed(1)} r={3.5} fill="var(--accent)" />
      ) : null}
      {showLabels
        ? uniqueRoots.map((root) => (
            <Label key={`root-label-${root}`} x={xTo(root)} y={axisY + 14}>
              {formatNumber(root)}
            </Label>
          ))
        : null}
      {showLabels && vertex ? (
        <Label x={xTo(vertex.x)} y={yTo(vertex.y) - 12}>
          {`(${formatNumber(vertex.x)}, ${formatNumber(vertex.y)})`}
        </Label>
      ) : null}
    </svg>
  );
}

function arrowHead(x1: number, y1: number, x2: number, y2: number): string {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const size = 8;
  const spread = Math.PI / 7;
  const leftX = x2 - size * Math.cos(angle - spread);
  const leftY = y2 - size * Math.sin(angle - spread);
  const rightX = x2 - size * Math.cos(angle + spread);
  const rightY = y2 - size * Math.sin(angle + spread);
  return `${x2.toFixed(1)},${y2.toFixed(1)} ${leftX.toFixed(1)},${leftY.toFixed(1)} ${rightX.toFixed(1)},${rightY.toFixed(1)}`;
}

export function VectorVisual({ spec }: { spec: VectorSpec }) {
  const arrows: Array<{ u: number; v: number; label?: string; stroke: string }> = [];
  if (Number.isFinite(spec.u) && Number.isFinite(spec.v)) {
    arrows.push({ u: spec.u, v: spec.v, label: spec.label, stroke: "var(--ink)" });
  }
  if (spec.u2 !== undefined && spec.v2 !== undefined && Number.isFinite(spec.u2) && Number.isFinite(spec.v2)) {
    arrows.push({ u: spec.u2, v: spec.v2, label: spec.label2, stroke: "var(--accent)" });
  }
  const W = 240;
  const H = 180;
  const pad = 36;
  const xs = [0, ...arrows.map((arrow) => arrow.u)];
  const ys = [0, ...arrows.map((arrow) => arrow.v)];
  let minX = Math.min(...xs);
  let maxX = Math.max(...xs);
  let minY = Math.min(...ys);
  let maxY = Math.max(...ys);
  if (maxX - minX < 1) {
    minX -= 1;
    maxX += 1;
  }
  if (maxY - minY < 1) {
    minY -= 1;
    maxY += 1;
  }
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const xTo = (x: number) => pad + ((x - minX) / spanX) * (W - 2 * pad);
  const yTo = (y: number) => H - pad - ((y - minY) / spanY) * (H - 2 * pad);
  const ox = xTo(0);
  const oy = yTo(0);
  const names = [spec.label, spec.label2].filter((label): label is string => Boolean(label?.trim()));
  const aria = names.length > 0
    ? `Vector diagram, ${names.join(" and ")}`
    : `Vector diagram with ${arrows.length === 1 ? "an arrow" : `${arrows.length} arrows`} from the origin`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full max-w-[240px]"
      role="img"
      aria-label={aria}
      fill="none"
    >
      <line x1={16} y1={oy.toFixed(1)} x2={W - 16} y2={oy.toFixed(1)} stroke="var(--rule)" strokeWidth={1} />
      <line x1={ox.toFixed(1)} y1={16} x2={ox.toFixed(1)} y2={H - 16} stroke="var(--rule)" strokeWidth={1} />
      {arrows.map((arrow, index) => {
        const tipX = xTo(arrow.u);
        const tipY = yTo(arrow.v);
        const angle = Math.atan2(tipY - oy, tipX - ox);
        const length = Math.hypot(tipX - ox, tipY - oy);
        const labelX = length < 8 ? ox + 14 : tipX + Math.cos(angle) * 14;
        const labelY = length < 8 ? oy - 14 : tipY + Math.sin(angle) * 14;
        return (
          <g key={`${index}-${arrow.u},${arrow.v}`}>
            {length >= 8 ? (
              <>
                <line
                  x1={ox.toFixed(1)}
                  y1={oy.toFixed(1)}
                  x2={tipX.toFixed(1)}
                  y2={tipY.toFixed(1)}
                  stroke={arrow.stroke}
                  strokeWidth={1.75}
                />
                <polygon points={arrowHead(ox, oy, tipX, tipY)} fill={arrow.stroke} />
              </>
            ) : (
              <circle cx={ox.toFixed(1)} cy={oy.toFixed(1)} r={3.5} fill={arrow.stroke} />
            )}
            {arrow.label ? (
              <Label x={labelX} y={labelY}>
                {arrow.label}
              </Label>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

function curveY(x: number, coeff: number, power: number): number {
  let value = 1;
  for (let index = 0; index < power; index += 1) value *= x;
  return coeff * value;
}

export function IntegralAreaVisual({ spec }: { spec: IntegralAreaSpec }) {
  const rawFrom = Number.isFinite(spec.from) ? spec.from : 0;
  const rawTo = Number.isFinite(spec.to) ? spec.to : 0;
  const lo = Math.min(rawFrom, rawTo);
  const hi = Math.max(rawFrom, rawTo);
  const power = Number.isFinite(spec.power) ? Math.max(0, Math.round(spec.power)) : 1;
  const coeff = spec.coeff === undefined || !Number.isFinite(spec.coeff) ? 1 : spec.coeff;
  const W = 240;
  const H = 160;
  const pad = 28;
  let minX = Math.min(lo, 0);
  let maxX = Math.max(hi, 0);
  if (maxX - minX < 1) {
    minX -= 1;
    maxX += 1;
  } else {
    const slack = (maxX - minX) * 0.08;
    minX -= slack;
    maxX += slack;
  }
  const samples = 40;
  const span = hi - lo;
  const region = Array.from({ length: samples + 1 }, (_, index) => {
    const x = span === 0 ? lo : lo + (span * index) / samples;
    return { x, y: curveY(x, coeff, power) };
  });
  const ys = [0, ...region.map((point) => point.y)];
  let minY = Math.min(...ys);
  let maxY = Math.max(...ys);
  if (maxY - minY < 1) {
    minY -= 1;
    maxY += 1;
  }
  const xTo = (x: number) => pad + ((x - minX) / (maxX - minX)) * (W - 2 * pad);
  const yTo = (y: number) => H - pad - ((y - minY) / (maxY - minY)) * (H - 2 * pad);
  const shade = [
    `${xTo(lo).toFixed(1)},${yTo(0).toFixed(1)}`,
    ...region.map((point) => `${xTo(point.x).toFixed(1)},${yTo(point.y).toFixed(1)}`),
    `${xTo(hi).toFixed(1)},${yTo(0).toFixed(1)}`,
  ].join(" ");
  const curve = region
    .map((point, index) => `${index === 0 ? "M" : "L"} ${xTo(point.x).toFixed(1)} ${yTo(point.y).toFixed(1)}`)
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 w-full max-w-[240px]"
      role="img"
      aria-label={`Shaded area under a curve from ${formatNumber(lo)} to ${formatNumber(hi)}`}
      data-from={formatNumber(lo)}
      data-to={formatNumber(hi)}
      fill="none"
    >
      <polygon points={shade} fill="var(--accent-bg)" />
      <line x1={pad} y1={yTo(0).toFixed(1)} x2={W - pad} y2={yTo(0).toFixed(1)} stroke="var(--ink)" strokeWidth={1.25} />
      <line x1={xTo(0).toFixed(1)} y1={pad} x2={xTo(0).toFixed(1)} y2={H - pad} stroke="var(--rule)" strokeWidth={1} />
      <line
        x1={xTo(lo).toFixed(1)}
        y1={yTo(0).toFixed(1)}
        x2={xTo(lo).toFixed(1)}
        y2={yTo(curveY(lo, coeff, power)).toFixed(1)}
        stroke="var(--accent)"
        strokeWidth={1.25}
      />
      <line
        x1={xTo(hi).toFixed(1)}
        y1={yTo(0).toFixed(1)}
        x2={xTo(hi).toFixed(1)}
        y2={yTo(curveY(hi, coeff, power)).toFixed(1)}
        stroke="var(--accent)"
        strokeWidth={1.25}
      />
      <path d={curve} stroke="var(--accent)" strokeWidth={1.75} />
    </svg>
  );
}
