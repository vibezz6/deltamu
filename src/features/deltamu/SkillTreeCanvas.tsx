"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock, RefreshCw, Sparkles } from "lucide-react";
import { SECTOR_NAME } from "./UniverseAtlas";
import { getNode, TIER_LABELS } from "./graph";
import { vaultQueryMatches } from "./vaultFocus";
import { ALL_TIERS, type KnowledgeNode, type MasteryStatus, type MathTier } from "./types";
import type { NodeVisibility } from "./unlocks";

const W = 960;
const GUTTER = 168;
const ROW = 104;
const NODE_Y0 = 42;
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

export interface SealedTierGate {
  tier: MathTier;
  label: string;
}

function layoutNodes(nodes: readonly KnowledgeNode[], shownTiers: readonly MathTier[]) {
  const tierIndex = new Map(shownTiers.map((tier, index) => [tier, index]));
  const pos = new Map<string, { x: number; y: number; index: number; count: number }>();
  for (const tier of shownTiers) {
    const group = nodes.filter((node) => node.tier === tier);
    const y = NODE_Y0 + (tierIndex.get(tier) ?? 0) * ROW;
    const span = W - GUTTER - 28;
    group.forEach((node, index) => {
      const x = GUTTER + ((index + 0.5) * span) / Math.max(1, group.length);
      pos.set(node.id, { x, y, index, count: group.length });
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
  fogActive = false,
  visibilityById,
  unlockHint,
  sealedGates = [],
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
  fogActive?: boolean;
  visibilityById?: Readonly<Record<string, NodeVisibility>>;
  unlockHint?: (nodeId: string) => string;
  sealedGates?: readonly SealedTierGate[];
}) {
  const [focusId, setFocusId] = useState<string | null>(null);
  const collapsed = useMemo(() => new Set(sealedGates.map((gate) => gate.tier)), [sealedGates]);
  const shownTiers = useMemo(() => {
    if (!fogActive) return ALL_TIERS;
    return ALL_TIERS.filter((tier) => {
      if (collapsed.has(tier)) return false;
      return nodes.some((node) => node.tier === tier && visibilityById?.[node.id] !== "sealed");
    });
  }, [collapsed, fogActive, nodes, visibilityById]);
  const visibleNodes = useMemo(
    () =>
      nodes.filter((node) => {
        if (!shownTiers.includes(node.tier)) return false;
        if (fogActive && visibilityById?.[node.id] === "sealed") return false;
        return true;
      }),
    [fogActive, nodes, shownTiers, visibilityById],
  );
  const pos = useMemo(() => layoutNodes(visibleNodes, shownTiers), [shownTiers, visibleNodes]);
  const chartH = NODE_Y0 + Math.max(0, shownTiers.length - 1) * ROW + 52;
  const tierY = (tier: MathTier) => NODE_Y0 + Math.max(0, shownTiers.indexOf(tier)) * ROW;
  const selectedTier = nodes.find((node) => node.id === selectedId)?.tier;

  useEffect(() => {
    if (tierFilter === "all") return;
    document.getElementById(`skill-tier-${tierFilter}`)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [tierFilter]);

  const dimmed = (node: KnowledgeNode) => {
    const status = statusMap.get(node.id) ?? "locked";
    if (tierFilter !== "all" && node.tier !== tierFilter) return true;
    if (query.trim() && !vaultQueryMatches(query, node, domainLabel(node))) return true;
    if (filter === "ready") return status !== "available" && status !== "learning";
    if (filter === "mastered") return status !== "mastered";
    if (filter === "due") return !dueSet.has(node.id) && !slipSet.has(node.id);
    return false;
  };

  return (
    <div role="region" aria-label="Skill tree" className="relative min-w-0">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
          Node trajectories
        </p>
        <button
          type="button"
          aria-pressed={pathOn}
          onClick={onTogglePath}
          className={
            pathOn
              ? "inline-flex min-h-11 items-center border border-[var(--ok)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ok)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              : "inline-flex min-h-11 items-center border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          }
        >
          Highlight 0 → Calculus I Path
        </button>
      </div>
      <div className="relative" style={{ height: chartH }}>
        <svg
          viewBox={`0 0 ${W} ${chartH}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden
        >
          {shownTiers.map((tier) => {
            const y = tierY(tier);
            return (
              <line
                key={tier}
                x1={8}
                x2={W - 8}
                y1={y}
                y2={y}
                stroke="var(--hairline)"
                strokeWidth={1}
              />
            );
          })}
          {visibleNodes.flatMap((node) =>
            node.prerequisites.map((pid) => {
              const from = pos.get(pid);
              const to = pos.get(node.id);
              const fromNode = getNode(pid);
              if (!from || !to || !fromNode) return null;
              const fromStatus = statusMap.get(pid) ?? "locked";
              const toStatus = statusMap.get(node.id) ?? "locked";
              const fromBand = visibilityById?.[pid];
              const toBand = visibilityById?.[node.id];
              const mid = (from.y + to.y) / 2;
              const d = `M ${from.x} ${from.y} C ${from.x} ${mid}, ${to.x} ${mid}, ${to.x} ${to.y}`;
              const onChain = node.id === selectedId || pid === selectedId;
              const mastered =
                (fromBand ?? (fromStatus === "mastered" ? "mastered" : "sealed")) === "mastered" &&
                (toBand ?? (toStatus === "mastered" ? "mastered" : "sealed")) === "mastered";
              const frontier =
                (fromBand === "mastered" || fromStatus === "mastered") &&
                (toBand === "frontier" || toStatus === "available" || toStatus === "learning" || node.id === selectedId);
              const track = pathOn && fromNode.tier <= 9 && node.tier <= 9 && fromStatus === "mastered";
              const faded = dimmed(node) && dimmed(fromNode);
              const stroke = onChain || frontier || track ? "var(--accent)" : mastered ? "var(--ok)" : "var(--hairline)";
              const dashed = !(onChain || frontier || track || mastered);
              return (
                <path
                  key={`${pid}->${node.id}`}
                  d={d}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={onChain || track ? 1.8 : frontier ? 1.6 : 1.25}
                  strokeDasharray={dashed ? "4 4" : undefined}
                  strokeOpacity={faded ? 0.2 : dashed ? 0.85 : 0.95}
                />
              );
            }),
          )}
          {pos.get(selectedId) ? (
            <line
              x1={pos.get(selectedId)!.x + 14}
              x2={W - 4}
              y1={pos.get(selectedId)!.y}
              y2={pos.get(selectedId)!.y}
              stroke="var(--accent)"
              strokeWidth={1.25}
              strokeDasharray="2 3"
              strokeOpacity={0.85}
            />
          ) : null}
        </svg>
        {shownTiers.map((tier) => {
          const nodeY = tierY(tier);
          const hot = tier === selectedTier || tier === tierFilter;
          const label = `${ROMAN[tier]} · ${SECTOR_NAME[tier] ?? TIER_LABELS[tier].title}`;
          return (
            <div
              key={tier}
              id={`skill-tier-${tier}`}
              className="pointer-events-none absolute right-1 left-1 z-30 flex h-4 min-w-0 items-end justify-between gap-2"
              style={{ top: `${((nodeY - 34) / chartH) * 100}%` }}
            >
              <span
                className={[
                  "min-w-0 max-w-[17%] truncate font-mono text-[10px] uppercase leading-none tracking-[0.08em] sm:tracking-[0.12em]",
                  hot ? "text-[var(--accent)]" : "text-[var(--muted)]",
                ].join(" ")}
              >
                {label}
              </span>
              {tier <= 9 ? (
                <Link
                  href={`/session/quiz?tier=${tier}`}
                  aria-label={`Tier ${tier} Stage Checkpoint`}
                  className="pointer-events-auto inline-flex h-4 shrink-0 items-center px-1 text-[11px] font-medium leading-none text-[var(--accent)] outline-none hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                >
                  Stage Checkpoint
                </Link>
              ) : null}
            </div>
          );
        })}
        {visibleNodes.map((node) => {
          const spot = pos.get(node.id);
          if (!spot) return null;
          const status = statusMap.get(node.id) ?? "locked";
          const band = visibilityById?.[node.id];
          const repair = dueSet.has(node.id) || slipSet.has(node.id);
          const selected = node.id === selectedId;
          const hotLabel = selected || node.id === hoveredId || node.id === focusId;
          const faded = dimmed(node);
          const hint = fogActive && band === "next-wave" ? unlockHint?.(node.id) : "";
          const slotPct = ((W - GUTTER - 28) / W) * (100 / Math.max(1, spot.count));
          return (
            <div key={node.id}>
              <button
                type="button"
                aria-label={`${node.shortTitle}. ${node.title}`}
                aria-pressed={selected}
                onClick={() => onSelect(node.id)}
                onMouseEnter={() => onHover(node.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => setFocusId(node.id)}
                onBlur={() => setFocusId((current) => (current === node.id ? null : current))}
                className="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-transparent bg-transparent p-0 opacity-100 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                style={{
                  left: `${(spot.x / W) * 100}%`,
                  top: `${(spot.y / chartH) * 100}%`,
                  width: 28,
                  height: 28,
                }}
              >
                <NodeGlyph status={status} band={band} repair={repair} selected={selected} quiet={faded} />
              </button>
              <span
                className={[
                  "pointer-events-none absolute z-20 -translate-x-1/2 truncate text-center text-[10px] leading-none sm:text-[11px]",
                  hotLabel ? "font-medium text-[var(--accent)]" : faded || band === "next-wave" ? "text-[var(--muted)]" : "text-[var(--ink)]",
                ].join(" ")}
                style={{
                  left: `${(spot.x / W) * 100}%`,
                  top: `${((spot.y + 16) / chartH) * 100}%`,
                  width: `${slotPct * 0.92}%`,
                }}
              >
                {node.shortTitle}
              </span>
              {hint ? (
                <span
                  className="pointer-events-none absolute z-20 -translate-x-1/2 truncate text-center font-mono text-[9px] leading-none text-[var(--muted)]"
                  style={{
                    left: `${(spot.x / W) * 100}%`,
                    top: `${((spot.y + 30) / chartH) * 100}%`,
                    width: `${slotPct * 0.92}%`,
                  }}
                >
                  {hint}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
      {sealedGates.length > 0 ? (
        <div
          role="region"
          aria-label="Sealed tiers"
          className="grid gap-2 border-t border-[var(--hairline)] p-3 sm:grid-cols-2 xl:grid-cols-3"
        >
          {sealedGates.map((gate) => (
            <div
              key={gate.tier}
              className="flex min-w-0 items-center justify-between gap-2 border border-[var(--hairline)] bg-[var(--sunken)] px-3 py-2"
            >
              <p className="min-w-0 truncate font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--muted)]">
                {gate.label}
              </p>
              <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" aria-hidden />
            </div>
          ))}
        </div>
      ) : null}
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
        {fogActive ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full border border-dashed border-[var(--muted)]" aria-hidden />
            <span>Next wave</span>
          </span>
        ) : null}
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

function NodeGlyph({
  status,
  band,
  repair,
  selected,
  quiet,
}: {
  status: MasteryStatus;
  band?: NodeVisibility;
  repair: boolean;
  selected: boolean;
  quiet: boolean;
}) {
  const mastered = band ? band === "mastered" : status === "mastered";
  const frontier = band ? band === "frontier" : status === "available" || status === "learning";
  const tone = quiet
    ? "var(--hairline)"
    : repair
      ? "var(--ochre)"
      : mastered
        ? "var(--ok)"
        : frontier
          ? "var(--accent)"
          : "var(--muted)";
  return (
    <span className="relative grid place-items-center" style={{ width: 22, height: 22 }} aria-hidden>
      {selected ? (
        <span
          className="absolute rounded-full border-2 border-[var(--accent)]"
          style={{ width: 20, height: 20 }}
        />
      ) : null}
      {mastered && !repair ? (
        <span className="rounded-full" style={{ width: 10, height: 10, background: tone }} />
      ) : frontier && !repair ? (
        <>
          {selected ? null : (
            <span
              className="absolute rounded-full border-[1.5px]"
              style={{ width: 12, height: 12, borderColor: tone }}
            />
          )}
          <span className="rounded-full" style={{ width: 5, height: 5, background: tone }} />
        </>
      ) : band === "next-wave" && !repair ? (
        <span
          className="rounded-full border border-dashed bg-transparent"
          style={{ width: 12, height: 12, borderColor: tone }}
        />
      ) : (
        <span
          className="rounded-full border-[1.5px] bg-transparent"
          style={{ width: 11, height: 11, borderColor: tone }}
        />
      )}
    </span>
  );
}
