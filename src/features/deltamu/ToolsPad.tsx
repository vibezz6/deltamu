"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  evaluateFunctionAt,
  evaluateNumeric,
  sampleFunction,
  toExactFraction,
  type AngleUnit,
  type PlotPoint,
} from "./mathEval";
import type { GeneratedProblem } from "./types";

const controlClass =
  "inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] focus-visible:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:border-[var(--hairline)] disabled:bg-[var(--bg)] disabled:text-[var(--muted)] disabled:hover:border-[var(--hairline)]";

const accentControlClass =
  "inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--ink)] outline-none transition-colors hover:bg-[var(--surface)] focus-visible:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:border-[var(--hairline)] disabled:bg-[var(--bg)] disabled:text-[var(--muted)] disabled:hover:bg-[var(--bg)]";

const fieldClass =
  "mt-1 min-h-11 w-full min-w-0 max-w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 py-2.5 font-mono text-sm text-[var(--ink)] outline-none focus-visible:shadow-[var(--focus-ring)]";

const MAX_TAPE = 12;
const PLOT_W = 320;
const PLOT_H = 240;
const GRAPH_SAMPLES = 320;

interface TapeRow {
  id: number;
  expr: string;
  value: number;
}

interface PlotWindow {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

function squareWindow(limit: number): PlotWindow {
  return { xMin: -limit, xMax: limit, yMin: -limit, yMax: limit };
}

function trimNumeric(text: string): string {
  if (/[eE]/.test(text)) {
    return text
      .replace(/(\.\d*?)0+(e)/i, "$1$2")
      .replace(/\.e/i, "e")
      .replace(/e\+/i, "e");
  }
  if (!text.includes(".")) return text;
  return text.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}

function formatDecimal(value: number): string {
  if (!Number.isFinite(value)) return "undefined";
  const nearest = Math.round(value);
  if (Math.abs(value - nearest) < 1e-10) return String(nearest);
  return trimNumeric(value.toPrecision(10));
}

function formatValue(value: number, frac: boolean): string {
  return frac ? toExactFraction(value) : formatDecimal(value);
}

function formatTick(value: number): string {
  if (!Number.isFinite(value)) return "undefined";
  const rounded = Number(value.toPrecision(8));
  const nearest = Math.round(rounded);
  if (Math.abs(rounded - nearest) < 1e-8) return String(nearest);
  return String(rounded);
}

function toggleClass(pressed: boolean): string {
  return pressed
    ? "inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--ink)] outline-none focus-visible:shadow-[var(--focus-ring)]"
    : "inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]";
}

function tabClass(selected: boolean): string {
  return selected
    ? "inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--ink)] outline-none focus-visible:shadow-[var(--focus-ring)]"
    : "inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]";
}

export function ToolsPad({
  onUseAnswer,
  graphPreset,
}: {
  onUseAnswer?: (value: string) => void;
  graphPreset?: GeneratedProblem["graphPreset"];
}) {
  const [pane, setPane] = useState<"calc" | "graph">("calc");

  return (
    <div className="min-w-0 max-w-full">
      <div role="tablist" aria-label="Tool panes" className="flex max-w-full flex-wrap gap-1.5">
        <button
          type="button"
          role="tab"
          aria-selected={pane === "calc"}
          onClick={() => setPane("calc")}
          className={tabClass(pane === "calc")}
        >
          Calc
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={pane === "graph"}
          onClick={() => setPane("graph")}
          className={tabClass(pane === "graph")}
        >
          Graph
        </button>
      </div>
      <div hidden={pane !== "calc"} className="mt-3 min-w-0 max-w-full">
        <CalcPane onUseAnswer={onUseAnswer} />
      </div>
      <div hidden={pane !== "graph"} className="mt-3 min-w-0 max-w-full">
        <GraphPane graphPreset={graphPreset} />
      </div>
    </div>
  );
}

function CalcPane({ onUseAnswer }: { onUseAnswer?: (value: string) => void }) {
  const seq = useRef(0);
  const tapeRef = useRef<HTMLOListElement>(null);
  const [expr, setExpr] = useState("");
  const [angleUnit, setAngleUnit] = useState<AngleUnit>("deg");
  const [frac, setFrac] = useState(false);
  const [rows, setRows] = useState<TapeRow[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    const list = tapeRef.current;
    if (!list) return;
    list.scrollTop = list.scrollHeight;
  }, [rows]);

