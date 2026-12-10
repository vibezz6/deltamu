"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock, RefreshCw, Sparkles } from "lucide-react";
import { SECTOR_NAME } from "./UniverseAtlas";
import { getNode, TIER_LABELS } from "./graph";
import { vaultQueryMatches } from "./vaultFocus";
import { ALL_TIERS, type KnowledgeNode, type MasteryStatus, type MathTier } from "./types";

const W = 960;
const H = 1200;
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

function layoutNodes(nodes: readonly KnowledgeNode[]) {
  const pos = new Map<string, { x: number; y: number }>();
  for (const tier of ALL_TIERS) {
    const group = nodes.filter((node) => node.tier === tier);
    const y = 86 + (tier - 1) * 112;
    group.forEach((node, index) => {
      const x = 48 + ((index + 0.5) * (W - 96)) / Math.max(1, group.length);
      pos.set(node.id, { x, y });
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

  const showLabel = (node: KnowledgeNode) => {
    const status = statusMap.get(node.id) ?? "locked";
    const repair = dueSet.has(node.id) || slipSet.has(node.id);
    const frontier = status === "available" || status === "learning";
    const match =
      query.trim().length > 0 && vaultQueryMatches(query, node, domainLabel(node));
    return (
      node.id === selectedId ||
      node.id === hoveredId ||
      node.id === focusId ||
      repair ||
      frontier ||
      match
    );
  };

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
      <div className="relative min-h-[680px]">
        <svg viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          {ALL_TIERS.map((tier) => {
            const y = 58 + (tier - 1) * 112;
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
          const y = 58 + (tier - 1) * 112;
          return (
            <div
              key={tier}
              id={`skill-tier-${tier}`}
              className="absolute left-3 right-3 z-10 flex min-w-0 flex-wrap items-center justify-between gap-1"
              style={{ top: `${(y / H) * 100}%` }}
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                TIER {ROMAN[tier]} · {SECTOR_NAME[tier] ?? TIER_LABELS[tier].title}
              </span>
              {tier <= 9 ? (
                <Link
                  href={`/session/quiz?tier=${tier}`}
                  aria-label={`Tier ${tier} Stage Checkpoint`}
                  className="inline-flex min-h-10 items-center px-1 text-xs font-medium text-[var(--accent)] outline-none hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                >
                  Stage Checkpoint
                </Link>
              ) : null}
            </div>
          );
        })}
        {nodes.map((node, index) => {
          const spot = pos.get(node.id);
          if (!spot) return null;
          const tone = paint(node);
          const faded = dimmed(node);
          const labelAbove = index % 2 === 0;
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
              {showLabel(node) ? (
                <span
                  className="pointer-events-none absolute z-20 max-w-[34%] -translate-x-1/2 truncate rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink)]"
                  style={{
                    left: `${Math.min(84, Math.max(16, (spot.x / W) * 100))}%`,
                    top: `${((spot.y + (labelAbove ? -28 : 18)) / H) * 100}%`,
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
