import type { CylinderSpec } from "@/features/stem/sampleLessons";

/**
 * Server-safe cylinder for volume lessons. Fixed proportions, lamplight ink only.
 */

const CX = 108;
const RX = 54;
const RY = 16;
const TOP_Y = 44;
const BOT_Y = 128;

function Measure({ x, y, text }: { x: number; y: number; text: string }) {
  const unknown = text === "?";
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      className={`${unknown ? "fill-[var(--accent)]" : "fill-[var(--text-heading)]"} font-mono text-[11px]`}
    >
      {text}
    </text>
  );
}

export function CylinderFigure({ spec }: { spec: CylinderSpec }) {
  const left = CX - RX;
  const right = CX + RX;
  const body = `M ${left} ${TOP_Y} L ${left} ${BOT_Y} A ${RX} ${RY} 0 0 0 ${right} ${BOT_Y} L ${right} ${TOP_Y} Z`;
  const front = `M ${left} ${TOP_Y} L ${left} ${BOT_Y} A ${RX} ${RY} 0 0 0 ${right} ${BOT_Y} L ${right} ${TOP_Y}`;
  const back = `M ${left} ${BOT_Y} A ${RX} ${RY} 0 0 1 ${right} ${BOT_Y}`;
  const radiusText = spec.radius === "?" ? "?" : `r = ${spec.radius}`;
  const heightText = spec.height === "?" ? "?" : `h = ${spec.height}`;

  return (
    <svg
      viewBox="0 0 240 168"
      className="mt-3 w-full max-w-[240px]"
      style={{ maxWidth: "240px" }}
      role="img"
      aria-label={`Cylinder with radius ${spec.radius} and height ${spec.height}`}
      fill="none"
    >
      <path d={body} fill="var(--surface)" stroke="none" />
      <path
        d={back}
        stroke="var(--rule-strong)"
        strokeWidth={1.1}
        strokeDasharray="4 3"
        strokeOpacity={0.55}
      />
      <path d={front} stroke="var(--rule-strong)" strokeWidth={1.5} />
      <ellipse
        cx={CX}
        cy={TOP_Y}
        rx={RX}
        ry={RY}
        fill="var(--accent-bg)"
        stroke="var(--rule-strong)"
        strokeWidth={1.5}
      />
      <line
        x1={CX}
        y1={TOP_Y}
        x2={CX + RX}
        y2={TOP_Y}
        stroke="var(--accent)"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      <circle cx={CX} cy={TOP_Y} r={2.2} fill="var(--accent)" />
      <line x1={176} y1={TOP_Y} x2={176} y2={BOT_Y} stroke="var(--accent-border)" strokeWidth={1.25} />
      <line x1={172} y1={TOP_Y} x2={180} y2={TOP_Y} stroke="var(--accent-border)" strokeWidth={1.25} />
      <line x1={172} y1={BOT_Y} x2={180} y2={BOT_Y} stroke="var(--accent-border)" strokeWidth={1.25} />
      <Measure x={136} y={18} text={radiusText} />
      <Measure x={204} y={86} text={heightText} />
    </svg>
  );
}
