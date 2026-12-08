import type {
  RightTriangleSpec,
  SimilarTrianglesSpec,
  TriangleSpec,
} from "@/features/stem/sampleLessons";

/**
 * Server-safe triangle diagrams for angle sums, exterior angles, altitudes,
 * and right triangles. Ink comes from lamplight tokens.
 */

type Point = { x: number; y: number };

type TriangleLayout = {
  w: number;
  h: number;
  left: Point;
  right: Point;
  top: Point;
  ray?: Point;
  marks: {
    left: Point;
    right: Point;
    top: Point;
    base: Point;
    leftSide: Point;
    rightSide: Point;
    altitude: Point;
    exterior?: Point;
  };
};

const ACUTE_LAYOUT: TriangleLayout = {
  w: 240,
  h: 172,
  left: { x: 32, y: 124 },
  right: { x: 208, y: 124 },
  top: { x: 96, y: 26 },
  marks: {
    left: { x: 68, y: 102 },
    right: { x: 164, y: 104 },
    top: { x: 104, y: 56 },
    base: { x: 120, y: 150 },
    leftSide: { x: 44, y: 78 },
    rightSide: { x: 172, y: 68 },
    altitude: { x: 118, y: 80 },
  },
};

const EXTERIOR_LAYOUT: TriangleLayout = {
  w: 240,
  h: 172,
  left: { x: 36, y: 122 },
  right: { x: 186, y: 122 },
  top: { x: 106, y: 26 },
  ray: { x: 224, y: 122 },
  marks: {
    left: { x: 78, y: 96 },
    right: { x: 148, y: 98 },
    top: { x: 112, y: 58 },
    base: { x: 111, y: 150 },
    leftSide: { x: 48, y: 72 },
    rightSide: { x: 168, y: 64 },
    altitude: { x: 124, y: 74 },
    exterior: { x: 202, y: 92 },
  },
};

const RIGHT_LAYOUT: TriangleLayout = {
  w: 240,
  h: 176,
  left: { x: 52, y: 128 },
  right: { x: 188, y: 128 },
  top: { x: 52, y: 40 },
  marks: {
    left: { x: 84, y: 106 },
    right: { x: 150, y: 110 },
    top: { x: 76, y: 66 },
    base: { x: 120, y: 154 },
    leftSide: { x: 32, y: 84 },
    rightSide: { x: 138, y: 58 },
    altitude: { x: 118, y: 84 },
  },
};

function heading(from: Point, to: Point): number {
  const deg = (Math.atan2(from.y - to.y, to.x - from.x) * 180) / Math.PI;
  return deg < 0 ? deg + 360 : deg;
}

function arcPoints(origin: Point, startDeg: number, spanDeg: number, radius: number): string {
  const steps = 8;
  const parts: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const deg = startDeg + (spanDeg * i) / steps;
    const rad = (deg * Math.PI) / 180;
    const x = origin.x + radius * Math.cos(rad);
    const y = origin.y - radius * Math.sin(rad);
    parts.push(`${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`);
  }
  return parts.join(" ");
}

function interiorArc(vertex: Point, armA: Point, armB: Point, radius: number): string {
  const a = heading(vertex, armA);
  const b = heading(vertex, armB);
  let span = b - a;
  while (span <= -180) span += 360;
  while (span > 180) span -= 360;
  if (span >= 0) return arcPoints(vertex, a, span, radius);
  return arcPoints(vertex, b, -span, radius);
}

function cornerSquare(corner: Point, dx: number, dy: number): string {
  const x = corner.x + dx;
  const y = corner.y + dy;
  return `${x},${corner.y} ${x},${y} ${corner.x},${y}`;
}

function Mark({ x, y, text }: { x: number; y: number; text?: string }) {
  if (!text) return null;
  const accent = text === "?";
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      className={`${accent ? "fill-[var(--accent)]" : "fill-[var(--text-heading)]"} font-mono text-[11px]`}
    >
      {text}
    </text>
  );
}

function triangleAria(spec: TriangleSpec): string {
  if (spec.ariaLabel?.trim()) return spec.ariaLabel.trim();
  if (spec.rightAngle) return "Right triangle";
  if (spec.exteriorAngle) return "Triangle with exterior angle marked";
  const base = spec.sides?.base?.trim();
  const height = spec.altitude?.trim();
  if (base && height && base !== "?" && height !== "?") {
    return `Triangle with base ${base} and height ${height}`;
  }
  if (spec.altitude || base) return "Triangle with base and height marked";
  if (spec.angles?.top || spec.angles?.left || spec.angles?.right) {
    return "Triangle with labeled angles";
  }
  return "Triangle";
}

function layoutFor(spec: TriangleSpec): TriangleLayout {
  if (spec.rightAngle) return RIGHT_LAYOUT;
  if (spec.exteriorAngle) return EXTERIOR_LAYOUT;
  return ACUTE_LAYOUT;
}

