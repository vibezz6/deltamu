"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DOMAIN_LABELS, getNode } from "./graph";
import { getConceptLabKind, type ConceptLabKind } from "./conceptLabMath";
import { ConceptLab } from "./ConceptLab";
import { getNodeVisibility, getTierUnlockSummary } from "./unlocks";
import { useDeltaMuState } from "./useDeltaMuState";
import type { MathTier } from "./types";

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;
const PAGE_SIZE = 6;

/** Curated instruments. Every id is a real Concept Lab node. */
const LAB_IDS = [
  "integers-negatives",
  "fraction-meaning",
  "ratios-rates",
  "one-step-equations",
  "slope-intercept",
  "linear-systems",
  "right-triangle-trig",
  "quadratic-formula",
  "rational-radical-expressions",
  "unit-circle-radians",
  "function-composition-inverses",
  "definite-integrals",
] as const;

interface LabCard {
  nodeId: string;
  title: string;
  tier: MathTier;
  domainLabel: string;
  kind: ConceptLabKind;
}

const LABS: readonly LabCard[] = LAB_IDS.flatMap((nodeId) => {
  const node = getNode(nodeId);
  const kind = getConceptLabKind(nodeId);
  if (!node || !kind) return [];
  return [
    {
      nodeId,
      title: node.shortTitle,
      tier: node.tier,
      domainLabel: DOMAIN_LABELS[node.domain],
      kind,
    },
  ];
});

type LabFilter = "all" | "unlocked" | "sealed";

