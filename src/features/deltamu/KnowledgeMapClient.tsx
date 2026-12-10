"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
  DOMAIN_ORDER,
  getDependents,
  getFrontierNodes,
  getNode,
  getNodeStatus,
  getNodesByTier,
  getPrerequisites,
  KNOWLEDGE_GRAPH,
  TIER_LABELS,
} from "./graph";
import { retrievability } from "./mastery";
import { calculusTrackStats, formatCalculusReadiness, getDueReviewNodes } from "./taskFeed";
import { activeMistakeSlips } from "./storage";
import { ALL_TIERS, type KnowledgeNode, type MasteryStatus, type MathDomain, type MathTier } from "./types";
import { computeOperativeProfile } from "./operative";
import { SECTOR_NAME, UniverseAtlas } from "./UniverseAtlas";
import { useDeltaMuState } from "./useDeltaMuState";
import { freshnessLabel, pickVaultNext, vaultQueryMatches } from "./vaultFocus";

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
  const { state, ready } = useDeltaMuState();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = searchParams.get("view") === "tree" ? "tree" : "universe";
  const [pathOn, setPathOn] = useState(false);
  const [filter, setFilter] = useState<FilterMode>("all");
  const [branch, setBranch] = useState<MathDomain | "all">("all");
  const [tierFilter, setTierFilter] = useState<"all" | MathTier>("all");
  const [query, setQuery] = useState("");
  const [bonusOpen, setBonusOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string>("place-value");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [zoom, setZoom] = useState(1);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const userPicked = useRef(false);
  const pendingScrollId = useRef<string | null>(null);
  const [edges, setEdges] = useState<EdgeCoord[]>([]);
  const [svgSize, setSvgSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const now = ready ? Date.now() : 0;

  const focusId = hoveredId ?? selectedId;

  const nodesByTier = useMemo(() => getNodesByTier(), []);
  const tiers = ALL_TIERS;

  const statusMap = useMemo(() => {
    const map = new Map<string, MasteryStatus>();
    for (const n of KNOWLEDGE_GRAPH) {
      map.set(n.id, getNodeStatus(n.id, state.mastery));
    }
    return map;
  }, [state.mastery]);

  const dueNodes = useMemo(() => getDueReviewNodes(state, now), [state, now]);
  const dueSet = useMemo(() => new Set(dueNodes.map((item) => item.node.id)), [dueNodes]);
  const vaultNext = useMemo(() => pickVaultNext(state, now), [state, now]);
  const vaultNextId = vaultNext.kind === "node" ? vaultNext.nodeId : null;

  const focusPrereqIds = useMemo(() => {
    const node = getNode(focusId);
    return new Set(node?.prerequisites ?? []);
  }, [focusId]);

  const focusDependentIds = useMemo(() => {
    return new Set(getDependents(focusId).map((d) => d.id));
  }, [focusId]);

  const frontier = useMemo(() => getFrontierNodes(state.mastery), [state.mastery]);

  const vaultStats = useMemo(() => {
    const mastered = KNOWLEDGE_GRAPH.filter((node) => statusMap.get(node.id) === "mastered");
    const retention =
      mastered.length === 0
        ? null
        : mastered.reduce((sum, node) => sum + retrievability(state.mastery[node.id], now), 0) /
          mastered.length;
    const branches = DOMAIN_ORDER.map((domain) => {
      const nodes = KNOWLEDGE_GRAPH.filter((node) => node.domain === domain);
      const masteredNodes = nodes.filter((node) => statusMap.get(node.id) === "mastered");
      const branchRetention =
        masteredNodes.length === 0
          ? null
          : masteredNodes.reduce(
              (sum, node) => sum + retrievability(state.mastery[node.id], now),
              0,
            ) / masteredNodes.length;
      return {
        domain,
        label: DOMAIN_LABELS[domain],
        total: nodes.length,
        mastered: masteredNodes.length,
        retention: branchRetention,
      };
    });
    return { masteredCount: mastered.length, retention, branches };
  }, [now, state.mastery, statusMap]);

  const matchesFilter = (node: KnowledgeNode): boolean => {
    if (tierFilter !== "all" && node.tier !== tierFilter) return false;
    if (!vaultQueryMatches(query, node, DOMAIN_LABELS[node.domain])) return false;
    if (branch !== "all" && node.domain !== branch) return false;
    const st = statusMap.get(node.id) ?? "locked";
    if (filter === "all") return true;
    if (filter === "ready") return st === "available" || st === "learning";
    if (filter === "mastered") return st === "mastered";
    if (filter === "due") return dueSet.has(node.id);
    return true;
  };

  const linearAlgebraFocused = branch === "matrices-linear-algebra";
  const nextNode =
    vaultNext.kind === "node" && vaultNext.nodeId ? (getNode(vaultNext.nodeId) ?? null) : null;
  const tier10SearchHit =
    query.trim().length > 0 && (nodesByTier[10] ?? []).some((node) => matchesFilter(node));
  const bonusLockedOpen =
    linearAlgebraFocused || tierFilter === 10 || tier10SearchHit || nextNode?.tier === 10;
  const bonusShelfOpen = bonusLockedOpen || bonusOpen;
  const nextHidden = Boolean(nextNode && !matchesFilter(nextNode));
  const visibleNodeCount = KNOWLEDGE_GRAPH.filter((node) => matchesFilter(node)).length;

  const tierChips: { id: "all" | MathTier; label: string; name: string }[] = [
    { id: "all", label: "All", name: "All" },
    ...ALL_TIERS.map((tier) =>
      tier === 10
        ? { id: tier, label: "Bonus", name: "Bonus" }
        : { id: tier, label: String(tier), name: `Tier ${tier}` },
    ),
  ];

  const recomputeEdges = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const nextEdges: EdgeCoord[] = [];

    for (const node of KNOWLEDGE_GRAPH) {
      const toEl = nodeRefs.current[node.id];
      if (!toEl) continue;
      const toRect = toEl.getBoundingClientRect();
      if (toRect.width === 0 || toRect.height === 0) continue;
      const x2 = toRect.left - cRect.left + toRect.width / 2;
      const y2 = toRect.top - cRect.top;

      for (const pid of node.prerequisites) {
        const fromEl = nodeRefs.current[pid];
        if (!fromEl) continue;
        const fromRect = fromEl.getBoundingClientRect();
        if (fromRect.width === 0 || fromRect.height === 0) continue;
        const x1 = fromRect.left - cRect.left + fromRect.width / 2;
        const y1 = fromRect.top - cRect.top + fromRect.height;

        nextEdges.push({ from: pid, to: node.id, x1, y1, x2, y2 });
      }
    }

    setSvgSize({ w: cRect.width, h: cRect.height });
    setEdges(nextEdges);
  }, []);

  useLayoutEffect(() => {
    if (!ready) return;
    recomputeEdges();
  }, [ready, filter, branch, tierFilter, query, selectedId, state.mastery, bonusShelfOpen, view, pathOn, recomputeEdges]);

  useLayoutEffect(() => {
    const id = pendingScrollId.current;
    if (!id) return;
    const el = nodeRefs.current[id];
    if (!el) return;
    pendingScrollId.current = null;
    el.scrollIntoView({ block: "nearest" });
  }, [filter, branch, tierFilter, query, bonusShelfOpen, selectedId]);

  useEffect(() => {
    if (!ready) return;
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const obs = new ResizeObserver(() => recomputeEdges());
    obs.observe(container);
    return () => obs.disconnect();
  }, [ready, recomputeEdges]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  useEffect(() => {
    if (!ready || userPicked.current || !vaultNextId) return;
    setSelectedId(vaultNextId);
  }, [ready, vaultNextId]);

  const selected = getNode(selectedId) ?? KNOWLEDGE_GRAPH[0]!;
  const selectedIndex = Math.max(1, KNOWLEDGE_GRAPH.findIndex((node) => node.id === selected.id) + 1);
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
    userPicked.current = true;
    setSelectedId(id);
    if (openSheetOnMobile) setMobileOpen(true);
  };

  const setViewMode = (next: "universe" | "tree") => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const selectAtlasNode = (id: string) => {
    const node = getNode(id);
    if (node?.tier === 10) setBonusOpen(true);
    selectNode(id, true);
  };

  const revealNext = () => {
    if (!nextNode) return;
    userPicked.current = true;
    setQuery("");
    setTierFilter("all");
    setBranch("all");
    setFilter("all");
    if (nextNode.tier === 10) setBonusOpen(true);
    setSelectedId(nextNode.id);
    pendingScrollId.current = nextNode.id;
  };

  const selectedFreshness = freshnessLabel(selectedRec, now);
  const selectedRetention =
    selectedStatus === "mastered" ? Math.round(retrievability(selectedRec, now) * 100) : null;

  const renderInspectorBody = (showCloseButton: boolean, mode: "float" | "tree" | "sheet" = "sheet") => (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0">
          <span className="tabular block font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent)]">
            {mode === "tree"
              ? `TIER ${String(selected.tier).padStart(2, "0")} · ${SECTOR_NAME[selected.tier] ?? DOMAIN_LABELS[selected.domain]}`
              : `SECTOR ${String(selected.tier).padStart(2, "0")} · ${SECTOR_NAME[selected.tier] ?? "TRACK"}`}
          </span>
          <span className="mt-1 block font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
            NODE {selectedIndex} / {KNOWLEDGE_GRAPH.length}
          </span>
        </span>
        <div className="flex items-center gap-2">
          <span
            className={[
              "tabular rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium",
              selectedStatus === "mastered"
                ? "border-[var(--ok)]/40 bg-[var(--bg)] text-[var(--ok)]"
                : selectedStatus === "locked"
                  ? "border-[var(--hairline)] bg-[var(--bg)] text-[var(--muted)]"
                  : "border-[var(--accent)]/40 bg-[var(--bg)] text-[var(--accent)]",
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
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[var(--hairline)] bg-[var(--sunken)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          ) : null}
        </div>
      </div>

      <h2 className="mt-2 text-lg font-semibold leading-snug text-[var(--ink)]">
        {selected.title}
      </h2>

      {selected.formula ? (
        <div className="mt-3 flex min-h-[68px] shrink-0 items-center justify-center overflow-visible border border-[var(--hairline)] bg-[var(--bg)] px-4 py-3 text-center">
          <MathText text={`$${selected.formula}$`} clip={false} />
        </div>
      ) : null}

      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        <MathText text={selected.idea} />
      </p>

      {/* Prerequisites */}
      <div className="mt-5 border-t border-[var(--hairline)] pt-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
          {mode === "tree" ? "VERIFIED PREREQUISITES" : "PREREQUISITES"} ({prereqs.length})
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
                    "inline-flex min-h-10 items-center gap-1 rounded-[var(--radius)] border px-2.5 py-1 text-xs",
                    done
                      ? "border-[var(--ok)]/40 bg-[var(--bg)] text-[var(--ok)]"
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
            UNLOCKS ({dependents.length})
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {dependents.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => selectNode(d.id, showCloseButton)}
                className="inline-flex min-h-10 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
              >
                {d.shortTitle}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-4 border-t border-[var(--hairline)] pt-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">FIRe IMPACT</p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
          Refreshes {prereqs.length} foundational node{prereqs.length === 1 ? "" : "s"}.
        </p>
      </div>

      {/* Primary Action */}
      <div className="mt-4 shrink-0 space-y-2">
        {selectedStatus === "locked" && firstMissingPrereq ? (
          <Link
            href={`/session/${firstMissingPrereq.id}`}
            className="flex min-h-11 w-full items-center justify-center gap-2 bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            <span>Master {firstMissingPrereq.shortTitle} First</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        ) : (
          <Link
            href={
              selectedStatus === "mastered"
                ? `/session/${selected.id}?mode=review`
                : `/session/${selected.id}`
            }
            className="flex min-h-11 w-full items-center justify-center gap-2 bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            <span>{mode === "tree" ? "Engage Mission" : "Enter Study Studio →"}</span>
            {mode === "tree" ? <ArrowRight className="h-4 w-4" aria-hidden /> : null}
          </Link>
        )}

        <Link
          href={mode === "tree" ? `/session/${selected.id}` : `/notebook?node=${selected.id}`}
          className="flex min-h-11 w-full items-center justify-center border border-[var(--hairline)] bg-[var(--sunken)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--accent)]"
        >
          {mode === "tree" ? "Open Concept Lab" : "Open in Codex"}
        </Link>

        {mode === "sheet" || (mode === "float" && selectedStatus === "locked") ? (
          <Link
            href={`/session/${selected.id}`}
            className="inline-flex min-h-11 items-center px-1 text-sm font-medium text-[var(--cyan)] hover:underline"
          >
            {mode === "float" ? "Enter Study Studio →" : "Start Mastery Practice"}
          </Link>
        ) : null}

        <div className="border border-[var(--hairline)] bg-[var(--bg)] p-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--violet)]">AI MENTOR</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            Trajectory stable. Completing this node opens the next corridor.
          </p>
        </div>

        {selected.lessonSlug ? (
          <Link
            href={`/learn/${selected.lessonSlug}`}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden />
            <span>Open Paper-First Desk Sitting</span>
          </Link>
        ) : null}
      </div>

      {selectedRec ? (
        <>
          <div className="tabular mt-4 grid grid-cols-3 gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-2.5 text-center font-mono text-xs">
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
          <p className="tabular mt-2 text-center font-mono text-xs text-[var(--ink)]">
            FIRe retention {selectedRetention === null ? "—" : `${selectedRetention}%`}
            {selectedFreshness ? ` · ${selectedFreshness}` : ""}
          </p>
        </>
      ) : (
        <div className="tabular mt-3 flex items-center gap-2 text-xs text-[var(--muted)]">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>
            Target fluency pace: {selected.targetSeconds}s / problem · +{selected.xpValue} XP
          </span>
        </div>
      )}

      <details open className="mt-4 border-t border-[var(--hairline)] pt-3">
        <summary className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
          Worked examples
        </summary>
        {selected.calculusBridge ? (
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">
            <MathText text={selected.calculusBridge} />
          </p>
        ) : null}
        <ol className="mt-2 space-y-3">
          {selected.workedExamples.map((example) => (
            <li key={example.title} className="min-w-0">
              <p className="text-xs font-semibold text-[var(--ink)]">{example.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                <MathText text={example.prompt} />
              </p>
              <ol className="mt-1 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-[var(--muted)]">
                {example.steps.map((step, index) => (
                  <li key={`${example.title}-${index}`} className="min-w-0">
                    <MathText text={step} />
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
      </details>
    </>
  );

  const retentionLabel =
    vaultStats.retention === null ? "Ready to build" : `${Math.round(vaultStats.retention * 100)}%`;
  const activeSlips = activeMistakeSlips(state);
  const profile = computeOperativeProfile(state, now || Date.now());
  const axisNames = ["FLUENCY", "SPEED", "FIRe", "RIGOR", "DEPTH"] as const;
  const filterLabel = filter === "ready" ? "Frontier" : filter === "mastered" ? "Mastered" : filter === "due" ? "Repair" : "All";
  const chartedPct = Math.round((masteredCount / KNOWLEDGE_GRAPH.length) * 100);
  const belowOrder = view === "tree" ? "order-3" : "order-2";
  const repairMission = activeSlips[0] ? getNode(activeSlips[0].nodeId) : null;
  const readyMission = frontier[0];

  if (!ready) {
    return <div className="min-h-[85vh] min-w-0" aria-busy="true" />;
  }

  return (
    <div className="flex min-w-0 flex-col">
      {view === "universe" ? (
        <UniverseAtlas
          nodes={KNOWLEDGE_GRAPH}
          statusMap={statusMap}
          dueSet={dueSet}
          selectedId={selectedId}
          onSelect={selectAtlasNode}
          zoom={zoom}
          isDimmed={(id) => {
            if (filter === "all") return false;
            const node = getNode(id);
            if (!node) return false;
            const st = statusMap.get(node.id) ?? "locked";
            if (filter === "ready") return st !== "available" && st !== "learning";
            if (filter === "mastered") return st !== "mastered";
            if (filter === "due") return !dueSet.has(node.id);
            return false;
          }}
        >
          <aside className="os-frame os-frame-focal atlas-hud relative z-20 mx-3 mt-3 max-w-full p-3 lg:absolute lg:left-4 lg:top-4 lg:mx-0 lg:mt-0 lg:w-[260px]">
            <p className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
              <span>OPERATIVE // LVL {profile.level}</span>
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--cyan)]" aria-hidden />
            </p>
            <p className="mt-1 font-mono text-xs tabular-nums text-[var(--ink)]">
              {profile.masteredCount} / {KNOWLEDGE_GRAPH.length} CONCEPTS CHARTED
            </p>
            <div className="mt-3">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                <span>XP PROGRESS</span>
                <span className="tabular-nums text-[var(--ink)]">
                  {profile.xpIntoLevel} / {profile.xpForNextLevel}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden border border-[var(--hairline)] bg-[var(--bg)]">
                <div className="h-full bg-[var(--accent)]" style={{ width: `${profile.levelProgressPct}%` }} />
              </div>
            </div>
            <p className="mt-3 border-y border-[var(--hairline)] py-2 font-mono text-[10px] uppercase leading-relaxed tracking-[0.08em] text-[var(--muted)]">
              {profile.attributes.map((attribute, index) => (
                <span key={attribute.id}>
                  {index > 0 ? " · " : null}
                  {axisNames[index] ?? attribute.label} <span className="text-[var(--ink)]">{attribute.value}</span>
                </span>
              ))}
            </p>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">ACTIVE MISSIONS</p>
            <ul className="mt-1 divide-y divide-[var(--hairline)]">
              <li className="flex items-center justify-between gap-2 py-1.5 text-xs">
                <span className="min-w-0 truncate text-[var(--ink)]">
                  {repairMission ? `REPAIR: ${repairMission.shortTitle}` : "REPAIR: Clear"}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-[var(--warn)]">REQ</span>
              </li>
              <li className="flex items-center justify-between gap-2 py-1.5 text-xs">
                <span className="text-[var(--ink)]">FIRe: {dueSet.size} Reviews Due</span>
                <span className="shrink-0 font-mono text-[10px] text-[var(--cyan)]">DUE</span>
              </li>
              <li className="flex items-center justify-between gap-2 py-1.5 text-xs">
                <span className="min-w-0 truncate text-[var(--ink)]">
                  {readyMission ? `READY: ${readyMission.shortTitle}` : "READY: Frontier clear"}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-[var(--accent)]">RDY</span>
              </li>
            </ul>
          </aside>
          <div className="relative z-30 mx-2 mb-2 mt-2 grid max-w-full grid-cols-[auto_auto_auto] items-center gap-x-1.5 gap-y-0 border border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_88%,transparent)] px-2 py-1 lg:absolute lg:bottom-4 lg:left-1/2 lg:mx-0 lg:mb-0 lg:mt-0 lg:flex lg:w-max lg:max-w-[calc(100%-2rem)] lg:-translate-x-1/2 lg:gap-3 lg:px-4 lg:py-1.5">
            <label className="inline-flex h-9 items-center gap-1 whitespace-nowrap font-mono text-[10px] text-[var(--ink)] lg:h-11 lg:gap-2 lg:text-[11px]">
              <span>
                <span className="sm:hidden">I–IX</span>
                <span className="hidden sm:inline">Regions I–IX</span>
              </span>
              <select
                aria-label="Jump to region"
                className="h-9 max-w-[3.25rem] border border-[var(--hairline)] bg-[var(--sunken)] px-1 text-[10px] text-[var(--ink)] lg:h-11 lg:max-w-none lg:px-2 lg:text-[11px]"
                value={tierFilter === "all" ? "" : String(tierFilter)}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  if (!next) {
                    setTierFilter("all");
                    return;
                  }
                  const tier = next as MathTier;
                  setTierFilter(tier);
                  if (tier === 10) setBonusOpen(true);
                  const first = KNOWLEDGE_GRAPH.find((node) => node.tier === tier);
                  if (first) selectNode(first.id, false);
                }}
              >
                <option value="">All</option>
                {(["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const).map((roman, index) => (
                  <option key={roman} value={index + 1}>
                    {roman}
                  </option>
                ))}
              </select>
            </label>
            <span className="hidden text-[var(--muted)] lg:inline" aria-hidden>|</span>
            <button
              type="button"
              onClick={() =>
                setFilter((current) =>
                  current === "all" ? "ready" : current === "ready" ? "mastered" : current === "mastered" ? "due" : "all",
                )
              }
              className="inline-flex h-9 items-center whitespace-nowrap px-1 font-mono text-[10px] text-[var(--violet)] lg:h-11 lg:text-[11px]"
            >
              Filter: {filterLabel}
            </button>
            <span className="hidden text-[var(--muted)] lg:inline" aria-hidden>|</span>
            <span className="inline-flex items-center gap-0.5">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((current) => Math.max(0.8, Math.round((current - 0.1) * 10) / 10))}
                className="inline-flex h-9 w-8 items-center justify-center border border-[var(--hairline)] font-mono text-sm text-[var(--ink)] lg:h-11 lg:w-11"
              >
                −
              </button>
              <span className="whitespace-nowrap px-0.5 font-mono text-[10px] tabular-nums text-[var(--muted)] lg:text-[11px]">
                <span className="sm:hidden">{Math.round(zoom * 100)}%</span>
                <span className="hidden sm:inline">Zoom {Math.round(zoom * 100)}%</span>
              </span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((current) => Math.min(1.4, Math.round((current + 0.1) * 10) / 10))}
                className="inline-flex h-9 w-8 items-center justify-center border border-[var(--hairline)] font-mono text-sm text-[var(--ink)] lg:h-11 lg:w-11"
              >
                +
              </button>
            </span>
          </div>
          <aside
            aria-label="Selected topic details"
            className="os-frame os-frame-focal atlas-hud z-20 hidden w-[310px] max-w-[calc(100%-2rem)] flex-col overflow-y-auto p-4 lg:absolute lg:right-4 lg:top-4 lg:flex lg:max-h-[calc(100%-5.5rem)]"
          >
            {renderInspectorBody(false, "float")}
          </aside>
        </UniverseAtlas>
      ) : null}
      <header className={`flex min-w-0 flex-col gap-4 px-4 pt-6 sm:flex-row sm:items-end sm:justify-between sm:px-6 ${belowOrder}`}>
        <div className="min-w-0">
          <p className="prep-meta">
            {view === "tree" ? "03 // Skill Tree" : "02 // Universe"} · {KNOWLEDGE_GRAPH.length} topics
          </p>
          <h1 className="mt-2 font-display text-2xl text-[var(--ink)]">Personal Math Vault</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
            Mathematical Universe &amp; 63-Node Skill Tree
          </p>
        </div>
        <div role="group" aria-label="Map view" className="inline-flex shrink-0 border border-[var(--hairline)] bg-[var(--sunken)] p-0.5">
          <button
            type="button"
            aria-pressed={view === "universe"}
            onClick={() => setViewMode("universe")}
            className={
              view === "universe"
                ? "inline-flex min-h-11 items-center bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-fg)]"
                : "inline-flex min-h-11 items-center px-4 text-sm font-medium text-[var(--ink)]"
            }
          >
            Universe
          </button>
          <button
            type="button"
            aria-pressed={view === "tree"}
            onClick={() => setViewMode("tree")}
            className={
              view === "tree"
                ? "inline-flex min-h-11 items-center bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-fg)]"
                : "inline-flex min-h-11 items-center px-4 text-sm font-medium text-[var(--ink)]"
            }
          >
            Skill Tree
          </button>
        </div>
      </header>

      <section
        aria-label="Vault summary"
        className={`grid min-w-0 grid-cols-2 gap-2.5 px-4 sm:gap-3 sm:px-6 lg:grid-cols-4 ${belowOrder}`}
      >
        <p className="tabular col-span-2 min-w-0 break-words text-sm leading-relaxed text-[var(--muted)] lg:col-span-4">
          {formatCalculusReadiness(calculusTrackStats(state))}
        </p>
        <div className="min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-3.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
            Topics mastered
          </p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--ink)]">
            {vaultStats.masteredCount}
            <span className="text-xs font-normal text-[var(--muted)]"> / {KNOWLEDGE_GRAPH.length}</span>
          </p>
        </div>
        <div className="min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-3.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
            Retention
          </p>
          <p className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">{retentionLabel}</p>
        </div>
        <div className="min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-3.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
            Active frontier
          </p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--ink)]">
            {frontier.length}
          </p>
        </div>
        <div className="min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-3.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
            Due reviews
          </p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--ink)]">
            {dueSet.size}
          </p>
        </div>
      </section>

      <section
        aria-label="Active mathematical frontier"
        className={`mx-4 min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] border-t-2 border-t-[var(--accent)] bg-[var(--surface)] p-4 sm:mx-6 sm:p-5 ${belowOrder}`}
      >
        <h2 className="text-sm font-semibold text-[var(--ink)]">Active mathematical frontier</h2>
        <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
          Unlocked topics ready to learn or continue.
        </p>
        {frontier.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            The frontier is clear. A review keeps the vault strong.
          </p>
        ) : (
          <ul className="mt-3 grid min-w-0 gap-2 sm:grid-cols-2">
            {frontier.map((node) => {
              const score = state.mastery[node.id]?.masteryScore ?? 0;
              const learning = state.mastery[node.id]?.status === "learning";
              return (
                <li
                  key={node.id}
                  className="flex min-w-0 items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3"
                >
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-[var(--ink)]">{node.shortTitle}</p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--muted)]">
                      Tier {node.tier} · {DOMAIN_LABELS[node.domain]}
                    </p>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-[var(--ink)]">
                      {score}% mastery
                    </p>
                  </div>
                  <Link
                    href={`/session/${node.id}`}
                    className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-[var(--radius)] bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                  >
                    <span>{learning ? "Practice" : "Start"}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {activeSlips.length > 0 ? (
        <section
          aria-labelledby="watch-slips-heading"
          className={`mx-4 min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 sm:mx-6 sm:p-5 ${belowOrder}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="watch-slips-heading" className="text-sm font-semibold text-[var(--ink)]">
              Watch these slips
            </h2>
            <Link
              href="/session/slips"
              className="inline-flex min-h-10 items-center px-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              Repair slips
            </Link>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            Patterns from recent misses. A short practice locks the fix in.
          </p>
          <ul className="mt-3 grid min-w-0 gap-2">
            {activeSlips.slice(0, 3).map((slip) => {
              const node = getNode(slip.nodeId);
              const activeCount = slip.count - (slip.repaired ?? 0);
              const times = activeCount === 1 ? "time" : "times";
              return (
                <li
                  key={`${slip.nodeId}:${slip.patternId}`}
                  className="flex min-w-0 flex-col gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--ink)]">
                      {node?.shortTitle ?? slip.nodeId}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--muted)]">
                      Seen {activeCount} {times}
                    </p>
                    <p className="mt-1 min-w-0 break-words text-sm leading-relaxed text-[var(--ink)]">
                      <MathText text={slip.diagnosis} />
                    </p>
                  </div>
                  <Link
                    href={`/session/${slip.nodeId}`}
                    className="inline-flex min-h-10 shrink-0 items-center gap-1 self-start rounded-[var(--radius)] bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] sm:self-center"
                  >
                    <span>Practice</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section aria-label="Branch depth" className={`min-w-0 space-y-3 px-4 sm:px-6 ${belowOrder}`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[var(--ink)]">Branch depth</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Mastery and memory strength in each branch. Select one to focus the map.
            </p>
          </div>
          <button
            type="button"
            aria-pressed={branch === "all"}
            onClick={() => setBranch("all")}
            className={
              branch === "all"
                ? "inline-flex min-h-11 items-center bg-[var(--accent)] px-3.5 text-xs font-medium text-[var(--accent-fg)]"
                : "inline-flex min-h-11 items-center border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
            }
          >
            All branches
          </button>
        </div>
        <ul className="grid min-w-0 gap-2">
          {vaultStats.branches.map((item) => {
            const depthPct = item.total === 0 ? 0 : Math.round((item.mastered / item.total) * 100);
            const selected = branch === item.domain;
            const memory =
              item.retention === null ? "—" : `${Math.round(item.retention * 100)}%`;
            return (
              <li key={item.domain} className="min-w-0">
                <button
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${item.label} branch, ${item.mastered} of ${item.total} mastered`}
                  onClick={() =>
                    setBranch((current) => (current === item.domain ? "all" : item.domain))
                  }
                  className={[
                    "flex w-full min-w-0 flex-col gap-2 rounded-[var(--radius)] border px-3 py-3 text-left sm:flex-row sm:items-center sm:gap-4",
                    selected
                      ? "border-[var(--accent)] bg-[var(--surface)]"
                      : "border-[var(--hairline)] bg-[var(--surface)] hover:border-[var(--accent)]",
                  ].join(" ")}
                >
                  <span className="min-w-0 sm:w-52 sm:shrink-0">
                    <span className="block text-sm font-semibold text-[var(--ink)]">{item.label}</span>
                    <span className="mt-0.5 block font-mono text-[11px] tabular-nums text-[var(--muted)]">
                      {item.mastered} / {item.total}
                    </span>
                  </span>
                  <span className="block h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--hairline)]">
                    <span
                      className="block h-full rounded-full bg-[var(--ok)]"
                      style={{ width: `${depthPct}%` }}
                    />
                  </span>
                  <span className="tabular flex shrink-0 items-center gap-2 font-mono text-[11px] text-[var(--muted)]">
                    <span>{item.retention === null ? "Unstarted" : "Memory"}</span>
                    <span className="tabular text-[var(--ink)]">{memory}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <div className={view === "tree" ? "order-1 flex min-w-0 flex-col gap-1 border-b border-[var(--hairline)] bg-[var(--sunken)] px-2 py-1" : "contents"}>
      <div className={view === "tree" ? "flex w-full min-w-0 flex-nowrap items-center gap-2" : "order-2 min-w-0 space-y-2 px-4 pt-4 sm:px-6"}>
        <div className={view === "tree" ? "flex w-full min-w-0 flex-wrap items-center gap-2" : "flex min-w-0 flex-wrap items-center gap-2"}>
          <div className={view === "tree" ? "w-[6.5rem] shrink-0 sm:w-[240px]" : "min-w-0 basis-full sm:basis-80 sm:flex-1"}>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Find a topic"
              placeholder={view === "tree" ? "Search 63 nodes…" : "Find a topic"}
              autoComplete="off"
              className={view === "tree" ? "h-9 w-full min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] sm:min-h-11 sm:px-3.5" : "min-h-11 w-full min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]"}
            />
          </div>
          {vaultNext.kind === "diagnostic" ? (
            <Link
              href="/diagnostic"
              className={view === "tree" ? "order-4 inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)] max-sm:basis-full" : "inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)]"}
            >
              Placement diagnostic
            </Link>
          ) : null}
          {dueNodes.length >= 2 ? (
            <Link
              href="/session/review"
              className={view === "tree" ? "order-4 inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)] max-sm:basis-full" : "inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)]"}
            >
              Mix the due topics
            </Link>
          ) : null}
          {view === "tree" ? (
            <div role="group" aria-label="Skill view" className="inline-flex h-8 shrink-0 items-center border border-[var(--hairline)] p-0.5">
              <button
                type="button"
                aria-pressed
                onClick={() => setViewMode("tree")}
                className="inline-flex h-7 items-center bg-[var(--surface)] px-2 font-mono text-[11px] text-[var(--cyan)]"
              >
                Tree
              </button>
              <button
                type="button"
                aria-pressed={false}
                onClick={() => setViewMode("universe")}
                className="inline-flex h-7 items-center px-2 font-mono text-[11px] text-[var(--muted)]"
              >
                Universe
              </button>
            </div>
          ) : null}
          {view === "tree" ? (
            <p className="ml-auto shrink-0 font-mono text-xs tabular-nums text-[var(--muted)]">
              {masteredCount}/63 · {chartedPct}%
            </p>
          ) : null}
        </div>
        <div role="group" aria-label="Tier filter" className="flex min-w-0 flex-wrap gap-1.5">
          {tierChips.map((chip) => {
            const pressed = tierFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={pressed}
                aria-label={chip.name}
                onClick={() => setTierFilter(chip.id)}
                className={
                  pressed
                    ? "tabular inline-flex min-h-11 min-w-11 items-center justify-center bg-[var(--accent)] px-3 text-xs font-medium text-[var(--accent-fg)]"
                    : "tabular inline-flex min-h-11 min-w-11 items-center justify-center border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
                }
              >
                {chip.label}
              </button>
            );
          })}
        </div>
        {nextHidden ? (
          <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2">
            <p className="min-w-0 flex-1 text-sm text-[var(--muted)]">
              Next is hidden by the current filters
            </p>
            <button
              type="button"
              onClick={revealNext}
              className="inline-flex min-h-10 items-center rounded-[var(--radius)] bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              Show next
            </button>
          </div>
        ) : null}
      </div>

      <div className={view === "tree" ? "flex flex-wrap items-center gap-1.5 text-xs" : "order-2 mx-4 flex flex-wrap items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-1 text-xs sm:mx-6"}>
        {(
          [
            ["all", "All", `All (${KNOWLEDGE_GRAPH.length})`],
            ["ready", view === "tree" ? "Frontier" : "Ready", `${view === "tree" ? "Frontier" : "Ready"} (${readyCount})`],
            ["mastered", "Mastered", `Mastered (${masteredCount})`],
            ["due", "Repair", `Repair (${dueSet.size})`],
          ] as const
        ).map(([key, label, name]) => (
          <button
            key={key}
            type="button"
            aria-label={name}
            onClick={() => setFilter(key)}
            className={
              filter === key
                ? "tabular inline-flex min-h-11 items-center border border-[var(--accent)] bg-[var(--surface)] px-3.5 font-medium text-[var(--ink)]"
                : "tabular inline-flex min-h-11 items-center border border-[var(--hairline)] bg-transparent px-3.5 text-[var(--muted)] hover:text-[var(--ink)]"
            }
          >
            {label}
          </button>
        ))}
      </div>

      {/* Compact Status & Edge Legend */}
      <div
        aria-label="Map legend"
        className={view === "tree" ? "flex flex-wrap items-center gap-x-4 gap-y-2 px-1 py-1 text-xs text-[var(--muted)]" : "order-2 mx-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-xs text-[var(--muted)] sm:mx-6"}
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
      </div>

      <div className={`grid min-w-0 gap-2 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start ${view === "tree" ? "order-1 px-2 py-1.5" : "order-3 px-4 pb-8 sm:px-6"}`}>
        {/* Tiered DAG Canvas */}
        <div
          ref={containerRef}
          role={view === "tree" ? "region" : undefined}
          aria-label={view === "tree" ? "Skill tree" : undefined}
          className={view === "tree" ? "relative min-h-[calc(100vh-6.5rem)] min-w-0 space-y-3 border border-[var(--hairline)] bg-[var(--sunken)] p-2 sm:p-3" : "os-frame relative min-w-0 space-y-6 p-4 sm:p-6"}
          style={view === "tree" ? { backgroundImage: "radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--accent) 10%, transparent) 0%, transparent 55%)" } : undefined}
        >
          {view === "tree" ? (
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                Tier 1 → Tier 10 dependency trajectories
              </p>
              <button
                type="button"
                aria-pressed={pathOn}
                onClick={() => setPathOn((current) => !current)}
                className={
                  pathOn
                    ? "inline-flex min-h-11 items-center border border-[var(--cyan)] bg-[var(--sunken)] px-3 text-xs font-semibold text-[var(--cyan)]"
                    : "inline-flex min-h-11 items-center border border-[var(--hairline)] bg-[var(--sunken)] px-3 text-xs font-medium text-[var(--ink)]"
                }
              >
                Highlight 0 → Calculus I Path
              </button>
            </div>
          ) : null}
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

                const fromTier = getNode(e.from)?.tier ?? 10;
                const toTier = getNode(e.to)?.tier ?? 10;
                const trackEdge = fromTier <= 9 && toTier <= 9;
                const prereqMastered = statusMap.get(e.from) === "mastered";
                if (view === "tree" && pathOn && trackEdge && prereqMastered) {
                  return (
                    <path
                      key={`${e.from}->${e.to}`}
                      d={d}
                      fill="none"
                      stroke="var(--cyan)"
                      strokeWidth={2.2}
                    />
                  );
                }

                if (isIncomingPrereq) {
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

                const masteredSpine = view === "tree" && prereqMastered;
                return (
                  <path
                    key={`${e.from}->${e.to}`}
                    d={d}
                    fill="none"
                    stroke={masteredSpine ? "var(--cyan)" : "var(--hairline)"}
                    strokeWidth={masteredSpine ? 1.25 : 1}
                    strokeOpacity={masteredSpine ? 0.9 : 0.18}
                  />
                );
              })}
            </svg>
          ) : null}

          {visibleNodeCount === 0 ? (
            <p className="relative z-10 text-sm text-[var(--muted)]">No topics match.</p>
          ) : null}

          {tiers.map((tier) => {
            const allInTier = nodesByTier[tier];
            const tierNodes = allInTier.filter(matchesFilter);
            if (tierNodes.length === 0) return null;

            const tierMastered = allInTier.filter(
              (n) => statusMap.get(n.id) === "mastered",
            ).length;
            const tierPct = Math.round((tierMastered / allInTier.length) * 100);

            const tierSection = (
              <div key={tier} className="relative z-10 min-w-0 space-y-2.5">
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] pb-2">
                  <div className="min-w-0">
                    <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.15em] text-[var(--muted)]">
                      {view === "tree"
                        ? `TIER ${String(tier).padStart(2, "0")} · ${SECTOR_NAME[tier] ?? TIER_LABELS[tier].title}`
                        : TIER_LABELS[tier].title}
                    </h2>
                    <p className="text-xs text-[var(--muted)]">
                      {TIER_LABELS[tier].subtitle}
                    </p>
                  </div>

                  <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                    {tier <= 9 ? (
                      <Link
                        href={`/session/quiz?tier=${tier}`}
                        aria-label={`Tier ${tier} Stage Checkpoint`}
                        className="inline-flex min-h-10 items-center px-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
                      >
                        Stage Checkpoint
                      </Link>
                    ) : null}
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

                <div className={view === "tree" ? "flex flex-wrap gap-2" : "grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3"}>
                  {tierNodes.map((node) => {
                    const st = statusMap.get(node.id) ?? "locked";
                    const isSelected = selectedId === node.id;
                    const isPrereqOfFocus = focusPrereqIds.has(node.id);
                    const isDependentOfFocus = focusDependentIds.has(node.id);
                    const isDue = dueSet.has(node.id);
                    const isNext = vaultNext.kind === "node" && vaultNext.nodeId === node.id;
                    const score = state.mastery[node.id]?.masteryScore ?? 0;
                    const freshLabel = freshnessLabel(state.mastery[node.id], now);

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
                          view === "tree"
                            ? "flex min-h-11 max-w-full flex-col justify-between border px-2.5 py-1.5 text-left opacity-100"
                            : "flex flex-col justify-between border p-3 text-left opacity-100",
                          isSelected
                            ? "border-2 border-[var(--accent)] bg-[var(--bg)]"
                            : isDue
                              ? "border-[var(--warn)] bg-[var(--bg)]"
                              : view === "tree" && (st === "available" || st === "learning")
                                ? "border-[var(--violet)] bg-[var(--bg)]"
                              : view === "tree" && pathOn && node.tier <= 9
                                ? "border-[var(--cyan)] bg-[var(--bg)]"
                                : isNext
                                  ? "border-[var(--accent)] bg-[var(--bg)]"
                                  : isPrereqOfFocus
                                    ? "border-[var(--ok)] bg-[var(--bg)]"
                                    : isDependentOfFocus
                                      ? "border-[var(--accent)] bg-[var(--bg)]"
                                      : st === "mastered"
                                        ? "border-[var(--cyan)] bg-[var(--bg)]"
                                        : st === "locked"
                                          ? "border-[var(--hairline)] bg-[var(--sunken)] text-[var(--muted)]"
                                          : "border-[var(--hairline)] bg-[var(--bg)]",
                        ].join(" ")}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={[
                              "min-w-0 break-words text-sm font-semibold leading-snug",
                              st === "locked" ? "text-[var(--muted)]" : "text-[var(--ink)]",
                            ].join(" ")}
                          >
                            {node.shortTitle}
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            {isSelected && view === "tree" ? (
                              <span className="border border-[var(--accent)] px-1 font-mono text-[10px] text-[var(--accent)]">Active</span>
                            ) : null}
                            {isDue && view === "tree" ? (
                              <span className="border border-[var(--warn)] px-1 font-mono text-[10px] text-[var(--warn)]">Repair</span>
                            ) : null}
                            {!isDue && (st === "available" || st === "learning") && view === "tree" ? (
                              <span className="border border-[var(--violet)] px-1 font-mono text-[10px] text-[var(--violet)]">Frontier</span>
                            ) : null}
                            {isNext ? (
                              <span className="bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-fg)]">
                                Next
                              </span>
                            ) : null}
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
                          </span>
                        </div>

                        <div className="tabular mt-2.5 flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--muted)]">
                          <span>{DOMAIN_LABELS[node.domain]}</span>
                          <span className="tabular">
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
                        {freshLabel ? (
                          <span className="mt-1.5 block font-mono text-[11px] tabular-nums text-[var(--ink)]">
                            {freshLabel}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            );

            if (tier !== 10) return tierSection;
            return (
              <details
                key={tier}
                open={bonusShelfOpen}
                onToggle={(event) => {
                  if (bonusLockedOpen) return;
                  setBonusOpen(event.currentTarget.open);
                }}
                className="relative z-10 min-w-0"
              >
                <summary
                  className="inline-flex min-h-11 cursor-pointer items-center font-mono text-xs font-semibold uppercase tracking-[0.15em] text-[var(--ink)]"
                  onClick={(event) => {
                    if (bonusLockedOpen) event.preventDefault();
                  }}
                >
                  Bonus: Beyond Calculus
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
                  These topics sit past the Calculus track.
                </p>
                <div className="mt-3">{tierSection}</div>
              </details>
            );
          })}
        </div>

        {view === "tree" ? (
          <aside
            aria-label="Selected topic details"
            className="hidden min-w-0 border border-[var(--hairline)] bg-[var(--surface)] p-4 lg:sticky lg:top-3 lg:flex lg:max-h-[calc(100vh-2rem)] lg:flex-col lg:overflow-y-auto"
          >
            {renderInspectorBody(false, "tree")}
          </aside>
        ) : null}
      </div>

      {/* Mobile / Tablet Slide-Up Inspector Sheet */}
      {mobileOpen ? (
        <div className="lg:hidden">
          <div
            aria-hidden
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-40 bg-[color-mix(in_srgb,var(--bg)_72%,transparent)]"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`Details for ${selected.title}`}
            className="fixed inset-x-0 bottom-0 z-50 max-h-[82vh] overflow-x-hidden overflow-y-auto rounded-t-2xl border-x border-t-2 border-x-[var(--hairline)] border-t-[var(--accent)] bg-[var(--surface)] p-5"
          >
            {renderInspectorBody(true)}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
