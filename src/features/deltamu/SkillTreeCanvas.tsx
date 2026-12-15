"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronDown, ChevronRight, Lock, RefreshCw, Sparkles } from "lucide-react";
import { SECTOR_NAME } from "./UniverseAtlas";
import { getAncestors, getDependents, getNode, TIER_LABELS } from "./graph";
import { vaultQueryMatches } from "./vaultFocus";
import { ALL_TIERS, type KnowledgeNode, type MasteryStatus, type MathTier } from "./types";
import type { NodeVisibility } from "./unlocks";

const W = 960;
const PAD_X = 20;
const HEADER_H = 38;
const CARD_H = 56;
const SUBROW_GAP = 22;
const TIER_BOTTOM_PAD = 24;
const COLLAPSED_ROW = 46;
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

export interface SealedTierGate {
  tier: MathTier;
  label: string;
}

interface NodeSpot {
  x: number;
  y: number;
  cardW: number;
  row: number;
  subRows: number;
}

function layoutNodes(
  nodes: readonly KnowledgeNode[],
  displayTiers: readonly MathTier[],
  collapsedTiers: ReadonlySet<MathTier>,
) {
  const pos = new Map<string, NodeSpot>();
  const headerY = new Map<MathTier, number>();
  let cursor = 10;
  const span = W - PAD_X * 2;

  for (const tier of displayTiers) {
    headerY.set(tier, cursor);
    if (collapsedTiers.has(tier)) {
      cursor += COLLAPSED_ROW;
      continue;
    }
    const group = nodes.filter((node) => node.tier === tier);
    const colsPerRow = group.length > 6 ? 5 : Math.max(1, group.length);
    const subRows = Math.max(1, Math.ceil(group.length / colsPerRow));
    const startY = cursor + HEADER_H;

    for (let r = 0; r < subRows; r += 1) {
      const rowNodes = group.slice(r * colsPerRow, (r + 1) * colsPerRow);
      const count = rowNodes.length;
      const maxCols = Math.max(count, Math.min(group.length, colsPerRow));
      const slotW = span / Math.max(1, maxCols);
      const cardW = Math.min(182, Math.max(132, slotW - 14));
      const rowSpan = slotW * count;
      const rowLeft = PAD_X + (span - rowSpan) / 2;
      const y = startY + CARD_H / 2 + r * (CARD_H + SUBROW_GAP);

      rowNodes.forEach((node, idx) => {
        const x = rowLeft + (idx + 0.5) * slotW;
        pos.set(node.id, { x, y, cardW, row: r, subRows });
      });
    }

    cursor = startY + subRows * CARD_H + (subRows - 1) * SUBROW_GAP + TIER_BOTTOM_PAD;
  }
  return { pos, headerY, chartH: Math.max(160, cursor + 24) };
}

/** Signed BFS distance from a focus node: negative upstream, positive downstream. */
export function corridorDistances(focusId: string): Map<string, number> {
  const dist = new Map<string, number>();
  dist.set(focusId, 0);
  for (const ancestor of getAncestors(focusId)) {
    const prev = dist.get(ancestor.nodeId);
    if (prev === undefined || -ancestor.depth > prev) dist.set(ancestor.nodeId, -ancestor.depth);
  }
  const queue: Array<{ id: string; depth: number }> = [{ id: focusId, depth: 0 }];
  const seen = new Set([focusId]);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const dependent of getDependents(cur.id)) {
      if (seen.has(dependent.id)) continue;
      seen.add(dependent.id);
      dist.set(dependent.id, cur.depth + 1);
      queue.push({ id: dependent.id, depth: cur.depth + 1 });
    }
  }
  return dist;
}