export function ConceptLabsGalleryClient() {
  const { state, ready } = useDeltaMuState();
  const router = useRouter();
  const pathname = usePathname() ?? "/labs";
  const searchParams = useSearchParams();
  const paramId = searchParams.get("lab");
  const [filter, setFilter] = useState<LabFilter>("all");
  const [page, setPage] = useState(0);
  const [peekAll, setPeekAll] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const closedParamRef = useRef<string | null>(null);
  const pendingOpenRef = useRef<string | null>(null);

  const unlockedIds = useMemo(() => {
    const open = new Set<string>();
    for (const lab of LABS) {
      const tierReached = getTierUnlockSummary(lab.tier, state.mastery).isTierReached;
      const visibility = getNodeVisibility(lab.nodeId, state.mastery);
      if (tierReached || visibility === "mastered" || visibility === "frontier") open.add(lab.nodeId);
    }
    return open;
  }, [state.mastery]);

  const filtered = LABS.filter((lab) => {
    const open = unlockedIds.has(lab.nodeId);
    if (filter === "unlocked") return open;
    if (filter === "sealed") return !open;
    return true;
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const openLab = LABS.find((lab) => lab.nodeId === openId) ?? null;

  // Deep link: /labs?lab=<nodeId> opens that lab when it is unlocked (or peeked).
  useEffect(() => {
    if (!ready) return;
    if (!paramId) {
      closedParamRef.current = null;
      if (openId && openId !== pendingOpenRef.current) setOpenId(null);
      return;
    }
    pendingOpenRef.current = null;
    if (paramId === closedParamRef.current) return;
    const lab = LABS.find((entry) => entry.nodeId === paramId);
    if (!lab) return;
    if (unlockedIds.has(lab.nodeId) || peekAll) {
      if (openId !== paramId) setOpenId(paramId);
    } else if (openId === paramId) {
      setOpenId(null);
    }
  }, [ready, paramId, unlockedIds, peekAll, openId]);

  function openLabById(nodeId: string) {
    closedParamRef.current = null;
    pendingOpenRef.current = nodeId;
    setOpenId(nodeId);
    router.replace(`${pathname}?lab=${encodeURIComponent(nodeId)}`, { scroll: false });
  }

  function closeLab() {
    closedParamRef.current = openId;
    pendingOpenRef.current = null;
    setOpenId(null);
    router.replace(pathname, { scroll: false });
  }

  if (!ready) {
    return <div className="min-h-[70vh] min-w-0" aria-busy="true" />;
  }

  if (openLab) {
    return (
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] pb-3">
          <button
            type="button"
            onClick={closeLab}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm text-[var(--ink)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            <span aria-hidden>←</span> Back to Gallery
          </button>
          <h2 className="atelier-serif min-w-0 truncate text-2xl tracking-tight text-[var(--ink)]">{openLab.title}</h2>
          <p className="shrink-0 border border-[var(--hairline)] px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] text-[var(--muted)]">
            TIER {ROMAN[openLab.tier] ?? openLab.tier} · {openLab.domainLabel.toUpperCase()}
          </p>
        </div>
        <ConceptLab nodeId={openLab.nodeId} />
      </div>
    );
  }

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="atelier-serif text-3xl leading-none text-[var(--ink)] sm:text-4xl">Concept Labs</h1>
          <p className="mt-2 max-w-xl font-mono text-[11px] leading-relaxed tracking-[0.04em] text-[var(--muted)]">
            Interactive geometric & algebraic instruments unlocked as you advance Tiers
          </p>
        </div>
        <p className="border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1.5 font-mono text-[11px] text-[var(--ink)]">
          {unlockedIds.size} of {LABS.length} Labs Unlocked
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Lab filter" className="inline-flex border border-[var(--hairline)]">
          {(
            [
              ["all", "All"],
              ["unlocked", "Unlocked"],
              ["sealed", "Sealed"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => {
                setFilter(key);
                setPage(0);
              }}
              className={
                filter === key
                  ? "inline-flex min-h-11 items-center bg-[var(--sunken)] px-3 font-mono text-[11px] text-[var(--ink)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                  : "inline-flex min-h-11 items-center bg-[var(--surface)] px-3 font-mono text-[11px] text-[var(--muted)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              }
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={peekAll}
          onClick={() => setPeekAll((value) => !value)}
          className="inline-flex min-h-11 items-center gap-2 border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          Peek All Labs
          <span
            aria-hidden
            className={
              peekAll
                ? "inline-block h-3 w-6 border border-[var(--accent)] bg-[var(--accent)]"
                : "inline-block h-3 w-6 border border-[var(--hairline)] bg-[var(--sunken)]"
            }
          />
        </button>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPage((value) => Math.max(0, Math.min(value, pageCount - 1) - 1))}
            className="inline-flex min-h-11 items-center border border-[var(--hairline)] px-3 font-mono text-[11px] text-[var(--ink)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            Previous
          </button>
          <span className="tabular px-1 font-mono text-[11px] text-[var(--muted)]">
            {safePage + 1} / {pageCount}
          </span>
          <button
            type="button"
            onClick={() => setPage((value) => Math.min(pageCount - 1, Math.min(value, pageCount - 1) + 1))}
            className="inline-flex min-h-11 items-center border border-[var(--hairline)] px-3 font-mono text-[11px] text-[var(--ink)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            Next
          </button>
        </div>
      </div>

      <ul className="mt-3 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((lab) => {
          const unlocked = unlockedIds.has(lab.nodeId);
          const revealed = unlocked || peekAll;
          const roman = ROMAN[lab.tier] ?? String(lab.tier);
          return (
            <li key={lab.nodeId} className="min-w-0">
              <article
                aria-label={lab.title}
                className="flex h-full min-w-0 flex-col rounded-none border border-[var(--hairline)] bg-[var(--surface)]"
              >
                <div className="flex items-center justify-between gap-2 px-3 pt-3">
                  <p className="min-w-0 truncate font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                    Tier {roman} · {lab.domainLabel}
                  </p>
                  <span
                    className={
                      unlocked
                        ? "shrink-0 border border-[var(--ok)] px-2 py-0.5 font-mono text-[10px] text-[var(--ok)]"
                        : "shrink-0 border border-[var(--hairline)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted)]"
                    }
                  >
                    {unlocked ? "Unlocked" : "Sealed"}
                  </span>
                </div>
                {revealed ? (
                  <LabPreview kind={lab.kind} />
                ) : (
                  <div className="relative mx-3 mt-2 border border-[var(--hairline)]">
                    <div className="opacity-60">
                      <LabPreview kind={lab.kind} muted />
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center p-3">
                      <div
                        data-testid="labs-sealed-plate"
                        className="flex flex-col items-center gap-2 border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1.5"
                      >
                        <LockMark />
                        <p className="text-center font-mono text-[11px] text-[var(--muted)]">
                          Reach Tier {roman} to unlock
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--hairline)] px-3 py-2">
                  <h2 className="min-w-0 truncate text-sm font-medium text-[var(--ink)]">{lab.title}</h2>
                  {revealed ? (
                    <button
                      type="button"
                      onClick={() => openLabById(lab.nodeId)}
                      className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-[var(--accent)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                    >
                      Open Lab →
                    </button>
                  ) : null}
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function LockMark() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden fill="none">
      <circle cx="16" cy="16" r="11" stroke="var(--hairline)" />
      <rect x="11" y="15" width="10" height="8" stroke="var(--muted)" />
      <path d="M12 15 v-2.5 a4 4 0 0 1 8 0 V15" stroke="var(--muted)" />
    </svg>
  );
}

function LabPreview({ kind, muted = false }: { kind: ConceptLabKind; muted?: boolean }) {
  const ink = muted ? "var(--muted)" : "var(--ink)";
  const accent = muted ? "var(--hairline)" : "var(--accent)";
  const ok = muted ? "var(--muted)" : "var(--ok)";
  return (
    <svg viewBox="0 0 160 96" className="mx-auto h-36 w-full max-w-full px-3" aria-hidden fill="none">
      {kind === "number-line" ? (
        <>
          <line x1="16" y1="52" x2="144" y2="52" stroke={ink} strokeWidth="1.5" />
          <circle cx="46" cy="52" r="3" fill={ink} />
          <circle cx="118" cy="52" r="3.5" fill={accent} />
          <path d="M46 44 Q82 18 118 44" stroke={accent} strokeWidth="1.5" />
        </>
      ) : null}
      {kind === "fraction-bars" ? (
        <>
          <rect x="28" y="24" width="104" height="16" stroke={ink} />
          <rect x="28" y="24" width="52" height="16" fill={accent} />
          <rect x="28" y="52" width="104" height="16" stroke={ink} />
          <rect x="28" y="52" width="26" height="16" fill={ok} />
          <rect x="54" y="52" width="26" height="16" fill={ok} />
        </>
      ) : null}
      {kind === "ratio-tape" ? (
        <>
          <rect x="24" y="30" width="112" height="14" stroke="var(--hairline)" />
          <rect x="24" y="30" width="40" height="14" fill={accent} />
          <rect x="24" y="54" width="112" height="14" stroke="var(--hairline)" />
          <rect x="24" y="54" width="70" height="14" fill={ok} />
        </>
      ) : null}
      {kind === "balance-scale" ? (
        <>
          <line x1="80" y1="22" x2="80" y2="74" stroke={ink} strokeWidth="1.5" />
          <line x1="36" y1="36" x2="124" y2="36" stroke={ink} strokeWidth="1.5" />
          <path d="M36 36 L24 58 L48 58 Z" stroke={accent} />
          <path d="M124 36 L112 52 L136 52 Z" stroke={ok} />
        </>
      ) : null}
      {kind === "slope" ? (
        <>
          <line x1="20" y1="78" x2="140" y2="78" stroke="var(--hairline)" />
          <line x1="28" y1="84" x2="28" y2="16" stroke="var(--hairline)" />
          <path d="M28 70 L120 22" stroke={accent} strokeWidth="1.75" />
          <path d="M28 70 L68 70 L68 46" stroke={ok} strokeDasharray="3 3" />
        </>
      ) : null}
      {kind === "systems-lines" ? (
        <>
          <line x1="20" y1="78" x2="140" y2="78" stroke="var(--hairline)" />
          <line x1="28" y1="84" x2="28" y2="16" stroke="var(--hairline)" />
          <path d="M28 74 L132 24" stroke={accent} strokeWidth="1.5" />
          <path d="M28 28 L132 70" stroke={ok} strokeWidth="1.5" />
          <circle cx="78" cy="50" r="3" fill={ink} />
        </>
      ) : null}
      {kind === "right-triangle" ? (
        <>
          <path d="M36 74 L36 28 L124 74 Z" stroke={ink} strokeWidth="1.5" />
          <path d="M36 62 L48 62 L48 74" stroke={accent} />
        </>
      ) : null}
      {kind === "parabola" ? (
        <>
          <line x1="20" y1="48" x2="140" y2="48" stroke="var(--hairline)" />
          <line x1="80" y1="12" x2="80" y2="86" stroke="var(--hairline)" />
          <path d="M28 18 Q80 96 132 18" stroke={accent} strokeWidth="1.75" />
        </>
      ) : null}
      {kind === "radical-rational" ? (
        <>
          <path d="M28 58 L44 58 L58 28 L86 74 L104 46 L132 46" stroke={accent} strokeWidth="1.5" />
          <line x1="24" y1="78" x2="140" y2="78" stroke="var(--hairline)" />
        </>
      ) : null}
      {kind === "unit-circle" ? (
        <>
          <line x1="20" y1="48" x2="140" y2="48" stroke="var(--hairline)" />
          <line x1="80" y1="12" x2="80" y2="86" stroke="var(--hairline)" />
          <circle cx="80" cy="48" r="28" stroke={ink} />
          <path d="M80 48 L104 30" stroke={accent} strokeWidth="1.5" />
          <path d="M80 48 L104 48 L104 30" stroke={ok} strokeDasharray="2 2" />
        </>
      ) : null}
      {kind === "composition" ? (
        <>
          <rect x="22" y="34" width="36" height="28" stroke={ink} />
          <rect x="102" y="34" width="36" height="28" stroke={ok} />
          <path d="M58 48 H102" stroke={accent} strokeWidth="1.5" />
          <path d="M94 42 L102 48 L94 54" stroke={accent} />
        </>
      ) : null}
      {kind === "riemann" || kind === "limits" || kind === "secant-tangent" || kind === "extrema" || kind === "exp-log" ? (
        <>
          <line x1="24" y1="78" x2="140" y2="78" stroke="var(--hairline)" />
          <line x1="32" y1="84" x2="32" y2="14" stroke="var(--hairline)" />
          <path d="M36 70 Q70 68 90 40 T136 22" stroke={ink} strokeWidth="1.5" />
          <rect x="48" y="46" width="14" height="32" fill={accent} fillOpacity="0.35" stroke={accent} />
          <rect x="62" y="36" width="14" height="42" fill={accent} fillOpacity="0.35" stroke={accent} />
          <rect x="76" y="28" width="14" height="50" fill={accent} fillOpacity="0.35" stroke={accent} />
        </>
      ) : null}
    </svg>
  );
}
