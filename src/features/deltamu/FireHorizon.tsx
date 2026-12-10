"use client";

import Link from "next/link";

export interface RetentionPoint {
  id: string;
  title: string;
  /** Days since last review, unclamped. */
  elapsedDays: number;
  retrievability: number;
  stabilityDays: number;
  kind: "repair" | "due" | "held";
  href: string;
}

const VB_W = 460;
const VB_H = 168;
const PAD_L = 40;
const PAD_R = 18;
const AXIS_T = 16;
const AXIS_B = 132;

function xOf(days: number): number {
  const t = Math.min(30, Math.max(0, days));
  return PAD_L + (t / 30) * (VB_W - PAD_L - PAD_R);
}

function yOf(retrievability: number): number {
  const r = Math.min(1, Math.max(0, retrievability));
  return AXIS_T + (1 - r) * (AXIS_B - AXIS_T);
}

function curvePath(stabilityDays: number): string {
  const stability = Math.max(1, stabilityDays);
  let path = "";
  for (let day = 0; day <= 30; day += 1) {
    const x = xOf(day).toFixed(1);
    const y = yOf(Math.exp(-day / stability)).toFixed(1);
    path += `${day === 0 ? "M" : "L"}${x} ${y} `;
  }
  return path.trim();
}

const DOT_FILL = {
  repair: "var(--warn)",
  due: "var(--cyan)",
  held: "var(--ink)",
} as const;

/**
 * Ebbinghaus / FIRe curve R(t) = e^(-t/S) from 0d to 30d.
 * Strokes and fills use CSS variables only.
 */
export function FireHorizon({
  points,
  modelStability,
  masteredCount,
  totalNodes,
  selectedId,
  onSelect,
}: {
  points: RetentionPoint[];
  modelStability: number;
  masteredCount: number;
  totalNodes: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const selected = points.find((point) => point.id === selectedId) ?? null;
  const floorY = yOf(0.7);
  const ticks = [0, 7, 14, 30];
  const placed = points.map((point) => ({
    point,
    x: xOf(point.elapsedDays),
    y: yOf(point.retrievability),
  }));
  for (let i = 0; i < placed.length; i += 1) {
    for (let j = 0; j < i; j += 1) {
      const dx = placed[i]!.x - placed[j]!.x;
      const dy = placed[i]!.y - placed[j]!.y;
      if (Math.hypot(dx, dy) < 18) placed[i]!.y = Math.min(AXIS_B - 6, placed[i]!.y + 18);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="relative min-w-0" style={{ aspectRatio: `${VB_W} / ${VB_H}` }}>
        <svg
          role="img"
          aria-label="FIRe retention and decay horizon"
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          {[1, 0.7, 0].map((level) => (
            <line
              key={level}
              x1={PAD_L}
              x2={VB_W - PAD_R}
              y1={yOf(level)}
              y2={yOf(level)}
              stroke="var(--hairline)"
              strokeWidth="1"
            />
          ))}
          {ticks.map((day) => (
            <line
              key={day}
              x1={xOf(day)}
              x2={xOf(day)}
              y1={AXIS_T}
              y2={AXIS_B}
              stroke="var(--hairline)"
              strokeWidth="1"
            />
          ))}
          <line
            x1={PAD_L}
            x2={VB_W - PAD_R}
            y1={floorY}
            y2={floorY}
            stroke="var(--muted)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <text
            x={VB_W - PAD_R}
            y={floorY - 5}
            textAnchor="end"
            fill="var(--muted)"
            fontSize="9"
            fontFamily="ui-monospace, monospace"
          >
            STABILITY FLOOR
          </text>
          <path
            d={curvePath(modelStability)}
            fill="none"
            stroke="var(--cyan)"
            strokeWidth="1.75"
          />
          <text x={PAD_L - 6} y={yOf(1) + 3} textAnchor="end" fill="var(--muted)" fontSize="10" fontFamily="ui-monospace, monospace">
            100%
          </text>
          <text x={PAD_L - 6} y={yOf(0.7) + 3} textAnchor="end" fill="var(--muted)" fontSize="10" fontFamily="ui-monospace, monospace">
            70%
          </text>
          <text x={PAD_L - 6} y={yOf(0) + 3} textAnchor="end" fill="var(--muted)" fontSize="10" fontFamily="ui-monospace, monospace">
            0%
          </text>
          {ticks.map((day) => (
            <text
              key={`label-${day}`}
              x={xOf(day)}
              y={AXIS_B + 16}
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="10"
              fontFamily="ui-monospace, monospace"
            >
              {day}d
            </text>
          ))}
          {placed.map(({ point, x, y }) => (
            <circle
              key={point.id}
              cx={x}
              cy={y}
              r={selected?.id === point.id ? 5 : 3.5}
              fill={DOT_FILL[point.kind]}
            />
          ))}
        </svg>
        {placed.map(({ point, x, y }) => {
          const pct = Math.round(point.retrievability * 100);
          return (
            <button
              key={point.id}
              type="button"
              aria-pressed={selected?.id === point.id}
              aria-label={`${point.title}, ${pct}% retrievability`}
              onClick={() => onSelect(point.id)}
              className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
              style={{
                left: `${(x / VB_W) * 100}%`,
                top: `${(y / VB_H) * 100}%`,
              }}
            />
          );
        })}
      </div>

      <div
        className="min-w-0 border-t border-[var(--hairline)] pt-2"
        role="region"
        aria-live="polite"
        aria-label="Retention readout"
      >
        {selected ? (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="break-words text-sm font-medium text-[var(--ink)]">{selected.title}</p>
              <p className="tabular mt-0.5 font-mono text-[11px] text-[var(--muted)]">
                {Math.round(selected.retrievability * 100)}% retrievability · {Math.round(selected.stabilityDays)}d stability
              </p>
            </div>
            <Link
              href={selected.href}
              className="inline-flex min-h-10 shrink-0 items-center text-sm font-medium text-[var(--accent)]"
            >
              Open topic →
            </Link>
          </div>
        ) : (
          <p className="text-sm text-[var(--muted)]">
            Illustrative baseline. FIRe calibration starts after the first mastered topic. {masteredCount}/{totalNodes} charted.
          </p>
        )}
      </div>
    </div>
  );
}