  function evaluate() {
    const result = evaluateNumeric(expr, { angleUnit });
    if (!result.ok) {
      setError(true);
      return;
    }
    seq.current += 1;
    const row: TapeRow = { id: seq.current, expr: expr.trim() || expr, value: result.value };
    setRows((current) => [...current, row].slice(-MAX_TAPE));
    setError(false);
  }

  function onExpressionKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || event.repeat || event.nativeEvent.isComposing) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    evaluate();
  }

  const latest = rows[rows.length - 1];

  return (
    <div className="min-w-0 max-w-full space-y-3">
      <div className="min-w-0 max-w-full">
        <label className="block min-w-0 max-w-full font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
          Expression
          <input
            aria-label="Expression"
            value={expr}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            onChange={(event) => {
              setExpr(event.target.value);
              setError(false);
            }}
            onKeyDown={onExpressionKeyDown}
            className={fieldClass}
          />
        </label>
      </div>
      <div className="flex min-w-0 max-w-full flex-wrap gap-1.5">
        <button type="button" onClick={evaluate} className={accentControlClass}>
          Evaluate
        </button>
        <button
          type="button"
          aria-pressed={frac}
          onClick={() => setFrac(true)}
          className={toggleClass(frac)}
        >
          Frac
        </button>
        <button
          type="button"
          aria-pressed={!frac}
          onClick={() => setFrac(false)}
          className={toggleClass(!frac)}
        >
          Dec
        </button>
        <button
          type="button"
          aria-pressed={angleUnit === "deg"}
          onClick={() => setAngleUnit("deg")}
          className={toggleClass(angleUnit === "deg")}
        >
          Deg
        </button>
        <button
          type="button"
          aria-pressed={angleUnit === "rad"}
          onClick={() => setAngleUnit("rad")}
          className={toggleClass(angleUnit === "rad")}
        >
          Rad
        </button>
      </div>
      {error ? (
        <p role="alert" className="min-w-0 max-w-full text-xs font-medium text-[var(--warn)]">
          Check expression
        </p>
      ) : null}
      <ol
        ref={tapeRef}
        aria-label="Calculator tape"
        className="max-h-40 min-w-0 max-w-full space-y-1 overflow-y-auto overflow-x-hidden"
      >
        {rows.map((row) => (
          <li
            key={row.id}
            className="tabular min-w-0 max-w-full break-all font-mono text-xs text-[var(--ink)]"
          >
            {row.expr} = {formatValue(row.value, frac)}
          </li>
        ))}
      </ol>
      <button
        type="button"
        disabled={!latest || !onUseAnswer}
        onClick={() => {
          if (!latest) return;
          onUseAnswer?.(formatValue(latest.value, frac));
        }}
        className={accentControlClass}
      >
        Use as answer
      </button>
    </div>
  );
}

