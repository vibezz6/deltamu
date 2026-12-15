import type { KnowledgeNode, MathDomain } from "./types";

type PreviewKind =
  | "place"
  | "factors"
  | "split"
  | "order"
  | "numberline"
  | "fraction"
  | "slope"
  | "triangle"
  | "parabola"
  | "curve"
  | "circle"
  | "grid";

const PREVIEW_LABEL: Record<PreviewKind, string> = {
  place: "Place value columns",
  factors: "Prime factorization 12 equals 2 squared times 3, with GCF and LCM markers",
  split: "Split multiplication 24 times 15 as 240 plus 120",
  order: "Order of operations 3 plus 4 times 5 equals 23",
  numberline: "Number line from minus 8 to 2 with points at minus 8 and minus 2",
  fraction: "Fraction bar showing 3 of 5 equal parts",
  slope: "Coordinate plane with a positive slope",
  triangle: "Triangle",
  parabola: "Parabola on a coordinate plane",
  curve: "Curve with a tangent line",
  circle: "Circle with a radius",
  grid: "Coordinate grid",
};

function previewKindForNode(node: KnowledgeNode): PreviewKind {
  if (node.id === "factors-multiples") return "factors";
  if (node.id === "multi-digit-ops") return "split";
  if (node.id === "order-of-ops") return "order";
  if (node.id === "integers-negatives") return "numberline";
  if (node.id === "place-value") return "place";
  return previewKind(node.domain, node.tier);
}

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
        stroke="var(--accent)"
        strokeWidth="1.25"
      />
      <circle cx="8" cy="8" r="1.7" fill="var(--accent)" />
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
          state === "complete"
            ? "var(--ok)"
            : state === "active"
              ? "var(--accent)"
              : tier === 9
                ? "var(--accent-soft)"
                : "var(--hairline)";
        return (
          <rect
            key={tier}
            x={x}
            y={active ? 12 : 16}
            width={active ? 13 : 11}
            height={active ? 8 : 4}
            rx={2}
            fill={fill}
          />
        );
      })}
      {activeTier ? (
        <text
          x={4 + (activeTier - 1) * 17}
          y={9}
          fill="var(--accent)"
          fontSize="8"
          fontFamily="var(--font-mono), ui-monospace, monospace"
        >
          {roman[activeTier]}
        </text>
      ) : null}
    </svg>
  );
}

export function TopicPreview({
  node,
  plate = false,
}: {
  node: KnowledgeNode;
  plate?: boolean;
}) {
  const kind = previewKindForNode(node);
  return (
    <svg
      viewBox={plate ? "0 0 640 260" : "0 0 220 140"}
      className={
        plate
          ? "mx-auto h-auto w-full max-w-[440px]"
          : "h-24 w-[42%] max-w-[200px] shrink-0"
      }
      role="img"
      aria-label={PREVIEW_LABEL[kind]}
      fill="none"
    >
      {plate ? <PlateFigure kind={kind} /> : null}
      {!plate && kind === "factors" ? <FactorsFigure /> : null}
      {!plate && kind === "split" ? <SplitFigure /> : null}
      {!plate && kind === "order" ? <OrderFigure /> : null}
      {!plate && kind === "numberline" ? <NumberLineFigure /> : null}
      {!plate && kind === "place" ? <PlaceFigure /> : null}
      {!plate && kind === "fraction" ? <FractionFigure /> : null}
      {!plate && kind === "slope" ? <SlopeFigure /> : null}
      {!plate && kind === "triangle" ? <TriangleFigure /> : null}
      {!plate && kind === "parabola" ? <ParabolaFigure /> : null}
      {!plate && kind === "curve" ? <CurveFigure /> : null}
      {!plate && kind === "circle" ? <CircleFigure /> : null}
      {!plate && kind === "grid" ? <GridFigure /> : null}
    </svg>
  );
}

function PlateFigure({ kind }: { kind: PreviewKind }) {
  if (kind === "place") return <PlacePlate />;
  if (kind === "factors") return <FactorsPlate />;
  if (kind === "split") return <SplitPlate />;
  if (kind === "order") return <OrderPlate />;
  if (kind === "numberline") return <NumberLinePlate />;
  if (kind === "fraction") return <FractionPlate />;
  return (
    <g>
      <PlateAxes />
      {kind === "slope" ? <SlopePlate /> : null}
      {kind === "triangle" ? <TrianglePlate /> : null}
      {kind === "parabola" ? <ParabolaPlate /> : null}
      {kind === "curve" ? <CurvePlate /> : null}
      {kind === "circle" ? <CirclePlate /> : null}
      {kind === "grid" ? <GridPlate /> : null}
    </g>
  );
}

