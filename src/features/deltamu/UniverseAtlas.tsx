"use client";

import type { KnowledgeNode, MasteryStatus, MathTier } from "./types";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

const REGION_NAME = [
  "Foundations",
  "Fractions & Decimals",
  "Ratios & Percents",
  "Pre-Algebra",
  "Linear Equations",
  "Geometry & Data",
  "Algebra II",
  "Trigonometry",
  "Calculus I Singularity",
  "Bonus",
] as const;

const CX = 220;
const CY = 220;
const VB = 440;

function ringRadius(tier: number): number {
  return 36 + (tier - 1) * 16.5;
}

/**
 * Polar star-atlas for the nine calculus-track regions plus the tier 10 bonus.
 * Stars are real buttons with atlas-only names so vault topic buttons stay unique.
 */
export function UniverseAtlas({
  nodes,
  statusMap,
  dueSet,
  selectedId,
  onSelect,
  onJumpTier,
}: {
  nodes: readonly KnowledgeNode[];
  statusMap: Map<string, MasteryStatus>;
  dueSet: Set<string>;
  selectedId: string;
  onSelect: (id: string) => void;
  onJumpTier: (tier: MathTier) => void;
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
    const count = Math.max(1, group.length);
    const angle = -Math.PI / 2 + ((slot + 0.5) / count) * Math.PI * 2;
    const radius = ringRadius(node.tier);
    pos.set(node.id, {
      x: CX + radius * Math.cos(angle),
      y: CY + radius * Math.sin(angle),
      index: index + 1,
    });
  });

  const tierMastered = (tier: number) => {
    const group = byTier.get(tier) ?? [];
    return group.length > 0 && group.every((node) => statusMap.get(node.id) === "mastered");
  };

  const selected = pos.get(selectedId);

  return (
    <section aria-label="Universe star atlas" className="os-frame os-grid min-w-0 p-3 sm:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
          Star atlas · 9 regions + bonus
        </p>
        <p className="tabular font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--violet)]">
          IX · Calculus I Singularity
        </p>
      </div>

      <div className="relative mx-auto mt-3 aspect-square w-full max-w-[640px]">
        <svg viewBox={`0 0 ${VB} ${VB}`} className="h-full w-full" aria-hidden>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((tier) => (
            <circle
              key={tier}
              cx={CX}
              cy={CY}
              r={ringRadius(tier)}
              fill="none"
              stroke={
                tier === 9
                  ? "var(--violet)"
                  : tierMastered(tier)
                    ? "var(--cyan)"
                    : "var(--hairline)"
              }
              strokeWidth={tier === 9 ? 1.6 : 1}
            />
          ))}
          {nodes.flatMap((node) =>
            node.prerequisites.map((pid) => {
              const from = pos.get(pid);
              const to = pos.get(node.id);
              if (!from || !to) return null;
              const linked =
                statusMap.get(pid) === "mastered" && statusMap.get(node.id) === "mastered";
              return (
                <line
                  key={`${pid}->${node.id}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={linked ? "var(--cyan)" : "var(--hairline)"}
                  strokeWidth={linked ? 1.4 : 0.8}
                />
              );
            }),
          )}
          {nodes.map((node) => {
            const spot = pos.get(node.id);
            if (!spot) return null;
            const status = statusMap.get(node.id) ?? "locked";
            const due = dueSet.has(node.id);
            const fill = due
              ? "var(--warn)"
              : status === "mastered"
                ? "var(--cyan)"
                : status === "locked"
                  ? "var(--sunken)"
                  : "var(--accent)";
            const stroke = node.tier === 9 && !due && status !== "mastered" ? "var(--violet)" : fill;
            return (
              <circle
                key={node.id}
                cx={spot.x}
                cy={spot.y}
                r={due ? 5.5 : 4.2}
                fill={fill}
                stroke={stroke}
                strokeWidth={1.4}
              />
            );
          })}
          {selected ? (
            <circle
              className="os-reticle"
              cx={selected.x}
              cy={selected.y}
              r={11}
              fill="none"
              stroke="var(--cyan)"
            />
          ) : null}
        </svg>
        {nodes.map((node) => {
          const spot = pos.get(node.id);
          if (!spot) return null;
          return (
            <button
              key={node.id}
              type="button"
              aria-label={`Atlas star ${String(spot.index).padStart(2, "0")}`}
              onClick={() => onSelect(node.id)}
              className="absolute z-10 h-4 w-4 -translate-x-1/2 -translate-y-1/2 scroll-mb-24 rounded-full border border-transparent bg-transparent opacity-100"
              style={{ left: `${(spot.x / VB) * 100}%`, top: `${(spot.y / VB) * 100}%` }}
            />
          );
        })}
      </div>

      <div
        role="group"
        aria-label="Universe regions"
        className="mt-3 flex max-w-full gap-1.5 overflow-x-auto"
      >
        {ROMAN.map((roman, index) => {
          const tier = (index + 1) as MathTier;
          const hot = tierMastered(tier);
          return (
            <button
              key={roman}
              type="button"
              onClick={() => onJumpTier(tier)}
              aria-label={`Jump to region ${roman} ${REGION_NAME[index]}`}
              className={[
                "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center border px-2 font-mono text-xs",
                hot
                  ? "border-[var(--cyan)] bg-[var(--sunken)] text-[var(--cyan)]"
                  : tier === 9
                    ? "border-[var(--violet)] bg-[var(--sunken)] text-[var(--violet)]"
                    : "border-[var(--hairline)] bg-[var(--sunken)] text-[var(--ink)]",
              ].join(" ")}
            >
              {roman}
            </button>
          );
        })}
      </div>
    </section>
  );
}
