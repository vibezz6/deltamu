import type { KnowledgeNode, MathDomain } from "./types";

type PreviewKind =
  | "place"
  | "fraction"
  | "slope"
  | "triangle"
  | "parabola"
  | "curve"
  | "circle"
  | "grid";

const PREVIEW_LABEL: Record<PreviewKind, string> = {
  place: "Place value columns",
  fraction: "Fraction bar",
  slope: "Coordinate plane with a positive slope",
  triangle: "Triangle",
  parabola: "Parabola on a coordinate plane",
  curve: "Curve with a tangent line",
  circle: "Circle with a radius",
  grid: "Coordinate grid",
};

function previewKind(domain: MathDomain, tier: number): PreviewKind {
  if (domain === "foundations" && tier <= 1) return "place";
  if (domain === "fractions-decimals" || domain === "ratios-percents") return "fraction";
  if (domain === "linear-algebra") return "slope";
  if (domain === "geometry-data") return "triangle";
  if (domain === "trig-precalc") return "circle";
  if (domain === "algebra-2") return "parabola";
  if (domain === "calculus") return "curve";
  return "grid";
}

export function OperativeCrestMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <polygon
        points="8,1 14.5,4.75 14.5,11.25 8,15 1.5,11.25 1.5,4.75"
        fill="none"
        stroke="var(--cyan)"
        strokeWidth="1.25"
      />
      <circle cx="8" cy="8" r="1.7" fill="var(--cyan)" />
    </svg>
  );
}

export function TierSingularity({
  activeTier,
  states,
}: {
  activeTier?: number;
  states: Array<"complete" | "active" | "locked">;
}) {
  const roman = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
  return (
    <svg
      viewBox="0 0 156 28"
      className="h-7 w-[148px] max-w-full"
      role="img"
      aria-label="Tier singularity"
    >
      {states.map((state, index) => {
        const tier = index + 1;
        const x = 4 + index * 17;
        const active = tier === activeTier;
        const fill =
          tier === 9 && state !== "complete"
            ? "var(--violet)"
            : state === "locked"
              ? "var(--hairline)"
              : "var(--cyan)";
        return (
          <rect
            key={tier}
            x={x}
            y={active ? 12 : 16}
            width={active ? 13 : 11}
            height={active ? 8 : 4}
            fill={fill}
          />
        );
      })}
      {activeTier ? (
        <text
          x={4 + (activeTier - 1) * 17}
          y={9}
          fill="var(--violet)"
          fontSize="8"
          fontFamily="ui-monospace, monospace"
        >
          {roman[activeTier]}
        </text>
      ) : null}
    </svg>
  );
}

export function TopicPreview({ node }: { node: KnowledgeNode }) {
  const kind = previewKind(node.domain, node.tier);
  return (
    <svg
      viewBox="0 0 220 140"
      className="h-24 w-[42%] max-w-[200px] shrink-0"
      role="img"
      aria-label={PREVIEW_LABEL[kind]}
      fill="none"
    >
      {kind === "place" ? <PlaceFigure /> : null}
      {kind === "fraction" ? <FractionFigure /> : null}
      {kind === "slope" ? <SlopeFigure /> : null}
      {kind === "triangle" ? <TriangleFigure /> : null}
      {kind === "parabola" ? <ParabolaFigure /> : null}
      {kind === "curve" ? <CurveFigure /> : null}
      {kind === "circle" ? <CircleFigure /> : null}
      {kind === "grid" ? <GridFigure /> : null}
    </svg>
  );
}

function PlaceFigure() {
  return (
    <g>
      {[0, 1, 2].map((column) => (
        <rect
          key={column}
          x={22 + column * 64}
          y={24}
          width={48}
          height={78}
          stroke="var(--hairline)"
        />
      ))}
      <rect x={86} y={24} width={48} height={78} fill="var(--cyan)" opacity="0.16" stroke="var(--cyan)" />
      <text x={46} y={70} textAnchor="middle" fill="var(--muted)" fontSize="16" fontFamily="ui-monospace, monospace">
        4
      </text>
      <text x={110} y={70} textAnchor="middle" fill="var(--ink)" fontSize="16" fontFamily="ui-monospace, monospace">
        7
      </text>
      <text x={174} y={70} textAnchor="middle" fill="var(--muted)" fontSize="16" fontFamily="ui-monospace, monospace">
        6
      </text>
      <text x={46} y={122} textAnchor="middle" fill="var(--muted)" fontSize="9" fontFamily="ui-monospace, monospace">
        100
      </text>
      <text x={110} y={122} textAnchor="middle" fill="var(--cyan)" fontSize="9" fontFamily="ui-monospace, monospace">
        10
      </text>
      <text x={174} y={122} textAnchor="middle" fill="var(--muted)" fontSize="9" fontFamily="ui-monospace, monospace">
        1
      </text>
    </g>
  );
}

function FractionFigure() {
  return (
    <g>
      {[0, 1, 2, 3, 4].map((part) => (
        <rect
          key={part}
          x={24 + part * 36}
          y={48}
          width={32}
          height={36}
          fill={part < 3 ? "var(--cyan)" : "none"}
          opacity={part < 3 ? 0.85 : 1}
          stroke="var(--hairline)"
        />
      ))}
    </g>
  );
}