function PlateAxes() {
  const xs = [80, 160, 240, 320, 400, 480, 560];
  const ys = [36, 84, 132, 180, 228];
  return (
    <g>
      <g stroke="var(--hairline)" strokeWidth="1">
        {xs.map((x) => (
          <line key={`v-${x}`} x1={x} x2={x} y1={20} y2={248} />
        ))}
        {ys.map((y) => (
          <line key={`h-${y}`} x1={48} x2={608} y1={y} y2={y} />
        ))}
      </g>
      <g stroke="var(--accent)" strokeWidth="1.5" fill="var(--accent)">
        <line x1={36} x2={612} y1={220} y2={220} />
        <polygon points="612,220 604,216 604,224" stroke="none" />
        <line x1={92} x2={92} y1={252} y2={12} />
        <polygon points="92,12 88,20 96,20" stroke="none" />
      </g>
      <text x="618" y="224" fill="var(--accent)" fontSize="15" fontStyle="italic" fontFamily="var(--font-serif), Georgia, serif">
        x
      </text>
      <text x="86" y="12" fill="var(--accent)" fontSize="15" fontStyle="italic" fontFamily="var(--font-serif), Georgia, serif">
        y
      </text>
    </g>
  );
}

function PlacePlate() {
  return (
    <g>
      {[0, 1, 2].map((column) => (
        <rect
          key={column}
          x={96 + column * 156}
          y={36}
          width={120}
          height={146}
          rx={8}
          fill={column === 1 ? "var(--accent-soft)" : "var(--surface)"}
          stroke={column === 1 ? "var(--accent)" : "var(--hairline)"}
          strokeWidth={column === 1 ? 1.5 : 1}
        />
      ))}
      <text x={156} y={122} textAnchor="middle" fill="var(--muted)" fontSize="36" fontFamily="var(--font-mono), ui-monospace, monospace">
        4
      </text>
      <text x={312} y={122} textAnchor="middle" fill="var(--ink)" fontSize="36" fontFamily="var(--font-mono), ui-monospace, monospace">
        7
      </text>
      <text x={468} y={122} textAnchor="middle" fill="var(--muted)" fontSize="36" fontFamily="var(--font-mono), ui-monospace, monospace">
        6
      </text>
      <text x={156} y={216} textAnchor="middle" fill="var(--muted)" fontSize="13" fontFamily="var(--font-mono), ui-monospace, monospace">
        100
      </text>
      <text x={312} y={216} textAnchor="middle" fill="var(--accent)" fontSize="13" fontFamily="var(--font-mono), ui-monospace, monospace">
        10
      </text>
      <text x={468} y={216} textAnchor="middle" fill="var(--muted)" fontSize="13" fontFamily="var(--font-mono), ui-monospace, monospace">
        1
      </text>
    </g>
  );
}

function FactorsPlate() {
  const divisors = [1, 2, 3, 4, 6, 12];
  return (
    <g>
      <text x={320} y={88} textAnchor="middle" fill="var(--ink)" fontSize="42" fontFamily="var(--font-serif), Georgia, serif">
        12 = 2<tspan dy="-16" fontSize="24">2</tspan>
        <tspan dy="16"> × 3</tspan>
      </text>
      {divisors.map((value, index) => {
        const highlighted = value === 2 || value === 3;
        return (
          <g key={value}>
            <rect
              x={110 + index * 72}
              y={122}
              width={56}
              height={44}
              rx={8}
              fill={highlighted ? "var(--accent-soft)" : "var(--surface)"}
              stroke={highlighted ? "var(--accent)" : "var(--hairline)"}
              strokeWidth={highlighted ? 1.5 : 1}
            />
            <text x={138 + index * 72} y={151} textAnchor="middle" fill={highlighted ? "var(--ink)" : "var(--muted)"} fontSize="20" fontFamily="var(--font-mono), ui-monospace, monospace">
              {value}
            </text>
          </g>
        );
      })}
      <text x={320} y={204} textAnchor="middle" fill="var(--muted)" fontSize="13" fontFamily="var(--font-mono), ui-monospace, monospace">
        prime factors 2 · 3
      </text>
      <text x={192} y={236} textAnchor="middle" fill="var(--accent)" fontSize="14" fontFamily="var(--font-mono), ui-monospace, monospace">
        GCF(12, 18) = 6
      </text>
      <text x={448} y={236} textAnchor="middle" fill="var(--ochre)" fontSize="14" fontFamily="var(--font-mono), ui-monospace, monospace">
        LCM(12, 18) = 36
      </text>
    </g>
  );
}

