import type {
  FractionBarFigureSpec,
  NumberLineFigureSpec,
  TapeDiagramSpec,
} from "@/features/stem/sampleLessons";

/**
 * Inline figures for whole numbers, fractions, and ratios.
 * Server-safe: no hooks, no client boundary. Ink comes from lamplight tokens.
 */

const W = 320;

function finite(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "";
  const rounded = round3(value);
  if (Object.is(rounded, -0)) return "0";
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function cleanLabel(label?: string): string {
  return label?.trim() ?? "";
}

function same(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-6;
}

function Label({
  x,
  y,
  children,
  anchor = "middle",
  tone = "heading",
}: {
  x: number;
  y: number;
  children: string;
  anchor?: "middle" | "start" | "end";
  tone?: "heading" | "subtle";
}) {
  if (!children) return null;
  const fill = tone === "subtle" ? "fill-[var(--text-subtle)]" : "fill-[var(--text-heading)]";
  return (
    <text
      x={x.toFixed(1)}
      y={y.toFixed(1)}
      textAnchor={anchor}
      dominantBaseline="central"
      className={`${fill} font-mono text-[11px]`}
    >
      {children}
    </text>
  );
}

/**
 * Partition count is the denominator the learner sees.
 * A bar of 12 shaded out of 36 must stay 36 cells.
 */
function partitionCount(parts: number): number {
  if (!Number.isFinite(parts) || parts < 1) return 1;
  return Math.max(1, Math.round(parts));
}

function filledCount(filled: number, parts: number): number {
  if (!Number.isFinite(filled)) return 0;
  return Math.max(0, Math.min(parts, Math.round(filled)));
}

function chooseStep(lo: number, hi: number, requested?: number): number {
  const span = hi - lo;
  if (requested && Number.isFinite(requested) && requested > 0 && span / requested <= 40) {
    return requested;
  }
  if (span <= 20) return 1;
  return span / 8;
}

function tickValues(lo: number, hi: number, step: number): number[] {
  const span = hi - lo;
  const count = Math.max(1, Math.round(span / step));
  const ticks: number[] = [];
  for (let index = 0; index <= count; index += 1) {
    ticks.push(round3(lo + (span * index) / count));
  }
  return ticks;
}

export function FoundationalNumberLine({ spec }: { spec: NumberLineFigureSpec }) {
  const min = finite(spec.min, 0);
  const max = finite(spec.max, min + 1);
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  const span = hi - lo || 1;
  const step = chooseStep(lo, hi, spec.step);
  const ticks = tickValues(lo, hi, step);
  const points = (spec.points ?? []).filter((point) => Number.isFinite(point.at));
  const hop =
    spec.hop && Number.isFinite(spec.hop.from) && Number.isFinite(spec.hop.to) ? spec.hop : null;
  const hopLabel = cleanLabel(hop?.label);
  const pad = 26;
  const H = hop ? 128 : 96;
  const axisY = hop ? 86 : 48;
  const xOf = (value: number) => pad + ((value - lo) / span) * (W - 2 * pad);
  const zeroOnLine = lo <= 0 && hi >= 0;
  const labeledPointAtZero = points.some((point) => same(point.at, 0) && cleanLabel(point.label));
  const landingIsZero = hop ? same(hop.to, 0) : false;
  const showZeroLabel = spec.zero === true && zeroOnLine && !labeledPointAtZero && !landingIsZero;
  const pointPhrase = points
    .map((point) => cleanLabel(point.label) || formatNumber(point.at))
    .filter(Boolean);
  const ariaParts = [`Number line from ${formatNumber(lo)} to ${formatNumber(hi)}`];
  if (spec.zero && zeroOnLine) ariaParts.push("zero marked");
  if (pointPhrase.length === 1) ariaParts.push(`point at ${pointPhrase[0]}`);
  if (pointPhrase.length > 1) ariaParts.push(`points at ${pointPhrase.join(" and ")}`);
  if (hop) ariaParts.push(hopLabel ? `hop labeled ${hopLabel}` : "hop marked");
  const landingCovered = hop ? points.some((point) => same(point.at, hop.to)) : true;
  const x1 = hop ? xOf(hop.from) : 0;
  const x2 = hop ? xOf(hop.to) : 0;
  const lift = Math.max(18, Math.min(34, Math.abs(x2 - x1) * 0.32));
  const hopY = axisY - 12;
  const direction = x2 >= x1 ? 1 : -1;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full max-w-full"
      role="img"
      aria-label={ariaParts.join(", ")}
      fill="none"
    >
      <line
        x1={pad}
        y1={axisY}
        x2={W - pad}
        y2={axisY}
        stroke="var(--rule-strong)"
        strokeWidth={1.5}
      />
      {ticks.map((tick, index) => {
        const origin = same(tick, 0) && spec.zero === true && zeroOnLine;
        const reach = origin ? 8 : 4;
        return (
          <line
            key={`tick-${index}-${tick}`}
            x1={xOf(tick).toFixed(1)}
            y1={axisY - reach}
            x2={xOf(tick).toFixed(1)}
            y2={axisY + reach}
            stroke={origin ? "var(--ink)" : "var(--text-subtle)"}
            strokeWidth={origin ? 1.5 : 1}
          />
        );
      })}
      {showZeroLabel ? (
        <Label x={xOf(0)} y={axisY + 18}>
          0
        </Label>
      ) : null}
      {hop ? (
        <path
          d={`M ${x1.toFixed(1)} ${hopY.toFixed(1)} Q ${((x1 + x2) / 2).toFixed(1)} ${(hopY - lift).toFixed(1)} ${x2.toFixed(1)} ${hopY.toFixed(1)}`}
          stroke="var(--accent)"
          strokeWidth={1.75}
        />
      ) : null}
      {hop && Math.abs(x2 - x1) >= 12 ? (
        <polygon
          points={`${x2.toFixed(1)},${hopY.toFixed(1)} ${(x2 - direction * 7).toFixed(1)},${(hopY - 3.5).toFixed(1)} ${(x2 - direction * 7).toFixed(1)},${(hopY + 3.5).toFixed(1)}`}
          fill="var(--accent)"
        />
      ) : null}
      {hop && hopLabel ? (
        <Label x={(x1 + x2) / 2} y={hopY - lift - 11}>
          {hopLabel}
        </Label>
      ) : null}
      {hop && !landingCovered ? (
        <circle
          cx={x2.toFixed(1)}
          cy={axisY}
          r={4.5}
          fill="var(--bg-panel)"
          stroke="var(--accent)"
          strokeWidth={1.75}
        />
      ) : null}
      {points.map((point, index) => {
        const label = cleanLabel(point.label);
        const labelY = hop ? axisY + 18 : axisY - 16;
        return (
          <g key={`point-${index}-${point.at}`}>
            <circle
              cx={xOf(point.at).toFixed(1)}
              cy={axisY}
              r={4.5}
              fill="var(--accent)"
              stroke="var(--bg-panel)"
              strokeWidth={1.5}
            />
            {label ? (
              <Label x={xOf(point.at)} y={labelY}>
                {label}
              </Label>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

export function FoundationalFractionBar({ spec }: { spec: FractionBarFigureSpec }) {
  const bars = (spec.bars ?? []).slice(0, 2);
  const drawn = bars.map((bar) => {
    const parts = partitionCount(bar.parts);
    return { bar, parts, filled: filledCount(bar.filled, parts) };
  });
  const padX = 12;
  const inner = W - 2 * padX;
  const barH = 26;
  const top = 10;
  const row = 48;
  const H = drawn.length > 1 ? 112 : 68;
  const phrases = drawn.map(({ bar, parts, filled }) => {
    const count = `${filled} of ${parts}`;
    const label = cleanLabel(bar.label);
    return label ? `${label}, ${count}` : count;
  });
  const aria =
    drawn.length === 0
      ? "Fraction bar"
      : drawn.length === 1
        ? `Fraction bar with ${phrases[0]} parts shaded`
        : `Fraction bars with ${phrases[0]} and ${phrases[1]} parts shaded`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full max-w-full"
      role="img"
      aria-label={aria}
      fill="none"
    >
      {drawn.map(({ bar, parts, filled }, rowIndex) => {
        const dense = parts > 12;
        const cellW = inner / parts;
        const inset = dense ? 0.3 : 0.7;
        const y = top + rowIndex * row;
        const label = cleanLabel(bar.label);
        return (
          <g key={`bar-${rowIndex}`}>
            {Array.from({ length: parts }, (_, index) => {
              const shaded = index < filled;
              return (
                <rect
                  key={`cell-${rowIndex}-${index}`}
                  x={(padX + index * cellW + inset).toFixed(2)}
                  y={y}
                  width={Math.max(cellW - inset * 2, 0.4).toFixed(2)}
                  height={barH}
                  rx={dense ? 0 : 2}
                  fill={shaded ? "var(--accent-bg-strong)" : "var(--bg-sunken)"}
                  stroke={shaded ? "var(--accent-border)" : "var(--rule)"}
                  strokeWidth={dense ? 0.75 : 1}
                />
              );
            })}
            {label ? (
              <Label x={W / 2} y={y + barH + 12}>
                {label}
              </Label>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

export function TapeDiagram({ spec }: { spec: TapeDiagramSpec }) {
  const segments = (spec.segments ?? []).filter((segment) => Number.isFinite(segment.size) && segment.size > 0);
  const total = segments.reduce((sum, segment) => sum + segment.size, 0) || 1;
  const whole = cleanLabel(spec.whole);
  const compare = cleanLabel(spec.compare);
  const padX = 12;
  const inner = W - 2 * padX;
  const barY = 30;
  const barH = 32;
  const H = 112;
  const names = segments.map((segment) => cleanLabel(segment.label) || formatNumber(segment.size));
  const ariaParts = [whole ? `Tape diagram of ${whole}` : "Tape diagram"];
  if (names.length > 0) ariaParts.push(`split into ${names.join(" and ")}`);
  if (compare) ariaParts.push(compare);
  let cursor = padX;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full max-w-full"
      role="img"
      aria-label={ariaParts.join(", ")}
      fill="none"
    >
      {whole ? (
        <Label x={W / 2} y={14}>
          {whole}
        </Label>
      ) : null}
      {segments.map((segment, index) => {
        const width = (segment.size / total) * inner;
        const x = cursor;
        cursor += width;
        const shaded = index % 2 === 0;
        const label = cleanLabel(segment.label);
        return (
          <g key={`segment-${index}`}>
            <rect
              x={x.toFixed(2)}
              y={barY}
              width={Math.max(width, 0.4).toFixed(2)}
              height={barH}
              fill={shaded ? "var(--accent-bg-strong)" : "var(--bg-sunken)"}
              stroke={shaded ? "var(--accent-border)" : "var(--rule)"}
              strokeWidth={1}
            />
            {label ? (
              <Label x={x + width / 2} y={barY + barH + 14}>
                {label}
              </Label>
            ) : null}
          </g>
        );
      })}
      {compare ? (
        <Label x={W / 2} y={96} tone="subtle">
          {compare}
        </Label>
      ) : null}
    </svg>
  );
}