function SlopeFigure() {
  return (
    <g>
      {[40, 80, 120, 160].map((x) => (
        <line key={`v-${x}`} x1={x} x2={x} y1={18} y2={122} stroke="var(--hairline)" />
      ))}
      {[30, 60, 90, 120].map((y) => (
        <line key={`h-${y}`} x1={18} x2={202} y1={y} y2={y} stroke="var(--hairline)" />
      ))}
      <line x1={110} x2={110} y1={12} y2={128} stroke="var(--muted)" strokeWidth="1.25" />
      <line x1={12} x2={208} y1={90} y2={90} stroke="var(--muted)" strokeWidth="1.25" />
      <line x1={36} x2={184} y1={118} y2={28} stroke="var(--cyan)" strokeWidth="1.75" />
      <circle cx="72" cy="96" r="3.5" fill="var(--bg)" stroke="var(--cyan)" strokeWidth="1.5" />
      <circle cx="156" cy="44" r="3.5" fill="var(--cyan)" />
    </g>
  );
}

function TriangleFigure() {
  return (
    <g>
      <polygon points="36,112 184,112 110,28" stroke="var(--cyan)" strokeWidth="1.5" />
      <line x1="110" x2="110" y1="28" y2="112" stroke="var(--muted)" strokeDasharray="3 3" />
    </g>
  );
}

function ParabolaFigure() {
  return (
    <g>
      <line x1="110" x2="110" y1="14" y2="126" stroke="var(--muted)" />
      <line x1="16" x2="204" y1="108" y2="108" stroke="var(--muted)" />
      <path d="M28 108 Q110 8 192 108" stroke="var(--cyan)" strokeWidth="1.75" />
    </g>
  );
}

function CurveFigure() {
  return (
    <g>
      <line x1="28" x2="28" y1="16" y2="124" stroke="var(--muted)" />
      <line x1="28" x2="204" y1="112" y2="112" stroke="var(--muted)" />
      <path d="M36 104 C70 100 90 40 120 48 S170 96 196 36" stroke="var(--cyan)" strokeWidth="1.75" />
      <line x1="78" x2="168" y1="92" y2="28" stroke="var(--accent)" strokeWidth="1.25" />
    </g>
  );
}

function CircleFigure() {
  return (
    <g>
      <circle cx="110" cy="72" r="46" stroke="var(--cyan)" strokeWidth="1.5" />
      <line x1="110" x2="148" y1="72" y2="46" stroke="var(--accent)" />
      <circle cx="110" cy="72" r="2.5" fill="var(--ink)" />
    </g>
  );
}

function GridFigure() {
  return (
    <g>
      {[0, 1, 2, 3, 4].map((index) => (
        <g key={index}>
          <line x1={30 + index * 40} x2={30 + index * 40} y1="22" y2="118" stroke="var(--hairline)" />
          <line x1="30" x2="190" y1={22 + index * 24} y2={22 + index * 24} stroke="var(--hairline)" />
        </g>
      ))}
      <circle cx="110" cy="70" r="3" fill="var(--cyan)" />
    </g>
  );
}

export function ConstellationPreview({
  tones,
}: {
  tones: Array<"mastered" | "active" | "upcoming">;
}) {
  const slots = [
    [30, 58],
    [85, 34],
    [140, 42],
    [195, 46],
    [245, 24],
  ] as const;
  const marks = slots.map((slot, index) => ({
    x: slot[0],
    y: slot[1],
    tone: tones[index] ?? "upcoming",
  }));
  const focus = marks.findIndex((mark) => mark.tone === "active");
  const hinge = focus >= 0 ? focus : Math.max(0, marks.length - 2);
  const left = marks.slice(0, hinge + 1);
  const right = marks.slice(hinge);

  return (
    <svg
      viewBox="0 0 280 80"
      className="h-20 w-full"
      role="img"
      aria-label="Mini constellation preview"
      fill="none"
    >
      <path d={pathOf(left)} stroke="var(--cyan)" strokeWidth="1.25" />
      <path d={pathOf(right)} stroke="var(--violet)" strokeWidth="1.25" strokeDasharray="3 3" />
      {marks.map((mark) =>
        mark.tone === "upcoming" ? (
          <circle
            key={`${mark.x}-${mark.y}`}
            cx={mark.x}
            cy={mark.y}
            r="4"
            fill="var(--bg)"
            stroke="var(--violet)"
            strokeWidth="1.5"
          />
        ) : mark.tone === "active" ? (
          <circle
            key={`${mark.x}-${mark.y}`}
            cx={mark.x}
            cy={mark.y}
            r="4.5"
            fill="var(--bg)"
            stroke="var(--cyan)"
            strokeWidth="1.5"
          />
        ) : (
          <circle key={`${mark.x}-${mark.y}`} cx={mark.x} cy={mark.y} r="4" fill="var(--cyan)" />
        ),
      )}
    </svg>
  );
}

function pathOf(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  return points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
}