function SplitPlate() {
  return (
    <g>
      <text x={320} y={76} textAnchor="middle" fill="var(--ink)" fontSize="34" fontFamily="var(--font-serif), Georgia, serif">
        24 × 15 = 360
      </text>
      <rect x={116} y={104} width={186} height={52} rx={8} fill="var(--surface)" stroke="var(--hairline)" />
      <rect x={314} y={104} width={210} height={52} rx={8} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={1.5} />
      <text x={209} y={137} textAnchor="middle" fill="var(--muted)" fontSize="19" fontFamily="var(--font-mono), ui-monospace, monospace">
        24 × 10 = 240
      </text>
      <text x={419} y={137} textAnchor="middle" fill="var(--ink)" fontSize="19" fontFamily="var(--font-mono), ui-monospace, monospace">
        24 × 5 = 120
      </text>
      <text x={320} y={202} textAnchor="middle" fill="var(--muted)" fontSize="14" fontFamily="var(--font-mono), ui-monospace, monospace">
        split 15 into tens and ones, then add
      </text>
      <text x={320} y={236} textAnchor="middle" fill="var(--accent)" fontSize="16" fontFamily="var(--font-mono), ui-monospace, monospace">
        240 + 120 = 360
      </text>
    </g>
  );
}

function OrderPlate() {
  const steps = ["P", "E", "MD", "AS"];
  return (
    <g>
      <text x={320} y={76} textAnchor="middle" fill="var(--ink)" fontSize="34" fontFamily="var(--font-serif), Georgia, serif">
        3 + 4 × 5 = 23
      </text>
      {steps.map((step, index) => {
        const highlighted = step === "MD";
        return (
          <g key={step}>
            <rect
              x={176 + index * 78}
              y={104}
              width={62}
              height={52}
              rx={8}
              fill={highlighted ? "var(--accent-soft)" : "var(--surface)"}
              stroke={highlighted ? "var(--accent)" : "var(--hairline)"}
              strokeWidth={highlighted ? 1.5 : 1}
            />
            <text x={207 + index * 78} y={137} textAnchor="middle" fill={highlighted ? "var(--ink)" : "var(--muted)"} fontSize="20" fontFamily="var(--font-mono), ui-monospace, monospace">
              {step}
            </text>
          </g>
        );
      })}
      <text x={320} y={204} textAnchor="middle" fill="var(--muted)" fontSize="14" fontFamily="var(--font-mono), ui-monospace, monospace">
        multiply before adding, left to right
      </text>
      <text x={320} y={238} textAnchor="middle" fill="var(--accent)" fontSize="16" fontFamily="var(--font-mono), ui-monospace, monospace">
        3 + 20 = 23
      </text>
    </g>
  );
}

function NumberLinePlate() {
  const ticks = [-8, -6, -4, -2, 0, 2];
  const xFor = (value: number) => 96 + ((value + 8) / 10) * 448;
  return (
    <g>
      <line x1={72} x2={568} y1={132} y2={132} stroke="var(--accent)" strokeWidth="1.5" />
      <polygon points="568,132 556,128 556,136" fill="var(--accent)" />
      {ticks.map((value) => (
        <g key={value}>
          <line x1={xFor(value)} x2={xFor(value)} y1={124} y2={140} stroke="var(--hairline)" strokeWidth="1.5" />
          <text x={xFor(value)} y={166} textAnchor="middle" fill={value === 0 ? "var(--accent)" : "var(--muted)"} fontSize="14" fontFamily="var(--font-mono), ui-monospace, monospace">
            {value}
          </text>
        </g>
      ))}
      <circle cx={xFor(-8)} cy={132} r={6} fill="var(--surface)" stroke="var(--accent)" strokeWidth="2.25" />
      <circle cx={xFor(-2)} cy={132} r={6} fill="var(--surface)" stroke="var(--ok)" strokeWidth="2.25" />
      <text x={xFor(-8)} y={104} textAnchor="middle" fill="var(--ink)" fontSize="15" fontFamily="var(--font-mono), ui-monospace, monospace">
        −8
      </text>
      <text x={xFor(-2)} y={104} textAnchor="middle" fill="var(--ink)" fontSize="15" fontFamily="var(--font-mono), ui-monospace, monospace">
        −2 warmer
      </text>
      <text x={320} y={222} textAnchor="middle" fill="var(--muted)" fontSize="13" fontFamily="var(--font-mono), ui-monospace, monospace">
        right is greater · left is smaller
      </text>
    </g>
  );
}