export function TriangleFigure({ spec }: { spec: TriangleSpec }) {
  const layout = layoutFor(spec);
  const { left, right, top, marks } = layout;
  const showAltitude = Boolean(spec.altitude) && !spec.rightAngle;
  const foot = { x: top.x, y: left.y };

  return (
    <svg
      viewBox={`0 0 ${layout.w} ${layout.h}`}
      className="mt-3 w-full max-w-[240px]"
      style={{ maxWidth: "240px" }}
      role="img"
      aria-label={triangleAria(spec)}
      fill="none"
    >
      <polygon
        points={`${left.x},${left.y} ${right.x},${right.y} ${top.x},${top.y}`}
        fill="var(--accent-bg)"
        stroke="var(--rule-strong)"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {spec.rightAngle ? (
        <polyline
          points={cornerSquare(left, 12, -12)}
          stroke="var(--accent)"
          strokeWidth={1.25}
        />
      ) : null}
      {showAltitude ? (
        <>
          <line
            x1={top.x}
            y1={top.y}
            x2={foot.x}
            y2={foot.y}
            stroke="var(--accent)"
            strokeWidth={1.25}
            strokeDasharray="4 3"
          />
          <polyline
            points={cornerSquare(foot, 10, -10)}
            stroke="var(--accent)"
            strokeWidth={1.25}
          />
        </>
      ) : null}
      {layout.ray && spec.exteriorAngle ? (
        <>
          <line
            x1={right.x}
            y1={right.y}
            x2={layout.ray.x}
            y2={layout.ray.y}
            stroke="var(--ink)"
            strokeWidth={1.5}
          />
          <polyline
            points={arcPoints(right, 0, heading(right, top), 18)}
            stroke="var(--accent)"
            strokeWidth={1.25}
          />
        </>
      ) : null}
      {spec.angles?.left ? (
        <polyline
          points={interiorArc(left, top, right, 16)}
          stroke="var(--rule-strong)"
          strokeWidth={1.25}
        />
      ) : null}
      {spec.angles?.right ? (
        <polyline
          points={interiorArc(right, left, top, 16)}
          stroke="var(--rule-strong)"
          strokeWidth={1.25}
        />
      ) : null}
      {spec.angles?.top ? (
        <polyline
          points={interiorArc(top, left, right, 16)}
          stroke="var(--rule-strong)"
          strokeWidth={1.25}
        />
      ) : null}
      <Mark x={marks.left.x} y={marks.left.y} text={spec.angles?.left} />
      <Mark x={marks.right.x} y={marks.right.y} text={spec.angles?.right} />
      <Mark x={marks.top.x} y={marks.top.y} text={spec.angles?.top} />
      {marks.exterior ? (
        <Mark x={marks.exterior.x} y={marks.exterior.y} text={spec.exteriorAngle} />
      ) : null}
      <Mark x={marks.base.x} y={marks.base.y} text={spec.sides?.base} />
      <Mark x={marks.leftSide.x} y={marks.leftSide.y} text={spec.sides?.left} />
      <Mark x={marks.rightSide.x} y={marks.rightSide.y} text={spec.sides?.right} />
      {showAltitude ? <Mark x={marks.altitude.x} y={marks.altitude.y} text={spec.altitude} /> : null}
    </svg>
  );
}

export function RightTriangleAdapter({ spec }: { spec: RightTriangleSpec }) {
  const angle = spec.angle?.trim();
  const side = (value: string) => {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  };
  return (
    <TriangleFigure
      spec={{
        kind: "triangle",
        rightAngle: true,
        ariaLabel: "Right triangle",
        sides: {
          base: side(spec.adjacent),
          left: side(spec.opposite),
          right: side(spec.hypotenuse),
        },
        angles: angle ? { right: angle } : undefined,
      }}
    />
  );
}

export function SimilarTrianglesPair({ spec }: { spec: SimilarTrianglesSpec }) {
  return (
    <svg
      viewBox="0 0 240 132"
      className="mt-3 w-full max-w-[240px]"
      style={{ maxWidth: "240px" }}
      role="img"
      aria-label="Two similar right triangles"
      fill="none"
    >
      <polygon
        points="42,96 78,96 42,48"
        fill="var(--accent-bg)"
        stroke="var(--accent-border)"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <polygon
        points="128,100 188,100 128,20"
        fill="var(--bg-sunken)"
        stroke="var(--rule-strong)"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <polyline points="51,96 51,87 42,87" stroke="var(--accent)" strokeWidth={1.25} />
      <polyline points="137,100 137,91 128,91" stroke="var(--accent)" strokeWidth={1.25} />
      <Mark x={60} y={116} text={spec.leftBase} />
      <Mark x={26} y={72} text={spec.leftHeight} />
      <Mark x={158} y={116} text={spec.rightBase} />
      <Mark x={112} y={60} text={spec.rightHeight} />
    </svg>
  );
}
