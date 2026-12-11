"use client";

import Link from "next/link";

export interface RetentionPoint {
  id: string;
  title: string;
  /** Short label drawn on the curve. The button name stays `title`. */
  label: string;
  /** Days since last review, unclamped. */
  elapsedDays: number;
  retrievability: number;
  stabilityDays: number;
  kind: "repair" | "due" | "held";
  href: string;
}

const VB_W = 1100;
const VB_H = 250;
const PAD_L = 56;
const PAD_R = 32;
const AXIS_T = 20;
const AXIS_B = 208;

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

function dotFill(point: RetentionPoint): string {
  if (point.kind === "repair" || point.retrievability < 0.7) return "var(--ochre)";
  return "var(--ok)";
}

interface LabelBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

function overlaps(a: LabelBox, b: LabelBox): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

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
  compact = false,
}: {
  points: RetentionPoint[];
  modelStability: number;
  masteredCount: number;
  totalNodes: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Short frame so the memory lab fits in one desktop viewport. */
  compact?: boolean;
}) {
  const selected = points.find((point) => point.id === selectedId) ?? null;
  const floorY = yOf(0.7);
  const ticks = [0, 10, 20, 30];
  const levels = [1, 0.7, 0.5, 0];
  const placed = points.map((point) => ({
    point,
    x: xOf(point.elapsedDays),
    y: yOf(point.retrievability),
  }));
  for (let i = 0; i < placed.length; i += 1) {
    for (let j = 0; j < i; j += 1) {
      const dx = placed[i]!.x - placed[j]!.x;
      const dy = placed[i]!.y - placed[j]!.y;
      if (Math.hypot(dx, dy) < 16) placed[i]!.y = Math.min(AXIS_B - 8, placed[i]!.y + 16);
    }
  }

  const occupied: LabelBox[] = [];
  const labels = placed.flatMap(({ point, x, y }) => {
    const text = point.label;
    const w = Math.min(168, Math.max(36, text.length * 5.6 + 6));
    const h = 13;
    const candidates = [
      { x: x + 10, y: y - 8 },
      { x: x + 10, y: y + 14 },
      { x: x - w - 8, y: y - 8 },
      { x: x - w - 8, y: y + 14 },
    ];
    for (const candidate of candidates) {
      const box = { x: candidate.x, y: candidate.y - 10, w, h };
      const inside =
        box.x >= PAD_L - 4 &&
        box.x + box.w <= VB_W - 4 &&
        box.y >= 6 &&
        box.y + box.h <= AXIS_B - 2;
      if (!inside || occupied.some((other) => overlaps(box, other))) continue;
      occupied.push(box);
      return [{ id: point.id, text, ...candidate }];
    }
    return [];
  });

  return (
    <div className={compact ? "flex min-h-0 min-w-0 flex-col gap-2" : "flex min-w-0 flex-col gap-3"}>
      <div
        className={compact ? "relative h-[158px] min-w-0 lg:h-[182px]" : "relative min-w-0"}
        style={compact ? undefined : { aspectRatio: `${VB_W} / ${VB_H}` }}
      >
        <svg
          role="img"
          aria-label="FIRe retention and decay horizon"
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          preserveAspectRatio={compact ? "none" : undefined}
          className="absolute inset-0 h-full w-full"
        >
          {levels.map((level) =>
            level === 0.7 ? null : (
              <line
                key={level}
                x1={PAD_L}
                x2={VB_W - PAD_R}
                y1={yOf(level)}
                y2={yOf(level)}
                stroke="var(--hairline)"
                strokeWidth="1"
              />
            ),
          )}
          <line
            x1={PAD_L}
            x2={VB_W - PAD_R}
            y1={floorY}
            y2={floorY}
            stroke="var(--muted)"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <text
            x={VB_W - PAD_R}
            y={floorY - 8}
            textAnchor="end"
            fill="var(--muted)"
            fontSize="11"
            fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
          >
            70% FLOOR
          </text>
          <text x={PAD_L - 8} y={yOf(1) + 4} textAnchor="end" fill="var(--muted)" fontSize="11" fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace">
            100%
          </text>
          <text x={PAD_L - 8} y={yOf(0.7) + 4} textAnchor="end" fill="var(--muted)" fontSize="11" fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace">
            70%
          </text>
          <text x={PAD_L - 8} y={yOf(0.5) + 4} textAnchor="end" fill="var(--muted)" fontSize="11" fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace">
            50%
          </text>
          <text x={PAD_L - 8} y={yOf(0) + 4} textAnchor="end" fill="var(--muted)" fontSize="11" fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace">
            0%
          </text>
          {ticks.map((day) => (
            <text
              key={`label-${day}`}
              x={xOf(day)}
              y={AXIS_B + 22}
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="11"
              fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            >
              {day}d
            </text>
          ))}
          <path d={curvePath(modelStability)} fill="none" stroke="var(--accent)" strokeWidth="2.25" strokeLinecap="round" />
          {placed.map(({ point, x, y }) => (
            <circle
              key={point.id}
              cx={x}
              cy={y}
              r={selected?.id === point.id ? 5.5 : 4.5}
              fill={dotFill(point)}
              stroke="var(--surface)"
              strokeWidth="2"
            />
          ))}
          {labels.map((label) => (
            <text
              key={label.id}
              x={label.x}
              y={label.y}
              fill="var(--ink)"
              fontSize="12"
              fontFamily="var(--font-inter), ui-sans-serif, sans-serif"
            >
              {label.text}
            </text>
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
        className="min-w-0 border-t border-[var(--hairline)] pt-3"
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