function GraphPane({ graphPreset }: { graphPreset?: GeneratedProblem["graphPreset"] }) {
  const rawId = useId();
  const clipId = `plotclip${rawId.replace(/:/g, "")}`;
  const [view, setView] = useState<PlotWindow>(() => squareWindow(10));
  const [fx, setFx] = useState(graphPreset?.f ?? "");
  const [gx, setGx] = useState(graphPreset?.g ?? "");
  const [traceX, setTraceX] = useState(0);

  useEffect(() => {
    setTraceX((current) => Math.min(view.xMax, Math.max(view.xMin, current)));
  }, [view.xMin, view.xMax]);

  const traced = Math.min(view.xMax, Math.max(view.xMin, traceX));
  const fSample = useMemo(
    () => (fx.trim() ? sampleFunction(fx, { ...view, samples: GRAPH_SAMPLES, angleUnit: "rad" }) : null),
    [fx, view],
  );
  const gSample = useMemo(
    () => (gx.trim() ? sampleFunction(gx, { ...view, samples: GRAPH_SAMPLES, angleUnit: "rad" }) : null),
    [gx, view],
  );
  const at = fx.trim() ? evaluateFunctionAt(fx, traced, "rad") : null;
  const yText = !fx.trim() ? "—" : at && at.ok ? formatTick(at.y) : "undefined";
  const slopeText = !fx.trim() ? "—" : at && at.ok && at.slope !== null ? formatTick(at.slope) : "—";

  const xToSvg = (x: number) => ((x - view.xMin) / (view.xMax - view.xMin)) * PLOT_W;
  const yToSvg = (y: number) => ((view.yMax - y) / (view.yMax - view.yMin)) * PLOT_H;

  return (
    <div className="min-w-0 max-w-full space-y-3">
      <FunctionField label="f(x)" swatch="bg-[var(--accent)]" value={fx} onChange={setFx} invalid={Boolean(fx.trim()) && fSample?.ok === false} />
      <FunctionField label="g(x)" swatch="bg-[var(--ok)]" value={gx} onChange={setGx} invalid={Boolean(gx.trim()) && gSample?.ok === false} />
      <div className="flex min-w-0 max-w-full flex-wrap gap-1.5">
        <button type="button" onClick={() => setView(squareWindow(5))} className={controlClass}>
          Zoom in
        </button>
        <button type="button" onClick={() => setView(squareWindow(20))} className={controlClass}>
          Zoom out
        </button>
        <button type="button" onClick={() => setView(squareWindow(10))} className={controlClass}>
          Reset
        </button>
      </div>
      <div className="min-w-0 max-w-full overflow-hidden rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)]">
        <svg
          role="img"
          aria-label="Function graph"
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          overflow="hidden"
          className="block h-auto w-full min-w-0 max-w-full"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x="0" y="0" width={PLOT_W} height={PLOT_H} />
            </clipPath>
          </defs>
          <rect x="0" y="0" width={PLOT_W} height={PLOT_H} fill="var(--bg)" />
          <g clipPath={`url(#${clipId})`}>
            <Grid view={view} xToSvg={xToSvg} yToSvg={yToSvg} />
            <Curve segments={fSample?.ok ? fSample.segments : []} stroke="var(--accent)" xToSvg={xToSvg} yToSvg={yToSvg} />
            <Curve segments={gSample?.ok ? gSample.segments : []} stroke="var(--ok)" xToSvg={xToSvg} yToSvg={yToSvg} />
            {at?.ok && Number.isFinite(at.y) ? (
              <circle cx={xToSvg(traced)} cy={yToSvg(at.y)} r="3.5" fill="var(--accent)" />
            ) : null}
          </g>
        </svg>
      </div>
      <div className="min-w-0 max-w-full">
        <label className="block min-w-0 max-w-full font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
          Trace x
          <input
            type="range"
            aria-label="Trace x"
            min={view.xMin}
            max={view.xMax}
            step={view.xMax - view.xMin <= 10 ? 0.1 : view.xMax - view.xMin <= 20 ? 0.1 : 0.5}
            value={traced}
            onChange={(event) => {
              const raw = Number(event.target.value);
              if (!Number.isFinite(raw)) return;
              setTraceX(Math.min(view.xMax, Math.max(view.xMin, raw)));
            }}
            className="block h-10 w-full min-w-0 max-w-full cursor-pointer accent-[var(--accent)]"
          />
        </label>
      </div>
      <p className="tabular min-w-0 max-w-full break-all font-mono text-xs text-[var(--ink)]">
        ({formatTick(traced)}, {yText})
      </p>
      <p className="tabular min-w-0 max-w-full break-all font-mono text-xs text-[var(--muted)]">
        slope ≈ {slopeText}
      </p>
    </div>
  );
}

