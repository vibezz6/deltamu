"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import {
  DOMAIN_LABELS,
  getDependents,
  getNode,
  getNodeStatus,
  getNodesByTier,
  getPrerequisites,
  KNOWLEDGE_GRAPH,
  TIER_LABELS,
} from "./graph";
import { retrievability } from "./mastery";
import type { KnowledgeNode, MasteryStatus, MathTier } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";

type FilterMode = "all" | "ready" | "mastered" | "due";

interface EdgeCoord {
  from: string;
  to: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function KnowledgeMapClient() {
  const { state } = useDeltaMuState();
  const [filter, setFilter] = useState<FilterMode>("all");
  const [selectedId, setSelectedId] = useState<string>("place-value");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [edges, setEdges] = useState<EdgeCoord[]>([]);
  const [svgSize, setSvgSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const focusId = hoveredId ?? selectedId;

  const nodesByTier = useMemo(() => getNodesByTier(), []);
  const tiers = [1, 2, 3, 4, 5, 6] as const satisfies readonly MathTier[];

  const statusMap = useMemo(() => {
    const map = new Map<string, MasteryStatus>();
    for (const n of KNOWLEDGE_GRAPH) {
      map.set(n.id, getNodeStatus(n.id, state.mastery));
    }
    return map;
  }, [state.mastery]);

  const dueSet = useMemo(() => {
    const now = Date.now();
    const s = new Set<string>();
    for (const n of KNOWLEDGE_GRAPH) {
      const rec = state.mastery[n.id];
      if (rec?.status === "mastered") {
        if ((rec.dueAt !== null && rec.dueAt <= now) || retrievability(rec, now) < 0.78) {
          s.add(n.id);
        }
      }
    }
    return s;
  }, [state.mastery]);

  const focusPrereqIds = useMemo(() => {
    const node = getNode(focusId);
    return new Set(node?.prerequisites ?? []);
  }, [focusId]);

  const focusDependentIds = useMemo(() => {
    return new Set(getDependents(focusId).map((d) => d.id));
  }, [focusId]);

  const matchesFilter = (node: KnowledgeNode): boolean => {
    const st = statusMap.get(node.id) ?? "locked";
    if (filter === "all") return true;
    if (filter === "ready") return st === "available" || st === "learning";
    if (filter === "mastered") return st === "mastered";
    if (filter === "due") return dueSet.has(node.id);
    return true;
  };

  const recomputeEdges = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const nextEdges: EdgeCoord[] = [];

    for (const node of KNOWLEDGE_GRAPH) {
      const toEl = nodeRefs.current[node.id];
      if (!toEl) continue;
      const toRect = toEl.getBoundingClientRect();
      const x2 = toRect.left - cRect.left + toRect.width / 2;
      const y2 = toRect.top - cRect.top;

      for (const pid of node.prerequisites) {
        const fromEl = nodeRefs.current[pid];
        if (!fromEl) continue;
        const fromRect = fromEl.getBoundingClientRect();
        const x1 = fromRect.left - cRect.left + fromRect.width / 2;
        const y1 = fromRect.top - cRect.top + fromRect.height;

        nextEdges.push({ from: pid, to: node.id, x1, y1, x2, y2 });
      }
    }

    setSvgSize({ w: cRect.width, h: cRect.height });
    setEdges(nextEdges);
  }, []);

  useLayoutEffect(() => {
    recomputeEdges();
  }, [filter, selectedId, state.mastery, recomputeEdges]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const obs = new ResizeObserver(() => recomputeEdges());
    obs.observe(container);
    return () => obs.disconnect();
  }, [recomputeEdges]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const selected = getNode(selectedId) ?? KNOWLEDGE_GRAPH[0]!;
  const selectedStatus = statusMap.get(selected.id) ?? "locked";
  const selectedRec = state.mastery[selected.id];
  const prereqs = getPrerequisites(selected.id);
  const dependents = getDependents(selected.id);
  const firstMissingPrereq = prereqs.find((p) => statusMap.get(p.id) !== "mastered");

