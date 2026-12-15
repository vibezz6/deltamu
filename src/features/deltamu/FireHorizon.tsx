"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { REVIEW_RETRIEVABILITY_FLOOR } from "./mastery";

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
const X_TICKS = [0, 1, 3, 7, 14, 30] as const;
const PAD_L = 42;
const PAD_R = 16;
const AXIS_T = 12;
const LOG_SPAN = Math.log1p(30);

function heightForWidth(width: number): number {
  return width >= 420 ? 156 : 144;
}

/** Projected retrievability after scrubbing the forecast forward. */
export function projectRetention(point: RetentionPoint, forecastDays: number): number {
  const projectedElapsed = point.elapsedDays + forecastDays;
  return Math.exp(-projectedElapsed / Math.max(1, point.stabilityDays));
}

export function retentionStatus(
  point: RetentionPoint,
  projectedR: number,
): "REPAIR" | "DUE" | "AT RISK" | "HELD" {
  if (point.kind === "repair") return "REPAIR";
  if (projectedR < REVIEW_RETRIEVABILITY_FLOOR) return point.kind === "due" ? "DUE" : "AT RISK";
  if (point.kind === "due") return "DUE";
  return "HELD";
}

function statusLabel(status: "REPAIR" | "DUE" | "AT RISK" | "HELD"): string {
  if (status === "REPAIR") return "Needs repair";
  if (status === "DUE") return "Due";
  if (status === "AT RISK") return "Fading";
  return "Held";
}

function dotFill(point: RetentionPoint, projectedR: number): string {
  if (point.kind === "repair") return "var(--warn)";
  if (projectedR < REVIEW_RETRIEVABILITY_FLOOR || point.kind === "due") return "var(--ochre)";
  return "var(--ok)";
}

const MONO = "var(--font-jetbrains-mono), ui-monospace, monospace";

