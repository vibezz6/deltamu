"use client";

import { useId, useMemo, useState } from "react";
import { MathText } from "@/features/stem/desk/StemMath";
import {
  analyzeFractionBars,
  analyzeNumberLine,
  analyzeRatioTape,
  analyzeSystemsLines,
  applyBalanceOp,
  formatLabNum,
  initialBalance,
  type BalanceOp,
  type BalanceState,
  type RatioTapeAnalysis,
  type RatioTapeMode,
} from "./conceptLabMath";
import {
  ConceptLabShell,
  LabMetricRow,
  LabPresetButton,
  SvgPlotGrid,
  LabSlider,
} from "./ConceptLabShell";

const LAB_SVG_CLASS = "block h-auto max-h-[240px] w-full min-w-0 max-w-full";

function SvgLabel({
  x,
  y,
  children,
  anchor = "middle",
  tone = "ink",
}: {
  x: number;
  y: number;
  children: string;
  anchor?: "start" | "middle" | "end";
  tone?: "ink" | "muted";
}) {
  if (!children) return null;
  return (
    <text
      x={x.toFixed(1)}
      y={y.toFixed(1)}
      textAnchor={anchor}
      dominantBaseline="central"
      className={`${tone === "muted" ? "fill-[var(--muted)]" : "fill-[var(--ink)]"} font-mono text-[11px]`}
    >
      {children}
    </text>
  );
}

function fractionStart(nodeId: string): { n: number; d: number; k: number } {
  if (nodeId === "fraction-add-sub") return { n: 1, d: 3, k: 4 };
  if (nodeId === "fraction-mul-div") return { n: 2, d: 3, k: 3 };
  return { n: 1, d: 2, k: 2 };
}

function lineStart(nodeId: string): { start: number; jump: number } {
  if (nodeId === "signed-arithmetic") return { start: 5, jump: -8 };
  return { start: -4, jump: 7 };
}

function ratioStart(nodeId: string): { mode: RatioTapeMode; a: number; b: number; scale: number } {
  if (nodeId === "percent-basics") return { mode: "percent", a: 15, b: 80, scale: 1 };
  if (nodeId === "percent-change") return { mode: "change", a: -20, b: 50, scale: 1 };
  if (nodeId === "proportions") return { mode: "ratio", a: 5, b: 8, scale: 4 };
  return { mode: "ratio", a: 2, b: 3, scale: 4 };
}

function balanceStart(nodeId: string): { a: number; b: number; c: number } {
  if (nodeId === "one-step-equations") return { a: 1, b: 9, c: 14 };
  if (nodeId === "multi-step-equations") return { a: -2, b: 10, c: 4 };
  return { a: 3, b: -5, c: 16 };
}

export function FractionBarsLab({ nodeId }: { nodeId: string }) {
  const seed = fractionStart(nodeId);
  const [n, setN] = useState(seed.n);
  const [d, setD] = useState(seed.d);
  const [k, setK] = useState(seed.k);
  const info = useMemo(() => analyzeFractionBars(n, d, k), [n, d, k]);

  return (
    <ConceptLabShell
      title="Fraction Bars"
      statusText={info.statusLabel}
      statusTone="accent"
      onReset={() => {
        setN(seed.n);
        setD(seed.d);
        setK(seed.k);
      }}
      visual={
        <svg
          viewBox="0 0 320 136"
          role="img"
          aria-label={`Fraction bar showing ${info.n} of ${info.d} equal parts, equivalent to ${info.scaledN} of ${info.scaledD}`}
          className={LAB_SVG_CLASS}
          fill="none"
        >
          <FractionRow y={12} parts={info.d} filled={info.n} label={`${info.n}/${info.d}`} tone="accent" />
          <FractionRow
            y={74}
            parts={info.scaledD}
            filled={info.scaledN}
            label={`${info.scaledN}/${info.scaledD}`}
            tone="ok"
          />
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.equationLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "Value", value: formatLabNum(info.value, 3), tone: "accent" },
              { label: "Lowest terms", value: `${info.reducedN}/${info.reducedD}`, tone: "ok" },
              { label: "Pieces", value: `${info.n} of ${info.d}` },
              { label: "Scale k", value: String(info.k) },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-frac-n"
            label="Numerator"
            valueText={String(info.n)}
            min={0}
            max={Math.max(d, 1)}
            step={1}
            value={Math.min(n, d)}
            onChange={(next) => setN(Math.max(0, Math.min(d, Math.round(next))))}
          />
          <LabSlider
            id="lab-frac-d"
            label="Denominator"
            valueText={String(info.d)}
            min={1}
            max={12}
            step={1}
            value={d}
            onChange={(next) => {
              const dNext = Math.max(1, Math.min(12, Math.round(next)));
              setD(dNext);
              setN((current) => Math.max(0, Math.min(dNext, current)));
            }}
          />
          <LabSlider
            id="lab-frac-k"
            label="Scale (k)"
            valueText={String(info.k)}
            min={1}
            max={6}
            step={1}
            value={k}
            onChange={(next) => setK(Math.max(1, Math.min(6, Math.round(next))))}
          />
        </>
      }
    />
  );
}

