"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock, RefreshCw, Sparkles } from "lucide-react";
import { SECTOR_NAME } from "./UniverseAtlas";
import { getNode, TIER_LABELS } from "./graph";
import { vaultQueryMatches } from "./vaultFocus";
import { ALL_TIERS, type KnowledgeNode, type MasteryStatus, type MathTier } from "./types";

const W = 960;
/** One stratum per tier: a 24px header strip, then the node track 24px below it. */
const ROW = 92;
const HEADER_H = 24;
const HEADER_LIFT = 24;
const NODE_Y0 = HEADER_H + HEADER_LIFT + 8;
const H = NODE_Y0 + (ALL_TIERS.length - 1) * ROW + 56;
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

function layoutNodes(nodes: readonly KnowledgeNode[]) {
  const pos = new Map<string, { x: number; y: number; index: number }>();
  for (const tier of ALL_TIERS) {
    const group = nodes.filter((node) => node.tier === tier);
    const y = NODE_Y0 + (tier - 1) * ROW;
    group.forEach((node, index) => {
      const x = 40 + ((index + 0.5) * (W - 80)) / Math.max(1, group.length);
      pos.set(node.id, { x, y, index });
    });
  }
  return pos;
}

export function SkillTreeCanvas({
  nodes,
  statusMap,
  dueSet,
  slipSet,
  selectedId,
  hoveredId,
  query,
  filter,
  tierFilter,
  pathOn,
  onTogglePath,
  onSelect,
  onHover,
  domainLabel,
}: {
  nodes: readonly KnowledgeNode[];
  statusMap: Map<string, MasteryStatus>;
  dueSet: Set<string>;
  slipSet: Set<string>;
  selectedId: string;
  hoveredId: string | null;
  query: string;
  filter: "all" | "ready" | "mastered" | "due";
  tierFilter: "all" | MathTier;
  pathOn: boolean;
  onTogglePath: () => void;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  domainLabel: (node: KnowledgeNode) => string;
}) {
  const [focusId, setFocusId] = useState<string | null>(null);
  const pos = useMemo(() => layoutNodes(nodes), [nodes]);

  useEffect(() => {
    if (tierFilter === "all") return;
    document.getElementById(`skill-tier-${tierFilter}`)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [tierFilter]);

  const labeledIds = useMemo(() => {
    const ids = new Set<string>();
    const rank = new Map<string, number>();
    const accept = (id: string | null | undefined, priority: number) => {
      if (!id || ids.has(id)) return;
      const spot = pos.get(id);
      const node = nodes.find((item) => item.id === id);
      if (!spot || !node) return;
      const drop: string[] = [];
      for (const existing of ids) {
        const other = pos.get(existing);
        const otherNode = nodes.find((item) => item.id === existing);
        if (!other || !otherNode || otherNode.tier !== node.tier) continue;
        if (Math.abs(other.index - spot.index) > 1) continue;
        if ((rank.get(existing) ?? 0) >= priority) return;
        drop.push(existing);
      }
      for (const existing of drop) {
        ids.delete(existing);
        rank.delete(existing);
      }
      ids.add(id);
      rank.set(id, priority);
    };

    accept(selectedId, 3);
    accept(hoveredId, 2);
    accept(focusId, 2);

    const primary = nodes.find((node) => {
      const status = statusMap.get(node.id) ?? "locked";
      return status === "available" || status === "learning";
    });
    for (const tier of ALL_TIERS) {
      const group = nodes.filter((node) => node.tier === tier);
      const repair = group.find((node) => dueSet.has(node.id) || slipSet.has(node.id));
      const extra = repair ?? (primary?.tier === tier ? primary : undefined);
      if (extra) accept(extra.id, 1);
    }
    return ids;
  }, [dueSet, focusId, hoveredId, nodes, pos, selectedId, slipSet, statusMap]);

  const dimmed = (node: KnowledgeNode) => {
    const status = statusMap.get(node.id) ?? "locked";
    if (tierFilter !== "all" && node.tier !== tierFilter) return true;
    if (query.trim() && !vaultQueryMatches(query, node, domainLabel(node))) return true;
    if (filter === "ready") return status !== "available" && status !== "learning";
    if (filter === "mastered") return status !== "mastered";
    if (filter === "due") return !dueSet.has(node.id) && !slipSet.has(node.id);
    return false;
  };

  const paint = (node: KnowledgeNode) => {
    const status = statusMap.get(node.id) ?? "locked";
    const repair = dueSet.has(node.id) || slipSet.has(node.id);
    if (node.id === selectedId) return { fill: "var(--accent)", stroke: "var(--accent)", hollow: false };
    if (repair) return { fill: "transparent", stroke: "var(--warn)", hollow: true };
    if (status === "mastered") return { fill: "var(--cyan)", stroke: "var(--cyan)", hollow: false };
    if (status === "available" || status === "learning") {
      return { fill: "transparent", stroke: "var(--violet)", hollow: true };
    }
    return { fill: "var(--muted)", stroke: "var(--hairline)", hollow: false };
  };

  return (
    <div
      role="region"
      aria-label="Skill tree"
      className="relative min-h-[720px] min-w-0 overflow-hidden border border-[var(--hairline)] bg-[var(--sunken)]"
    >
      <div className="relative z-20 flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] px-3 py-1.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
          Node trajectories
        </p>
        <button
          type="button"
          aria-pressed={pathOn}
          onClick={onTogglePath}
          className={
            pathOn
              ? "inline-flex min-h-11 items-center border border-[var(--cyan)] bg-[var(--sunken)] px-3 text-xs font-semibold text-[var(--cyan)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              : "inline-flex min-h-11 items-center border border-[var(--hairline)] bg-[var(--sunken)] px-3 text-xs font-medium text-[var(--ink)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          }
        >
          Highlight 0 → Calculus I Path
        </button>
      </div>
      <div className="relative" style={{ height: H }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden
        >
          {ALL_TIERS.map((tier) => {
            const y = NODE_Y0 + (tier - 1) * ROW;
            return (
              <line
                key={tier}
                x1={24}
                x2={W - 24}
                y1={y}
                y2={y}
                stroke="var(--hairline)"
                strokeWidth={1}
              />
            );
          })}
          {nodes.flatMap((node) =>
            node.prerequisites.map((pid) => {
              const from = pos.get(pid);
              const to = pos.get(node.id);
              const fromNode = getNode(pid);
              if (!from || !to || !fromNode) return null;
              const mid = (from.y + to.y) / 2;
              const d = `M ${from.x} ${from.y} C ${from.x} ${mid}, ${to.x} ${mid}, ${to.x} ${to.y}`;
              const onChain = node.id === selectedId || pid === selectedId;
              const mastered = statusMap.get(pid) === "mastered";
              const track = pathOn && fromNode.tier <= 9 && node.tier <= 9 && mastered;
              const faded = dimmed(node) && dimmed(fromNode);
              const stroke = onChain ? "var(--accent)" : track || mastered ? "var(--cyan)" : "var(--hairline)";
              return (
                <path
                  key={`${pid}->${node.id}`}
                  d={d}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={onChain || track ? 1.8 : 1}
                  strokeOpacity={faded ? 0.12 : onChain ? 0.95 : mastered ? 0.75 : 0.45}
                />
              );
            }),
          )}
        </svg>
        {ALL_TIERS.map((tier) => {
          const nodeY = NODE_Y0 + (tier - 1) * ROW;
          const headerTop = nodeY - HEADER_LIFT - HEADER_H;
          return (
            <div
              key={tier}
              id={`skill-tier-${tier}`}
              className="absolute right-2 left-2 z-30 flex h-6 min-w-0 flex-nowrap items-center justify-between gap-2"
              style={{ top: `${(headerTop / H) * 100}%` }}
            >
              <span className="min-w-0 truncate font-mono text-[10px] uppercase leading-none tracking-[0.14em] text-[var(--muted)]">
                TIER {ROMAN[tier]} · {SECTOR_NAME[tier] ?? TIER_LABELS[tier].title}
              </span>
              {tier <= 9 ? (
                <Link
                  href={`/session/quiz?tier=${tier}`}
                  aria-label={`Tier ${tier} Stage Checkpoint`}
                  className="inline-flex h-6 shrink-0 items-center px-1 text-xs font-medium leading-none text-[var(--accent)] outline-none hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                >
                  Stage Checkpoint
                </Link>
              ) : null}
            </div>
          );
        })}
        {nodes.map((node) => {
          const spot = pos.get(node.id);
          if (!spot) return null;
          const tone = paint(node);
          const faded = dimmed(node);
          return (
            <div key={node.id}>
              <button
                type="button"
                aria-label={`${node.shortTitle}. ${node.title}`}
                aria-pressed={node.id === selectedId}
                onClick={() => onSelect(node.id)}
                onMouseEnter={() => onHover(node.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => setFocusId(node.id)}
                onBlur={() => setFocusId((current) => (current === node.id ? null : current))}
                className="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-transparent bg-transparent p-0 opacity-100 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                style={{
                  left: `${(spot.x / W) * 100}%`,
                  top: `${(spot.y / H) * 100}%`,
                  width: 28,
                  height: 28,
                }}
              >
                <span
                  aria-hidden
                  className="block rounded-full"
                  style={{
                    width: node.id === selectedId ? 14 : 11,
                    height: node.id === selectedId ? 14 : 11,
                    background: tone.hollow ? "transparent" : tone.fill,
                    border: `1.5px solid ${tone.stroke}`,
                    opacity: faded ? 0.28 : tone.fill === "var(--muted)" ? 0.7 : 1,
                  }}
                />
              </button>
              {labeledIds.has(node.id) ? (
                <span
                  className="pointer-events-none absolute z-20 max-w-[9rem] -translate-x-1/2 truncate whitespace-nowrap rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] leading-none text-[var(--ink)]"
                  style={{
                    left: `${Math.min(86, Math.max(14, (spot.x / W) * 100))}%`,
                    top: `${((spot.y + 16) / H) * 100}%`,
                  }}
                >
                  {node.shortTitle}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
      <div
        aria-label="Map legend"
        className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--hairline)] px-3 py-2 text-xs text-[var(--muted)]"
      >
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" aria-hidden />
          <span>Mastered</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
          <span>Ready</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <RefreshCw className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
          <span>Due for Review</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden />
          <span>Locked</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 bg-[var(--ok)]" aria-hidden />
          <span>Prerequisite</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[var(--accent)]" aria-hidden />
          <span>Unlocks</span>
        </span>
      </div>
    </div>
  );
}
