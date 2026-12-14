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
const GUTTER = 152;
const ROW = 108;
const NODE_Y0 = 44;
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

export interface SealedTierGate {
  tier: MathTier;
  label: string;
}

const COLLAPSED_ROW = 42;

function layoutNodes(
  nodes: readonly KnowledgeNode[],
  shownTiers: readonly MathTier[],
  collapsedTiers: ReadonlySet<MathTier>,
) {
  const pos = new Map<string, { x: number; y: number; index: number; count: number }>();
  const headerY = new Map<MathTier, number>();
  let cursor = 8;
  for (const tier of shownTiers) {
    headerY.set(tier, cursor);
    if (collapsedTiers.has(tier)) {
      cursor += COLLAPSED_ROW;
      continue;
    }
    const y = cursor + (NODE_Y0 - 8);
    const group = nodes.filter((node) => node.tier === tier);
    const span = W - GUTTER - 28;
    group.forEach((node, index) => {
      const x = GUTTER + ((index + 0.5) * span) / Math.max(1, group.length);
      pos.set(node.id, { x, y, index, count: group.length });
    });
    cursor += ROW;
  }
  return { pos, headerY, chartH: Math.max(140, cursor + 44) };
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

  const autoCollapsedTiers = useMemo(() => {
    const collapsed = new Set<MathTier>();
    const activeFrontierTier = shownTiers.find((tier) => {
      const tierNodes = nodes.filter((node) => node.tier === tier);
      return tierNodes.some((node) => statusMap.get(node.id) !== "mastered");
    });
    if (activeFrontierTier === undefined) return collapsed;
    for (const tier of shownTiers) {
      if (tier >= activeFrontierTier) continue;
      const tierNodes = nodes.filter((node) => node.tier === tier);
      if (
        tierNodes.length > 0 &&
        tierNodes.every((node) => statusMap.get(node.id) === "mastered")
      ) {
        collapsed.add(tier);
      }
    }
    return collapsed;
  }, [nodes, shownTiers, statusMap]);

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
  const visibleNodes = useMemo(
    () =>
      nodes.filter((node) => {
        if (!shownTiers.includes(node.tier)) return false;
        if (collapsedTiers.has(node.tier)) return false;
        if (fogActive && visibilityById?.[node.id] === "sealed") return false;
        return true;
      }),
    [collapsedTiers, fogActive, nodes, shownTiers, visibilityById],
  );
  const { pos, headerY, chartH } = useMemo(
    () => layoutNodes(visibleNodes, shownTiers, collapsedTiers),
    [collapsedTiers, shownTiers, visibleNodes],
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
    () =>
      shownTiers.find((tier) => {
        const tierNodes = nodes.filter((node) => node.tier === tier);
        return tierNodes.some((node) => statusMap.get(node.id) !== "mastered");
      }) ?? shownTiers[0],
    [nodes, shownTiers, statusMap],
  );
  const totalMastered = useMemo(
    () => nodes.filter((node) => statusMap.get(node.id) === "mastered").length,
    [nodes, statusMap],
  );

  return (
    <div role="region" aria-label="Skill tree" className="relative flex min-h-[420px] min-w-0 flex-col lg:h-full lg:min-h-0">
      <div className="sticky top-0 z-40 flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-[var(--hairline)] bg-[var(--surface)] px-3 py-1.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
          <span className="truncate">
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
                ? "inline-flex min-h-8 items-center border border-[var(--ok)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--ok)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                : "inline-flex min-h-8 items-center border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            }
          >
            Highlight 0 → Calculus I Path
          </button>
          <button
            type="button"
            onClick={() => setCollapsedTiers(new Set())}
            className="inline-flex min-h-8 items-center border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={() => setCollapsedTiers(new Set(shownTiers))}
            className="inline-flex min-h-8 items-center border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            Collapse All
          </button>
        </div>
      </div>

      <div data-testid="skill-tree-scroll" className="relative max-h-[72dvh] min-h-[340px] min-w-0 flex-1 overflow-y-auto overflow-x-hidden lg:max-h-none lg:min-h-0">
      {/* Mobile readable accordion list (zero truncated node stubs) */}
      <div className="space-y-2.5 px-3 py-3 md:hidden">
        {shownTiers.map((tier) => {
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
              className="border border-[var(--hairline)] bg-[var(--surface)]"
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
                    <span className="border border-[var(--ochre)]/40 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--ochre)]">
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
                <ul className="divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
                  {filteredTierNodes.map((node) => {
                    const status = statusMap.get(node.id) ?? "locked";
                    const repair = dueSet.has(node.id) || slipSet.has(node.id);
                    const isSlip = slipSet.has(node.id);
                    const isFrontier = status === "available" || status === "learning";
                    const isMastered = status === "mastered";
                    return (
                      <li key={`mobile-node-${node.id}`}>
                        <button
                          type="button"
                          onClick={() => onSelect(node.id)}
                          className="flex min-h-12 w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-[var(--bg)]/60"
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <NodeGlyph
                              status={status}
                              band={visibilityById?.[node.id]}
                              repair={repair}
                              selected={node.id === selectedId}
                              quiet={false}
                            />
                            <span className="min-w-0 break-words text-sm font-medium text-[var(--ink)]">
                              {node.title}
                            </span>
                          </span>
                          <span
                            className={
                              isSlip
                                ? "shrink-0 border border-[var(--warn)]/40 px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--warn)]"
                                : repair
                                  ? "shrink-0 border border-[var(--ochre)]/40 px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--ochre)]"
                                  : isFrontier
                                    ? "shrink-0 bg-[var(--accent)] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-[var(--accent-fg)]"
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

      <div className="relative hidden md:block" style={{ height: chartH }}>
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
              const mid = (from.y + to.y) / 2;
              const d = `M ${from.x} ${from.y} C ${from.x} ${mid}, ${to.x} ${mid}, ${to.x} ${to.y}`;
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
                    strokeWidth={upstream || downstream ? 1.9 : 1}
                    strokeDasharray={downstream ? "5 3" : undefined}
                    strokeOpacity={upstream || downstream ? 0.95 : 0.04}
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
                    strokeOpacity={0.9}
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
                  strokeOpacity={0.14}
                  data-corridor="none"
                  data-from={pid}
                  data-to={node.id}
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
          const isCollapsed = collapsedTiers.has(tier);
          const tierNodesAll = nodes.filter((node) => node.tier === tier);
          const masteredCount = tierNodesAll.filter(
            (node) => statusMap.get(node.id) === "mastered",
          ).length;
          const label = `${ROMAN[tier]} · ${SECTOR_NAME[tier] ?? TIER_LABELS[tier].title}`;
          return (
            <div
              key={tier}
              id={`skill-tier-${tier}`}
              className="pointer-events-none absolute right-1 left-1 z-30 flex min-h-8 min-w-0 items-center justify-between gap-2"
              style={{ top: `${(nodeY / chartH) * 100}%` }}
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-expanded={!isCollapsed}
                  aria-label={`${isCollapsed ? "Expand" : "Collapse"} Tier ${ROMAN[tier]} ${label}`}
                  onClick={() => toggleTier(tier)}
                  className="pointer-events-auto inline-flex min-h-8 shrink-0 items-center gap-1 px-0.5 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                >
                  {isCollapsed ? (
                    <ChevronRight className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden />
                  )}
                  <span
                    className={[
                      "min-w-0 truncate font-mono text-[10px] uppercase leading-none tracking-[0.08em] sm:tracking-[0.12em]",
                      hot ? "text-[var(--accent)]" : "text-[var(--muted)]",
                    ].join(" ")}
                  >
                    {label}
                  </span>
                </button>
                <span className="tabular shrink-0 font-mono text-[10px] tabular-nums text-[var(--muted)]">
                  {masteredCount}/{tierNodesAll.length}
                  {masteredCount === tierNodesAll.length && tierNodesAll.length > 0 ? " ✓" : ""}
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
                      ? "pointer-events-auto inline-flex min-h-8 shrink-0 items-center border border-[var(--accent)] px-1.5 font-mono text-[10px] uppercase text-[var(--accent)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                      : "pointer-events-auto inline-flex min-h-8 shrink-0 items-center border border-[var(--hairline)] px-1.5 font-mono text-[10px] uppercase text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                  }
                >
                  Focus
                </button>
              </div>
              {tier <= 9 ? (
                <Link
                  href={`/session/quiz?tier=${tier}`}
                  aria-label={`Tier ${tier} Stage Checkpoint`}
                  className="pointer-events-auto inline-flex min-h-8 shrink-0 items-center px-1 text-[11px] font-medium leading-none text-[var(--accent)] outline-none hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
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
          const hotLabel =
            selected || node.id === hoveredId || node.id === focusId || node.id === corridorId;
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
          const slotPct = ((W - GUTTER - 28) / W) * (100 / Math.max(1, spot.count));
          return (
            <div key={node.id}>
              <button
                type="button"
                aria-label={`${node.shortTitle}. ${node.title}`}
                aria-pressed={selected}
                data-corridor-dist={dist !== undefined ? String(dist) : undefined}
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
                  "pointer-events-none absolute z-20 -translate-x-1/2 line-clamp-2 text-center text-[10px] leading-tight sm:text-[11px]",
                  hotLabel ? "font-medium text-[var(--accent)]" : faded || band === "next-wave" ? "text-[var(--muted)]" : "text-[var(--ink)]",
                ].join(" ")}
                style={{
                  left: `${(spot.x / W) * 100}%`,
                  top: `${((spot.y + 16) / chartH) * 100}%`,
                  width: `${slotPct * 0.94}%`,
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
              {badge ? (
                <span
                  data-corridor-badge={node.id}
                  className="pointer-events-none absolute z-20 -translate-x-1/2 whitespace-nowrap border bg-[color-mix(in_srgb,var(--surface)_92%,transparent)] px-1 py-px font-mono text-[8px] uppercase leading-tight"
                  style={{
                    left: `${(spot.x / W) * 100}%`,
                    top: `${((spot.y + (hint ? 44 : 30)) / chartH) * 100}%`,
                    color:
                      dist !== undefined && dist < 0
                        ? "var(--ok)"
                        : dist !== undefined && dist > 0
                          ? "var(--accent)"
                          : "var(--ink)",
                    borderColor:
                      dist !== undefined && dist < 0
                        ? "var(--ok)"
                        : dist !== undefined && dist > 0
                          ? "var(--accent)"
                          : "var(--hairline)",
                  }}
                >
                  {badge}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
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
