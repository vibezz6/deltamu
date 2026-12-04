"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  RefreshCw,
  Sparkles,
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
  active: boolean;
}

export function KnowledgeMapClient() {
  const { state } = useDeltaMuState();
  const [filter, setFilter] = useState<FilterMode>("all");
  const [selectedId, setSelectedId] = useState<string>("place-value");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [edges, setEdges] = useState<EdgeCoord[]>([]);
  const [svgSize, setSvgSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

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

  const matchesFilter = (node: KnowledgeNode): boolean => {
    const st = statusMap.get(node.id) ?? "locked";
    if (filter === "all") return true;
    if (filter === "ready") return st === "available" || st === "learning";
    if (filter === "mastered") return st === "mastered";
    if (filter === "due") return dueSet.has(node.id);
    return true;
  };

  const recomputeEdges = () => {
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

        const highlighted =
          selectedId === node.id ||
          selectedId === pid ||
          statusMap.get(pid) === "mastered";

        nextEdges.push({
          from: pid,
          to: node.id,
          x1,
          y1,
          x2,
          y2,
          active: highlighted,
        });
      }
    }

    setSvgSize({ w: cRect.width, h: cRect.height });
    setEdges(nextEdges);
  };

  useLayoutEffect(() => {
    recomputeEdges();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, selectedId, state.mastery]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const obs = new ResizeObserver(() => recomputeEdges());
    obs.observe(container);
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, filter]);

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

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="prep-meta">Knowledge Graph · {KNOWLEDGE_GRAPH.length} Concepts</p>
          <h1 className="prep-display mt-2">Math Prerequisite Map</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Master earlier skills to unlock the next tier. Click any topic to inspect prerequisites or start practicing.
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
                const isSelectedEdge = e.from === selectedId || e.to === selectedId;
                return (
                  <path
                    key={`${e.from}->${e.to}`}
                    d={d}
                    fill="none"
                    stroke={
                      isSelectedEdge
                        ? "var(--accent)"
                        : e.active
                          ? "var(--ok)"
                          : "var(--hairline)"
                    }
                    strokeWidth={isSelectedEdge ? 2 : 1.25}
                    strokeOpacity={isSelectedEdge ? 0.9 : e.active ? 0.45 : 0.65}
                  />
                );
              })}
            </svg>
          ) : null}

          {tiers.map((tier) => {
            const tierNodes = nodesByTier[tier].filter(matchesFilter);
            if (tierNodes.length === 0) return null;
            return (
              <div key={tier} className="relative z-10 space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--hairline)] pb-1.5">
                  <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.15em] text-[var(--ink)]">
                    {TIER_LABELS[tier].title}
                  </h2>
                  <span className="text-xs text-[var(--muted)]">
                    {TIER_LABELS[tier].subtitle}
                  </span>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                  {tierNodes.map((node) => {
                    const st = statusMap.get(node.id) ?? "locked";
                    const isSelected = selectedId === node.id;
                    const isDue = dueSet.has(node.id);
                    const score = state.mastery[node.id]?.masteryScore ?? 0;

                    return (
                      <button
                        key={node.id}
                        ref={(el) => {
                          nodeRefs.current[node.id] = el;
                        }}
                        type="button"
                        onClick={() => setSelectedId(node.id)}
                        className={[
                          "flex flex-col justify-between rounded-[var(--radius)] border p-3 text-left transition-colors",
                          isSelected
                            ? "border-[var(--accent)] bg-[var(--bg)] ring-1 ring-[var(--accent)]"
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

        {/* Sticky Node Inspector Panel */}
        <aside
          aria-label="Selected topic details"
          className="rounded-[var(--radius-lg)] border border-[var(--hairline)] border-t-2 border-t-[var(--accent)] bg-[var(--surface)] p-5 lg:sticky lg:top-6"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
              Tier {selected.tier} · {DOMAIN_LABELS[selected.domain]}
            </span>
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
              <span>Target fluency pace: {selected.targetSeconds}s / problem · +{selected.xpValue} XP</span>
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
                      onClick={() => setSelectedId(p.id)}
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
                    onClick={() => setSelectedId(d.id)}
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
        </aside>
      </div>
    </div>
  );
}
