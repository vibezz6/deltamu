"use client";

import { useId, useMemo, useState } from "react";
import { MathText } from "@/features/stem/desk/StemMath";
import {
  analyzeComposition,
  analyzeRadical,
  analyzeRationalCancel,
  analyzeExpLog,
  analyzeExtremaParabola,
  analyzeLinear,
  analyzeParabola,
  analyzeRemovableLimit,
  analyzeRiemannSum,
  analyzeRightTriangle,
  analyzeSecantTangent,
  analyzeUnitCircle,
  formatLabNum,
  getConceptLabKind,
  COMPOSITION_WINDOW,
  EXP_LOG_WINDOW,
  RADICAL_LEFTOVERS,
  RATIONAL_WINDOW,
  PARABOLA_A_VALUES,
  UNIT_CIRCLE_PRESETS,
  type CompositionPreset,
  type ExpLogBase,
  type RationalCancelPreset,
  type RiemannCurveId,
  type RiemannRule,
  type RightTrianglePreset,
} from "./conceptLabMath";
import {
  ConceptLabShell,
  LabMetricRow,
  LabPresetButton,
  LabSlider,
  SvgPlotGrid,
} from "./ConceptLabShell";
import {
  BalanceScaleLab,
  FractionBarsLab,
  NumberLineLab,
  RatioTapeLab,
  SystemsLinesLab,
} from "./FoundationsConceptLabs";

const PLOT_W = 320;
const PLOT_H = 220;
const PAD = 22;

function toPath(
  points: Array<{ x: number; y: number }>,
  xToSvg: (x: number) => number,
  yToSvg: (y: number) => number,
): string {
  return points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${xToSvg(pt.x).toFixed(1)} ${yToSvg(pt.y).toFixed(1)}`)
    .join(" ");
}

/**
 * Resolves and renders the interactive Concept Lab for a backbone DeltaMu node.
 * Returns null for nodes that use standard static diagrams.
 */
export function ConceptLab({ nodeId }: { nodeId: string }) {
  const kind = getConceptLabKind(nodeId);
  switch (kind) {
    case "slope":
      return <SlopeLab />;
    case "parabola":
      return <ParabolaLab />;
    case "unit-circle":
      return <UnitCircleLab />;
    case "limits":
      return <LimitsLab />;
    case "secant-tangent":
      return <SecantTangentLab />;
    case "extrema":
      return <ExtremaLab />;
    case "riemann":
      return <RiemannLab />;
    case "fraction-bars":
      return <FractionBarsLab nodeId={nodeId} />;
    case "number-line":
      return <NumberLineLab nodeId={nodeId} />;
    case "ratio-tape":
      return <RatioTapeLab nodeId={nodeId} />;
    case "balance-scale":
      return <BalanceScaleLab nodeId={nodeId} />;
    case "systems-lines":
      return <SystemsLinesLab />;
    case "right-triangle":
      return <RightTriangleLab />;
    case "exp-log":
      return <ExpLogLab />;
    case "composition":
      return <CompositionLab />;
    case "radical-rational":
      return <RadicalRationalLab />;
    default:
      return null;
  }
}

// ============================================================================
// 1. SLOPE & INTERCEPT LAB
// ============================================================================

function SlopeLab() {
  const clipId = `slope-${useId().replace(/:/g, "")}`;
  const [m, setM] = useState(2);
  const [b, setB] = useState(-1);

  const info = useMemo(() => analyzeLinear(m, b, 6), [m, b]);
  const xToSvg = (x: number) => PAD + ((x + 6) / 12) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y + 6) / 12) * (PLOT_H - 2 * PAD);
  const tri = info.stepTriangle;

  const interceptLabelText = `(0, ${formatLabNum(info.b)})`;
  const interceptPlacement = useMemo(() => {
    const px = xToSvg(0);
    const py = yToSvg(info.b);
    const axisY = yToSvg(0);
    const boxW = Math.max(44, interceptLabelText.length * 6.2 + 10);
    const boxH = 16;

    const triXMin = Math.min(xToSvg(tri.x0), xToSvg(tri.x1)) - 4;
    const triXMax = Math.max(xToSvg(tri.x0), xToSvg(tri.x1)) + 4;
    const triYMin = Math.min(yToSvg(tri.y0), yToSvg(tri.y1)) - 4;
    const triYMax = Math.max(yToSvg(tri.y0), yToSvg(tri.y1)) + 4;
    const hasTri = Math.abs(info.m) > 1e-6;
    const xIntPx =
      info.xIntercept !== null && Math.abs(info.xIntercept) <= 6 ? xToSvg(info.xIntercept) : null;

    const candidates = [
      { bx: px - 10 - boxW, by: py - boxH / 2 },
      { bx: px - 10 - boxW, by: py - boxH - 8 },
      { bx: px - 10 - boxW, by: py + 8 },
      { bx: px + 10, by: py - boxH - 8 },
      { bx: px + 10, by: py + 8 },
      { bx: px + 10, by: py - boxH / 2 },
    ];

    let best = candidates[0]!;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const cand of candidates) {
      const x1 = Math.max(PAD + 2, Math.min(PLOT_W - PAD - 2 - boxW, cand.bx));
      const y1 = Math.max(PAD + 2, Math.min(PLOT_H - PAD - 2 - boxH, cand.by));
      const x2 = x1 + boxW;
      const y2 = y1 + boxH;
      let score = 0;

      // Penalize clamping displacement
      score += Math.hypot(x1 - cand.bx, y1 - cand.by) * 0.5;

      // Penalize touching x-axis
      if (axisY >= y1 - 4 && axisY <= y2 + 4) score += 40;

      // Penalize touching y-axis
      if (px >= x1 - 3 && px <= x2 + 3) score += 30;

      // Penalize overlapping rise/run triangle
      if (hasTri && x1 < triXMax && x2 > triXMin && y1 < triYMax && y2 > triYMin) {
        score += 50;
      }

      // Penalize overlapping x-intercept dot
      if (xIntPx !== null && xIntPx >= x1 - 6 && xIntPx <= x2 + 6 && axisY >= y1 - 6 && axisY <= y2 + 6) {
        score += 45;
      }

      // Penalize overlapping the plotted line across 3 sample points
      for (const sx of [x1, (x1 + x2) / 2, x2]) {
        const mathX = ((sx - PAD) / (PLOT_W - 2 * PAD)) * 12 - 6;
        const lineY = yToSvg(info.m * mathX + info.b);
        if (lineY >= y1 - 4 && lineY <= y2 + 4) score += 25;
      }

      if (score < bestScore) {
        bestScore = score;
        best = { bx: x1, by: y1 };
      }
    }
    return { x: best.bx, y: best.by, w: boxW, h: boxH };
  }, [info.b, info.m, info.xIntercept, interceptLabelText, tri.x0, tri.x1, tri.y0, tri.y1]);

  const statusText =
    info.direction === "horizontal"
      ? "Horizontal (m = 0)"
      : info.direction === "rising"
        ? `Rising (+${formatLabNum(info.m)} per +1 x)`
        : `Falling (${formatLabNum(info.m)} per +1 x)`;

  return (
    <ConceptLabShell
      title="Slope & Intercept"
      statusText={statusText}
      statusTone={info.direction === "horizontal" ? "neutral" : "accent"}
      onReset={() => {
        setM(2);
        setB(-1);
      }}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Interactive slope and intercept graph showing ${info.equationLatex}`}
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PAD} y={PAD} width={PLOT_W - 2 * PAD} height={PLOT_H - 2 * PAD} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <SvgPlotGrid
              width={PLOT_W}
              height={PLOT_H}
              xMin={-6}
              xMax={6}
              yMin={-6}
              yMax={6}
              xStep={1}
              yStep={1}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            {Math.abs(info.m) > 1e-6 ? (
              <g>
                <line
                  x1={xToSvg(tri.x0)}
                  y1={yToSvg(tri.y0)}
                  x2={xToSvg(tri.x1)}
                  y2={yToSvg(tri.y0)}
                  stroke="var(--ok)"
                  strokeWidth={1.6}
                  strokeDasharray="4 2"
                />
                <line
                  x1={xToSvg(tri.x1)}
                  y1={yToSvg(tri.y0)}
                  x2={xToSvg(tri.x1)}
                  y2={yToSvg(tri.y1)}
                  stroke="var(--accent)"
                  strokeWidth={1.6}
                  strokeDasharray="4 2"
                />
              </g>
            ) : null}
            <line
              x1={xToSvg(info.lineSegment.x1)}
              y1={yToSvg(info.lineSegment.y1)}
              x2={xToSvg(info.lineSegment.x2)}
              y2={yToSvg(info.lineSegment.y2)}
              stroke="var(--accent)"
              strokeWidth={2.25}
            />
            <circle cx={xToSvg(0)} cy={yToSvg(info.b)} r={4.2} fill="var(--accent)" />
            {info.xIntercept !== null && Math.abs(info.xIntercept) <= 6 ? (
              <circle cx={xToSvg(info.xIntercept)} cy={yToSvg(0)} r={3.6} fill="var(--ok)" />
            ) : null}
          </g>
          <g>
            <rect
              x={interceptPlacement.x}
              y={interceptPlacement.y}
              width={interceptPlacement.w}
              height={interceptPlacement.h}
              rx={4}
              fill="var(--surface)"
              fillOpacity={0.94}
              stroke="var(--hairline)"
              strokeWidth={0.9}
            />
            <text
              x={interceptPlacement.x + interceptPlacement.w / 2}
              y={interceptPlacement.y + interceptPlacement.h / 2 + 3.2}
              textAnchor="middle"
              className="fill-[var(--ink)] font-mono text-[10px]"
            >
              {interceptLabelText}
            </text>
          </g>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.equationLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "Rise / Run", value: `${formatLabNum(info.m)} / 1`, tone: "accent" },
              {
                label: "x-intercept",
                value: info.xIntercept === null ? "None" : `(${formatLabNum(info.xIntercept)}, 0)`,
                tone: "ok",
              },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-slope-m"
            label="Slope (m)"
            valueText={formatLabNum(m)}
            min={-4}
            max={4}
            step={0.5}
            value={m}
            onChange={setM}
          />
          <LabSlider
            id="lab-slope-b"
            label="y-intercept (b)"
            valueText={formatLabNum(b)}
            min={-5}
            max={5}
            step={0.5}
            value={b}
            onChange={setB}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 2. PARABOLA & ROOTS LAB (smoothly skips a = 0 via discrete non-zero index)
