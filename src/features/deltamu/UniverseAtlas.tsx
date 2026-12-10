"use client";

import type { ReactNode } from "react";
import type { KnowledgeNode, MasteryStatus } from "./types";

const VB_W = 1280;
const VB_H = 748;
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
  { tier: 1, x: 450, y: 680, text: "I · FOUNDATIONS", tone: "var(--cyan)" },
  { tier: 2, x: 430, y: 600, text: "II · FRACTIONS", tone: "var(--cyan)" },
  { tier: 3, x: 560, y: 490, text: "III · RATIOS", tone: "var(--cyan)" },
  { tier: 4, x: 500, y: 340, text: "IV · PRE-ALGEBRA", tone: "var(--cyan)" },
  { tier: 5, x: 710, y: 250, text: "V · LINEAR SPACE", tone: "var(--accent)" },
  { tier: 6, x: 740, y: 575, text: "VI · GEOMETRY & DATA", tone: "var(--muted)" },
  { tier: 7, x: 540, y: 175, text: "VII · ALGEBRA II", tone: "var(--violet)" },
  { tier: 8, x: 770, y: 95, text: "VIII · TRIG & PRECALC", tone: "var(--muted)" },
  { tier: 9, x: 500, y: 36, text: "IX · CALCULUS I SINGULARITY", tone: "var(--violet)" },
];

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
  zoom,
  isDimmed,
  children,
}: {
  nodes: readonly KnowledgeNode[];
  statusMap: Map<string, MasteryStatus>;
  dueSet: Set<string>;
  selectedId: string;
  onSelect: (id: string) => void;
  zoom: number;
  isDimmed: (id: string) => boolean;
  children?: ReactNode;
}) {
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
      className="relative flex min-h-[calc(100vh-2rem)] w-full min-w-0 flex-col overflow-x-hidden bg-[var(--sunken)] lg:block lg:h-[calc(100vh-2rem)] lg:overflow-hidden"
      style={{
        backgroundImage:
          "radial-gradient(circle at 12% 88%, color-mix(in srgb, var(--cyan) 12%, transparent) 0%, transparent 42%), radial-gradient(circle at 86% 14%, color-mix(in srgb, var(--violet) 14%, transparent) 0%, transparent 46%), radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--accent) 8%, transparent) 0%, transparent 55%)",
      }}
    >
      <div
        className="relative aspect-[1280/748] w-full overflow-hidden lg:absolute lg:inset-0 lg:flex lg:aspect-auto lg:items-center lg:justify-center"
        style={{ containerType: "size" }}
      >
        <div
          className="relative mx-auto origin-center"
          style={{
            width: "min(100cqw, calc(100cqh * 1280 / 748))",
            aspectRatio: "1280 / 748",
            transform: `scale(${zoom})`,
          }}
        >
          <svg
            viewBox={`0 0 ${VB_W} ${VB_H}`}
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
            <polyline points={spine} fill="none" stroke="var(--cyan)" strokeOpacity={0.7} strokeWidth={1.2} />
            <polyline points={geometry} fill="none" stroke="var(--cyan)" strokeOpacity={0.45} strokeWidth={1} strokeDasharray="3 3" />
            <polyline points={ascent} fill="none" stroke="var(--violet)" strokeOpacity={0.55} strokeWidth={1} strokeDasharray="3 3" />
            {nodes.map((node) => {
              const spot = pos.get(node.id);
              if (!spot) return null;
              const status = statusMap.get(node.id) ?? "locked";
              const due = dueSet.has(node.id);
              const dim = isDimmed(node.id);
              const fill = dim
                ? "var(--hairline)"
                : due
                  ? "var(--warn)"
                  : status === "mastered"
                    ? "var(--cyan)"
                    : status === "locked"
                      ? "var(--muted)"
                      : node.tier >= 7
                        ? "var(--violet)"
                        : "var(--accent)";
              return (
                <circle
                  key={node.id}
                  cx={spot.x}
                  cy={spot.y}
                  r={node.id === selectedId ? 5 : due ? 3.6 : 3}
                  fill={fill}
                  fillOpacity={status === "locked" && !due ? 0.55 : 1}
                  stroke={node.tier === 9 && status !== "mastered" ? "var(--violet)" : fill}
                  strokeWidth={1}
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
          {LABELS.map((label) => (
            <div
              key={label.text}
              className="pointer-events-none absolute z-[1] w-max max-w-[42%] -translate-x-1/2 text-center"
              style={{ left: `${(label.x / VB_W) * 100}%`, top: `${(label.y / VB_H) * 100}%` }}
            >
              <p
                className="whitespace-nowrap font-mono text-[8px] uppercase leading-none tracking-[0.04em] sm:text-[10px] sm:leading-tight sm:tracking-[0.12em]"
                style={{ color: label.tone }}
              >
                <span className="sm:hidden" aria-hidden="true">
                  {ROMAN[label.tier]}
                </span>
                <span className="hidden sm:inline">{label.text}</span>
              </p>
              <p className="sr-only sm:hidden">{label.text}</p>
              <p className="hidden font-mono text-[10px] tabular-nums leading-tight text-[var(--muted)] sm:block">
                {tierPct(label.tier)}% charted
              </p>
            </div>
          ))}
          {selected && selectedNode ? (
            <div
              className="pointer-events-none absolute z-[1] max-w-[42%] -translate-x-1/2 truncate border border-[var(--accent)] bg-[var(--sunken)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink)]"
              style={{
                left: `${(selected.x / VB_W) * 100}%`,
                top: `${((selected.y + 34) / VB_H) * 100}%`,
              }}
            >
              {selectedNode.shortTitle}
            </div>
          ) : null}
          {nodes.map((node) => {
            const spot = pos.get(node.id);
            if (!spot) return null;
            return (
              <button
                key={node.id}
                type="button"
                aria-label={`Atlas star ${String(spot.index).padStart(2, "0")}`}
                aria-pressed={node.id === selectedId}
                onClick={() => onSelect(node.id)}
                className="absolute z-30 -translate-x-1/2 -translate-y-1/2 rounded-full border border-transparent bg-transparent opacity-100"
                style={{
                  left: `${(spot.x / VB_W) * 100}%`,
                  top: `${(spot.y / VB_H) * 100}%`,
                  width: `${(22 / VB_W) * 100}%`,
                  height: `${(22 / VB_H) * 100}%`,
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