function FractionPlate() {
  return (
    <g>
      <text
        x={320}
        y={68}
        textAnchor="middle"
        fill="var(--ink)"
        fontSize="30"
        fontFamily="var(--font-serif), Georgia, serif"
      >
        3 / 5
      </text>
      <rect
        x={96}
        y={94}
        width={448}
        height={80}
        rx={12}
        fill="var(--accent-soft)"
        stroke="var(--hairline)"
        strokeWidth="1"
      />
      {[0, 1, 2, 3, 4].map((part) => {
        const filled = part < 3;
        return (
          <rect
            key={part}
            x={108 + part * 86}
            y={106}
            width={78}
            height={56}
            rx={8}
            fill={filled ? "var(--accent)" : "var(--surface)"}
            opacity={filled ? 0.9 : 1}
            stroke={filled ? "var(--accent)" : "var(--hairline)"}
            strokeWidth="1.25"
          />
        );
      })}
      <text
        x={320}
        y={214}
        textAnchor="middle"
        fill="var(--muted)"
        fontSize="13"
        fontFamily="var(--font-mono), ui-monospace, monospace"
      >
        3 of 5 equal parts
      </text>
    </g>
  );
}

function SlopePlate() {
  return (
    <g>
      <g fill="none" stroke="var(--muted)" strokeDasharray="5 4" strokeWidth="1.25">
        <line x1={210} x2={430} y1={176} y2={176} />
        <line x1={430} x2={430} y1={176} y2={72} />
      </g>
      <polyline fill="none" points="418,176 418,164 430,164" stroke="var(--muted)" strokeWidth="1" />
      <line x1={120} x2={530} y1={214} y2={36} stroke="var(--accent)" strokeWidth="2.25" strokeLinecap="round" />
      <text x={300} y={108} fill="var(--accent)" fontSize="18" fontStyle="italic" fontFamily="var(--font-serif), Georgia, serif">
        m
      </text>
      <text x={320} y={196} textAnchor="middle" fill="var(--muted)" fontSize="11" fontFamily="var(--font-mono), ui-monospace, monospace">
        Δx = x − x₁
      </text>
      <text x={444} y={128} fill="var(--muted)" fontSize="11" fontFamily="var(--font-mono), ui-monospace, monospace">
        Δy = y − y₁
      </text>
      <circle cx={210} cy={176} r={5} fill="var(--surface)" stroke="var(--accent)" strokeWidth="2.25" />
      <text x={196} y={162} textAnchor="end" fill="var(--ink)" fontSize="12" fontFamily="var(--font-mono), ui-monospace, monospace">
        (x₁, y₁)
      </text>
      <circle cx={430} cy={72} r={5} fill="var(--accent)" />
      <text x={444} y={64} fill="var(--ink)" fontSize="12" fontFamily="var(--font-mono), ui-monospace, monospace">
        (x, y)
      </text>
    </g>
  );
}

function TrianglePlate() {
  return (
    <g>
      <polygon
        points="180,200 470,200 325,48"
        fill="var(--accent-soft)"
        fillOpacity="0.45"
        stroke="var(--accent)"
        strokeWidth="1.75"
      />
      <line x1={325} x2={325} y1={48} y2={200} stroke="var(--ochre)" strokeDasharray="4 3" strokeWidth="1.5" />
      <text x={338} y={130} fill="var(--muted)" fontSize="12" fontFamily="var(--font-mono), ui-monospace, monospace">
        h
      </text>
    </g>
  );
}

function ParabolaPlate() {
  return (
    <g>
      <path d="M140 210 Q320 8 500 210" fill="none" stroke="var(--accent)" strokeWidth="2.25" strokeLinecap="round" />
      <circle cx={320} cy={109} r={5} fill="var(--surface)" stroke="var(--accent)" strokeWidth="2.25" />
      <text x={336} y={104} fill="var(--muted)" fontSize="12" fontFamily="var(--font-mono), ui-monospace, monospace">
        vertex
      </text>
    </g>
  );
}