// ============================================================================

const DEFAULT_A_INDEX = 5; // PARABOLA_A_VALUES[5] === 1

function ParabolaLab() {
  const clipId = `para-${useId().replace(/:/g, "")}`;
  const [aIndex, setAIndex] = useState(DEFAULT_A_INDEX);
  const [b, setB] = useState(-2);
  const [c, setC] = useState(-3);

  const aVal = PARABOLA_A_VALUES[aIndex] ?? 1;
  const info = useMemo(() => analyzeParabola(aVal, b, c, aVal), [aVal, b, c]);

  const xMin = -6;
  const xMax = 6;
  const yMin = -8;
  const yMax = 8;
  const xToSvg = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  return (
    <ConceptLabShell
      title="Parabola & Discriminant"
      statusText={info.rootStatusLabel}
      statusTone={
        info.rootStatus === "two-real"
          ? "ok"
          : info.rootStatus === "one-double"
            ? "accent"
            : "warn"
      }
      onReset={() => {
        setAIndex(DEFAULT_A_INDEX);
        setB(-2);
        setC(-3);
      }}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Parabola explorer for ${info.equationLatex} with vertex at (${formatLabNum(info.vertex.x)}, ${formatLabNum(info.vertex.y)})`}
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PAD} y={PAD} width={PLOT_W - 2 * PAD} height={PLOT_H - 2 * PAD} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <SvgPlotGrid
              width={PLOT_W}
              height={PLOT_H}
              xMin={xMin}
              xMax={xMax}
              yMin={yMin}
              yMax={yMax}
              xStep={1}
              yStep={2}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            <line
              x1={xToSvg(info.vertex.x)}
              y1={PAD}
              x2={xToSvg(info.vertex.x)}
              y2={PLOT_H - PAD}
              stroke="var(--muted)"
              strokeWidth={1}
              strokeDasharray="4 3"
              strokeOpacity={0.7}
            />
            <path
              d={toPath(info.points, xToSvg, yToSvg)}
              stroke="var(--accent)"
              strokeWidth={2.25}
            />
            {info.roots.map((root, idx) => (
              <circle
                key={idx}
                cx={xToSvg(root)}
                cy={yToSvg(0)}
                r={4}
                fill="var(--ok)"
              />
            ))}
            <circle
              cx={xToSvg(info.vertex.x)}
              cy={yToSvg(info.vertex.y)}
              r={4.2}
              fill="var(--accent)"
            />
          </g>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm font-medium text-[var(--ink)]">
            <MathText text={`$${info.equationLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              {
                label: "Vertex",
                value: `(${formatLabNum(info.vertex.x)}, ${formatLabNum(info.vertex.y)})`,
                tone: "accent",
              },
              {
                label: "Discriminant Δ",
                value: formatLabNum(info.discriminant),
                tone:
                  info.discriminant > 0 ? "ok" : info.discriminant === 0 ? "accent" : "warn",
              },
              {
                label: "Roots",
                value:
                  info.roots.length === 0
                    ? "None (real)"
                    : info.roots.map((r) => formatLabNum(r)).join(", "),
                tone: info.roots.length > 0 ? "ok" : "warn",
              },
              {
                label: "Opens",
                value: info.opens === "up" ? "Upward (a > 0)" : "Downward (a < 0)",
                tone: "ink",
              },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-para-a"
            label="Leading coeff (a ≠ 0)"
            valueText={formatLabNum(aVal)}
            min={0}
            max={PARABOLA_A_VALUES.length - 1}
            step={1}
            value={aIndex}
            onChange={(next) => setAIndex(Math.max(0, Math.min(PARABOLA_A_VALUES.length - 1, Math.round(next))))}
          />
          <LabSlider
            id="lab-para-b"
            label="Linear coeff (b)"
            valueText={formatLabNum(b)}
            min={-6}
            max={6}
            step={1}
            value={b}
            onChange={setB}
          />
          <LabSlider
            id="lab-para-c"
            label="Constant (c)"
            valueText={formatLabNum(c)}
            min={-6}
            max={6}
            step={1}
            value={c}
            onChange={setC}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 3. UNIT CIRCLE EXPLORER LAB
// ============================================================================

function UnitCircleLab() {
  const [degrees, setDegrees] = useState(45);
  const info = useMemo(() => analyzeUnitCircle(degrees), [degrees]);

  const W = 240;
  const H = 220;
  const cx = 120;
  const cy = 110;
  const r = 78;
  const px = cx + r * info.cos;
  const py = cy - r * info.sin;

  const wedge = useMemo(() => {
    if (info.degrees <= 0 || info.degrees >= 360) return "";
    const steps = Math.max(16, Math.round(info.degrees / 6));
    const arcPts = Array.from({ length: steps + 1 }, (_, i) => {
      const a = ((info.degrees * i) / steps) * (Math.PI / 180);
      return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy - r * Math.sin(a)).toFixed(1)}`;
    });
    return `${cx},${cy} ${arcPts.join(" ")}`;
  }, [info.degrees]);

  return (
    <ConceptLabShell
      title="Unit Circle Explorer"
      statusText={`${info.degrees}° · ${info.quadrantLabel}`}
      statusTone="accent"
      onReset={() => setDegrees(45)}
      visual={
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Interactive unit circle at ${info.degrees} degrees`}
          className="mx-auto block h-auto w-full max-w-[260px]"
          fill="none"
        >
          {wedge ? <polygon points={wedge} fill="var(--accent-bg)" /> : null}
          <line x1={22} y1={cy} x2={W - 22} y2={cy} stroke="var(--rule)" strokeWidth={1} />
          <line x1={cx} y1={16} x2={cx} y2={H - 16} stroke="var(--rule)" strokeWidth={1} />
          <circle cx={cx} cy={cy} r={r} stroke="var(--ink)" strokeWidth={1.5} />

          {/* cos(θ) horizontal leg */}
          <line
            x1={cx}
            y1={cy}
            x2={px.toFixed(1)}
            y2={cy}
            stroke="var(--ok)"
            strokeWidth={2.4}
          />
          {/* sin(θ) vertical leg */}
          <line
            x1={px.toFixed(1)}
            y1={cy}
            x2={px.toFixed(1)}
            y2={py.toFixed(1)}
            stroke="var(--accent)"
            strokeWidth={2.4}
          />
          {/* radius */}
          <line
            x1={cx}
            y1={cy}
            x2={px.toFixed(1)}
            y2={py.toFixed(1)}
            stroke="var(--ink)"
            strokeWidth={1.75}
          />
          <circle cx={px.toFixed(1)} cy={py.toFixed(1)} r={4.2} fill="var(--accent)" />
          <text x={W - 18} y={cy + 3} className="fill-[var(--muted)] font-mono text-[9px]">
            1
          </text>
          <text x={cx + 4} y={24} className="fill-[var(--muted)] font-mono text-[9px]">
            1
          </text>
        </svg>
      }
      readout={
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-[var(--ink)]">
            <MathText text={`$\\theta = ${info.degrees}^\\circ = ${info.radianLatex}$`} />
            <span className="font-mono text-[11px] text-[var(--muted)]">
              cos² + sin² = {formatLabNum(info.identitySum, 2)}
            </span>
          </div>
          <LabMetricRow
            items={[
              { label: "cos θ (x)", value: formatLabNum(info.cos, 3), tone: "ok" },
              { label: "sin θ (y)", value: formatLabNum(info.sin, 3), tone: "accent" },
              {
                label: "tan θ",
                value: info.tan === null ? "undefined" : formatLabNum(info.tan, 3),
                tone: info.tan === null ? "warn" : "ink",
              },
              { label: "Point (x, y)", value: `(${formatLabNum(info.cos, 2)}, ${formatLabNum(info.sin, 2)})` },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-unit-theta"
            label="Angle (θ)"
            valueText={`${degrees}°`}
            min={0}
            max={360}
            step={5}
            value={degrees}
            onChange={setDegrees}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Special angle presets">
            {UNIT_CIRCLE_PRESETS.map((preset) => (
              <LabPresetButton
                key={preset}
                active={degrees === preset}
                onClick={() => setDegrees(preset)}
              >
                {preset}°
              </LabPresetButton>
            ))}
          </div>
        </>
      }
    />
  );
}

// ============================================================================
// 4. LIMITS & REMOVABLE HOLE LAB
// ============================================================================

function LimitsLab() {
  const clipId = `lim-${useId().replace(/:/g, "")}`;
  const [a, setA] = useState(3);
  const [offset, setOffset] = useState(-0.5);

  const probeX = a + offset;
  const info = useMemo(() => analyzeRemovableLimit(a, probeX), [a, probeX]);

  const xMin = a - 2.2;
  const xMax = a + 2.2;
  const yCenter = 2 * a;
  const yMin = yCenter - 3.2;
  const yMax = yCenter + 3.2;
  const xToSvg = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  const holeX = xToSvg(info.a);
  const holeY = yToSvg(info.limit);

  return (
    <ConceptLabShell
      title="Limit & Removable Hole"
      statusText={info.sideLabel}
      statusTone={info.isAtHole ? "warn" : info.distance <= 0.1 ? "ok" : "accent"}
      onReset={() => {
        setA(3);
        setOffset(-0.5);
      }}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Interactive limit graph approaching hole at x = ${info.a} with limit ${info.limit}`}
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PAD} y={PAD} width={PLOT_W - 2 * PAD} height={PLOT_H - 2 * PAD} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <SvgPlotGrid
              width={PLOT_W}
              height={PLOT_H}
              xMin={xMin}
              xMax={xMax}
              yMin={yMin}
              yMax={yMax}
              xStep={1}
              yStep={1}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            {/* Target limit horizontal guide */}
            <line
              x1={PAD}
              y1={holeY}
              x2={PLOT_W - PAD}
              y2={holeY}
              stroke="var(--ok)"
              strokeWidth={1.1}
              strokeDasharray="4 3"
              strokeOpacity={0.75}
            />
            {/* Line y = x + a */}
            <line
              x1={xToSvg(xMin)}
              y1={yToSvg(xMin + a)}
              x2={xToSvg(xMax)}
              y2={yToSvg(xMax + a)}
              stroke="var(--accent)"
              strokeWidth={2.2}
            />
            {/* Probe crosshairs & dot */}
            {!info.isAtHole && info.fx !== null ? (
              <g>
                <line
                  x1={xToSvg(info.x)}
                  y1={PLOT_H - PAD}
                  x2={xToSvg(info.x)}
                  y2={yToSvg(info.fx)}
                  stroke="var(--muted)"
                  strokeWidth={1}
                  strokeDasharray="3 2"
                />
                <circle
                  cx={xToSvg(info.x)}
                  cy={yToSvg(info.fx)}
                  r={4.2}
                  fill="var(--accent)"
                />
              </g>
            ) : null}
            {/* Open removable hole at (a, 2a) */}
            <circle
              cx={holeX}
              cy={holeY}
              r={5.2}
              fill="var(--surface)"
              stroke="var(--warn)"
              strokeWidth={2.2}
            />
          </g>
          <text x={PAD + 6} y={holeY - 6} className="fill-[var(--ok)] font-mono text-[10px]">
            L = {info.limit}
          </text>
          <text x={holeX + 8} y={holeY + 14} className="fill-[var(--warn)] font-mono text-[10px]">
            hole ({info.a}, {info.limit})
          </text>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm text-[var(--ink)]">
            <MathText text={`$${info.formulaLatex}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: "Probe x", value: formatLabNum(info.x, 3), tone: "accent" },
              {
                label: "f(x)",
                value: info.fx === null ? "0/0 undefined" : formatLabNum(info.fx, 3),
                tone: info.fx === null ? "warn" : "ink",
              },
              { label: "Target limit L", value: String(info.limit), tone: "ok" },
              { label: "Gap |x − a|", value: formatLabNum(info.distance, 3), tone: "ink" },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-limit-x"
            label={`Approach x around a = ${a}`}
            valueText={formatLabNum(info.x, 2)}
            min={-1.5}
            max={1.5}
            step={0.05}
            value={offset}
            onChange={setOffset}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Approach presets">
            {[
              { label: "a − 0.1", delta: -0.1 },
              { label: "a − 0.01", delta: -0.01 },
              { label: "x = a", delta: 0 },
              { label: "a + 0.01", delta: 0.01 },
              { label: "a + 0.1", delta: 0.1 },
            ].map((item) => (
              <LabPresetButton
                key={item.label}
                active={Math.abs(offset - item.delta) < 1e-4}
                onClick={() => setOffset(item.delta)}
              >
                {item.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id="lab-limit-a"
            label="Hole center (a)"
            valueText={String(a)}
            min={-3}
            max={3}
            step={1}
            value={a}
            onChange={setA}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 5A. SECANT → TANGENT DERIVATIVE LAB
// ============================================================================

function SecantTangentLab() {
  const clipId = `sec-${useId().replace(/:/g, "")}`;
  const [x0, setX0] = useState(1);
  const [h, setH] = useState(1.5);

  const info = useMemo(() => analyzeSecantTangent(x0, h), [x0, h]);

  const xMin = -3.5;
  const xMax = 3.5;
  const yMin = -1;
  const yMax = 6;
  const xToSvg = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  const tanY = (x: number) => info.y0 + info.exactSlope * (x - info.x0);
  const secY = (x: number) => info.y0 + info.secantSlope * (x - info.x0);

  return (
    <ConceptLabShell
      title="Secant → Tangent"
      statusText={info.statusLabel}
      statusTone={info.isTangent ? "ok" : "accent"}
      onReset={() => {
        setX0(1);
        setH(1.5);
      }}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Interactive derivative graph comparing secant slope ${formatLabNum(info.secantSlope)} to tangent slope ${formatLabNum(info.exactSlope)}`}
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PAD} y={PAD} width={PLOT_W - 2 * PAD} height={PLOT_H - 2 * PAD} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <SvgPlotGrid
              width={PLOT_W}
              height={PLOT_H}
              xMin={xMin}
              xMax={xMax}
              yMin={yMin}
              yMax={yMax}
              xStep={1}
              yStep={1}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            <path
              d={toPath(info.points, xToSvg, yToSvg)}
              stroke="var(--ink)"
              strokeWidth={1.85}
            />
            {/* Exact tangent line */}
            <line
              x1={xToSvg(xMin)}
              y1={yToSvg(tanY(xMin))}
              x2={xToSvg(xMax)}
              y2={yToSvg(tanY(xMax))}
              stroke="var(--ok)"
              strokeWidth={info.isTangent ? 2.4 : 1.4}
              strokeDasharray={info.isTangent ? undefined : "5 3"}
            />
            {/* Active secant line + Δx/Δy triangle when h ≠ 0 */}
            {!info.isTangent ? (
              <g>
                <line
                  x1={xToSvg(info.x0)}
                  y1={yToSvg(info.y0)}
                  x2={xToSvg(info.x1)}
                  y2={yToSvg(info.y0)}
                  stroke="var(--muted)"
                  strokeWidth={1.2}
                  strokeDasharray="3 2"
                />
                <line
                  x1={xToSvg(info.x1)}
                  y1={yToSvg(info.y0)}
                  x2={xToSvg(info.x1)}
                  y2={yToSvg(info.y1)}
                  stroke="var(--muted)"
                  strokeWidth={1.2}
                  strokeDasharray="3 2"
                />
                <line
                  x1={xToSvg(xMin)}
                  y1={yToSvg(secY(xMin))}
                  x2={xToSvg(xMax)}
                  y2={yToSvg(secY(xMax))}
                  stroke="var(--accent)"
                  strokeWidth={2}
                />
                <circle
                  cx={xToSvg(info.x1)}
                  cy={yToSvg(info.y1)}
                  r={3.8}
                  fill="var(--accent)"
                />
              </g>
            ) : null}
            <circle cx={xToSvg(info.x0)} cy={yToSvg(info.y0)} r={4.4} fill="var(--ok)" />
          </g>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm text-[var(--ink)]">
            <MathText text={"$f(x) = \\frac{1}{2}x^2,\\quad f'(x) = x$"} />
          </div>
          <LabMetricRow
            items={[
              {
                label: "Secant Δy/Δx",
                value: formatLabNum(info.secantSlope, 3),
                tone: info.isTangent ? "ok" : "accent",
              },
              {
                label: "Exact f'(x₀)",
                value: formatLabNum(info.exactSlope, 3),
                tone: "ok",
              },
              { label: "Step h", value: formatLabNum(info.h, 2) },
              { label: "Slope gap", value: formatLabNum(info.slopeError, 3) },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-secant-h"
            label="Step width (h → 0)"
            valueText={formatLabNum(h, 2)}
            min={-2}
            max={2}
            step={0.05}
            value={h}
            onChange={setH}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Step presets">
            {[
              { label: "h = 1", value: 1 },
              { label: "h = 0.2", value: 0.2 },
              { label: "h = 0.05", value: 0.05 },
              { label: "Tangent (h = 0)", value: 0 },
            ].map((item) => (
              <LabPresetButton
                key={item.label}
                active={Math.abs(h - item.value) < 1e-4}
                onClick={() => setH(item.value)}
              >
                {item.label}
              </LabPresetButton>
            ))}
          </div>
          <LabSlider
            id="lab-secant-x0"
            label="Anchor point (x₀)"
            valueText={formatLabNum(x0, 1)}
            min={-2}
            max={2}
            step={0.5}
            value={x0}
            onChange={setX0}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 5B. GLIDING TANGENT & EXTREMA LAB (derivative-applications)
// ============================================================================

function ExtremaLab() {
  const clipId = `ext-${useId().replace(/:/g, "")}`;
  const [x, setX] = useState(1.5);
  const info = useMemo(() => analyzeExtremaParabola(x), [x]);

  const xMin = -0.5;
  const xMax = 6.5;
  const yMin = -6;
  const yMax = 7;
  const xToSvg = (v: number) => PAD + ((v - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (v: number) => PLOT_H - PAD - ((v - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  const tanY = (v: number) => info.y + info.slope * (v - info.x);
  const segHalf = 1.6;

  return (
    <ConceptLabShell
      title="Tangent & Critical Point"
      statusText={info.statusLabel}
      statusTone={info.state === "minimum" ? "ok" : "accent"}
      onReset={() => setX(1.5)}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Parabola tangent and minimum explorer at x = ${formatLabNum(info.x)}, slope = ${formatLabNum(info.slope)}`}
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PAD} y={PAD} width={PLOT_W - 2 * PAD} height={PLOT_H - 2 * PAD} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <SvgPlotGrid
              width={PLOT_W}
              height={PLOT_H}
              xMin={xMin}
              xMax={xMax}
              yMin={yMin}
              yMax={yMax}
              xStep={1}
              yStep={2}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            <path
              d={toPath(info.points, xToSvg, yToSvg)}
              stroke="var(--ink)"
              strokeWidth={1.85}
            />
            {info.roots.map((root) => (
              <circle key={root} cx={xToSvg(root)} cy={yToSvg(0)} r={3} fill="var(--muted)" />
            ))}
            {/* Vertex reference */}
            <circle
              cx={xToSvg(info.vertex.x)}
              cy={yToSvg(info.vertex.y)}
              r={3.5}
              fill="var(--ok)"
              fillOpacity={0.5}
            />
            {/* Gliding tangent segment */}
            <line
              x1={xToSvg(info.x - segHalf)}
              y1={yToSvg(tanY(info.x - segHalf))}
              x2={xToSvg(info.x + segHalf)}
              y2={yToSvg(tanY(info.x + segHalf))}
              stroke={info.state === "minimum" ? "var(--ok)" : "var(--accent)"}
              strokeWidth={2.4}
            />
            <circle
              cx={xToSvg(info.x)}
              cy={yToSvg(info.y)}
              r={4.4}
              fill={info.state === "minimum" ? "var(--ok)" : "var(--accent)"}
            />
          </g>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm text-[var(--ink)]">
            <MathText text={"$f(x) = x^2 - 6x + 5,\\quad f'(x) = 2x - 6$"} />
          </div>
          <LabMetricRow
            items={[
              { label: "Position x", value: formatLabNum(info.x, 2) },
              { label: "Height f(x)", value: formatLabNum(info.y, 2) },
              {
                label: "Slope f'(x)",
                value: formatLabNum(info.slope, 2),
                tone: info.state === "minimum" ? "ok" : "accent",
              },
              { label: "Minimum", value: "(3, -4)", tone: "ok" },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-extrema-x"
            label="Slide tangent along x"
            valueText={formatLabNum(x, 2)}
            min={0.5}
            max={5.5}
            step={0.25}
            value={x}
            onChange={setX}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Critical point presets">
            {[
              { label: "Falling (x = 1)", value: 1 },
              { label: "Minimum (x = 3)", value: 3 },
              { label: "Rising (x = 5)", value: 5 },
            ].map((item) => (
              <LabPresetButton
                key={item.label}
                active={Math.abs(x - item.value) < 1e-4}
                onClick={() => setX(item.value)}
              >
                {item.label}
              </LabPresetButton>
            ))}
          </div>
        </>
      }
    />
  );
}

// ============================================================================
// 6. RIEMANN SUMS → DEFINITE INTEGRAL LAB
// ============================================================================

function RiemannLab() {
  const clipId = `rie-${useId().replace(/:/g, "")}`;
  const [curveId, setCurveId] = useState<RiemannCurveId>("x2");
  const [rule, setRule] = useState<RiemannRule>("midpoint");
  const [b, setB] = useState(3);
  const [n, setN] = useState(6);

  const info = useMemo(() => analyzeRiemannSum(curveId, 0, b, n, rule), [curveId, b, n, rule]);

  const xMin = -0.3;
  const xMax = 4.3;
  const yMin = -0.5;
  const yMax = curveId === "x2" ? 17 : 9;
  const xToSvg = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (PLOT_W - 2 * PAD);
  const yToSvg = (y: number) => PLOT_H - PAD - ((y - yMin) / (yMax - yMin)) * (PLOT_H - 2 * PAD);

  const exactPolygon = (() => {
    const samples = 40;
    const pts = Array.from({ length: samples + 1 }, (_, i) => {
      const px = (info.b * i) / samples;
      const py = curveId === "2x" ? 2 * px : px * px;
      return `${xToSvg(px).toFixed(1)},${yToSvg(py).toFixed(1)}`;
    });
    return `${xToSvg(0).toFixed(1)},${yToSvg(0).toFixed(1)} ${pts.join(" ")} ${xToSvg(info.b).toFixed(1)},${yToSvg(0).toFixed(1)}`;
  })();

  return (
    <ConceptLabShell
      title="Riemann Sums → Integral"
      statusText={`${info.n} rectangles · ${rule} rule`}
      statusTone={info.absError < 0.05 ? "ok" : "accent"}
      onReset={() => {
        setCurveId("x2");
        setRule("midpoint");
        setB(3);
        setN(6);
      }}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Interactive Riemann sum with ${info.n} ${rule} rectangles under ${curveId === "x2" ? "x squared" : "2x"} from 0 to ${formatLabNum(info.b)}`}
          className="block h-auto w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PAD} y={PAD} width={PLOT_W - 2 * PAD} height={PLOT_H - 2 * PAD} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <SvgPlotGrid
              width={PLOT_W}
              height={PLOT_H}
              xMin={0}
              xMax={4}
              yMin={0}
              yMax={yMax}
              xStep={1}
              yStep={curveId === "x2" ? 4 : 2}
              xToSvg={xToSvg}
              yToSvg={yToSvg}
            />
            {/* Exact shaded area */}
            <polygon points={exactPolygon} fill="var(--ok)" fillOpacity={0.14} />
            {/* Riemann rectangles */}
            {info.rects.map((rect, idx) => {
              const rx = xToSvg(rect.x);
              const rw = Math.max(0.5, xToSvg(rect.x + rect.width) - rx);
              const ry = yToSvg(rect.height);
              const rh = Math.max(0, yToSvg(0) - ry);
              return (
                <rect
                  key={idx}
                  x={rx.toFixed(1)}
                  y={ry.toFixed(1)}
                  width={rw.toFixed(1)}
                  height={rh.toFixed(1)}
                  fill="var(--accent)"
                  fillOpacity={0.18}
                  stroke="var(--accent)"
                  strokeWidth={1}
                />
              );
            })}
            {/* Curve */}
            <path
              d={toPath(info.curvePoints, xToSvg, yToSvg)}
              stroke="var(--ink)"
              strokeWidth={2}
            />
          </g>
        </svg>
      }
      readout={
        <div>
          <div className="overflow-x-auto text-sm text-[var(--ink)]">
            <MathText text={`$${info.integralLatex} = ${formatLabNum(info.exactIntegral, 2)}$`} />
          </div>
          <LabMetricRow
            items={[
              { label: `Riemann (n=${info.n})`, value: formatLabNum(info.riemannSum, 3), tone: "accent" },
              { label: "Exact area", value: formatLabNum(info.exactIntegral, 3), tone: "ok" },
              {
                label: "|Sₙ − Exact|",
                value: formatLabNum(info.absError, 3),
                tone: info.absError < 0.05 ? "ok" : "ink",
              },
              { label: "Width Δx", value: formatLabNum(info.b / info.n, 3) },
            ]}
          />
        </div>
      }
      controls={
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Riemann rule">
              {(["left", "midpoint", "right"] as const).map((r) => (
                <LabPresetButton key={r} active={rule === r} onClick={() => setRule(r)}>
                  {r[0]!.toUpperCase() + r.slice(1)}
                </LabPresetButton>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Integrand curve">
              <LabPresetButton active={curveId === "2x"} onClick={() => setCurveId("2x")}>
                2x
              </LabPresetButton>
              <LabPresetButton active={curveId === "x2"} onClick={() => setCurveId("x2")}>
                x²
              </LabPresetButton>
            </div>
          </div>
          <LabSlider
            id="lab-riemann-n"
            label="Rectangles (n)"
            valueText={String(n)}
            min={2}
            max={32}
            step={2}
            value={n}
            onChange={setN}
          />
          <LabSlider
            id="lab-riemann-b"
            label="Upper limit (b)"
            valueText={formatLabNum(b, 1)}
            min={1}
            max={4}
            step={0.5}
            value={b}
            onChange={setB}
          />
        </>
      }
    />
  );
}

// ============================================================================
// 12. RIGHT-TRIANGLE TRIG LAB
// ============================================================================

const RIGHT_TRIANGLE_PRESETS: Array<{ id: RightTrianglePreset; label: string }> = [
  { id: "3-4-5", label: "3-4-5" },
  { id: "30", label: "30°" },
  { id: "45", label: "45°" },
  { id: "60", label: "60°" },
];

type RightTriangleMode = RightTrianglePreset | "free";

function layoutRightTriangle(opposite: number, adjacent: number) {
  const padL = 48;
  const padR = 42;
  const padT = 28;
  const padB = 36;
  const maxW = PLOT_W - padL - padR;
  const maxH = PLOT_H - padT - padB;
  const ratio = opposite / adjacent;
  let width = maxW;
  let height = width * ratio;
  if (height > maxH) {
    height = maxH;
    width = height / ratio;
  }
  const ax = padL + (maxW - width) / 2;
  const ay = PLOT_H - padB - (maxH - height) / 2;
  return {
    ax,
    ay,
    cx: ax + width,
    cy: ay,
    bx: ax + width,
    by: ay - height,
    width,
    height,
  };
}

function svgNum(value: number): string {
  return Number.isFinite(value) ? value.toFixed(1) : "0.0";
}

function RightTriangleLab() {
  const [mode, setMode] = useState<RightTriangleMode>("3-4-5");
  const [degrees, setDegrees] = useState(37);
  const info = useMemo(
    () => (mode === "free" ? analyzeRightTriangle(degrees) : analyzeRightTriangle(degrees, mode)),
    [degrees, mode],
  );

  const frame = layoutRightTriangle(info.opposite, info.adjacent);
  const { ax, ay, cx, cy, bx, by } = frame;
  const theta = Math.atan2(frame.height, frame.width);
  const arcR = 16;
  const arcEndX = ax + arcR * Math.cos(theta);
  const arcEndY = ay - arcR * Math.sin(theta);
  const mark = 12;
  const hypX = (ax + bx) / 2;
  const hypY = (ay + by) / 2;
  const hypLen = Math.hypot(bx - ax, by - ay) || 1;
  const outX = (by - ay) / hypLen;
  const outY = -(bx - ax) / hypLen;
  const angleText =
    mode === "3-4-5" ? `${formatLabNum(info.degrees, 2)}°` : `${formatLabNum(info.degrees, 0)}°`;
  const statusText =
    info.preset === "3-4-5"
      ? `3-4-5 · θ ≈ ${formatLabNum(info.degrees, 2)}°`
      : info.preset === "30"
        ? "30° · opposite is half the hypotenuse"
        : info.preset === "45"
          ? "45° · the legs are equal"
          : info.preset === "60"
            ? "60° · adjacent is half the hypotenuse"
            : `θ = ${info.degrees}° · hypotenuse 10`;

  return (
    <ConceptLabShell
      title="Right Triangle"
      statusText={statusText}
      statusTone="accent"
      onReset={() => {
        setMode("3-4-5");
        setDegrees(37);
      }}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Right triangle at ${formatLabNum(info.degrees, info.preset === "3-4-5" ? 2 : 0)} degrees`}
          className="block h-auto max-h-[240px] w-full min-w-0 max-w-full"
          fill="none"
        >
          <polygon
            points={`${svgNum(ax)},${svgNum(ay)} ${svgNum(cx)},${svgNum(cy)} ${svgNum(bx)},${svgNum(by)}`}
            fill="var(--accent-bg)"
          />
          <line
            x1={svgNum(ax)}
            y1={svgNum(ay)}
            x2={svgNum(cx)}
            y2={svgNum(cy)}
            stroke="var(--ok)"
            strokeWidth={2.6}
            strokeLinecap="round"
          />
          <line
            x1={svgNum(cx)}
            y1={svgNum(cy)}
            x2={svgNum(bx)}
            y2={svgNum(by)}
            stroke="var(--accent)"
            strokeWidth={2.6}
            strokeLinecap="round"
          />
          <line
            x1={svgNum(ax)}
            y1={svgNum(ay)}
            x2={svgNum(bx)}
            y2={svgNum(by)}
            stroke="var(--ink)"
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <polyline
            points={`${svgNum(cx - mark)},${svgNum(cy)} ${svgNum(cx - mark)},${svgNum(cy - mark)} ${svgNum(cx)},${svgNum(cy - mark)}`}
            stroke="var(--accent)"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          <path
            d={`M ${svgNum(ax + arcR)} ${svgNum(ay)} A ${arcR} ${arcR} 0 0 0 ${svgNum(arcEndX)} ${svgNum(arcEndY)}`}
            stroke="var(--ink)"
            strokeWidth={1.25}
          />
          <text
            x={svgNum(ax - 12)}
            y={svgNum(ay - 8)}
            textAnchor="end"
            dominantBaseline="central"
            fill="var(--ink)"
            className="font-mono text-[11px]"
          >
            θ
          </text>
          <text
            x={svgNum((ax + cx) / 2)}
            y={svgNum(Math.min(ay + 16, PLOT_H - 10))}
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--muted)"
            className="font-mono text-[11px]"
          >
            adj
          </text>
          <text
            x={svgNum(Math.min(cx + 14, PLOT_W - 16))}
            y={svgNum((by + cy) / 2)}
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--ink)"
            className="font-mono text-[11px]"
          >
            opp
          </text>
          <text
            x={svgNum(Math.min(PLOT_W - 18, Math.max(18, hypX + outX * 16)))}
            y={svgNum(Math.min(PLOT_H - 12, Math.max(12, hypY + outY * 16)))}
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--muted)"
            className="font-mono text-[11px]"
          >
            hyp
          </text>
        </svg>
      }
      readout={
        <div>
          <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm font-medium text-[var(--ink)]">
            <span>sin = opp/hyp</span>
            <span>cos = adj/hyp</span>
            <span>tan = opp/adj</span>
          </p>
          <LabMetricRow
            items={[
              { label: "sin θ", value: info.sinText, tone: "accent" },
              { label: "cos θ", value: info.cosText, tone: "ok" },
              { label: "tan θ", value: info.tanText },
              { label: "opp · adj · hyp", value: info.sidesText },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-right-triangle-angle"
            label="Angle (θ)"
            valueText={angleText}
            min={20}
            max={70}
            step={1}
            value={mode === "free" ? degrees : mode === "3-4-5" ? 37 : Number(mode)}
            onChange={(next) => {
              const clamped = Math.max(20, Math.min(70, Math.round(next)));
              setDegrees(clamped);
              setMode("free");
            }}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Right triangle presets">
            {RIGHT_TRIANGLE_PRESETS.map((preset) => (
              <LabPresetButton
                key={preset.id}
                active={mode === preset.id}
                onClick={() => {
                  setMode(preset.id);
                  setDegrees(preset.id === "3-4-5" ? 37 : Number(preset.id));
                }}
              >
                {preset.label}
              </LabPresetButton>
            ))}
          </div>
        </>
      }
    />
  );
}

// ============================================================================
// 13. EXPONENTIAL & LOG MIRROR
// ============================================================================

const EXP_LOG_PRESETS: Array<{ id: ExpLogBase; label: string }> = [
  { id: 2, label: "Base 2" },
  { id: "e", label: "Base e" },
  { id: 10, label: "Base 10" },
];

function ExpLogLab() {
  const clipId = `exp-log-${useId().replace(/:/g, "")}`;
  const [base, setBase] = useState<ExpLogBase>(2);
  const [x, setX] = useState(1);
  const info = useMemo(() => analyzeExpLog(x, base), [x, base]);

  const { xMin, xMax, yMin, yMax } = EXP_LOG_WINDOW;
  const xSpan = xMax - xMin;
  const ySpan = yMax - yMin;
  const innerW = PLOT_W - 2 * PAD;
  const innerH = PLOT_H - 2 * PAD;
  const scale = Math.min(innerW / xSpan, innerH / ySpan);
  const plotW = scale * xSpan;
  const plotH = scale * ySpan;
  const originX = PAD + (innerW - plotW) / 2;
  const originY = PAD + (innerH - plotH) / 2;
  const xToSvg = (px: number) => originX + ((px - xMin) / xSpan) * plotW;
  const yToSvg = (py: number) => originY + plotH - ((py - yMin) / ySpan) * plotH;

  const expInside =
    info.x >= xMin && info.x <= xMax && info.y >= yMin && info.y <= yMax;
  const mirrorInside =
    info.y >= xMin && info.y <= xMax && info.x >= yMin && info.x <= yMax;
  const ticks: number[] = [];
  for (let tick = xMin; tick <= xMax; tick += 1) ticks.push(tick);
  const baseName = info.base === "e" ? "e" : String(info.base);

  return (
    <ConceptLabShell
      title="Exponential & Log"
      statusText={info.statusText}
      statusTone={info.clipped ? "warn" : "accent"}
      onReset={() => {
        setBase(2);
        setX(1);
      }}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Exponential and log curves for base ${baseName} at x = ${formatLabNum(info.x)}`}
          className="block h-auto max-h-[240px] w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={originX} y={originY} width={plotW} height={plotH} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={xToSvg(tick)}
                  y1={yToSvg(yMin)}
                  x2={xToSvg(tick)}
                  y2={yToSvg(yMax)}
                  stroke="var(--hairline)"
                  strokeWidth={0.7}
                />
                <line
                  x1={xToSvg(xMin)}
                  y1={yToSvg(tick)}
                  x2={xToSvg(xMax)}
                  y2={yToSvg(tick)}
                  stroke="var(--hairline)"
                  strokeWidth={0.7}
                />
              </g>
            ))}
            <line
              x1={xToSvg(xMin)}
              y1={yToSvg(0)}
              x2={xToSvg(xMax)}
              y2={yToSvg(0)}
              stroke="var(--hairline)"
              strokeWidth={1.5}
            />
            <line
              x1={xToSvg(0)}
              y1={yToSvg(yMin)}
              x2={xToSvg(0)}
              y2={yToSvg(yMax)}
              stroke="var(--hairline)"
              strokeWidth={1.5}
            />
            <line
              x1={xToSvg(Math.max(xMin, yMin))}
              y1={yToSvg(Math.max(xMin, yMin))}
              x2={xToSvg(Math.min(xMax, yMax))}
              y2={yToSvg(Math.min(xMax, yMax))}
              stroke="var(--muted)"
              strokeWidth={1.25}
              strokeDasharray="5 4"
            />
            <path
              d={toPath(info.logCurve, xToSvg, yToSvg)}
              stroke="var(--ok)"
              strokeWidth={2.25}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <path
              d={toPath(info.expCurve, xToSvg, yToSvg)}
              stroke="var(--accent)"
              strokeWidth={2.25}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {mirrorInside ? (
              <circle cx={xToSvg(info.y)} cy={yToSvg(info.x)} r={4.2} fill="var(--ok)" />
            ) : null}
            {expInside ? (
              <circle cx={xToSvg(info.x)} cy={yToSvg(info.y)} r={4.2} fill="var(--accent)" />
            ) : null}
          </g>
        </svg>
      }
      readout={
        <div>
          <p className="text-sm font-medium text-[var(--ink)]">{info.powerText}</p>
          <LabMetricRow
            items={[
              { label: "Power", value: info.powerText, tone: "accent" },
              { label: "Inverse", value: info.inverseText, tone: "ok" },
            ]}
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-exp-log-input"
            label="Input (x)"
            valueText={formatLabNum(info.x)}
            min={-2}
            max={2}
            step={0.5}
            value={info.x}
            onChange={setX}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Exponential base">
            {EXP_LOG_PRESETS.map((preset) => (
              <LabPresetButton
                key={String(preset.id)}
                active={base === preset.id}
                onClick={() => setBase(preset.id)}
              >
                {preset.label}
              </LabPresetButton>
            ))}
          </div>
        </>
      }
    />
  );
}

// ============================================================================
// 14. COMPOSITION & INVERSE
// ============================================================================

const COMPOSITION_PRESETS: Array<{ id: CompositionPreset; label: string }> = [
  { id: "scale", label: "Scale" },
  { id: "shifts", label: "Shifts" },
  { id: "twice", label: "Twice" },
  { id: "inverse", label: "Inverse" },
];

function CompositionLab() {
  const clipId = `composition-${useId().replace(/:/g, "")}`;
  const [preset, setPreset] = useState<CompositionPreset>("scale");
  const [x, setX] = useState(1);
  const info = useMemo(() => analyzeComposition(x, preset), [x, preset]);

  const { xMin, xMax, yMin, yMax } = COMPOSITION_WINDOW;
  const xSpan = xMax - xMin;
  const ySpan = yMax - yMin;
  const innerW = PLOT_W - 2 * PAD;
  const innerH = PLOT_H - 2 * PAD;
  const scale = Math.min(innerW / xSpan, innerH / ySpan);
  const plotW = scale * xSpan;
  const plotH = scale * ySpan;
  const originX = PAD + (innerW - plotW) / 2;
  const originY = PAD + (innerH - plotH) / 2;
  const xToSvg = (px: number) => originX + ((px - xMin) / xSpan) * plotW;
  const yToSvg = (py: number) => originY + plotH - ((py - yMin) / ySpan) * plotH;

  const xTicks: number[] = [];
  for (let tick = xMin; tick <= xMax; tick += 1) xTicks.push(tick);
  const yTicks: number[] = [];
  for (let tick = yMin; tick <= yMax; tick += 1) yTicks.push(tick);

  const presetLabel = COMPOSITION_PRESETS.find((item) => item.id === info.preset)?.label ?? "Scale";
  const metrics =
    info.preset === "inverse"
      ? [
          { label: "y", value: formatLabNum(info.y), tone: "accent" as const },
          { label: "Inverse", value: info.inverseText, tone: "ok" as const },
        ]
      : info.preset === "twice"
        ? [
            { label: "f(f(x))", value: info.twiceText, tone: "accent" as const },
            { label: "Trap", value: info.trapText, tone: "warn" as const },
          ]
        : [
            { label: "f(g(x))", value: info.fgText, tone: "accent" as const },
            {
              label: "g(f(x))",
              value: info.gfText,
              tone: info.orderDiffers ? ("warn" as const) : ("ok" as const),
            },
          ];
  const statusTone =
    info.preset === "twice" || info.clipped || (info.preset === "inverse" && info.inverse === null)
      ? "warn"
      : info.orderDiffers
        ? "accent"
        : "ok";

  return (
    <ConceptLabShell
      title="Composition & Inverse"
      statusText={info.statusText}
      statusTone={statusTone}
      onReset={() => {
        setPreset("scale");
        setX(1);
      }}
      visual={
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          role="img"
          aria-label={`Composition graph for the ${presetLabel} preset at x = ${formatLabNum(info.x)}`}
          className="block h-auto max-h-[240px] w-full min-w-0 max-w-full"
          fill="none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={originX} y={originY} width={plotW} height={plotH} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            {xTicks.map((tick) => (
              <line
                key={`vx-${tick}`}
                x1={xToSvg(tick)}
                y1={yToSvg(yMin)}
                x2={xToSvg(tick)}
                y2={yToSvg(yMax)}
                stroke="var(--hairline)"
                strokeWidth={0.7}
              />
            ))}
            {yTicks.map((tick) => (
              <line
                key={`hy-${tick}`}
                x1={xToSvg(xMin)}
                y1={yToSvg(tick)}
                x2={xToSvg(xMax)}
                y2={yToSvg(tick)}
                stroke="var(--hairline)"
                strokeWidth={0.7}
              />
            ))}
            <line
              x1={xToSvg(xMin)}
              y1={yToSvg(0)}
              x2={xToSvg(xMax)}
              y2={yToSvg(0)}
              stroke="var(--hairline)"
              strokeWidth={1.5}
            />
            <line
              x1={xToSvg(0)}
              y1={yToSvg(yMin)}
              x2={xToSvg(0)}
              y2={yToSvg(yMax)}
              stroke="var(--hairline)"
              strokeWidth={1.5}
            />
            <line
              x1={xToSvg(xMin)}
              y1={yToSvg(xMin)}
              x2={xToSvg(xMax)}
              y2={yToSvg(xMax)}
              stroke="var(--muted)"
              strokeWidth={1.25}
              strokeDasharray="5 4"
            />
            {info.secondaryCurve.length > 1 ? (
              <path
                d={toPath(info.secondaryCurve, xToSvg, yToSvg)}
                stroke="var(--ok)"
                strokeWidth={2.25}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ) : null}
            {info.primaryCurve.length > 1 ? (
              <path
                d={toPath(info.primaryCurve, xToSvg, yToSvg)}
                stroke="var(--accent)"
                strokeWidth={2.25}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ) : null}
            {info.marks.map((mark, index) => (
              <circle
                key={`${mark.tone}-${index}`}
                cx={xToSvg(mark.x)}
                cy={yToSvg(mark.y)}
                r={4.2}
                fill={`var(--${mark.tone})`}
              />
            ))}
          </g>
        </svg>
      }
      readout={
        <div>
          <p className="text-sm font-medium text-[var(--ink)]">{info.summaryText}</p>
          <LabMetricRow items={metrics} />
        </div>
      }
      controls={
        <>
          <LabSlider
            id="lab-composition-input"
            label="Input (x)"
            valueText={formatLabNum(info.x)}
            min={-2}
            max={6}
            step={1}
            value={info.x}
            onChange={setX}
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Composition presets">
            {COMPOSITION_PRESETS.map((item) => (
              <LabPresetButton
                key={item.id}
                active={preset === item.id}
                onClick={() => {
                  setPreset(item.id);
                  if (item.id === "inverse") setX(4);
                }}
              >
                {item.label}
              </LabPresetButton>
            ))}
          </div>
        </>
      }
    />
  );
}

// ============================================================================
// 15. RADICALS & RATIONALS
// ============================================================================

const CANCEL_PRESETS: Array<{ id: RationalCancelPreset; label: string }> = [
  { id: "difference", label: "Difference" },
  { id: "square", label: "Square" },
];

function RadicalRootFigure({
  k,
  leftover,
  inside,
}: {
  k: number;
  leftover: number;
  inside: number;
}) {
  const grid = 146;
  const cell = grid / k;
  const left = 28;
  const top = 34;
  const tile = 16;
  const gap = 4;
  const cols = leftover > 5 ? 2 : 1;
  const rows = Math.ceil(leftover / cols);
  const blockW = cols * tile + (cols - 1) * gap;
  const blockH = rows * tile + (rows - 1) * gap;
  const packX = left + grid + 26;
  const packY = top + Math.max(0, (grid - blockH) / 2);
  const tiles: Array<{ x: number; y: number }> = [];
  for (let index = 0; index < leftover; index += 1) {
    const col = index % cols;
    const row = Math.floor(index / cols);
    tiles.push({
      x: packX + col * (tile + gap),
      y: packY + row * (tile + gap),
    });
  }

  return (
    <g>
      <text x={left} y={18} fill="var(--muted)" className="font-mono text-[11px]">
        {`√${formatLabNum(inside)}`}
      </text>
      <rect
        x={svgNum(left)}
        y={svgNum(top)}
        width={svgNum(grid)}
        height={svgNum(grid)}
        fill="var(--accent-bg)"
        stroke="var(--accent)"
        strokeWidth={1.75}
      />
      {Array.from({ length: Math.max(0, k - 1) }, (_, index) => {
        const offset = (index + 1) * cell;
        return (
          <g key={`cell-${index}`}>
            <line
              x1={svgNum(left + offset)}
              y1={svgNum(top)}
              x2={svgNum(left + offset)}
              y2={svgNum(top + grid)}
              stroke="var(--accent)"
              strokeWidth={1}
            />
            <line
              x1={svgNum(left)}
              y1={svgNum(top + offset)}
              x2={svgNum(left + grid)}
              y2={svgNum(top + offset)}
              stroke="var(--accent)"
              strokeWidth={1}
            />
          </g>
        );
      })}
      <text
        x={svgNum(left + grid / 2)}
        y={svgNum(Math.min(top + grid + 16, PLOT_H - 8))}
        textAnchor="middle"
        fill="var(--ink)"
        className="font-mono text-[11px]"
      >
        {`${formatLabNum(k)} × ${formatLabNum(k)}`}
      </text>
      {tiles.map((pos, index) => (
        <rect
          key={`leftover-${index}`}
          x={svgNum(pos.x)}
          y={svgNum(pos.y)}
          width={tile}
          height={tile}
          fill="var(--accent)"
        />
      ))}
      <text
        x={svgNum(packX + blockW / 2)}
        y={svgNum(Math.min(packY + blockH + 16, PLOT_H - 8))}
        textAnchor="middle"
        fill="var(--muted)"
        className="font-mono text-[11px]"
      >
        {`n = ${formatLabNum(leftover)}`}
      </text>
    </g>
  );
}

function RadicalRationalLab() {
  const clipId = `radical-rational-${useId().replace(/:/g, "")}`;
  const [mode, setMode] = useState<"root" | "cancel">("root");
  const [k, setK] = useState(5);
  const [leftover, setLeftover] = useState(2);
  const [p, setP] = useState(3);
  const [preset, setPreset] = useState<RationalCancelPreset>("difference");
  const [probeX, setProbeX] = useState(3);

  const radical = useMemo(() => analyzeRadical(k, leftover), [k, leftover]);
  const rational = useMemo(
    () => analyzeRationalCancel(p, preset, probeX),
    [p, preset, probeX],
  );

  const { xMin, xMax, yMin, yMax } = RATIONAL_WINDOW;
  const xSpan = xMax - xMin;
  const ySpan = yMax - yMin;
  const innerW = PLOT_W - 2 * PAD;
  const innerH = PLOT_H - 2 * PAD;
  const scale = Math.min(innerW / xSpan, innerH / ySpan);
  const plotW = scale * xSpan;
  const plotH = scale * ySpan;
  const originX = PAD + (innerW - plotW) / 2;
  const originY = PAD + (innerH - plotH) / 2;
  const xToSvg = (px: number) => originX + ((px - xMin) / xSpan) * plotW;
  const yToSvg = (py: number) => originY + plotH - ((py - yMin) / ySpan) * plotH;

  const xTicks: number[] = [];
  for (let tick = xMin; tick <= xMax; tick += 2) xTicks.push(tick);
  const yTicks: number[] = [];
  for (let tick = yMin; tick <= yMax; tick += 2) yTicks.push(tick);

  const rootLabel = `Root mode, simplest form ${radical.simplifiedText}`;
  const cancelLabel = `Cancel mode, simplest form ${rational.simplifiedText}, hole x = ${formatLabNum(rational.holeX)}`;
  const showProbe = !rational.isUndefined && rational.y !== null;

  return (
    <ConceptLabShell
      title="Radicals & Rationals"
      statusText={mode === "root" ? radical.statusText : rational.statusText}
      statusTone={
        mode === "root" ? (radical.isWhole ? "ok" : "accent") : rational.isUndefined ? "warn" : "ok"
      }
      onReset={() => {
        setMode("root");
        setK(5);
        setLeftover(2);
        setP(3);
        setPreset("difference");
        setProbeX(3);
      }}
      visual={
        mode === "root" ? (
          <svg
            viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
            role="img"
            aria-label={rootLabel}
            className="block h-auto max-h-[240px] w-full min-w-0 max-w-full"
            fill="none"
          >
            <RadicalRootFigure k={radical.k} leftover={radical.leftover} inside={radical.inside} />
          </svg>
        ) : (
          <svg
            viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
            role="img"
            aria-label={cancelLabel}
            className="block h-auto max-h-[240px] w-full min-w-0 max-w-full"
            fill="none"
          >
            <defs>
              <clipPath id={clipId}>
                <rect x={originX} y={originY} width={plotW} height={plotH} />
              </clipPath>
            </defs>
            <text x={12} y={16} fill="var(--muted)" className="font-mono text-[11px]">
              {rational.simplifiedText}
            </text>
            <g clipPath={`url(#${clipId})`}>
              {xTicks.map((tick) => (
                <line
                  key={`vx-${tick}`}
                  x1={xToSvg(tick)}
                  y1={yToSvg(yMin)}
                  x2={xToSvg(tick)}
                  y2={yToSvg(yMax)}
                  stroke="var(--hairline)"
                  strokeWidth={0.7}
                />
              ))}
              {yTicks.map((tick) => (
                <line
                  key={`hy-${tick}`}
                  x1={xToSvg(xMin)}
                  y1={yToSvg(tick)}
                  x2={xToSvg(xMax)}
                  y2={yToSvg(tick)}
                  stroke="var(--hairline)"
                  strokeWidth={0.7}
                />
              ))}
              <line
                x1={xToSvg(xMin)}
                y1={yToSvg(0)}
                x2={xToSvg(xMax)}
                y2={yToSvg(0)}
                stroke="var(--hairline)"
                strokeWidth={1.5}
              />
              <line
                x1={xToSvg(0)}
                y1={yToSvg(yMin)}
                x2={xToSvg(0)}
                y2={yToSvg(yMax)}
                stroke="var(--hairline)"
                strokeWidth={1.5}
              />
              {rational.curve.length > 1 ? (
                <path
                  d={toPath(rational.curve, xToSvg, yToSvg)}
                  stroke="var(--accent)"
                  strokeWidth={2.25}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ) : null}
              <circle
                cx={xToSvg(rational.hole.x)}
                cy={yToSvg(rational.hole.y)}
                r={4.8}
                fill="var(--surface)"
                stroke="var(--warn)"
                strokeWidth={1.8}
              />
              {showProbe ? (
                <circle
                  cx={xToSvg(rational.probeX)}
                  cy={yToSvg(rational.y as number)}
                  r={4.2}
                  fill="var(--ok)"
                />
              ) : null}
            </g>
          </svg>
        )
      }
      readout={
        mode === "root" ? (
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">
              {`√${formatLabNum(radical.inside)} = ${radical.simplifiedText}`}
            </p>
            <LabMetricRow
              items={[
                { label: "Inside", value: formatLabNum(radical.inside) },
                { label: "Pulled out", value: formatLabNum(radical.k), tone: "accent" },
                { label: "Simplest form", value: radical.simplifiedText, tone: "ok" },
              ]}
            />
          </div>
        ) : (
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">
              {`${rational.rawExprText} simplifies to ${rational.simplifiedText}.`}
            </p>
            <LabMetricRow
              items={[
                { label: "Simplified", value: rational.simplifiedText, tone: "accent" },
                { label: "Hole", value: `x = ${formatLabNum(rational.holeX)}`, tone: "warn" },
                {
                  label: "Probe",
                  value:
                    rational.isUndefined || rational.y === null
                      ? "Undefined"
                      : `y = ${formatLabNum(rational.y)}`,
                  tone: rational.isUndefined ? "warn" : "ok",
                },
              ]}
            />
          </div>
        )
      }
      controls={
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lab mode">
            <LabPresetButton active={mode === "root"} onClick={() => setMode("root")}>
              Root
            </LabPresetButton>
            <LabPresetButton active={mode === "cancel"} onClick={() => setMode("cancel")}>
              Cancel
            </LabPresetButton>
          </div>
          {mode === "root" ? (
            <>
              <LabSlider
                id="lab-radical-k"
                label="Factor (k)"
                valueText={formatLabNum(radical.k)}
                min={2}
                max={7}
                step={1}
                value={radical.k}
                onChange={setK}
              />
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Leftover under the radical">
                {RADICAL_LEFTOVERS.map((n) => (
                  <LabPresetButton
                    key={n}
                    active={radical.leftover === n}
                    onClick={() => setLeftover(n)}
                  >
                    {n}
                  </LabPresetButton>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Cancel form">
                {CANCEL_PRESETS.map((item) => (
                  <LabPresetButton
                    key={item.id}
                    active={rational.preset === item.id}
                    onClick={() => setPreset(item.id)}
                  >
                    {item.label}
                  </LabPresetButton>
                ))}
              </div>
              <LabSlider
                id="lab-rational-p"
                label="Constant (p)"
                valueText={formatLabNum(rational.p)}
                min={2}
                max={8}
                step={1}
                value={rational.p}
                onChange={setP}
              />
              <LabSlider
                id="lab-rational-probe"
                label="Probe (x)"
                valueText={formatLabNum(rational.probeX)}
                min={-8}
                max={8}
                step={1}
                value={rational.probeX}
                onChange={setProbeX}
              />
            </>
          )}
        </>
      }
    />
  );
}
