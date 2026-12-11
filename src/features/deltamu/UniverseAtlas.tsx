"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import type { KnowledgeNode, MasteryStatus } from "./types";
import type { NodeVisibility } from "./unlocks";

const VB_W = 1280;
const VB_H = 748;

export interface AtlasFrame {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Initial camera sits 55 world units low so Tier I clears the floating filter bar. */
export const ATLAS_HOME: AtlasFrame = { x: 0, y: 55, w: VB_W, h: VB_H };

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function scaleAtlasFrame(frame: AtlasFrame, factor: number): AtlasFrame {
  const w = clamp(frame.w / factor, 280, VB_W * 1.35);
  const h = w * (VB_H / VB_W);
  const cx = frame.x + frame.w / 2;
  const cy = frame.y + frame.h / 2;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/** Zoom while keeping the atlas point under (fx, fy) fractions fixed on screen. */
export function scaleAtlasFrameAround(
  frame: AtlasFrame,
  factor: number,
  fx: number,
  fy: number,
): AtlasFrame {
  const w = clamp(frame.w / factor, 280, VB_W * 1.35);
  const h = w * (VB_H / VB_W);
  const px = frame.x + fx * frame.w;
  const py = frame.y + fy * frame.h;
  return { x: px - fx * w, y: py - fy * h, w, h };
}
const POLAR = { x: 710, y: 340 };
const ROMAN: Record<number, string> = {
  1: "I",
  2: "II",
  3: "III",
  4: "IV",
  5: "V",
  6: "VI",
  7: "VII",
  8: "VIII",
  9: "IX",
  10: "X",
};

export const SECTOR_NAME: Record<number, string> = {
  1: "FOUNDATIONS",
  2: "FRACTIONS",
  3: "RATIOS",
  4: "PRE-ALGEBRA",
  5: "LINEAR SPACE",
  6: "GEOMETRY & DATA",
  7: "ALGEBRA II",
  8: "TRIG & PRECALC",
  9: "CALCULUS I",
  10: "LINEAR ALGEBRA",
};

/** Star clusters sit in the open corridor between the 260px HUD and 310px inspector. */
const ANCHOR: Record<number, { x: number; y: number }> = {
  1: { x: 510, y: 625 },
  2: { x: 555, y: 545 },
  3: { x: 630, y: 455 },
  4: { x: 680, y: 375 },
  5: { x: 710, y: 315 },
  6: { x: 750, y: 490 },
  7: { x: 670, y: 215 },
  8: { x: 750, y: 175 },
  9: { x: 690, y: 120 },
  10: { x: 790, y: 610 },
};

const LABELS: { tier: number; x: number; y: number; text: string; tone: string }[] = [
  { tier: 1, x: 450, y: 680, text: "I · FOUNDATIONS", tone: "var(--ok)" },
  { tier: 2, x: 430, y: 600, text: "II · FRACTIONS", tone: "var(--ok)" },
  { tier: 3, x: 560, y: 490, text: "III · RATIOS", tone: "var(--muted)" },
  { tier: 4, x: 500, y: 340, text: "IV · PRE-ALGEBRA", tone: "var(--muted)" },
  { tier: 5, x: 710, y: 250, text: "V · LINEAR SPACE", tone: "var(--accent)" },
  { tier: 6, x: 740, y: 575, text: "VI · GEOMETRY & DATA", tone: "var(--ochre)" },
  { tier: 7, x: 540, y: 175, text: "VII · ALGEBRA II", tone: "var(--accent)" },
  { tier: 8, x: 770, y: 95, text: "VIII · TRIG & PRECALC", tone: "var(--muted)" },
  { tier: 9, x: 500, y: 91, text: "IX · CALCULUS I SINGULARITY", tone: "var(--accent)" },
  { tier: 10, x: 900, y: 655, text: "X · LINEAR ALGEBRA", tone: "var(--ochre)" },
];

/** Sealed badges are wider than cluster titles, so they get their own columns
 *  with clear vertical separation instead of reusing the title positions. */
const SEALED_POS: Record<number, { x: number; y: number }> = {
  8: { x: 880, y: 118 },
  9: { x: 450, y: 62 },
};

export function layoutAtlas(nodes: readonly KnowledgeNode[]) {
  const byTier = new Map<number, KnowledgeNode[]>();
  for (const node of nodes) {
    const list = byTier.get(node.tier) ?? [];
    list.push(node);
    byTier.set(node.tier, list);
  }
  const pos = new Map<string, { x: number; y: number; index: number }>();
  nodes.forEach((node, index) => {
    const group = byTier.get(node.tier) ?? [node];
    const slot = Math.max(0, group.findIndex((item) => item.id === node.id));
    const anchor = ANCHOR[node.tier] ?? ANCHOR[10]!;
    const spot = cluster(group.length, slot, anchor, node.tier);
    pos.set(node.id, { ...spot, index: index + 1 });
  });
  return pos;
}

export function frameAroundTier(tier: number, nodes: readonly KnowledgeNode[]): AtlasFrame {
  const pos = layoutAtlas(nodes);
  const pts = nodes
    .filter((node) => node.tier === tier)
    .map((node) => pos.get(node.id))
    .filter((spot): spot is { x: number; y: number; index: number } => Boolean(spot));
  if (pts.length === 0) return ATLAS_HOME;
  const minX = Math.min(...pts.map((spot) => spot.x));
  const maxX = Math.max(...pts.map((spot) => spot.x));
  const minY = Math.min(...pts.map((spot) => spot.y));
  const maxY = Math.max(...pts.map((spot) => spot.y));
  const pad = 120;
  let w = Math.max(380, maxX - minX + pad * 2);
  let h = w * (VB_H / VB_W);
  const needH = Math.max(240, maxY - minY + pad * 2);
  if (h < needH) {
    h = needH;
    w = h * (VB_W / VB_H);
  }
  w = Math.min(w, VB_W);
  h = w * (VB_H / VB_W);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return {
    x: clamp(cx - w / 2, -40, VB_W - w + 40),
    y: clamp(cy - h / 2, -40, VB_H - h + 40),
    w,
    h,
  };
}

function cluster(count: number, slot: number, anchor: { x: number; y: number }, tier: number) {
  const cols = count > 6 ? 4 : count > 3 ? 3 : Math.max(1, count);
  const col = slot % cols;
  const row = Math.floor(slot / cols);
  const rows = Math.ceil(count / cols);
  const gap = tier === 6 || tier === 5 || tier === 9 ? 30 : 28;
  return {
    x: anchor.x + (col - (cols - 1) / 2) * gap,
    y: anchor.y + (row - (rows - 1) / 2) * gap,
  };
}

/**
 * Full-bleed galactic chart. Every curriculum node stays a real button.
 * Decorative geometry uses CSS variables only — no shadows, no hex paints.
 */
export function UniverseAtlas({
  nodes,
  statusMap,
  dueSet,
  selectedId,
  onSelect,
  isDimmed,
  frame = ATLAS_HOME,
  immediate = false,
  onFrameChange,
  isolatedTier = null,
  onIsolate,
  brightIds = null,
  trailKind = null,
  visibilityById,
  sealedMarkers = [],
  hintFor,
  onHover,
  corridor = null,
  children,
}: {
  nodes: readonly KnowledgeNode[];
  statusMap: Map<string, MasteryStatus>;
  dueSet: Set<string>;
  selectedId: string;
  onSelect: (id: string) => void;
  isDimmed: (id: string) => boolean;
  frame?: AtlasFrame;
  immediate?: boolean;
  onFrameChange?: (frame: AtlasFrame, immediate: boolean) => void;
  isolatedTier?: number | null;
  onIsolate?: (tier: number) => void;
  brightIds?: ReadonlySet<string> | null;
  trailKind?: string | null;
  visibilityById?: Readonly<Record<string, NodeVisibility>>;
  sealedMarkers?: readonly { tier: number; label: string }[];
  hintFor?: (nodeId: string) => string;
  onHover?: (id: string | null) => void;
  /** Signed graph distance from the focused node: negative upstream, positive downstream. */
  corridor?: ReadonlyMap<string, number> | null;
  children?: ReactNode;
}) {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ px: number; py: number; frame: AtlasFrame } | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{ dist: number; frame: AtlasFrame } | null>(null);
  const [dragging, setDragging] = useState(false);
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const [live, setLive] = useState<AtlasFrame>(frame);
  const liveRef = useRef(live);
  liveRef.current = live;

  useEffect(() => {
    if (immediate) {
      liveRef.current = frame;
      setLive(frame);
      return;
    }
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      liveRef.current = frame;
      setLive(frame);
      return;
    }
    let raf = 0;
    let current = liveRef.current;
    const tick = () => {
      const dx = frame.x - current.x;
      const dy = frame.y - current.y;
      const dw = frame.w - current.w;
      const dh = frame.h - current.h;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(dw) < 0.5 && Math.abs(dh) < 0.5) {
        current = frame;
        liveRef.current = frame;
        setLive(frame);
        return;
      }
      current = {
        x: current.x + dx * 0.22,
        y: current.y + dy * 0.22,
        w: current.w + dw * 0.22,
        h: current.h + dh * 0.22,
      };
      liveRef.current = current;
      setLive(current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frame, immediate]);

  useEffect(() => {
    const el = chartRef.current;
    if (!el || !onFrameChange) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const fx = clamp((event.clientX - rect.left) / rect.width, 0, 1);
      const fy = clamp((event.clientY - rect.top) / rect.height, 0, 1);
      const factor = Math.exp(-event.deltaY * 0.0011);
      onFrameChange(scaleAtlasFrameAround(frameRef.current, factor, fx, fy), false);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [onFrameChange]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!onFrameChange) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("button, a, input, select, label")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      pinchRef.current = {
        dist: Math.max(1, Math.hypot(a!.x - b!.x, a!.y - b!.y)),
        frame: frameRef.current,
      };
      dragRef.current = null;
      return;
    }
    dragRef.current = { px: event.clientX, py: event.clientY, frame: frameRef.current };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointersRef.current.has(event.pointerId)) {
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (pinchRef.current && pointersRef.current.size === 2 && onFrameChange) {
      const [a, b] = [...pointersRef.current.values()];
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dist = Math.max(1, Math.hypot(a!.x - b!.x, a!.y - b!.y));
      const mx = ((a!.x + b!.x) / 2 - rect.left) / rect.width;
      const my = ((a!.y + b!.y) / 2 - rect.top) / rect.height;
      onFrameChange(
        scaleAtlasFrameAround(
          pinchRef.current.frame,
          dist / pinchRef.current.dist,
          clamp(mx, 0, 1),
          clamp(my, 0, 1),
        ),
        true,
      );
      return;
    }
    const drag = dragRef.current;
    if (!drag || !onFrameChange) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dx = event.clientX - drag.px;
    const dy = event.clientY - drag.py;
    if (Math.abs(dx) + Math.abs(dy) < 3) return;
    setDragging(true);
    onFrameChange(
      {
        ...drag.frame,
        x: drag.frame.x - (dx / rect.width) * drag.frame.w,
        y: drag.frame.y - (dy / rect.height) * drag.frame.h,
      },
      true,
    );
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    setDragging(false);
    if (!dragRef.current || !onFrameChange) return;
    dragRef.current = null;
    onFrameChange(frameRef.current, false);
  };

