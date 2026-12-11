"use client";

import { useState } from "react";
import Link from "next/link";

export interface RetentionPoint {
  id: string;
  title: string;
  /** Kept for callers; no longer drawn as a static label on the curve. */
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
const FORECAST_PRESETS = [0, 3, 7, 14] as const;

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

/** Projected retrievability after scrubbing the forecast forward. */
export function projectRetention(point: RetentionPoint, forecastDays: number): number {
  const projectedElapsed = point.elapsedDays + forecastDays;
  return Math.exp(-projectedElapsed / Math.max(1, point.stabilityDays));
}

export function retentionStatus(point: RetentionPoint, projectedR: number): "REPAIR" | "DUE" | "AT RISK" | "HELD" {
  if (point.kind === "repair") return "REPAIR";
  if (projectedR < 0.7) return point.kind === "due" ? "DUE" : "AT RISK";
  if (point.kind === "due") return "DUE";
  return "HELD";
}

function dotFill(point: RetentionPoint, projectedR: number): string {
  if (point.kind === "repair") return "var(--warn)";
  if (projectedR < 0.7 || point.kind === "due") return "var(--ochre)";
  return "var(--ok)";
}

function daysUntilFloor(elapsedDays: number, stabilityDays: number): number {
  return -Math.max(1, stabilityDays) * Math.log(0.7) - elapsedDays;
}

/**
 * Ebbinghaus / FIRe curve R(t) = e^(-t/S) from 0d to 30d.
 * No static concept labels on the curve: hoverable dots plus a docked
 * readout beneath the SVG carry every concept name. CSS variables only.
 */
export function FireHorizon({
  points,
  modelStability,
  masteredCount,
  totalNodes,
  selectedId,
  onSelect,
  compact = false,
  forecastDays: forecastDaysProp,
  onForecastDaysChange,
}: {
  points: RetentionPoint[];
  modelStability: number;
  masteredCount: number;
  totalNodes: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Short frame so the memory lab fits in one desktop viewport. */
  compact?: boolean;
  forecastDays?: number;
  onForecastDaysChange?: (days: number) => void;
}) {
  const [internalForecastDays, setInternalForecastDays] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const forecastDays = Math.min(14, Math.max(0, forecastDaysProp ?? internalForecastDays));
  const setForecastDays = (days: number) => {
    const clamped = Math.min(14, Math.max(0, days));
    if (forecastDaysProp === undefined) setInternalForecastDays(clamped);
    onForecastDaysChange?.(clamped);
  };

  const floorY = yOf(0.7);
  const ticks = [0, 10, 20, 30];
  const levels = [1, 0.7, 0.5, 0];

  const placed = points.map((point) => {
    const projectedElapsed = point.elapsedDays + forecastDays;
    const projectedR = projectRetention(point, forecastDays);
    return {
      point,
      projectedElapsed,
      projectedR,
      x: xOf(projectedElapsed),
      y: yOf(projectedR),
    };
  });
  // Deterministic anti-overlap: nudge near-identical dots onto a fixed spiral.
  const spiral: Array<[number, number]> = [
    [0, 0], [16, -12], [-16, -12], [16, 12], [-16, 12], [26, 0], [-26, 0], [0, -18], [0, 18], [24, -16], [-24, -16], [24, 16], [-24, 16],
  ];
  for (let i = 0; i < placed.length; i += 1) {
    for (const [ox, oy] of spiral) {
      const candidate = { x: placed[i]!.x + ox, y: placed[i]!.y + oy };
      const clashes = placed
        .slice(0, i)
        .some((other) => Math.hypot(candidate.x - other.x, candidate.y - other.y) < 22);
      if (!clashes) {
        placed[i]!.x = Math.min(VB_W - PAD_R - 6, Math.max(PAD_L + 4, candidate.x));
        placed[i]!.y = Math.min(AXIS_B - 6, Math.max(AXIS_T + 4, candidate.y));
        break;
      }
    }
  }

  const belowNow = points.filter((point) => point.kind !== "held" || point.retrievability < 0.7).length;
  const crossingPoints = placed.filter(({ point, projectedR }) => point.kind !== "held" || projectedR < 0.7).length;
  const newlyDue = Math.max(0, crossingPoints - belowNow);
  const forecastSummary =
    forecastDays === 0
      ? `Today · ${belowNow} due`
      : `+${forecastDays}d · ${crossingPoints} crossing 70% floor (+${newlyDue} newly due)`;

  const effectiveId =
    (hoveredId && points.some((point) => point.id === hoveredId) ? hoveredId : null) ??
    (points.some((point) => point.id === selectedId) ? selectedId : null) ??
    points[0]?.id ??
    null;
  const effective = placed.find(({ point }) => point.id === effectiveId) ?? null;
  const selectedPoint = effective?.point ?? null;
  const selectedStatus = effective ? retentionStatus(effective.point, effective.projectedR) : null;
  const selectedFloorDays = effective
    ? daysUntilFloor(effective.projectedElapsed, effective.point.stabilityDays)
    : 0;

  const fresh = points.length === 0;
  const freshR = Math.exp(-forecastDays / Math.max(1, modelStability));
  const freshFloorDays = daysUntilFloor(forecastDays, modelStability);
  const freshMarkerX = xOf(forecastDays);
  const freshMarkerY = yOf(freshR);

  return (
    <div className={compact ? "flex min-h-0 min-w-0 flex-col gap-2" : "flex min-w-0 flex-col gap-3"}>
      <div
        role="region"
        aria-label="Forecast horizon"
        className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5"
      >
        <label htmlFor="forecast-horizon-range" className="font-mono text-[10px] tracking-[0.12em] text-[var(--muted)]">
          FORECAST HORIZON
        </label>
        <div className="flex shrink-0 items-center gap-1">
          {FORECAST_PRESETS.map((days) => (
            <button
              key={days}
              type="button"
              aria-pressed={forecastDays === days}
              onClick={() => setForecastDays(days)}
              className={
                forecastDays === days
                  ? "inline-flex min-h-8 items-center px-2.5 font-mono text-[11px] font-semibold text-[var(--accent-fg)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                  : "inline-flex min-h-8 items-center px-2.5 font-mono text-[11px] text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              }
              style={forecastDays === days ? { backgroundColor: "var(--accent)" } : { border: "1px solid var(--hairline)" }}
            >
              {days === 0 ? "Today" : `+${days}d`}
            </button>
          ))}
        </div>
        <input
          id="forecast-horizon-range"
          type="range"
          min={0}
          max={14}
          step={1}
          value={forecastDays}
          aria-label="Forecast horizon days"
          onChange={(event) => setForecastDays(Number(event.target.value))}
          className="h-8 min-w-[140px] flex-1 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          style={{ accentColor: "var(--accent)" }}
        />
        <p
          data-testid="forecast-summary"
          className="tabular shrink-0 border border-[var(--hairline)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--ink)]"
        >
          {forecastSummary}
        </p>
      </div>

      <div
        className={compact ? "relative h-[136px] min-w-0 lg:h-[154px]" : "relative min-w-0"}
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
          {effective ? (
            <g aria-hidden="true">
              <line x1={effective.x} x2={effective.x} y1={effective.y} y2={AXIS_B} stroke="var(--muted)" strokeWidth="1" strokeDasharray="3 3" />
              <line x1={PAD_L} x2={effective.x} y1={effective.y} y2={effective.y} stroke="var(--muted)" strokeWidth="1" strokeDasharray="3 3" />
              <circle cx={effective.x} cy={effective.y} r="11" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
              <circle cx={effective.x} cy={effective.y} r="17" fill="none" stroke="var(--accent)" strokeWidth="1" strokeDasharray="2 3" />
            </g>
          ) : null}
          {fresh ? (
            <g aria-hidden="true">
              <line x1={freshMarkerX} x2={freshMarkerX} y1={freshMarkerY} y2={AXIS_B} stroke="var(--accent)" strokeWidth="1" strokeDasharray="3 3" />
              <circle cx={freshMarkerX} cy={freshMarkerY} r="10" fill="none" stroke="var(--accent)" strokeWidth="1.5" />
              <circle cx={freshMarkerX} cy={freshMarkerY} r="5" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />
            </g>
          ) : null}
          {placed.map(({ point, projectedR, x, y }) => (
            <circle
              key={point.id}
              cx={x}
              cy={y}
              r={effectiveId === point.id ? 5.5 : 4.5}
              fill={dotFill(point, projectedR)}
              stroke="var(--surface)"
              strokeWidth="2"
            />
          ))}
        </svg>
        {placed.map(({ point, projectedR, x, y }) => {
          const pct = Math.round(projectedR * 100);
          return (
            <button
              key={point.id}
              type="button"
              aria-pressed={effectiveId === point.id}
              aria-label={`${point.title}, ${pct}% retrievability`}
              onClick={() => onSelect(point.id)}
              onMouseEnter={() => setHoveredId(point.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(point.id)}
              onBlur={() => setHoveredId(null)}
              className="absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
              style={{
                left: `${(x / VB_W) * 100}%`,
                top: `${(y / VB_H) * 100}%`,
              }}
            />
          );
        })}
      </div>

      <div
        className="min-w-0 border-t border-[var(--hairline)] pt-2.5"
        role="region"
        aria-live="polite"
        aria-label="Retention readout"
      >
        {selectedPoint && effective && selectedStatus ? (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
              <p className="break-words text-sm font-medium text-[var(--ink)]">{selectedPoint.title}</p>
              <span
                className="shrink-0 border px-1.5 py-0.5 font-mono text-[10px] tracking-[0.1em]"
                style={{
                  color:
                    selectedStatus === "REPAIR"
                      ? "var(--warn)"
                      : selectedStatus === "HELD"
                        ? "var(--ok)"
                        : "var(--ochre)",
                  borderColor: "var(--hairline)",
                }}
              >
                {selectedStatus}
              </span>
              <p className="tabular font-mono text-[11px] text-[var(--muted)]">
                {Math.round(effective.projectedR * 100)}% retrievability
                {forecastDays > 0 ? ` · projected at +${forecastDays}d` : ""} · S ={" "}
                {selectedPoint.stabilityDays.toFixed(1)}d stability ·{" "}
                {selectedFloorDays > 0
                  ? `${selectedFloorDays.toFixed(1)}d until 70% floor`
                  : "Below 70% floor"}
              </p>
            </div>
            <Link
              href={selectedPoint.href}
              aria-label={`Open topic → ${selectedPoint.title} — Review →`}
              className="inline-flex min-h-10 shrink-0 items-center text-sm font-medium text-[var(--accent)] underline-offset-4 hover:underline"
            >
              Review →
            </Link>
          </div>
        ) : fresh ? (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="min-w-0 text-sm text-[var(--muted)]">
              Illustrative baseline. FIRe calibration starts after the first mastered topic. {masteredCount}/
              {totalNodes} charted.
            </p>
            <p className="tabular shrink-0 font-mono text-[11px] text-[var(--ink)]">
              R(+{forecastDays}d) {Math.round(freshR * 100)}% ·{" "}
              {freshFloorDays > 0 ? `${freshFloorDays.toFixed(1)}d until 70% floor` : "Below 70% floor"}
            </p>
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