/**
 * Minimalist Ebbinghaus / FIRe memory curve R(t) = e^(-t/S) from 0d to 30d.
 * True 1:1 pixel coordinates measured from the container, log-spaced x-axis,
 * soft sakura-pink curve, subtle 70% dashed floor, and quiet hover readout.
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
  hoveredId: hoveredIdProp,
}: {
  points: RetentionPoint[];
  modelStability: number;
  masteredCount: number;
  totalNodes: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Kept for caller compatibility. */
  compact?: boolean;
  forecastDays?: number;
  onForecastDaysChange?: (days: number) => void;
  onHoverChange?: (id: string | null) => void;
  hoveredId?: string | null;
}) {
  const [internalForecastDays, setInternalForecastDays] = useState(0);
  const [internalHoveredId, setInternalHoveredId] = useState<string | null>(null);
  const hoveredId = hoveredIdProp ?? internalHoveredId;
  const forecastDays = Math.min(14, Math.max(0, forecastDaysProp ?? internalForecastDays));

  const setForecastDays = (days: number) => {
    const clamped = Math.min(14, Math.max(0, days));
    if (forecastDaysProp === undefined) setInternalForecastDays(clamped);
    onForecastDaysChange?.(clamped);
  };

  const setHovered = (id: string | null) => {
    setInternalHoveredId(id);
    onHoverChange?.(id);
  };

  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(520);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const initial = Math.round(node.getBoundingClientRect().width);
    if (initial > 0) setContainerWidth(initial);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      if (width > 0) setContainerWidth(Math.round(width));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const width = Math.max(260, containerWidth);
  const height = heightForWidth(width);
  const axisB = height - 24;
  const plotW = width - PAD_L - PAD_R;

  const xOf = (days: number): number => {
    const t = Math.min(30, Math.max(0, days));
    return PAD_L + (Math.log1p(t) / LOG_SPAN) * plotW;
  };
  const yOf = (rValue: number): number => {
    const r = Math.min(1, Math.max(0, rValue));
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

  const floorY = yOf(REVIEW_RETRIEVABILITY_FLOOR);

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

  // Deterministic anti-overlap nudge so nearby points stay selectable.
  const spiral: Array<[number, number]> = [
    [0, 0],
    [14, -10],
    [-14, -10],
    [14, 10],
    [-14, 10],
    [22, 0],
    [-22, 0],
    [0, -14],
    [0, 14],
  ];
  for (let i = 0; i < placed.length; i += 1) {
    for (const [ox, oy] of spiral) {
      const candidate = { x: placed[i]!.x + ox, y: placed[i]!.y + oy };
      const clashes = placed
        .slice(0, i)
        .some((other) => Math.hypot(candidate.x - other.x, candidate.y - other.y) < 14);
      if (!clashes) {
        placed[i]!.x = Math.min(width - PAD_R - 6, Math.max(PAD_L + 4, candidate.x));
        placed[i]!.y = Math.min(axisB - 6, Math.max(AXIS_T + 4, candidate.y));
        break;
      }
    }
  }

  const fresh = points.length === 0;
  const freshR = Math.exp(-forecastDays / Math.max(1, modelStability));
  const avgHeldPct = fresh
    ? Math.round(freshR * 100)
    : Math.round(
        (placed.reduce((sum, item) => sum + item.projectedR, 0) / placed.length) * 100,
      );

  const effectiveId =
    (hoveredId && points.some((point) => point.id === hoveredId) ? hoveredId : null) ??
    (points.some((point) => point.id === selectedId) ? selectedId : null) ??
    points[0]?.id ??
    null;
  const effective = placed.find(({ point }) => point.id === effectiveId) ?? null;
  const selectedPoint = effective?.point ?? null;
  const selectedStatus = effective ? retentionStatus(effective.point, effective.projectedR) : null;

  const freshMarkerX = xOf(forecastDays);
  const freshMarkerY = yOf(freshR);

  return (
    <div className={compact ? "flex min-w-0 flex-col gap-3" : "flex min-w-0 flex-col gap-3.5"}>
      <div
        role="region"
        aria-label="Forecast horizon"
        className="flex min-w-0 flex-wrap items-center justify-between gap-2"
      >
        <div className="inline-flex items-center gap-1 rounded-[var(--radius)] bg-[var(--surface-2)] p-0.5 border border-[var(--hairline)]">
          {FORECAST_PRESETS.map((days) => {
            const active = forecastDays === days;
            return (
              <button
                key={days}
                type="button"
                aria-pressed={active}
                onClick={() => setForecastDays(days)}
                className={
                  active
                    ? "inline-flex min-h-7 items-center rounded-[6px] bg-[var(--surface)] px-2.5 font-mono text-[11px] font-medium text-[var(--accent-text)] shadow-2xs outline-none"
                    : "inline-flex min-h-7 items-center rounded-[6px] px-2.5 font-mono text-[11px] text-[var(--muted)] outline-none transition-colors hover:text-[var(--ink)]"
                }
              >
                {days === 0 ? "Today" : `+${days}d`}
              </button>
            );
          })}
        </div>

        <p
          data-testid="forecast-summary"
          className="tabular font-mono text-xs text-[var(--muted)]"
        >
          <span className="font-semibold text-[var(--ink)]">{avgHeldPct}% held</span>
          {forecastDays > 0 ? <span> · at +{forecastDays}d</span> : null}
        </p>
      </div>

      <div ref={containerRef} className="relative w-full min-w-0 overflow-hidden" style={{ height }}>
        <svg
          role="img"
          aria-label="Memory retention curve"
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          className="block"
        >
          <defs>
            <linearGradient id="fire-area-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--accent)" stopOpacity="0.16" />
              <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
            </linearGradient>
          </defs>

          <rect
            x={PAD_L}
            y={AXIS_T}
            width={plotW}
            height={axisB - AXIS_T}
            rx={8}
            fill="var(--surface-2)"
            stroke="var(--hairline)"
            strokeWidth="1"
          />

          <line
            x1={PAD_L}
            x2={width - PAD_R}
            y1={floorY}
            y2={floorY}
            stroke="var(--muted)"
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray="4 4"
          />

          <text
            x={PAD_L - 8}
            y={yOf(1) + 4}
            textAnchor="end"
            fill="var(--muted)"
            fontSize="10"
            fontFamily={MONO}
          >
            100%
          </text>
          <text
            x={PAD_L - 8}
            y={floorY + 3}
            textAnchor="end"
            fill="var(--accent-text)"
            fontSize="10"
            fontFamily={MONO}
          >
            {Math.round(REVIEW_RETRIEVABILITY_FLOOR * 100)}%
          </text>
          <text
            x={PAD_L - 8}
            y={yOf(0) + 3}
            textAnchor="end"
            fill="var(--muted)"
            fontSize="10"
            fontFamily={MONO}
          >
            0%
          </text>

          {X_TICKS.map((day) => (
            <text
              key={`tick-${day}`}
              x={xOf(day)}
              y={axisB + 15}
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="10"
              fontFamily={MONO}
            >
              {day}d
            </text>
          ))}

          {forecastDays > 0 ? (
            <line
              x1={xOf(forecastDays)}
              x2={xOf(forecastDays)}
              y1={AXIS_T}
              y2={axisB}
              stroke="var(--accent)"
              strokeOpacity="0.45"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          ) : null}

          <path
            d={`${curvePath(modelStability)} L${xOf(30).toFixed(1)} ${axisB} L${PAD_L} ${axisB} Z`}
            fill="url(#fire-area-gradient)"
            stroke="none"
          />
          <path
            d={curvePath(modelStability)}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.25"
            strokeLinecap="round"
          />

          {effective ? (
            <circle
              cx={effective.x}
              cy={effective.y}
              r="9"
              fill="none"
              stroke="var(--accent)"
              strokeOpacity="0.45"
              strokeWidth="1.5"
              aria-hidden="true"
            />
          ) : null}

          {fresh ? (
            <g aria-hidden="true">
              <circle
                cx={freshMarkerX}
                cy={freshMarkerY}
                r="8"
                fill="var(--accent-soft)"
                stroke="var(--accent)"
                strokeWidth="1.25"
              />
              <circle cx={freshMarkerX} cy={freshMarkerY} r="3.5" fill="var(--accent)" />
            </g>
          ) : null}

          {placed.map(({ point, projectedR, x, y }) => (
            <circle
              key={point.id}
              cx={x}
              cy={y}
              r={effectiveId === point.id ? 5 : 4}
              fill={dotFill(point, projectedR)}
              stroke="var(--surface)"
              strokeWidth="1.75"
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
              aria-label={`${point.title}, ${pct}% held`}
              onClick={() => onSelect(point.id)}
              onMouseEnter={() => setHovered(point.id)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(point.id)}
              onBlur={() => setHovered(null)}
              className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              style={{ left: x, top: y }}
            />
          );
        })}
      </div>

      <div
        className="min-w-0 pt-0.5"
        role="region"
        aria-live="polite"
        aria-label="Retention readout"
      >
        {selectedPoint && effective && selectedStatus ? (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="truncate font-medium text-[var(--ink)]">{selectedPoint.title}</span>
              <span
                className="shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px]"
                style={{
                  backgroundColor: "var(--surface-2)",
                  color:
                    selectedStatus === "REPAIR"
                      ? "var(--warn)"
                      : selectedStatus === "HELD"
                        ? "var(--ok)"
                        : "var(--ochre)",
                }}
              >
                {statusLabel(selectedStatus)} · {Math.round(effective.projectedR * 100)}%
              </span>
            </div>
            <Link
              href={selectedPoint.href}
              className="shrink-0 font-medium text-[var(--accent-text)] underline-offset-4 hover:underline"
            >
              Review →
            </Link>
          </div>
        ) : (
          <p className="text-xs text-[var(--muted)]">
            Illustrative curve · {masteredCount} of {totalNodes} topics mastered
          </p>
        )}
      </div>
    </div>
  );
}