function FunctionField({
  label,
  swatch,
  value,
  onChange,
  invalid,
}: {
  label: "f(x)" | "g(x)";
  swatch: string;
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
}) {
  return (
    <div className="min-w-0 max-w-full">
      <label className="block min-w-0 max-w-full">
        <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
          <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${swatch}`} aria-hidden />
          {label}
        </span>
        <input
          aria-label={label}
          value={value}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            event.stopPropagation();
          }}
          className={fieldClass}
        />
      </label>
      {invalid ? (
        <p className="mt-1 min-w-0 max-w-full text-xs font-medium text-[var(--warn)]">Check expression</p>
      ) : null}
    </div>
  );
}

function Grid({
  view,
  xToSvg,
  yToSvg,
}: {
  view: PlotWindow;
  xToSvg: (x: number) => number;
  yToSvg: (y: number) => number;
}) {
  const xTicks = ticks(view.xMin, view.xMax);
  const yTicks = ticks(view.yMin, view.yMax);
  const axisY = yToSvg(0);
  const axisX = xToSvg(0);
  return (
    <g>
      {xTicks.map((tick) => (
        <line
          key={`vx${tick}`}
          x1={xToSvg(tick)}
          y1={0}
          x2={xToSvg(tick)}
          y2={PLOT_H}
          stroke="var(--hairline)"
          strokeWidth="1"
        />
      ))}
      {yTicks.map((tick) => (
        <line
          key={`hy${tick}`}
          x1={0}
          y1={yToSvg(tick)}
          x2={PLOT_W}
          y2={yToSvg(tick)}
          stroke="var(--hairline)"
          strokeWidth="1"
        />
      ))}
      {view.yMin <= 0 && view.yMax >= 0 ? (
        <line x1={0} y1={axisY} x2={PLOT_W} y2={axisY} stroke="var(--ink)" strokeWidth="1.25" />
      ) : null}
      {view.xMin <= 0 && view.xMax >= 0 ? (
        <line x1={axisX} y1={0} x2={axisX} y2={PLOT_H} stroke="var(--ink)" strokeWidth="1.25" />
      ) : null}
      {xTicks.map((tick) => {
        const px = xToSvg(tick);
        if (px <= 12 || px >= PLOT_W - 12) return null;
        return (
          <text
            key={`xl${tick}`}
            x={tick === 0 ? px + 5 : px}
            y={Math.min(PLOT_H - 4, Math.max(12, axisY - 4))}
            textAnchor={tick === 0 ? "start" : "middle"}
            fill="var(--muted)"
            fontSize="9"
          >
            {formatTick(tick)}
          </text>
        );
      })}
    </g>
  );
}

function Curve({
  segments,
  stroke,
  xToSvg,
  yToSvg,
}: {
  segments: PlotPoint[][];
  stroke: string;
  xToSvg: (x: number) => number;
  yToSvg: (y: number) => number;
}) {
  return (
    <g>
      {segments.map((segment, index) => {
        if (segment.length < 2) return null;
        const d = segment
          .map((point, pointIndex) => {
            const cmd = pointIndex === 0 ? "M" : "L";
            return `${cmd}${xToSvg(point.x).toFixed(2)} ${yToSvg(point.y).toFixed(2)}`;
          })
          .join(" ");
        return (
          <path
            key={`${stroke}-${index}`}
            d={d}
            fill="none"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
}

function ticks(min: number, max: number): number[] {
  const span = max - min;
  const step = span <= 10 ? 1 : span <= 20 ? 2 : 5;
  const start = Math.ceil((min - step * 1e-9) / step) * step;
  const out: number[] = [];
  for (let value = start; value <= max + step * 1e-9; value += step) {
    out.push(Math.round(value * 1e6) / 1e6);
  }
  return out;
}