  const byTier = new Map<number, KnowledgeNode[]>();
  for (const node of nodes) {
    const list = byTier.get(node.tier) ?? [];
    list.push(node);
    byTier.set(node.tier, list);
  }

  const pos = layoutAtlas(nodes);

  const selected = pos.get(selectedId);
  const selectedNode = nodes.find((node) => node.id === selectedId);

  const tierPct = (tier: number) => {
    const group = byTier.get(tier) ?? [];
    if (group.length === 0) return 0;
    const mastered = group.filter((node) => statusMap.get(node.id) === "mastered").length;
    return Math.round((mastered / group.length) * 100);
  };

  const spine = [1, 2, 3, 4, 5].map((tier) => ANCHOR[tier]!).map((point) => `${point.x},${point.y}`).join(" ");
  const geometry = `${ANCHOR[5]!.x},${ANCHOR[5]!.y} ${ANCHOR[6]!.x},${ANCHOR[6]!.y}`;
  const ascent = [5, 7, 8, 9].map((tier) => ANCHOR[tier]!).map((point) => `${point.x},${point.y}`).join(" ");

  return (
    <section
      aria-label="Universe star atlas"
      data-testid="universe-atlas"
      className="relative flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-[var(--bg)]"
      style={{
        backgroundImage: "radial-gradient(circle, var(--paper-dot) 1px, transparent 1px)",
        backgroundSize: "20px 20px",
      }}
    >
      <div
        ref={chartRef}
        data-testid="universe-chart"
        className={`relative h-[340px] min-h-[340px] w-full flex-none overflow-hidden lg:h-auto lg:min-h-0 lg:flex-1 ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
        style={{ containerType: "size", touchAction: "none" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onMouseLeave={() => onHover?.(null)}
      >
        <div
          className="absolute left-1/2 top-1/2 origin-center -translate-x-1/2 -translate-y-1/2"
          style={{
            width: "min(100cqw, calc(100cqh * 1280 / 748))",
            aspectRatio: "1280 / 748",
          }}
        >
          <svg
            viewBox={`${live.x} ${live.y} ${live.w} ${live.h}`}
            data-atlas-frame={`${frame.x.toFixed(1)} ${frame.y.toFixed(1)} ${frame.w.toFixed(1)} ${frame.h.toFixed(1)}`}
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden
          >
            {[140, 280, 440, 610].map((radius, index) => (
              <circle
                key={radius}
                cx={POLAR.x}
                cy={POLAR.y}
                r={radius}
                fill="none"
                stroke="var(--muted)"
                strokeOpacity={0.16 - index * 0.03}
                strokeWidth={1}
                strokeDasharray={index % 2 === 1 ? "3 6" : undefined}
              />
            ))}
            <line x1={POLAR.x} y1={0} x2={POLAR.x} y2={VB_H} stroke="var(--muted)" strokeOpacity={0.14} strokeWidth={1} />
            <line x1={0} y1={POLAR.y} x2={VB_W} y2={POLAR.y} stroke="var(--muted)" strokeOpacity={0.14} strokeWidth={1} />
            <line x1={420} y1={700} x2={780} y2={48} stroke="var(--muted)" strokeOpacity={0.12} strokeWidth={1} />
            <polyline points={spine} fill="none" stroke="var(--ok)" strokeOpacity={0.75} strokeWidth={1.2} />
            <polyline points={geometry} fill="none" stroke="var(--hairline)" strokeOpacity={0.95} strokeWidth={1} strokeDasharray="3 3" />
            <polyline points={ascent} fill="none" stroke="var(--accent)" strokeOpacity={0.7} strokeWidth={1.15} strokeDasharray="3 3" />
            {nodes.flatMap((node) =>
              node.prerequisites.map((pid) => {
                const from = pos.get(pid);
                const to = pos.get(node.id);
                if (!from || !to) return null;
                const midY = (from.y + to.y) / 2;
                const d = `M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}`;
                const fromDist = corridor?.get(pid);
                const toDist = corridor?.get(node.id);
                const upstream =
                  corridor != null &&
                  fromDist !== undefined &&
                  toDist !== undefined &&
                  fromDist < 0 &&
                  toDist <= 0;
                const downstream =
                  corridor != null &&
                  fromDist !== undefined &&
                  toDist !== undefined &&
                  fromDist >= 0 &&
                  toDist > 0;
                const corridorKind = upstream ? "upstream" : downstream ? "downstream" : "none";
                const hot = brightIds != null && brightIds.has(pid) && brightIds.has(node.id);
                if (corridor != null) {
                  return (
                    <path
                      key={`${pid}->${node.id}`}
                      d={d}
                      fill="none"
                      stroke={upstream ? "var(--ok)" : downstream ? "var(--accent)" : "var(--hairline)"}
                      strokeOpacity={upstream || downstream ? 0.95 : 0.04}
                      strokeWidth={upstream || downstream ? 1.8 : 1}
                      data-corridor={corridorKind}
                      data-from={pid}
                      data-to={node.id}
                      data-trajectory={hot && trailKind ? trailKind : undefined}
                    />
                  );
                }
                return (
                  <path
                    key={`${pid}->${node.id}`}
                    d={d}
                    fill="none"
                    stroke={hot ? "var(--accent)" : "var(--hairline)"}
                    strokeOpacity={hot ? 0.95 : 0.14}
                    strokeWidth={hot ? 1.6 : 1}
                    data-corridor="none"
                    data-from={pid}
                    data-to={node.id}
                    data-trajectory={hot && trailKind ? trailKind : undefined}
                  />
                );
              }),
            )}
            {sealedMarkers.map((marker) => {
              const anchor = ANCHOR[marker.tier];
              if (!anchor) return null;
              return (
                <g key={`seal-${marker.tier}`}>
                  <circle
                    cx={anchor.x}
                    cy={anchor.y}
                    r={36}
                    fill="none"
                    stroke="var(--hairline)"
                    strokeWidth={1}
                    strokeDasharray="3 4"
                  />
                  <circle cx={anchor.x} cy={anchor.y} r={3} fill="var(--muted)" fillOpacity={0.8} />
                </g>
              );
            })}
            {nodes.map((node) => {
              const spot = pos.get(node.id);
              if (!spot) return null;
              const status = statusMap.get(node.id) ?? "locked";
              const band = visibilityById?.[node.id];
              const due = dueSet.has(node.id);
              const dim =
                isDimmed(node.id) ||
                (brightIds != null && !brightIds.has(node.id)) ||
                (corridor != null && !corridor.has(node.id));
              const mastered = band ? band === "mastered" : status === "mastered";
              const frontier = band ? band === "frontier" : status === "available" || status === "learning";
              const fill = dim
                ? "var(--hairline)"
                : due
                  ? "var(--ochre)"
                  : mastered
                    ? "var(--ok)"
                    : frontier
                      ? "var(--accent)"
                      : "var(--muted)";
              const frosted = !dim && !due && band === "next-wave";
              return (
                <circle
                  key={node.id}
                  cx={spot.x}
                  cy={spot.y}
                  r={node.id === selectedId ? 5 : due ? 3.6 : 3}
                  fill={fill}
                  fillOpacity={dim ? 0.2 : frosted ? 0.45 : 1}
                  stroke={frontier && !dim ? "var(--accent)" : fill}
                  strokeWidth={1}
                  strokeDasharray={frosted ? "2 2" : undefined}
                />
              );
            })}
            {selected ? (
              <>
                <circle cx={selected.x} cy={selected.y} r={18} fill="none" stroke="var(--accent)" strokeOpacity={0.9} strokeWidth={1} />
                <circle cx={selected.x} cy={selected.y} r={28} fill="none" stroke="var(--accent)" strokeOpacity={0.4} strokeWidth={1} strokeDasharray="4 4" />
                <line x1={selected.x - 28} y1={selected.y} x2={selected.x - 14} y2={selected.y} stroke="var(--accent)" strokeOpacity={0.75} strokeWidth={1} />
                <line x1={selected.x + 14} y1={selected.y} x2={selected.x + 28} y2={selected.y} stroke="var(--accent)" strokeOpacity={0.75} strokeWidth={1} />
                <line x1={selected.x} y1={selected.y - 28} x2={selected.x} y2={selected.y - 14} stroke="var(--accent)" strokeOpacity={0.75} strokeWidth={1} />
                <line x1={selected.x} y1={selected.y + 14} x2={selected.x} y2={selected.y + 28} stroke="var(--accent)" strokeOpacity={0.75} strokeWidth={1} />
              </>
            ) : null}
          </svg>
          {LABELS.map((label) => {
            const marker = sealedMarkers.find((item) => item.tier === label.tier);
            if (marker) {
              const sealPos = SEALED_POS[label.tier] ?? label;
              return (
                <button
                  key={label.text}
                  type="button"
                  aria-label={marker.label}
                  data-sealed-tier={label.tier}
                  onClick={() => onIsolate?.(label.tier)}
                  className="absolute z-20 inline-flex max-w-[34%] -translate-x-1/2 border border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_92%,transparent)] px-1.5 py-1 text-center opacity-100 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  style={{
                    left: `${((sealPos.x - live.x) / live.w) * 100}%`,
                    top: `${((sealPos.y - live.y) / live.h) * 100}%`,
                  }}
                >
                  <span className="truncate font-mono text-[8px] uppercase leading-tight tracking-[0.04em] text-[var(--muted)] sm:text-[10px]">
                    {marker.label}
                  </span>
                </button>
              );
            }
            return (
            <button
              key={label.text}
              type="button"
              aria-label={`Sector ${ROMAN[label.tier]} ${label.text}`}
              aria-pressed={isolatedTier === label.tier}
              onClick={() => onIsolate?.(label.tier)}
              className="absolute z-20 inline-flex w-max -translate-x-1/2 flex-col items-center border border-transparent bg-transparent text-center opacity-100 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              style={{
                left: `${((label.x - live.x) / live.w) * 100}%`,
                top: `${((label.y - live.y) / live.h) * 100}%`,
              }}
            >
              <span
                className="whitespace-nowrap font-mono text-[8px] uppercase leading-none tracking-[0.04em] sm:text-[10px] sm:leading-tight sm:tracking-[0.12em]"
                style={{ color: label.tone }}
              >
                <span className="sm:hidden" aria-hidden="true">
                  {ROMAN[label.tier]}
                </span>
                <span className="hidden sm:inline">{label.text}</span>
              </span>
              <span className="sr-only sm:hidden">{label.text}</span>
              <span className="hidden font-mono text-[10px] tabular-nums leading-tight text-[var(--muted)] sm:block">
                {tierPct(label.tier)}% charted
              </span>
            </button>
            );
          })}
          {selected && selectedNode ? (
            <div
              data-active-node-badge={selectedNode.id}
              className={`pointer-events-none absolute z-[1] max-w-[42%] truncate border border-[var(--accent)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink)] ${selected.x < VB_W / 2 ? "translate-x-0" : "-translate-x-full"} -translate-y-1/2`}
              style={{
                left: `${(((selected.x < VB_W / 2 ? selected.x + 18 : selected.x - 18)) - live.x) / live.w * 100}%`,
                top: `${((selected.y - live.y) / live.h) * 100}%`,
              }}
            >
              {selectedNode.shortTitle}
            </div>
          ) : null}
          {corridor
            ? nodes.flatMap((node) => {
                const dist = corridor.get(node.id);
                if (dist === undefined || dist === 0 || Math.abs(dist) > 2) return null;
                const spot = pos.get(node.id);
                if (!spot) return null;
                return (
                  <span
                    key={`badge-${node.id}`}
                    data-corridor-badge={node.id}
                    className="pointer-events-none absolute z-[2] -translate-x-1/2 whitespace-nowrap border bg-[color-mix(in_srgb,var(--surface)_92%,transparent)] px-1 py-px font-mono text-[8px] uppercase leading-tight"
                    style={{
                      left: `${((spot.x - live.x) / live.w) * 100}%`,
                      top: `${((spot.y + 16 - live.y) / live.h) * 100}%`,
                      color: dist < 0 ? "var(--ok)" : "var(--accent)",
                      borderColor: dist < 0 ? "var(--ok)" : "var(--accent)",
                    }}
                  >
                    {dist < 0 ? `PREREQ ${dist}` : `UNLOCKS +${dist}`}
                  </span>
                );
              })
            : null}
          {nodes.map((node) => {
            const spot = pos.get(node.id);
            if (!spot) return null;
            return (
              <button
                key={node.id}
                type="button"
                aria-label={`Atlas star ${String(spot.index).padStart(2, "0")}`}
                title={visibilityById?.[node.id] === "next-wave" ? hintFor?.(node.id) : undefined}
                aria-pressed={node.id === selectedId}
                data-star-dim={
                  isDimmed(node.id) ||
                  (brightIds != null && !brightIds.has(node.id)) ||
                  (corridor != null && !corridor.has(node.id))
                    ? "true"
                    : undefined
                }
                data-node-id={node.id}
                onClick={() => onSelect(node.id)}
                onMouseEnter={() => onHover?.(node.id)}
                onMouseLeave={() => onHover?.(null)}
                onFocus={() => onHover?.(node.id)}
                onBlur={() => onHover?.(null)}
                className="absolute z-40 -translate-x-1/2 -translate-y-1/2 rounded-full border border-transparent bg-transparent opacity-100 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                style={{
                  left: `${((spot.x - live.x) / live.w) * 100}%`,
                  top: `${((spot.y - live.y) / live.h) * 100}%`,
                  width: `${(22 / live.w) * 100}%`,
                  height: `${(22 / live.h) * 100}%`,
                }}
              />
            );
          })}
        </div>
      </div>
      {children}
    </section>
  );
}
