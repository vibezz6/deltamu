"use client";

import { useEffect, useRef, useState } from "react";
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

const FORECAST_PRESETS = [0, 3, 7, 14] as const;
const SCRUB_TICKS = [0, 3, 7, 14] as const;
const X_TICKS = [0, 1, 3, 7, 14, 30] as const;
const PAD_L = 52;
const PAD_R = 24;
const AXIS_T = 18;
const LOG_SPAN = Math.log1p(30);

function heightForWidth(width: number): number {
  return width >= 640 ? 220 : 190;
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

const MONO = "var(--font-jetbrains-mono), ui-monospace, monospace";

/**
 * Ebbinghaus / FIRe curve R(t) = e^(-t/S) from 0d to 30d.
 * True 1:1 pixel coordinates measured from the container (no stretched SVG),
 * with a log-like x-axis so 0d-4d concepts spread across the plot.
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
  onHoverChange,
}: {
  points: RetentionPoint[];
  modelStability: number;
  masteredCount: number;
  totalNodes: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Kept for caller compatibility; the chart now uses true 1:1 sizing. */
  compact?: boolean;
  forecastDays?: number;
  onForecastDaysChange?: (days: number) => void;
  onHoverChange?: (id: string | null) => void;
}) {
  const [internalForecastDays, setInternalForecastDays] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const forecastDays = Math.min(14, Math.max(0, forecastDaysProp ?? internalForecastDays));
  const setForecastDays = (days: number) => {
    const clamped = Math.min(14, Math.max(0, days));
    if (forecastDaysProp === undefined) setInternalForecastDays(clamped);
    onForecastDaysChange?.(clamped);
  };
  const setHovered = (id: string | null) => {
    setHoveredId(id);
    onHoverChange?.(id);
  };

  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(960);
  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      if (width > 0) setContainerWidth(Math.round(width));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const width = Math.max(280, containerWidth);
  const height = heightForWidth(width);
  const axisB = height - 30;
  const plotW = width - PAD_L - PAD_R;

  const xOf = (days: number): number => {
    const t = Math.min(30, Math.max(0, days));
    return PAD_L + (Math.log1p(t) / LOG_SPAN) * plotW;
  };
  const yOf = (retrievability: number): number => {
    const r = Math.min(1, Math.max(0, retrievability));
    return AXIS_T + (1 - r) * (axisB - AXIS_T);
  };
  const curvePath = (stabilityDays: number): string => {
    const stability = Math.max(1, stabilityDays);
    let path = "";
    for (let i = 0; i <= 60; i += 1) {
      const day = Math.expm1((i / 60) * LOG_SPAN);
      const x = xOf(day).toFixed(1);
      const y = yOf(Math.exp(-day / stability)).toFixed(1);
      path += `${i === 0 ? "M" : "L"}${x} ${y} `;
    }
    return path.trim();
  };

  const floorY = yOf(0.7);
  const levels = [1, 0.5, 0];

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
        .some((other) => Math.hypot(candidate.x - other.x, candidate.y - other.y) < 16);
      if (!clashes) {
        placed[i]!.x = Math.min(width - PAD_R - 6, Math.max(PAD_L + 4, candidate.x));
        placed[i]!.y = Math.min(axisB - 6, Math.max(AXIS_T + 4, candidate.y));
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
  const thumbPct = (forecastDays / 14) * 100;

  return (
    <div className={compact ? "flex min-w-0 flex-col gap-2" : "flex min-w-0 flex-col gap-3"}>
      <div
        role="region"
        aria-label="Forecast horizon"
        className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2"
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
        <div className="relative h-9 min-w-[140px] flex-1" data-testid="forecast-scrubber">
          <input
            id="forecast-horizon-range"
            type="range"
            min={0}
            max={14}
            step={1}
            value={forecastDays}
            aria-label="Forecast horizon days"
            onChange={(event) => setForecastDays(Number(event.target.value))}
            className="peer absolute inset-0 h-9 w-full cursor-pointer opacity-0 outline-none"
          />
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2" style={{ backgroundColor: "var(--hairline)" }} />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-1/2 h-[2px] -translate-y-1/2"
            style={{ width: `${thumbPct}%`, backgroundColor: "var(--accent)" }}
          />
          {SCRUB_TICKS.map((day) => (
            <span
              key={day}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 h-2 w-px -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${(day / 14) * 100}%`, backgroundColor: "var(--muted)" }}
            />
          ))}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 h-[14px] w-[10px] -translate-x-1/2 -translate-y-1/2 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--accent)]"
            style={{ left: `${thumbPct}%`, backgroundColor: "var(--accent)", border: "1px solid var(--hairline)" }}
          />
        </div>
        <p
          data-testid="forecast-summary"
          className="tabular shrink-0 border border-[var(--hairline)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--ink)]"
        >
          {forecastSummary}
        </p>
      </div>

      <div ref={containerRef} className="relative w-full min-w-0" style={{ height }}>
        <svg
          role="img"
          aria-label="FIRe retention and decay horizon"
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          className="block"
        >
          {levels.map((level) => (
            <line
              key={level}
              x1={PAD_L}
              x2={width - PAD_R}
              y1={yOf(level)}
              y2={yOf(level)}
              stroke="var(--hairline)"
              strokeWidth="1"
            />
          ))}
          <line
            x1={PAD_L}
            x2={width - PAD_R}
            y1={floorY}
            y2={floorY}
            stroke="var(--muted)"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <text
            x={width - PAD_R}
            y={floorY - 8}
            textAnchor="end"
            fill="var(--muted)"
            fontSize="10"
            fontFamily={MONO}
          >
            70% FLOOR
          </text>
          <text x={PAD_L - 8} y={yOf(1) + 4} textAnchor="end" fill="var(--muted)" fontSize="10" fontFamily={MONO}>
            100%
          </text>
          <text x={PAD_L - 8} y={yOf(0.7) + 4} textAnchor="end" fill="var(--muted)" fontSize="10" fontFamily={MONO}>
            70%
          </text>
          <text x={PAD_L - 8} y={yOf(0.5) + 4} textAnchor="end" fill="var(--muted)" fontSize="10" fontFamily={MONO}>
            50%
          </text>
          <text x={PAD_L - 8} y={yOf(0) + 4} textAnchor="end" fill="var(--muted)" fontSize="10" fontFamily={MONO}>
            0%
          </text>
          {X_TICKS.map((day) => (
            <g key={`tick-${day}`}>
              <line x1={xOf(day)} x2={xOf(day)} y1={AXIS_T} y2={axisB} stroke="var(--hairline)" strokeWidth="1" />
              <text
                x={xOf(day)}
                y={axisB + 18}
                textAnchor="middle"
                fill="var(--muted)"
                fontSize="10"
                fontFamily={MONO}
              >
                {day}d
              </text>
            </g>
          ))}
          {forecastDays > 0 ? (
            <line
              x1={xOf(forecastDays)}
              x2={xOf(forecastDays)}
              y1={AXIS_T}
              y2={axisB}
              stroke="var(--accent)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          ) : null}
          <path d={curvePath(modelStability)} fill="none" stroke="var(--accent)" strokeWidth="2.25" strokeLinecap="round" />
          {effective ? (
            <g aria-hidden="true">
              <line x1={effective.x} x2={effective.x} y1={effective.y} y2={axisB} stroke="var(--muted)" strokeWidth="1" strokeDasharray="3 3" />
              <line x1={PAD_L} x2={effective.x} y1={effective.y} y2={effective.y} stroke="var(--muted)" strokeWidth="1" strokeDasharray="3 3" />
              <circle cx={effective.x} cy={effective.y} r="11" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
              <circle cx={effective.x} cy={effective.y} r="17" fill="none" stroke="var(--accent)" strokeWidth="1" strokeDasharray="2 3" />
            </g>
          ) : null}
          {fresh ? (
            <g aria-hidden="true">
              <line x1={freshMarkerX} x2={freshMarkerX} y1={freshMarkerY} y2={axisB} stroke="var(--accent)" strokeWidth="1" strokeDasharray="3 3" />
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
              onMouseEnter={() => setHovered(point.id)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(point.id)}
              onBlur={() => setHovered(null)}
              className="absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
              style={{ left: x, top: y }}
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