function FractionRow({
  y,
  parts,
  filled,
  label,
  tone,
}: {
  y: number;
  parts: number;
  filled: number;
  label: string;
  tone: "accent" | "ok";
}) {
  const padX = 16;
  const inner = 320 - padX * 2;
  const barH = 28;
  const cellW = inner / Math.max(parts, 1);
  const dense = parts > 16;
  const ink = tone === "ok" ? "var(--ok)" : "var(--accent)";
  return (
    <g>
      {Array.from({ length: parts }, (_, index) => {
        const shaded = index < filled;
        const inset = dense ? 0.15 : 0.55;
        return (
          <rect
            key={`${y}-cell-${index}`}
            x={(padX + index * cellW + inset).toFixed(2)}
            y={y}
            width={Math.max(cellW - inset * 2, 0.3).toFixed(2)}
            height={barH}
            fill={shaded ? ink : "var(--surface)"}
            stroke={shaded ? ink : "var(--hairline)"}
            strokeWidth={dense ? 0.45 : 1}
          />
        );
      })}
      <SvgLabel x={160} y={y + barH + 14}>
        {label}
      </SvgLabel>
    </g>
  );
}

export function NumberLineLab({ nodeId }: { nodeId: string }) {
  const seed = lineStart(nodeId);
  const [start, setStart] = useState(seed.start);
  const [jump, setJump] = useState(seed.jump);
  const info = useMemo(() => analyzeNumberLine(start, jump), [start, jump]);

  const width = 320;
  const height = 124;
  const pad = 28;
  const axisY = 84;
  const span = info.max - info.min || 1;
  const xOf = (value: number) => pad + ((value - info.min) / span) * (width - 2 * pad);
  const ticks: number[] = [];
  for (let tick = Math.ceil(info.min); tick <= Math.floor(info.max); tick += 1) ticks.push(tick);
  const x1 = xOf(info.start);
  const x2 = xOf(info.landing);
  const hopY = axisY - 14;
  const lift = Math.max(16, Math.min(30, Math.abs(x2 - x1) * 0.28));
  const direction = x2 >= x1 ? 1 : -1;
  const showArrow = Math.abs(x2 - x1) >= 12;

  return (
    <ConceptLabShell
      title="Number Line"
      statusText={info.statusLabel}
      statusTone={info.crossesZero || info.landing === 0 ? "ok" : "accent"}
      onReset={() => {
        setStart(seed.start);
        setJump(seed.jump);
      }}
      visual={
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Number line from ${info.min} to ${info.max}, jump from ${info.start} to ${info.landing}`}
          className={LAB_SVG_CLASS}
          fill="none"
        >
          <line x1={pad} y1={axisY} x2={width - pad} y2={axisY} stroke="var(--ink)" strokeWidth={1.5} />
          {info.jump !== 0 ? (
            <line
              x1={x1.toFixed(1)}
              y1={axisY}
              x2={x2.toFixed(1)}
              y2={axisY}
              stroke="var(--accent)"
              strokeWidth={3}
            />
          ) : null}
          {ticks.map((tick) => {
            const origin = tick === 0;
            return (
              <line
                key={`tick-${tick}`}
                x1={xOf(tick).toFixed(1)}
                y1={axisY - (origin ? 8 : 4)}
                x2={xOf(tick).toFixed(1)}
                y2={axisY + (origin ? 8 : 4)}
                stroke={origin && info.crossesZero ? "var(--ok)" : "var(--muted)"}
                strokeWidth={origin ? 1.6 : 1}
              />
            );
          })}
          <SvgLabel x={xOf(0)} y={axisY + 18}>
            0
          </SvgLabel>
          {info.jump !== 0 ? (
            <path
              d={`M ${x1.toFixed(1)} ${hopY.toFixed(1)} Q ${((x1 + x2) / 2).toFixed(1)} ${(hopY - lift).toFixed(1)} ${x2.toFixed(1)} ${hopY.toFixed(1)}`}
              stroke="var(--accent)"
              strokeWidth={1.75}
            />
          ) : null}
          {showArrow ? (
            <polygon
              points={`${x2.toFixed(1)},${hopY.toFixed(1)} ${(x2 - direction * 7).toFixed(1)},${(hopY - 3.5).toFixed(1)} ${(x2 - direction * 7).toFixed(1)},${(hopY + 3.5).toFixed(1)}`}
              fill="var(--accent)"
            />
          ) : null}
          {info.jump !== 0 ? (
            <SvgLabel x={(x1 + x2) / 2} y={hopY - lift - 10}>
              {info.jump > 0 ? `+${formatLabNum(info.jump)}` : formatLabNum(info.jump)}
            </SvgLabel>
          ) : null}
          <circle cx={x1.toFixed(1)} cy={axisY} r={4.2} fill="var(--ink)" />
          <circle
            cx={x2.toFixed(1)}
            cy={axisY}
            r={4.6}
            fill={info.landing === 0 ? "var(--ok)" : "var(--accent)"}
          />
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.equationLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "Start", value: formatLabNum(info.start) },
              { label: "Jump", value: formatLabNum(info.jump), tone: "accent" },
              { label: "Landing", value: formatLabNum(info.landing), tone: "ok" },
              {
                label: "Zero",
                value: info.crossesZero ? "Crosses" : info.landing === 0 ? "Lands on it" : "No cross",
                tone: info.crossesZero || info.landing === 0 ? "ok" : "ink",
              },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-line-start"
            label="Start"
            valueText={formatLabNum(start)}
            min={-12}
            max={12}
            step={1}
            value={start}
            onChange={(next) => setStart(Math.max(-12, Math.min(12, Math.round(next))))}
          />
          <LabSlider
            id="lab-line-jump"
            label="Signed jump"
            valueText={formatLabNum(jump)}
            min={-12}
            max={12}
            step={1}
            value={jump}
            onChange={(next) => setJump(Math.max(-12, Math.min(12, Math.round(next))))}
          />
        </>
      }
    />
  );
}

export function RatioTapeLab({ nodeId }: { nodeId: string }) {
  const seed = ratioStart(nodeId);
  const [mode, setMode] = useState<RatioTapeMode>(seed.mode);
  const [a, setA] = useState(seed.a);
  const [b, setB] = useState(seed.b);
  const [scale, setScale] = useState(seed.scale);
  const info = useMemo(() => analyzeRatioTape(a, b, scale, mode), [a, b, scale, mode]);

  function selectMode(next: RatioTapeMode) {
    if (next === seed.mode) {
      setMode(seed.mode);
      setA(seed.a);
      setB(seed.b);
      setScale(seed.scale);
      return;
    }
    if (next === "percent") {
      setMode("percent");
      setA(15);
      setB(80);
      setScale(1);
      return;
    }
    if (next === "change") {
      setMode("change");
      setA(-20);
      setB(50);
      setScale(1);
      return;
    }
    setMode("ratio");
    setA(2);
    setB(3);
    setScale(4);
  }

  const title = mode === "percent" ? "Percent of a Whole" : mode === "change" ? "Percent Change" : "Ratio Tape";
  const aSlider =
    mode === "percent"
      ? { label: "Percent", min: 0, max: 100, step: 5 }
      : mode === "change"
        ? { label: "Percent change", min: -100, max: 200, step: 5 }
        : { label: "First part", min: 1, max: 12, step: 1 };
  const bSlider =
    mode === "ratio"
      ? { label: "Second part", min: 1, max: 12, step: 1 }
      : mode === "change"
        ? { label: "Original", min: 10, max: 200, step: 10 }
        : { label: "Whole", min: 10, max: 200, step: 10 };
  const scaleMax = mode === "ratio" ? 8 : mode === "percent" ? 5 : 4;

  return (
    <ConceptLabShell
      title={title}
      statusText={info.statusLabel}
      statusTone={mode === "change" && info.a < 0 ? "warn" : "accent"}
      onReset={() => selectMode(seed.mode)}
      visual={<TapeFigure info={info} />}
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.equationLatex}$`} />
          </div>
          <LabMetricRow
            items={
              mode === "ratio"
                ? [
                    { label: "Ratio", value: `${info.a}:${info.b}`, tone: "accent" },
                    { label: "Scaled", value: `${info.left}:${info.right}`, tone: "ok" },
                    { label: "Whole", value: formatLabNum(info.whole) },
                    { label: "Unit rate", value: formatLabNum(info.result, 2) },
                  ]
                : mode === "percent"
                  ? [
                      { label: "Percent", value: `${info.a}%`, tone: "accent" },
                      { label: "Whole", value: formatLabNum(info.whole) },
                      { label: "Part", value: formatLabNum(info.result), tone: "ok" },
                      { label: "Rest", value: formatLabNum(info.right) },
                    ]
                  : [
                      { label: "Change", value: `${info.a}%`, tone: info.a < 0 ? "warn" : "ok" },
                      { label: "Original", value: formatLabNum(info.b * info.scale) },
                      { label: "New amount", value: formatLabNum(info.result), tone: "accent" },
                      { label: "Difference", value: formatLabNum(info.result - info.b * info.scale) },
                    ]
            }
          />
        </div>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tape mode">
            {([
              ["ratio", "Ratio"],
              ["percent", "Percent"],
              ["change", "Change"],
            ] as const).map(([id, label]) => (
              <LabPresetButton key={id} active={mode === id} onClick={() => selectMode(id)}>
                {label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id="lab-tape-a"
            label={aSlider.label}
            valueText={formatLabNum(a)}
            min={aSlider.min}
            max={aSlider.max}
            step={aSlider.step}
            value={a}
            onChange={(next) => setA(Math.max(aSlider.min, Math.min(aSlider.max, Math.round(next))))}
          />
          <LabSlider
            id="lab-tape-b"
            label={bSlider.label}
            valueText={formatLabNum(b)}
            min={bSlider.min}
            max={bSlider.max}
            step={bSlider.step}
            value={b}
            onChange={(next) => setB(Math.max(bSlider.min, Math.min(bSlider.max, Math.round(next))))}
          />
          <LabSlider
            id="lab-tape-scale"
            label={mode === "ratio" ? "Scale factor" : "Copies"}
            valueText={formatLabNum(scale)}
            min={1}
            max={scaleMax}
            step={1}
            value={scale}
            onChange={(next) => setScale(Math.max(1, Math.min(scaleMax, Math.round(next))))}
          />
        </>
      }
    />
  );
}

function TapeFigure({ info }: { info: RatioTapeAnalysis }) {
  const width = 320;
  const padX = 16;
  const inner = width - padX * 2;
  const barY = 34;
  const barH = 32;
  const parts = [
    { label: info.leftLabel, size: info.left, index: 0 as const },
    { label: info.rightLabel, size: info.right, index: 1 as const },
  ].filter((part) => part.size > 1e-9);
  const total = parts.reduce((sum, part) => sum + part.size, 0) || 1;
  let cursor = padX;

  return (
    <svg
      viewBox="0 0 320 124"
      role="img"
      aria-label={`Tape diagram, ${info.statusLabel}`}
      className={LAB_SVG_CLASS}
      fill="none"
    >
      <SvgLabel x={160} y={16}>
        {info.wholeLabel}
      </SvgLabel>
      {parts.map((part) => {
        const segW = (part.size / total) * inner;
        const x = cursor;
        cursor += segW;
        const tone = tapeTone(info, part.index);
        return (
          <g key={`${part.index}-${part.label}`}>
            <rect
              x={x.toFixed(2)}
              y={barY}
              width={Math.max(segW, 0.4).toFixed(2)}
              height={barH}
              fill={tone.fill}
              stroke={tone.stroke}
              strokeWidth={1.25}
            />
            {segW >= 42 ? (
              <SvgLabel x={x + segW / 2} y={barY + barH + 16}>
                {part.label}
              </SvgLabel>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

function tapeTone(info: RatioTapeAnalysis, index: 0 | 1): { fill: string; stroke: string } {
  if (info.mode === "change" && info.a < 0) {
    return index === 0
      ? { fill: "var(--ok)", stroke: "var(--ok)" }
      : { fill: "var(--warn)", stroke: "var(--warn)" };
  }
  if (info.mode === "change" && info.a > 0) {
    return index === 0
      ? { fill: "var(--accent)", stroke: "var(--accent)" }
      : { fill: "var(--ok)", stroke: "var(--ok)" };
  }
  return index === 0
    ? { fill: "var(--accent)", stroke: "var(--accent)" }
    : { fill: "var(--surface)", stroke: "var(--hairline)" };
}

function balanceActions(state: BalanceState): Array<{ label: string; op: BalanceOp }> {
  const actions: Array<{ label: string; op: BalanceOp }> = [];
  if (Math.abs(state.b) >= 1e-9) {
    if (state.b < 0) {
      actions.push({ label: `Add ${formatLabNum(-state.b)}`, op: { op: "add", value: -state.b } });
    } else {
      actions.push({
        label: `Subtract ${formatLabNum(state.b)}`,
        op: { op: "subtract", value: state.b },
      });
    }
  }
  if (Math.abs(state.a - 1) >= 1e-9) {
    actions.push({
      label: `Divide by ${formatLabNum(state.a)}`,
      op: { op: "divide", value: state.a },
    });
  }
  if (!actions.some((action) => action.label === "Add 1")) {
    actions.push({ label: "Add 1", op: { op: "add", value: 1 } });
  }
  if (!actions.some((action) => action.label === "Subtract 1")) {
    actions.push({ label: "Subtract 1", op: { op: "subtract", value: 1 } });
  }
  return actions;
}

export function BalanceScaleLab({ nodeId }: { nodeId: string }) {
  const seed = balanceStart(nodeId);
  const [state, setState] = useState(() => initialBalance(seed.a, seed.b, seed.c));
  const [last, setLast] = useState<string | null>(null);
  const actions = balanceActions(state);
  const statusText = state.isolated
    ? `Isolated · ${state.equationLatex}`
    : `Balanced · ${state.equationLatex}`;

  return (
    <ConceptLabShell
      title="Balance Scale"
      statusText={statusText}
      statusTone={state.isolated ? "ok" : "accent"}
      onReset={() => {
        setLast(null);
        setState(initialBalance(seed.a, seed.b, seed.c));
      }}
      visual={
        <svg
          viewBox="0 0 320 150"
          role="img"
          aria-label={`Balance scale showing ${state.leftText} equals ${state.rightText}`}
          className={LAB_SVG_CLASS}
          fill="none"
        >
          <line x1={70} y1={118} x2={250} y2={118} stroke="var(--hairline)" strokeWidth={2} />
          <polygon points="160,72 146,112 174,112" fill="var(--ink)" />
          <line
            x1={36}
            y1={72}
            x2={284}
            y2={72}
            stroke={state.isolated ? "var(--ok)" : "var(--accent)"}
            strokeWidth={3}
          />
          <line x1={80} y1={54} x2={80} y2={72} stroke="var(--muted)" strokeWidth={1.4} />
          <line x1={240} y1={54} x2={240} y2={72} stroke="var(--muted)" strokeWidth={1.4} />
          <rect
            x={24}
            y={22}
            width={112}
            height={32}
            rx={4}
            fill="var(--surface)"
            stroke={state.isolated ? "var(--ok)" : "var(--hairline)"}
            strokeWidth={1.5}
          />
          <rect
            x={184}
            y={22}
            width={112}
            height={32}
            rx={4}
            fill="var(--surface)"
            stroke={state.isolated ? "var(--ok)" : "var(--hairline)"}
            strokeWidth={1.5}
          />
          <SvgLabel x={80} y={38}>
            {state.leftText}
          </SvgLabel>
          <SvgLabel x={240} y={38}>
            {state.rightText}
          </SvgLabel>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${state.equationLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "Left", value: state.leftText, tone: "accent" },
              { label: "Right", value: state.rightText },
              { label: "Isolated", value: state.isolated ? "Yes" : "Not yet", tone: state.isolated ? "ok" : "ink" },
              {
                label: "x",
                value: state.isolated ? formatLabNum(state.c) : "Not yet",
                tone: state.isolated ? "ok" : "ink",
              },
            ]}
          />
        </div>
      }
      controls={
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Same operation on both sides">
          {actions.map((action) => (
            <LabPresetButton
              key={action.label}
              active={last === action.label}
              onClick={() => {
                setLast(action.label);
                setState((current) => applyBalanceOp(current, action.op));
              }}
            >
              {action.label}
            </LabPresetButton>
          ))}
        </div>
      }
    />
  );
}

const SYSTEMS_SEED = { m1: 1, b1: 1, m2: -1, b2: 5 };

export function SystemsLinesLab() {
  const clipId = `sys-${useId().replace(/:/g, "")}`;
  const [m1, setM1] = useState(SYSTEMS_SEED.m1);
  const [b1, setB1] = useState(SYSTEMS_SEED.b1);
  const [m2, setM2] = useState(SYSTEMS_SEED.m2);
  const [b2, setB2] = useState(SYSTEMS_SEED.b2);
  const info = useMemo(() => analyzeSystemsLines(m1, b1, m2, b2), [m1, b1, m2, b2]);

  const plotW = 320;
  const plotH = 180;
  const pad = 18;
  const bound = 6;
  const xToSvg = (x: number) => pad + ((x + bound) / (bound * 2)) * (plotW - 2 * pad);
  const yToSvg = (y: number) => plotH - pad - ((y + bound) / (bound * 2)) * (plotH - 2 * pad);
  const point = info.intersection;
  const pointVisible =
    point !== null && Math.abs(point.x) <= bound && Math.abs(point.y) <= bound;

  function load(next: { m1: number; b1: number; m2: number; b2: number }) {
    setM1(next.m1);
    setB1(next.b1);
    setM2(next.m2);
    setB2(next.b2);
  }

  const presets = [
    { label: "Crossing", value: SYSTEMS_SEED },
    { label: "Parallel", value: { m1: 2, b1: 1, m2: 2, b2: -3 } },
    { label: "Same line", value: { m1: 1, b1: 2, m2: 1, b2: 2 } },
  ];

  return (
    <ConceptLabShell
      title="Two Lines"
      statusText={info.statusLabel}
      statusTone={info.status === "intersect" ? "ok" : info.status === "parallel" ? "warn" : "accent"}
      onReset={() => load(SYSTEMS_SEED)}
      visual={
        <svg
          viewBox={`0 0 ${plotW} ${plotH}`}
          role="img"
          aria-label={`Coordinate plane showing two lines that ${info.status === "coincident" ? "lie on top of each other" : info.status === "parallel" ? "are parallel" : "intersect"}`}
          className={LAB_SVG_CLASS}
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={pad} y={pad} width={plotW - 2 * pad} height={plotH - 2 * pad} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <SvgPlotGrid
              width={plotW}
              height={plotH}
              xMin={-bound}
              xMax={bound}
              yMin={-bound}
              yMax={bound}
              xStep={1}
              yStep={1}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            <line
              x1={xToSvg(-bound)}
              y1={yToSvg(info.m1 * -bound + info.b1)}
              x2={xToSvg(bound)}
              y2={yToSvg(info.m1 * bound + info.b1)}
              stroke="var(--accent)"
              strokeWidth={2.25}
            />
            <line
              x1={xToSvg(-bound)}
              y1={yToSvg(info.m2 * -bound + info.b2)}
              x2={xToSvg(bound)}
              y2={yToSvg(info.m2 * bound + info.b2)}
              stroke="var(--ok)"
              strokeWidth={2.25}
              strokeDasharray={info.status === "coincident" ? "6 4" : undefined}
            />
            <circle cx={xToSvg(0)} cy={yToSvg(info.b1)} r={3.4} fill="var(--accent)" />
            <circle cx={xToSvg(0)} cy={yToSvg(info.b2)} r={3.4} fill="var(--ok)" />
            {pointVisible && point ? (
              <circle cx={xToSvg(point.x)} cy={yToSvg(point.y)} r={4.6} fill="var(--warn)" />
            ) : null}
          </g>
        </svg>
      }
      readout={
        <div>
          <div className="space-y-1 overflow-x-auto text-sm text-[var(--ink)]">
            <MathText text={`$${info.equation1}$`} />
            <span className="px-1 text-[var(--muted)]">and</span>
            <MathText text={`$${info.equation2}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "Line 1", value: info.equation1, tone: "accent" },
              { label: "Line 2", value: info.equation2, tone: "ok" },
              {
                label: "State",
                value: info.status === "intersect" ? "Crossing" : info.status === "parallel" ? "Parallel" : "Same line",
                tone: info.status === "parallel" ? "warn" : "ok",
              },
              {
                label: "Point",
                value: point ? `(${formatLabNum(point.x)}, ${formatLabNum(point.y)})` : "None",
                tone: point ? "ok" : "warn",
              },
            ]}
          />
        </div>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Line relationship">
            {presets.map((preset) => (
              <LabPresetButton
                key={preset.label}
                active={
                  m1 === preset.value.m1 &&
                  b1 === preset.value.b1 &&
                  m2 === preset.value.m2 &&
                  b2 === preset.value.b2
                }
                onClick={() => load(preset.value)}
              >
                {preset.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id="lab-sys-m1"
            label="Line 1 slope"
            valueText={formatLabNum(m1)}
            min={-4}
            max={4}
            step={0.5}
            value={m1}
            onChange={setM1}
          />
          <LabSlider
            id="lab-sys-b1"
            label="Line 1 intercept"
            valueText={formatLabNum(b1)}
            min={-6}
            max={6}
            step={0.5}
            value={b1}
            onChange={setB1}
          />
          <LabSlider
            id="lab-sys-m2"
            label="Line 2 slope"
            valueText={formatLabNum(m2)}
            min={-4}
            max={4}
            step={0.5}
            value={m2}
            onChange={setM2}
          />
          <LabSlider
            id="lab-sys-b2"
            label="Line 2 intercept"
            valueText={formatLabNum(b2)}
            min={-6}
            max={6}
            step={0.5}
            value={b2}
            onChange={setB2}
          />
        </>
      }
    />
  );
}
