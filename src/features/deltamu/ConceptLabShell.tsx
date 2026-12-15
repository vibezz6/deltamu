"use client";

import type { ReactNode } from "react";
import { RotateCcw } from "lucide-react";

interface ConceptLabShellProps {
  title: string;
  statusText: string;
  statusTone?: "neutral" | "accent" | "ok" | "warn";
  onReset: () => void;
  visual: ReactNode;
  controls: ReactNode;
  readout: ReactNode;
}

const TONE_CLASS: Record<NonNullable<ConceptLabShellProps["statusTone"]>, string> = {
  neutral: "text-[var(--muted)]",
  accent: "text-[var(--accent)]",
  ok: "text-[var(--ok)]",
  warn: "text-[var(--warn)]",
};

/**
 * Whisper-Clean Atelier container for DeltaMu's interactive Concept Labs.
 * Uses only semantic CSS variables and collapses cleanly down to 375px.
 */
export function ConceptLabShell({
  title,
  statusText,
  statusTone = "neutral",
  onReset,
  visual,
  controls,
  readout,
}: ConceptLabShellProps) {
  return (
    <div
      role="region"
      aria-label={`Interactive lab: ${title}`}
      className="mt-4 min-w-0 max-w-full rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[var(--sheet-shadow)] sm:p-5"
    >
      <div className="min-w-0 space-y-1">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="min-w-0 font-mono text-[10px] uppercase leading-snug tracking-[0.14em] text-[var(--muted)]">
              <span>Interactive Lab · </span>
              <span className="atelier-serif text-sm font-normal normal-case tracking-tight text-[var(--ink)]">
                {title}
              </span>
            </p>
            <p className={`tabular mt-0.5 text-xs font-medium ${TONE_CLASS[statusTone]}`}>
              {statusText}
            </p>
          </div>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:items-start">
        <div className="min-w-0 max-w-full overflow-hidden rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3">
          {visual}
        </div>

        <div className="min-w-0 max-w-full space-y-3">
          <div className="@container min-w-0 max-w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-3">
            {readout}
          </div>
          <div className="min-w-0 max-w-full space-y-1">{controls}</div>
        </div>
      </div>
    </div>
  );
}

interface LabSliderProps {
  id: string;
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (next: number) => void;
}

export function LabSlider({
  id,
  label,
  valueText,
  min,
  max,
  step,
  value,
  onChange,
}: LabSliderProps) {
  const span = max - min;
  const pct = span > 0 ? Math.max(0, Math.min(100, ((value - min) / span) * 100)) : 0;

  return (
    <div className="min-w-0 max-w-full">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <label htmlFor={id} className="font-mono text-[11px] font-medium text-[var(--ink)]">
          {label}
        </label>
        <span className="tabular font-mono text-xs font-semibold text-[var(--accent)]">
          {valueText}
        </span>
      </div>
      <div className="relative flex h-11 w-full min-w-0 items-center">
        <div className="pointer-events-none relative h-1 w-full rounded-full bg-[var(--hairline)]">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-[var(--accent)]"
            style={{ width: `${pct}%` }}
          />
        </div>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={valueText}
          onChange={(event) => {
            const parsed = Number(event.target.value);
            if (Number.isFinite(parsed)) onChange(parsed);
          }}
          className="peer absolute inset-0 h-11 w-full cursor-pointer opacity-0"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--surface)] bg-[var(--accent)] ring-1 ring-[var(--accent)] transition-transform peer-focus-visible:scale-110 peer-focus-visible:shadow-[var(--focus-ring)]"
          style={{ left: `${pct}%` }}
        />
      </div>
    </div>
  );
}

interface LabPresetButtonProps {
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}

export function LabPresetButton({ active = false, onClick, children }: LabPresetButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        active
          ? "inline-flex min-h-11 items-center whitespace-nowrap rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 font-mono text-xs font-semibold text-[var(--accent-text)]"
          : "inline-flex min-h-11 items-center whitespace-nowrap rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
      }
    >
      {children}
    </button>
  );
}

interface LabMetricRowProps {
  items: Array<{
    label: string;
    value: ReactNode;
    tone?: "ink" | "accent" | "ok" | "warn";
  }>;
}

export function LabMetricRow({ items }: LabMetricRowProps) {
  return (
    <dl className="mt-2 grid grid-cols-1 gap-x-3 gap-y-2 border-t border-[var(--hairline)] pt-2 @[16rem]:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="whitespace-normal break-words font-mono text-[11px] text-[var(--muted)]">
            {item.label}
          </dt>
          <dd
            className={[
              "tabular mt-0.5 whitespace-normal break-words font-mono text-xs font-semibold",
              item.tone === "accent"
                ? "text-[var(--accent)]"
                : item.tone === "ok"
                  ? "text-[var(--ok)]"
                  : item.tone === "warn"
                    ? "text-[var(--warn)]"
                    : "text-[var(--ink)]",
            ].join(" ")}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface SvgGridProps {
  width: number;
  height: number;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  xStep?: number;
  yStep?: number;
  xToSvg: (x: number) => number;
  yToSvg: (y: number) => number;
}

export function SvgPlotGrid({
  width,
  height,
  xMin,
  xMax,
  yMin,
  yMax,
  xStep = 1,
  yStep = 1,
  xToSvg,
  yToSvg,
}: SvgGridProps) {
  const xs: number[] = [];
  for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax + 1e-9; x += xStep) {
    xs.push(Math.round(x * 1e4) / 1e4);
  }
  const ys: number[] = [];
  for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax + 1e-9; y += yStep) {
    ys.push(Math.round(y * 1e4) / 1e4);
  }
  const axisX = xToSvg(0);
  const axisY = yToSvg(0);

  return (
    <g>
      {xs.map((x) => (
        <line
          key={`gx-${x}`}
          x1={xToSvg(x).toFixed(1)}
          y1={0}
          x2={xToSvg(x).toFixed(1)}
          y2={height}
          stroke="var(--hairline)"
          strokeWidth={0.8}
        />
      ))}
      {ys.map((y) => (
        <line
          key={`gy-${y}`}
          x1={0}
          y1={yToSvg(y).toFixed(1)}
          x2={width}
          y2={yToSvg(y).toFixed(1)}
          stroke="var(--hairline)"
          strokeWidth={0.8}
        />
      ))}
      {yMin <= 0 && yMax >= 0 ? (
        <line
          x1={0}
          y1={axisY.toFixed(1)}
          x2={width}
          y2={axisY.toFixed(1)}
          stroke="var(--ink)"
          strokeWidth={1.25}
          strokeOpacity={0.7}
        />
      ) : null}
      {xMin <= 0 && xMax >= 0 ? (
        <line
          x1={axisX.toFixed(1)}
          y1={0}
          x2={axisX.toFixed(1)}
          y2={height}
          stroke="var(--ink)"
          strokeWidth={1.25}
          strokeOpacity={0.7}
        />
      ) : null}
    </g>
  );
}