function CurvePlate() {
  return (
    <g>
      <path d="M130 196 C210 188 250 64 320 78 S450 168 530 40" fill="none" stroke="var(--accent)" strokeWidth="2.25" strokeLinecap="round" />
      <line x1={250} x2={430} y1={150} y2={36} stroke="var(--ok)" strokeWidth="1.75" strokeLinecap="round" />
      <text x={360} y={78} fill="var(--ok)" fontSize="14" fontStyle="italic" fontFamily="var(--font-serif), Georgia, serif">
        tangent
      </text>
    </g>
  );
}

function CirclePlate() {
  return (
    <g>
      <circle
        cx={330}
        cy={128}
        r={78}
        fill="var(--accent-soft)"
        fillOpacity="0.35"
        stroke="var(--accent)"
        strokeWidth="1.75"
      />
      <line x1={330} x2={392} y1={128} y2={78} stroke="var(--ochre)" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx={330} cy={128} r={3.5} fill="var(--ink)" />
      <text x={360} y={96} fill="var(--muted)" fontSize="13" fontStyle="italic" fontFamily="var(--font-serif), Georgia, serif">
        r
      </text>
    </g>
  );
}

function GridPlate() {
  return (
    <g>
      <circle cx={320} cy={120} r={5} fill="var(--accent)" />
      <text x={334} y={116} fill="var(--muted)" fontSize="12" fontFamily="var(--font-mono), ui-monospace, monospace">
        (x, y)
      </text>
    </g>
  );
}

function FactorsFigure() {
  return (
    <g>
      <text x={110} y={52} textAnchor="middle" fill="var(--ink)" fontSize="20" fontFamily="var(--font-serif), Georgia, serif">
        12 = 2<tspan dy="-8" fontSize="12">2</tspan>
        <tspan dy="8"> × 3</tspan>
      </text>
      <text x={110} y={88} textAnchor="middle" fill="var(--accent)" fontSize="10" fontFamily="var(--font-mono), ui-monospace, monospace">
        GCF = 6
      </text>
      <text x={110} y={108} textAnchor="middle" fill="var(--ochre)" fontSize="10" fontFamily="var(--font-mono), ui-monospace, monospace">
        LCM = 36
      </text>
    </g>
  );
}

function SplitFigure() {
  return (
    <g>
      <text x={110} y={58} textAnchor="middle" fill="var(--ink)" fontSize="17" fontFamily="var(--font-serif), Georgia, serif">
        24 × 15 = 360
      </text>
      <text x={110} y={90} textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="var(--font-mono), ui-monospace, monospace">
        240 + 120
      </text>
    </g>
  );
}

function OrderFigure() {
  return (
    <g>
      <text x={110} y={58} textAnchor="middle" fill="var(--ink)" fontSize="17" fontFamily="var(--font-serif), Georgia, serif">
        3 + 4 × 5 = 23
      </text>
      <text x={110} y={90} textAnchor="middle" fill="var(--accent)" fontSize="10" fontFamily="var(--font-mono), ui-monospace, monospace">
        PEMDAS · MD first
      </text>
    </g>
  );
}

function NumberLineFigure() {
  const xFor = (value: number) => 24 + ((value + 8) / 10) * 172;
  return (
    <g>
      <line x1={18} x2={204} y1={72} y2={72} stroke="var(--accent)" strokeWidth="1.25" />
      {[-8, -2, 0, 2].map((value) => (
        <g key={value}>
          <line x1={xFor(value)} x2={xFor(value)} y1={66} y2={78} stroke="var(--hairline)" />
          <text x={xFor(value)} y={96} textAnchor="middle" fill="var(--muted)" fontSize="9" fontFamily="var(--font-mono), ui-monospace, monospace">
            {value}
          </text>
        </g>
      ))}
      <circle cx={xFor(-8)} cy={72} r={3.5} fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.5" />
      <circle cx={xFor(-2)} cy={72} r={3.5} fill="var(--surface)" stroke="var(--ok)" strokeWidth="1.5" />
    </g>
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
          rx={6}
          fill={column === 1 ? "var(--accent-soft)" : "var(--surface)"}
          stroke={column === 1 ? "var(--accent)" : "var(--hairline)"}
        />
      ))}
      <text x={46} y={70} textAnchor="middle" fill="var(--muted)" fontSize="16" fontFamily="var(--font-mono), ui-monospace, monospace">
        4
      </text>
      <text x={110} y={70} textAnchor="middle" fill="var(--ink)" fontSize="16" fontFamily="var(--font-mono), ui-monospace, monospace">
        7
      </text>
      <text x={174} y={70} textAnchor="middle" fill="var(--muted)" fontSize="16" fontFamily="var(--font-mono), ui-monospace, monospace">
        6
      </text>
      <text x={46} y={122} textAnchor="middle" fill="var(--muted)" fontSize="9" fontFamily="var(--font-mono), ui-monospace, monospace">
        100
      </text>
      <text x={110} y={122} textAnchor="middle" fill="var(--accent)" fontSize="9" fontFamily="var(--font-mono), ui-monospace, monospace">
        10
      </text>
      <text x={174} y={122} textAnchor="middle" fill="var(--muted)" fontSize="9" fontFamily="var(--font-mono), ui-monospace, monospace">
        1
      </text>
    </g>
  );
}