  const masteredCount = KNOWLEDGE_GRAPH.filter(
    (n) => statusMap.get(n.id) === "mastered",
  ).length;
  const readyCount = KNOWLEDGE_GRAPH.filter((n) => {
    const st = statusMap.get(n.id);
    return st === "available" || st === "learning";
  }).length;

  const selectNode = (id: string, openSheetOnMobile = true) => {
    setSelectedId(id);
    if (openSheetOnMobile) setMobileOpen(true);
  };

  const renderInspectorBody = (showCloseButton: boolean) => (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
          Tier {selected.tier} · {DOMAIN_LABELS[selected.domain]}
        </span>
        <div className="flex items-center gap-2">
          <span
            className={[
              "rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium",
              selectedStatus === "mastered"
                ? "bg-[var(--ok)]/15 text-[var(--ok)]"
                : selectedStatus === "locked"
                  ? "bg-[var(--hairline)] text-[var(--muted)]"
                  : "bg-[var(--accent)]/15 text-[var(--accent)]",
            ].join(" ")}
          >
            {selectedStatus === "mastered"
              ? dueSet.has(selected.id)
                ? "Review due"
                : "Mastered"
              : selectedStatus === "learning"
                ? `${selectedRec?.masteryScore ?? 0}% Mastery`
                : selectedStatus === "available"
                  ? "Unlocked"
                  : "Locked"}
          </span>

          {showCloseButton ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close topic details"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] text-[var(--muted)] hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          ) : null}
        </div>
      </div>

      <h2 className="mt-2 text-lg font-semibold text-[var(--ink)]">
        {selected.title}
      </h2>

      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        <MathText text={selected.idea} />
      </p>

      {selectedRec ? (
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-2.5 text-center font-mono text-xs">
          <div>
            <div className="text-[10px] text-[var(--muted)]">Reps</div>
            <div className="font-semibold text-[var(--ink)]">{selectedRec.reps}</div>
          </div>
          <div>
            <div className="text-[10px] text-[var(--muted)]">Stability</div>
            <div className="font-semibold text-[var(--ink)]">
              {Math.round(selectedRec.stabilityDays)}d
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[var(--muted)]">Avg Pace</div>
            <div className="font-semibold text-[var(--ink)]">
              {selectedRec.avgResponseMs
                ? `${(selectedRec.avgResponseMs / 1000).toFixed(1)}s`
                : `${selected.targetSeconds}s`}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex items-center gap-2 text-xs text-[var(--muted)]">
          <Clock className="h-3.5 w-3.5" aria-hidden />
          <span>
            Target fluency pace: {selected.targetSeconds}s / problem · +{selected.xpValue} XP
          </span>
        </div>
      )}

      {/* Prerequisites */}
      <div className="mt-5 border-t border-[var(--hairline)] pt-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
          Prerequisites ({prereqs.length})
        </p>
        {prereqs.length === 0 ? (
          <p className="mt-1.5 text-xs text-[var(--muted)]">
            None — starting root concept.
          </p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {prereqs.map((p) => {
              const done = statusMap.get(p.id) === "mastered";
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectNode(p.id, showCloseButton)}
                  className={[
                    "inline-flex items-center gap-1 rounded-[var(--radius)] border px-2 py-1 text-xs",
                    done
                      ? "border-[var(--ok)]/40 bg-[var(--ok)]/10 text-[var(--ok)]"
                      : "border-[var(--hairline)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--accent)]",
                  ].join(" ")}
                >
                  {done ? (
                    <CheckCircle2 className="h-3 w-3" aria-hidden />
                  ) : (
                    <Lock className="h-3 w-3 text-[var(--muted)]" aria-hidden />
                  )}
                  <span>{p.shortTitle}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Unlocks */}
      {dependents.length > 0 ? (
        <div className="mt-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
            Unlocks ({dependents.length})
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {dependents.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => selectNode(d.id, showCloseButton)}
                className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-2 py-1 text-xs text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
              >
                {d.shortTitle}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Primary Action */}
      <div className="mt-6 space-y-2.5">
        {selectedStatus === "locked" && firstMissingPrereq ? (
          <>
            <Link
              href={`/session/${firstMissingPrereq.id}`}
              className="flex w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              <span>Master {firstMissingPrereq.shortTitle} First</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href={`/session/${selected.id}`}
              className="flex w-full items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
            >
              Practice anyway (preview)
            </Link>
          </>
        ) : (
          <Link
            href={
              selectedStatus === "mastered"
                ? `/session/${selected.id}?mode=review`
                : `/session/${selected.id}`
            }
            className="flex w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            <span>
              {selectedStatus === "mastered"
                ? "Run Spaced Review"
                : selectedStatus === "learning"
                  ? "Continue Mastery"
                  : "Learn & Master"}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        )}

        {selected.lessonSlug ? (
          <Link
            href={`/learn/${selected.lessonSlug}`}
            className="flex w-full items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden />
            <span>Open Paper-First Desk Sitting</span>
          </Link>
        ) : null}
      </div>
    </>
  );

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="prep-meta">Knowledge Graph · {KNOWLEDGE_GRAPH.length} Concepts</p>
          <h1 className="prep-display mt-2">Math Prerequisite Map</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Master earlier skills to unlock the next tier. Hover or tap a topic to trace its connections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-1 text-xs">
          {(
            [
              ["all", `All (${KNOWLEDGE_GRAPH.length})`],
              ["ready", `Ready (${readyCount})`],
              ["mastered", `Mastered (${masteredCount})`],
              ["due", `Due (${dueSet.size})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={
                filter === key
                  ? "rounded-[var(--radius)] bg-[var(--accent)] px-3 py-1.5 font-medium text-[var(--accent-fg)]"
                  : "rounded-[var(--radius)] px-3 py-1.5 text-[var(--muted)] hover:text-[var(--ink)]"
              }
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Compact Status & Edge Legend */}
      <div
        aria-label="Map legend"
        className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-xs text-[var(--muted)]"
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
        <span className="hidden items-center gap-1.5 sm:inline-flex">
          <span className="inline-block h-0.5 w-4 bg-[var(--ok)]" aria-hidden />
          <span>Prerequisite</span>
        </span>
        <span className="hidden items-center gap-1.5 sm:inline-flex">
          <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[var(--accent)]" aria-hidden />
          <span>Unlocks</span>
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        {/* Tiered DAG Canvas */}
        <div
          ref={containerRef}
          className="relative space-y-6 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 sm:p-6"
        >
          {/* SVG Dependency Edges */}
          {svgSize.w > 0 && svgSize.h > 0 ? (
            <svg
              aria-hidden
              width={svgSize.w}
              height={svgSize.h}
              className="pointer-events-none absolute inset-0 z-0"
            >
              {edges.map((e) => {
                const dy = Math.max(24, (e.y2 - e.y1) * 0.5);
                const d = `M ${e.x1} ${e.y1} C ${e.x1} ${e.y1 + dy}, ${e.x2} ${e.y2 - dy}, ${e.x2} ${e.y2}`;
                const isIncomingPrereq = e.to === focusId;
                const isOutgoingUnlock = e.from === focusId;

                if (isIncomingPrereq) {
                  const prereqMastered = statusMap.get(e.from) === "mastered";
                  return (
                    <path
                      key={`${e.from}->${e.to}`}
                      d={d}
                      fill="none"
                      stroke={prereqMastered ? "var(--ok)" : "var(--accent)"}
                      strokeWidth={2.2}
                      strokeOpacity={0.95}
                    />
                  );
                }

                if (isOutgoingUnlock) {
                  return (
                    <path
                      key={`${e.from}->${e.to}`}
                      d={d}
                      fill="none"
                      stroke="var(--accent)"
                      strokeDasharray="5 3"
                      strokeWidth={1.8}
                      strokeOpacity={0.85}
                    />
                  );
                }

                return (
                  <path
                    key={`${e.from}->${e.to}`}
                    d={d}
                    fill="none"
                    stroke="var(--hairline)"
                    strokeWidth={1}
                    strokeOpacity={0.18}
                  />
                );
              })}
            </svg>
          ) : null}

          {tiers.map((tier) => {
            const allInTier = nodesByTier[tier];
            const tierNodes = allInTier.filter(matchesFilter);
            if (tierNodes.length === 0) return null;

            const tierMastered = allInTier.filter(
              (n) => statusMap.get(n.id) === "mastered",
            ).length;
            const tierPct = Math.round((tierMastered / allInTier.length) * 100);

            return (
              <div key={tier} className="relative z-10 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] pb-2">
                  <div>
                    <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.15em] text-[var(--ink)]">
                      {TIER_LABELS[tier].title}
                    </h2>
                    <p className="text-xs text-[var(--muted)]">
                      {TIER_LABELS[tier].subtitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[var(--hairline)]">
                      <div
                        className="h-full rounded-full bg-[var(--ok)] transition-all"
                        style={{ width: `${tierPct}%` }}
                      />
                    </div>
                    <span className="rounded-full border border-[var(--hairline)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-[var(--muted)]">
                      {tierMastered} / {allInTier.length}
                    </span>
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                  {tierNodes.map((node) => {
                    const st = statusMap.get(node.id) ?? "locked";
                    const isSelected = selectedId === node.id;
                    const isPrereqOfFocus = focusPrereqIds.has(node.id);
                    const isDependentOfFocus = focusDependentIds.has(node.id);
                    const isDue = dueSet.has(node.id);
                    const score = state.mastery[node.id]?.masteryScore ?? 0;

                    return (
                      <button
                        key={node.id}
                        ref={(el) => {
                          nodeRefs.current[node.id] = el;
                        }}
                        type="button"
                        onClick={() => selectNode(node.id, true)}
                        onMouseEnter={() => setHoveredId(node.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className={[
                          "flex flex-col justify-between rounded-[var(--radius)] border p-3 text-left transition-colors",
                          isSelected
                            ? "border-[var(--accent)] bg-[var(--bg)] ring-1 ring-[var(--accent)]"
                            : isPrereqOfFocus
                              ? "border-[var(--ok)]/70 bg-[var(--bg)]"
                              : isDependentOfFocus
                                ? "border-[var(--accent)]/60 bg-[var(--bg)]"
                                : st === "mastered"
                                  ? "border-[var(--ok)]/40 bg-[var(--bg)] hover:border-[var(--ok)]"
                                  : st === "locked"
                                    ? "border-[var(--hairline)] bg-[var(--bg)]/50 opacity-75 hover:opacity-100"
                                    : "border-[var(--hairline)] bg-[var(--bg)] hover:border-[var(--accent)]",
                        ].join(" ")}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold leading-snug text-[var(--ink)]">
                            {node.shortTitle}
                          </span>
                          {st === "mastered" ? (
                            isDue ? (
                              <RefreshCw className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-label="Due for review" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ok)]" aria-label="Mastered" />
                            )
                          ) : st === "locked" ? (
                            <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" aria-label="Locked" />
                          ) : (
                            <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-label="Ready" />
                          )}
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--muted)]">
                          <span>{DOMAIN_LABELS[node.domain]}</span>
                          <span>
                            {st === "mastered"
                              ? isDue
                                ? "Review due"
                                : "Mastered"
                              : st === "learning"
                                ? `${score}%`
                                : st === "available"
                                  ? "Ready"
                                  : "Locked"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Sticky Node Inspector */}
        <aside
          aria-label="Selected topic details"
          className="hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] border-t-2 border-t-[var(--accent)] bg-[var(--surface)] p-5 lg:sticky lg:top-6 lg:block"
        >
          {renderInspectorBody(false)}
        </aside>
      </div>

      {/* Mobile / Tablet Slide-Up Inspector Sheet */}
      {mobileOpen ? (
        <div className="lg:hidden">
          <div
            aria-hidden
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-40 bg-black/50"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`Details for ${selected.title}`}
            className="fixed inset-x-0 bottom-0 z-50 max-h-[82vh] overflow-y-auto rounded-t-2xl border-t-2 border-t-[var(--accent)] bg-[var(--surface)] p-5 shadow-2xl"
          >
            {renderInspectorBody(true)}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