function formatMasteredSummaryLabel(tiers: readonly MathTier[]): string {
  const first = tiers[0];
  const last = tiers[tiers.length - 1];
  if (first === undefined || last === undefined) return "Mastered ✓";
  if (first === last) return `Tier ${ROMAN[first]} · Mastered ✓`;
  return `Tiers ${ROMAN[first]}–${ROMAN[last]} · Mastered ✓`;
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
  activeId = null,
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
  /** Hovered or inspector-selected node driving dependency isolation; null keeps edges whisper-subtle. */
  activeId?: string | null;
}) {
  const [focusId, setFocusId] = useState<string | null>(null);
  const [userCollapsed, setUserCollapsed] = useState<ReadonlySet<MathTier> | null>(null);
  const [laneFocusTier, setLaneFocusTier] = useState<MathTier | null>(null);
  const sealedTierSet = useMemo(() => new Set(sealedGates.map((gate) => gate.tier)), [sealedGates]);
  const shownTiers = useMemo(() => {
    if (!fogActive) return ALL_TIERS;
    return ALL_TIERS.filter((tier) => {
      if (sealedTierSet.has(tier)) return false;
      return nodes.some((node) => node.tier === tier && visibilityById?.[node.id] !== "sealed");
    });
  }, [sealedTierSet, fogActive, nodes, visibilityById]);

  const isTierMastered = useCallback(
    (tier: MathTier) => {
      const tierNodes = nodes.filter((node) => node.tier === tier);
      return tierNodes.length > 0 && tierNodes.every((node) => statusMap.get(node.id) === "mastered");
    },
    [nodes, statusMap],
  );

  const autoCollapsedTiers = useMemo(() => {
    const collapsed = new Set<MathTier>();
    const activeTier = shownTiers.find((tier) => !isTierMastered(tier));
    if (activeTier === undefined) return collapsed;
    for (const tier of shownTiers) {
      if (tier >= activeTier) continue;
      if (isTierMastered(tier)) collapsed.add(tier);
    }
    return collapsed;
  }, [isTierMastered, shownTiers]);

  const collapsedTiers = userCollapsed ?? autoCollapsedTiers;
  const setCollapsedTiers = useCallback(
    (
      updater:
        | ReadonlySet<MathTier>
        | ((current: ReadonlySet<MathTier>) => ReadonlySet<MathTier>),
    ) => {
      setUserCollapsed((prev) => {
        const current = prev ?? autoCollapsedTiers;
        return typeof updater === "function" ? updater(current) : updater;
      });
    },
    [autoCollapsedTiers],
  );

  // Group leading collapsed mastered tiers into one slim summary bar for zero mental fog.
  const leadingMasteredCollapsed = useMemo(() => {
    const grouped: MathTier[] = [];
    for (const tier of shownTiers) {
      if (collapsedTiers.has(tier) && isTierMastered(tier)) {
        grouped.push(tier);
      } else {
        break;
      }
    }
    return grouped;
  }, [collapsedTiers, isTierMastered, shownTiers]);

  const leadingGroupedSet = useMemo(
    () => new Set<MathTier>(leadingMasteredCollapsed),
    [leadingMasteredCollapsed],
  );

  const leadingMasteredNodeCount = useMemo(
    () => nodes.filter((node) => leadingGroupedSet.has(node.tier)).length,
    [leadingGroupedSet, nodes],
  );

  const displayTiers = useMemo(
    () => shownTiers.filter((tier) => !leadingGroupedSet.has(tier)),
    [leadingGroupedSet, shownTiers],
  );

  const visibleNodes = useMemo(
    () =>
      nodes.filter((node) => {
        if (!displayTiers.includes(node.tier)) return false;
        if (collapsedTiers.has(node.tier)) return false;
        if (fogActive && visibilityById?.[node.id] === "sealed") return false;
        return true;
      }),
    [collapsedTiers, displayTiers, fogActive, nodes, visibilityById],
  );

  const { pos, headerY, chartH } = useMemo(
    () => layoutNodes(visibleNodes, displayTiers, collapsedTiers),
    [collapsedTiers, displayTiers, visibleNodes],
  );
  const tierY = (tier: MathTier) => headerY.get(tier) ?? 0;
  const selectedTier = nodes.find((node) => node.id === selectedId)?.tier;
  const corridorId = hoveredId ?? focusId ?? activeId;
  const corridor = useMemo(
    () => (corridorId ? corridorDistances(corridorId) : null),
    [corridorId],
  );

  const toggleTier = (tier: MathTier) => {
    setCollapsedTiers((current) => {
      const next = new Set(current);
      if (next.has(tier)) next.delete(tier);
      else next.add(tier);
      return next;
    });
  };

  const expandMasteredSummary = () => {
    setCollapsedTiers((current) => {
      const next = new Set(current);
      for (const tier of leadingMasteredCollapsed) next.delete(tier);
      return next;
    });
  };

  useEffect(() => {
    if (tierFilter === "all") return;
    setCollapsedTiers((current) => {
      if (!current.has(tierFilter)) return current;
      const next = new Set(current);
      next.delete(tierFilter);
      return next;
    });
    document.getElementById(`skill-tier-${tierFilter}`)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [setCollapsedTiers, tierFilter]);

  const dimmed = (node: KnowledgeNode) => {
    const status = statusMap.get(node.id) ?? "locked";
    if (laneFocusTier !== null && node.tier !== laneFocusTier) return true;
    if (tierFilter !== "all" && node.tier !== tierFilter) return true;
    if (query.trim() && !vaultQueryMatches(query, node, domainLabel(node))) return true;
    if (filter === "ready") return status !== "available" && status !== "learning";
    if (filter === "mastered") return status !== "mastered";
    if (filter === "due") return !dueSet.has(node.id) && !slipSet.has(node.id);
    return false;
  };

  const activeFrontierTier = useMemo(
    () => shownTiers.find((tier) => !isTierMastered(tier)) ?? shownTiers[0],
    [isTierMastered, shownTiers],
  );
  const totalMastered = useMemo(
    () => nodes.filter((node) => statusMap.get(node.id) === "mastered").length,
    [nodes, statusMap],
  );

  return (
    <div role="region" aria-label="Skill tree" className="relative flex min-h-[420px] min-w-0 flex-col bg-[var(--bg)] lg:h-full lg:min-h-0">
      <div className="sticky top-0 z-40 flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 sm:px-5">
        <div className="flex min-w-0 items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
          <span className="truncate text-[var(--accent-text)]">
            {activeFrontierTier
              ? `Active Frontier · Tier ${ROMAN[activeFrontierTier]}`
              : "Full Skill Tree"}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular shrink-0 text-[var(--ink)]">
            {totalMastered}/{nodes.length} Mastered
          </span>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={pathOn}
            onClick={onTogglePath}
            className={
              pathOn
                ? "inline-flex min-h-8 items-center rounded-[var(--radius)] border border-[var(--ok)] bg-[var(--surface-2)] px-2.5 text-xs font-semibold text-[var(--ok)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                : "inline-flex min-h-8 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            }
          >
            Highlight 0 → Calculus I Path
          </button>
          <button
            type="button"
            onClick={() => setCollapsedTiers(new Set())}
            className="inline-flex min-h-8 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={() => setCollapsedTiers(new Set(shownTiers))}
            className="inline-flex min-h-8 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            Collapse All
          </button>
        </div>
      </div>

      <div data-testid="skill-tree-scroll" className="relative max-h-[72dvh] min-h-[340px] min-w-0 flex-1 overflow-y-auto overflow-x-hidden lg:max-h-none lg:min-h-0">
        {leadingMasteredCollapsed.length > 0 ? (
          <div className="px-3 pt-3 sm:px-5">
            <button
              type="button"
              onClick={expandMasteredSummary}
              aria-expanded={false}
              className="flex min-h-10 w-full items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--ok)]/35 bg-[var(--surface)] px-3.5 py-2 text-left transition-colors hover:border-[var(--ok)] hover:bg-[var(--surface-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ok)]" aria-hidden />
                <span className="truncate font-mono text-xs font-medium tracking-[0.04em] text-[var(--ink)]">
                  {formatMasteredSummaryLabel(leadingMasteredCollapsed)}
                </span>
                <span className="tabular shrink-0 rounded-full border border-[var(--ok)]/35 bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--ok)]">
                  {leadingMasteredNodeCount}/{leadingMasteredNodeCount}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                <span>Expand</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              </span>
            </button>
          </div>
        ) : null}

        {/* Mobile readable accordion list (zero truncated node stubs) */}
        <div className="space-y-2.5 px-3 py-3 md:hidden">
          {displayTiers.map((tier) => {
            const tierNodesAll = nodes.filter(
              (node) => node.tier === tier && (!fogActive || visibilityById?.[node.id] !== "sealed"),
            );
            const filteredTierNodes = tierNodesAll.filter((node) => !dimmed(node));
            const masteredCount = tierNodesAll.filter((node) => statusMap.get(node.id) === "mastered").length;
            const dueCount = tierNodesAll.filter((node) => dueSet.has(node.id) || slipSet.has(node.id)).length;
            const isCollapsed = collapsedTiers.has(tier);
            const allMastered = tierNodesAll.length > 0 && masteredCount === tierNodesAll.length;
            const title = SECTOR_NAME[tier] ?? TIER_LABELS[tier].title;
            return (
              <section
                key={`mobile-tier-${tier}`}
                className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)]"
              >
                <div className="flex min-h-12 items-center justify-between gap-2 px-3 py-1.5">
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    onClick={() => toggleTier(tier)}
                    className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    {allMastered ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ok)]" aria-hidden />
                    ) : isCollapsed ? (
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden />
                    )}
                    <span className="atelier-serif truncate text-base text-[var(--ink)]">
                      {ROMAN[tier]} · {title.charAt(0) + title.slice(1).toLowerCase()}
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center gap-2">
                    {dueCount > 0 ? (
                      <span className="rounded-full border border-[var(--ochre)]/40 px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--ochre)]">
                        {dueCount} due
                      </span>
                    ) : (
                      <span className="tabular font-mono text-xs text-[var(--ok)]">
                        {masteredCount}/{tierNodesAll.length}
                      </span>
                    )}
                    {tier <= 9 ? (
                      <Link
                        href={`/session/quiz?tier=${tier}`}
                        aria-label={`Tier ${tier} Stage Checkpoint`}
                        className="inline-flex min-h-10 shrink-0 items-center px-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
                      >
                        Checkpoint
                      </Link>
                    ) : null}
                  </div>
                </div>
                {!isCollapsed ? (
                  <ul className="space-y-1.5 border-t border-[var(--hairline)] bg-[var(--bg)]/50 p-2">
                    {filteredTierNodes.map((node) => {
                      const status = statusMap.get(node.id) ?? "locked";
                      const repair = dueSet.has(node.id) || slipSet.has(node.id);
                      const isSlip = slipSet.has(node.id);
                      const isFrontier = status === "available" || status === "learning";
                      const isMastered = status === "mastered";
                      const isSelected = node.id === selectedId;
                      return (
                        <li key={`mobile-node-${node.id}`}>
                          <button
                            type="button"
                            onClick={() => onSelect(node.id)}
                            className={[
                              "flex min-h-12 w-full items-center justify-between gap-3 rounded-[var(--radius)] border px-3 py-2 text-left transition-colors",
                              isSelected
                                ? "border-[var(--accent)] bg-[var(--surface-2)] ring-1 ring-[var(--accent)]"
                                : isFrontier
                                  ? "border-[var(--accent)] bg-[var(--surface-2)] hover:bg-[var(--accent-soft)]"
                                  : isMastered && !repair
                                    ? "border-[var(--ok)]/40 bg-[var(--surface)] hover:border-[var(--ok)]"
                                    : repair
                                      ? "border-[var(--ochre)]/50 bg-[var(--surface-2)]"
                                      : "border-[var(--hairline)] bg-[var(--surface)] hover:border-[var(--accent)]/50",
                            ].join(" ")}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <CardStatusIcon status={status} repair={repair} />
                              <span
                                className={[
                                  "min-w-0 break-words text-sm font-medium",
                                  status === "locked" ? "text-[var(--muted)]" : "text-[var(--ink)]",
                                ].join(" ")}
                              >
                                {node.title}
                              </span>
                            </span>
                            <span
                              className={
                                isSlip
                                  ? "shrink-0 rounded-[6px] border border-[var(--warn)]/40 px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--warn)]"
                                  : repair
                                    ? "shrink-0 rounded-[6px] border border-[var(--ochre)]/40 px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--ochre)]"
                                    : isFrontier
                                      ? "shrink-0 rounded-[6px] bg-[var(--accent)] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-[var(--accent-fg)]"
                                      : isMastered
                                        ? "shrink-0 font-mono text-[10px] uppercase text-[var(--ok)]"
                                        : "shrink-0 font-mono text-[10px] uppercase text-[var(--muted)]"
                              }
                            >
                              {isSlip
                                ? "Repair"
                                : repair
                                  ? "Due"
                                  : isFrontier
                                    ? "Start →"
                                    : isMastered
                                      ? "Mastered"
                                      : "Locked"}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                    {filteredTierNodes.length === 0 ? (
                      <li className="px-3 py-2.5 text-xs text-[var(--muted)]">No topics match current filter.</li>
                    ) : null}
                  </ul>
                ) : null}
              </section>
            );
          })}
        </div>

        {/* Desktop interactive card canvas + subtle dependency curves */}
        <div className="relative hidden md:block" style={{ height: chartH }}>
          <svg
            viewBox={`0 0 ${W} ${chartH}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
            aria-hidden
          >
            {displayTiers.map((tier) => {
              const y = tierY(tier);
              return (
                <line
                  key={tier}
                  x1={16}
                  x2={W - 16}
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
                const sameY = Math.abs(from.y - to.y) < 4;
                const y1 = sameY ? from.y : from.y + CARD_H / 2 - 4;
                const y2 = sameY ? to.y : to.y - CARD_H / 2 + 4;
                const mid = (y1 + y2) / 2;
                const d = sameY
                  ? `M ${from.x} ${from.y} Q ${(from.x + to.x) / 2} ${from.y - 26}, ${to.x} ${to.y}`
                  : `M ${from.x} ${y1} C ${from.x} ${mid}, ${to.x} ${mid}, ${to.x} ${y2}`;
                const track = pathOn && fromNode.tier <= 9 && node.tier <= 9 && fromStatus === "mastered";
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
                if (corridor != null) {
                  return (
                    <path
                      key={`${pid}->${node.id}`}
                      d={d}
                      fill="none"
                      stroke={upstream ? "var(--ok)" : downstream ? "var(--accent)" : "var(--hairline)"}
                      strokeWidth={upstream || downstream ? 2 : 1}
                      strokeDasharray={downstream ? "5 3" : undefined}
                      strokeOpacity={upstream || downstream ? 0.92 : 0.06}
                      data-corridor={corridorKind}
                      data-from={pid}
                      data-to={node.id}
                    />
                  );
                }
                if (track) {
                  return (
                    <path
                      key={`${pid}->${node.id}`}
                      d={d}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth={1.8}
                      strokeOpacity={0.85}
                      data-corridor="track"
                      data-from={pid}
                      data-to={node.id}
                    />
                  );
                }
                return (
                  <path
                    key={`${pid}->${node.id}`}
                    d={d}
                    fill="none"
                    stroke="var(--hairline)"
                    strokeWidth={1.25}
                    strokeDasharray="4 4"
                    strokeOpacity={0.22}
                    data-corridor="none"
                    data-from={pid}
                    data-to={node.id}
                  />
                );
              }),
            )}
          </svg>

          {displayTiers.map((tier) => {
            const nodeY = tierY(tier);
            const hot = tier === selectedTier || tier === tierFilter || tier === activeFrontierTier;
            const isCollapsed = collapsedTiers.has(tier);
            const tierNodesAll = nodes.filter((node) => node.tier === tier);
            const masteredCount = tierNodesAll.filter(
              (node) => statusMap.get(node.id) === "mastered",
            ).length;
            const allMastered = tierNodesAll.length > 0 && masteredCount === tierNodesAll.length;
            const label = `${ROMAN[tier]} · ${SECTOR_NAME[tier] ?? TIER_LABELS[tier].title}`;
            return (
              <div
                key={tier}
                id={`skill-tier-${tier}`}
                className="pointer-events-none absolute right-4 left-4 z-30 flex min-h-8 min-w-0 items-center justify-between gap-2 pt-1"
                style={{ top: `${(nodeY / chartH) * 100}%` }}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    aria-label={`${isCollapsed ? "Expand" : "Collapse"} Tier ${ROMAN[tier]} ${label}`}
                    onClick={() => toggleTier(tier)}
                    className="pointer-events-auto inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-[var(--radius)] px-1.5 outline-none hover:bg-[var(--surface-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                  >
                    {allMastered && isCollapsed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" aria-hidden />
                    ) : isCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden />
                    )}
                    <span
                      className={[
                        "min-w-0 truncate font-mono text-[10px] font-medium uppercase leading-none tracking-[0.1em]",
                        hot ? "text-[var(--accent-text)]" : "text-[var(--muted)]",
                      ].join(" ")}
                    >
                      {label}
                    </span>
                  </button>
                  <span
                    className={[
                      "tabular shrink-0 font-mono text-[10px] tabular-nums",
                      allMastered ? "text-[var(--ok)]" : "text-[var(--muted)]",
                    ].join(" ")}
                  >
                    {masteredCount}/{tierNodesAll.length}
                    {allMastered ? " ✓" : ""}
                  </span>
                  {isCollapsed ? (
                    <span className="hidden items-center gap-1 pl-1 sm:inline-flex" aria-hidden="true">
                      {tierNodesAll.map((n) => {
                        const repair = dueSet.has(n.id) || slipSet.has(n.id);
                        const mastered = statusMap.get(n.id) === "mastered";
                        return (
                          <span
                            key={`dot-${n.id}`}
                            className="inline-block h-1.5 w-1.5 rounded-full"
                            style={{
                              background: repair
                                ? "var(--ochre)"
                                : mastered
                                  ? "var(--ok)"
                                  : "var(--hairline)",
                            }}
                          />
                        );
                      })}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    aria-pressed={laneFocusTier === tier}
                    aria-label={`Focus Tier ${ROMAN[tier]}`}
                    onClick={() => setLaneFocusTier((current) => (current === tier ? null : tier))}
                    className={
                      laneFocusTier === tier
                        ? "pointer-events-auto inline-flex min-h-7 shrink-0 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-2 font-mono text-[10px] uppercase text-[var(--accent-text)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                        : "pointer-events-auto inline-flex min-h-7 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2 font-mono text-[10px] uppercase text-[var(--muted)] outline-none hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                    }
                  >
                    Focus
                  </button>
                </div>
                {tier <= 9 ? (
                  <Link
                    href={`/session/quiz?tier=${tier}`}
                    aria-label={`Tier ${tier} Stage Checkpoint`}
                    className="pointer-events-auto inline-flex min-h-8 shrink-0 items-center rounded-[var(--radius)] px-2 text-[11px] font-medium leading-none text-[var(--accent-text)] outline-none hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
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
            const isMastered = status === "mastered" && !repair;
            const isFrontier = (status === "available" || status === "learning") && !repair;
            const dist = corridor?.get(node.id);
            const inCorridor = corridor != null && dist !== undefined;
            const faded = dimmed(node) || (corridor != null && !inCorridor);
            const hint = fogActive && band === "next-wave" ? unlockHint?.(node.id) : "";
            const badge =
              dist !== undefined && dist < 0
                ? `PREREQ ${dist}`
                : dist !== undefined && dist > 0
                  ? `UNLOCKS +${dist}`
                  : dist === 0
                    ? repair
                      ? "DUE"
                      : status === "mastered"
                        ? "MASTERED"
                        : status === "available" || status === "learning"
                          ? "READY"
                          : status === "locked"
                            ? "LOCKED"
                            : "FOCUS"
                    : "";

            const cardTone = selected
              ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--ink)] ring-2 ring-[var(--accent)]"
              : faded
                ? "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted)]"
                : repair
                  ? "border-[var(--ochre)]/60 bg-[var(--surface-2)] text-[var(--ink)] hover:border-[var(--ochre)]"
                  : isFrontier
                    ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--ink)] hover:bg-[var(--accent-soft)]"
                    : isMastered
                      ? "border-[var(--ok)]/40 bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ok)]"
                      : "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)]/50 hover:text-[var(--ink)]";

            return (
              <button
                key={node.id}
                type="button"
                aria-label={`${node.shortTitle}. ${node.title}`}
                aria-pressed={selected}
                data-corridor-dist={dist !== undefined ? String(dist) : undefined}
                onClick={() => onSelect(node.id)}
                onMouseEnter={() => onHover(node.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => setFocusId(node.id)}
                onBlur={() => setFocusId((current) => (current === node.id ? null : current))}
                className={[
                  "absolute z-20 flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col justify-center gap-0.5 rounded-[var(--radius)] border px-3 py-2 text-left opacity-100 outline-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]",
                  cardTone,
                ].join(" ")}
                style={{
                  left: `${(spot.x / W) * 100}%`,
                  top: `${(spot.y / chartH) * 100}%`,
                  width: `${(spot.cardW / W) * 100}%`,
                  minHeight: CARD_H,
                }}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <CardStatusIcon status={status} repair={repair} quiet={faded} />
                  <span className="min-w-0 flex-1 line-clamp-2 text-[11px] font-medium leading-tight">
                    {node.shortTitle}
                  </span>
                </span>
                {badge ? (
                  <span
                    data-corridor-badge={node.id}
                    className="mt-0.5 inline-flex w-fit whitespace-nowrap font-mono text-[8px] font-semibold uppercase tracking-[0.06em]"
                    style={{
                      color:
                        dist !== undefined && dist < 0
                          ? "var(--ok)"
                          : dist !== undefined && dist > 0
                            ? "var(--accent-text)"
                            : repair
                              ? "var(--ochre)"
                              : "var(--muted)",
                    }}
                  >
                    {badge}
                  </span>
                ) : hint ? (
                  <span className="truncate font-mono text-[9px] leading-tight text-[var(--muted)]">
                    {hint}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {sealedGates.length > 0 ? (
        <div
          role="region"
          aria-label="Sealed tiers"
          className="grid gap-2 border-t border-[var(--hairline)] bg-[var(--surface)] p-3 sm:grid-cols-2 xl:grid-cols-3"
        >
          {sealedGates.map((gate) => (
            <div
              key={gate.tier}
              className="flex min-w-0 items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-2"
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
        className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-xs text-[var(--muted)]"
      >
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" aria-hidden />
          <span>Mastered</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
          <span>Frontier</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <RefreshCw className="h-3.5 w-3.5 text-[var(--ochre)]" aria-hidden />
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

function CardStatusIcon({
  status,
  repair,
  quiet = false,
}: {
  status: MasteryStatus;
  repair: boolean;
  quiet?: boolean;
}) {
  if (repair) {
    return (
      <RefreshCw
        className={`h-3.5 w-3.5 shrink-0 ${quiet ? "text-[var(--muted)]" : "text-[var(--ochre)]"}`}
        aria-hidden
      />
    );
  }
  if (status === "mastered") {
    return (
      <CheckCircle2
        className={`h-3.5 w-3.5 shrink-0 ${quiet ? "text-[var(--muted)]" : "text-[var(--ok)]"}`}
        aria-hidden
      />
    );
  }
  if (status === "available" || status === "learning") {
    return (
      <Sparkles
        className={`h-3.5 w-3.5 shrink-0 ${quiet ? "text-[var(--muted)]" : "text-[var(--accent)]"}`}
        aria-hidden
      />
    );
  }
  return <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" aria-hidden />;
}