function FractionFigure() {
  return (
    <g>
      <rect
        x={18}
        y={42}
        width={184}
        height={48}
        rx={8}
        fill="var(--accent-soft)"
        stroke="var(--hairline)"
      />
      {[0, 1, 2, 3, 4].map((part) => {
        const filled = part < 3;
        return (
          <rect
            key={part}
            x={24 + part * 35}
            y={48}
            width={31}
            height={36}
            rx={5}
            fill={filled ? "var(--accent)" : "var(--surface)"}
            opacity={filled ? 0.9 : 1}
            stroke={filled ? "var(--accent)" : "var(--hairline)"}
          />
        );
      })}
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
      <line x1={110} x2={110} y1={12} y2={128} stroke="var(--hairline)" strokeWidth="1.25" />
      <line x1={12} x2={208} y1={90} y2={90} stroke="var(--hairline)" strokeWidth="1.25" />
      <line x1={36} x2={184} y1={118} y2={28} stroke="var(--accent)" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="72" cy="96" r="3.5" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.5" />
      <circle cx="156" cy="44" r="3.5" fill="var(--accent)" />
    </g>
  );
}

function TriangleFigure() {
  return (
    <g>
      <polygon
        points="36,112 184,112 110,28"
        fill="var(--accent-soft)"
        fillOpacity="0.45"
        stroke="var(--accent)"
        strokeWidth="1.5"
      />
      <line x1="110" x2="110" y1="28" y2="112" stroke="var(--ochre)" strokeDasharray="3 3" />
    </g>
  );
}

function ParabolaFigure() {
  return (
    <g>
      <line x1="110" x2="110" y1="14" y2="126" stroke="var(--hairline)" />
      <line x1="16" x2="204" y1="108" y2="108" stroke="var(--hairline)" />
      <path d="M28 108 Q110 8 192 108" stroke="var(--accent)" strokeWidth="1.75" strokeLinecap="round" />
    </g>
  );
}

function CurveFigure() {
  return (
    <g>
      <line x1="28" x2="28" y1="16" y2="124" stroke="var(--hairline)" />
      <line x1="28" x2="204" y1="112" y2="112" stroke="var(--hairline)" />
      <path d="M36 104 C70 100 90 40 120 48 S170 96 196 36" stroke="var(--accent)" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="78" x2="168" y1="92" y2="28" stroke="var(--ok)" strokeWidth="1.25" strokeLinecap="round" />
    </g>
  );
}

function CircleFigure() {
  return (
    <g>
      <circle
        cx="110"
        cy="72"
        r="46"
        fill="var(--accent-soft)"
        fillOpacity="0.35"
        stroke="var(--accent)"
        strokeWidth="1.5"
      />
      <line x1="110" x2="148" y1="72" y2="46" stroke="var(--ochre)" strokeWidth="1.5" strokeLinecap="round" />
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
      <circle cx="110" cy="70" r="3.5" fill="var(--accent)" />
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
      <path d={pathOf(left)} stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" />
      <path d={pathOf(right)} stroke="var(--hairline)" strokeWidth="1.5" strokeDasharray="3 3" strokeLinecap="round" />
      {marks.map((mark) =>
        mark.tone === "upcoming" ? (
          <circle
            key={`${mark.x}-${mark.y}`}
            cx={mark.x}
            cy={mark.y}
            r="4"
            fill="var(--surface)"
            stroke="var(--hairline)"
            strokeWidth="1.5"
          />
        ) : mark.tone === "active" ? (
          <circle
            key={`${mark.x}-${mark.y}`}
            cx={mark.x}
            cy={mark.y}
            r="4.5"
            fill="var(--accent-soft)"
            stroke="var(--accent)"
            strokeWidth="1.75"
          />
        ) : (
          <circle key={`${mark.x}-${mark.y}`} cx={mark.x} cy={mark.y} r="4" fill="var(--ok)" />
        ),
      )}
    </svg>
  );
}

function pathOf(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  return points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
}
