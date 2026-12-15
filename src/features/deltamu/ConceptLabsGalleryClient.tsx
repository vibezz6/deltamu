"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DOMAIN_LABELS, getNode } from "./graph";
import { getConceptLabKind, type ConceptLabKind } from "./conceptLabMath";
import { ConceptLab } from "./ConceptLab";
import { getNodeVisibility, getTierUnlockSummary } from "./unlocks";
import { useDeltaMuState } from "./useDeltaMuState";
import type { MathTier } from "./types";

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;
const PAGE_SIZE = 6;

/** Curated instruments. Every id is a real Concept Lab node (16 interactive labs). */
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
  "exponentials-logarithms",
  "unit-circle-radians",
  "function-composition-inverses",
  "limits-continuity",
  "derivatives-power-chain",
  "derivative-applications",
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
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] pb-4">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={closeLab}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              <span aria-hidden>←</span> Back to Gallery
            </button>
            <div className="min-w-0">
              <h1 className="atelier-serif min-w-0 truncate text-2xl tracking-tight text-[var(--ink)] sm:text-3xl">
                {openLab.title}
              </h1>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                TIER {ROMAN[openLab.tier] ?? openLab.tier} · {openLab.domainLabel}
              </p>
            </div>
          </div>
          <Link
            href={`/session/${openLab.nodeId}`}
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Practice This Topic →
          </Link>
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
        <p className="rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-1.5 font-mono text-[11px] text-[var(--ink)] shadow-[var(--sheet-shadow)]">
          {unlockedIds.size} of {LABS.length} Labs Unlocked
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Lab filter"
          className="inline-flex rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-0.5"
        >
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
                  ? "inline-flex min-h-10 items-center rounded-[6px] bg-[var(--surface)] px-3 font-mono text-[11px] font-medium text-[var(--ink)] shadow-[var(--sheet-shadow)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                  : "inline-flex min-h-10 items-center rounded-[6px] px-3 font-mono text-[11px] text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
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
          className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          Peek All Labs
          <span
            aria-hidden
            className={
              peekAll
                ? "inline-flex h-4 w-7 items-center justify-end rounded-full border border-[var(--accent)] bg-[var(--accent)] p-0.5"
                : "inline-flex h-4 w-7 items-center justify-start rounded-full border border-[var(--hairline)] bg-[var(--sunken)] p-0.5"
            }
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--surface)]" />
          </span>
        </button>
        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPage((value) => Math.max(0, Math.min(value, pageCount - 1) - 1))}
            className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-[11px] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            Previous
          </button>
          <span className="tabular px-1.5 font-mono text-[11px] text-[var(--muted)]">
            {safePage + 1} / {pageCount}
          </span>
          <button
            type="button"
            onClick={() => setPage((value) => Math.min(pageCount - 1, Math.min(value, pageCount - 1) + 1))}
            className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-[11px] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            Next
          </button>
        </div>
      </div>

      <ul className="mt-5 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((lab) => {
          const unlocked = unlockedIds.has(lab.nodeId);
          const revealed = unlocked || peekAll;
          const roman = ROMAN[lab.tier] ?? String(lab.tier);
          const plateNum = String(LABS.findIndex((entry) => entry.nodeId === lab.nodeId) + 1).padStart(2, "0");
          return (
            <li key={lab.nodeId} className="min-w-0">
              <article
                aria-label={lab.title}
                className="flex h-full min-w-0 flex-col rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] shadow-[var(--sheet-shadow)] transition-colors hover:border-[var(--accent)]/50"
              >
                <div className="flex items-center justify-between gap-2 px-4 pt-3.5">
                  <p className="min-w-0 truncate font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    <span>Tier {roman} · </span>
                    <span className={unlocked ? "text-[var(--ok)]" : ""}>
                      {unlocked ? "Unlocked" : "Sealed"}
                    </span>
                    <span className="sr-only"> · {lab.domainLabel}</span>
                  </p>
                  <span
                    className={
                      unlocked
                        ? "shrink-0 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--ok)]"
                        : "shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]"
                    }
                  >
                    Plate {plateNum}
                  </span>
                </div>
                {revealed ? (
                  <div className="mx-4 mt-2.5 overflow-hidden rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]">
                    <LabPreview kind={lab.kind} />
                  </div>
                ) : (
                  <div className="relative mx-4 mt-2.5 overflow-hidden rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]">
                    <div className="opacity-55">
                      <LabPreview kind={lab.kind} muted />
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center p-3">
                      <div
                        data-testid="labs-sealed-plate"
                        className="flex flex-col items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2 shadow-[var(--sheet-shadow)]"
                      >
                        <LockMark />
                        <p className="text-center font-mono text-[11px] text-[var(--muted)]">
                          Reach Tier {roman} to unlock
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                <div className="mt-auto flex items-center justify-between gap-2 px-4 py-3">
                  <h2 className="atelier-serif min-w-0 truncate text-lg font-normal text-[var(--ink)]">
                    {lab.title}
                  </h2>
                  {revealed ? (
                    <button
                      type="button"
                      onClick={() => openLabById(lab.nodeId)}
                      className="inline-flex min-h-11 shrink-0 items-center text-xs font-medium text-[var(--accent)] outline-none hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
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
  const warn = muted ? "var(--muted)" : "var(--ochre)";
  const mono = "ui-monospace, monospace";

  return (
    <svg viewBox="0 0 220 112" className="mx-auto h-36 w-full max-w-full" aria-hidden fill="none">
      {kind === "number-line" ? (
        <>
          <line x1="20" y1="68" x2="200" y2="68" stroke={ink} strokeWidth="1.25" />
          {[32, 56, 80, 104, 128, 152, 176, 188].map((x, idx) => (
            <line key={x} x1={x} y1={idx === 3 ? 61 : 64} x2={x} y2={idx === 3 ? 75 : 72} stroke={ink} strokeWidth="1" />
          ))}
          <text x="56" y="86" fill="var(--muted)" fontSize="8" fontFamily={mono} textAnchor="middle">-2</text>
          <text x="104" y="86" fill={ink} fontSize="8" fontFamily={mono} textAnchor="middle">0</text>
          <text x="176" y="86" fill="var(--muted)" fontSize="8" fontFamily={mono} textAnchor="middle">+3</text>
          <path d="M56 60 Q116 18 176 60" stroke={accent} strokeWidth="1.5" />
          <circle cx="56" cy="68" r="3.5" fill={warn} />
          <circle cx="176" cy="68" r="3.5" fill={ok} />
          <rect x="98" y="20" width="36" height="16" fill="var(--surface)" stroke="var(--hairline)" />
          <text x="116" y="31" fill={accent} fontSize="9" fontFamily={mono} textAnchor="middle">+5</text>
        </>
      ) : null}
      {kind === "fraction-bars" ? (
        <>
          <rect x="30" y="22" width="132" height="20" stroke={ink} strokeWidth="1" />
          <rect x="30" y="22" width="99" height="20" fill={accent} fillOpacity="0.22" />
          {[63, 96, 129].map((x) => (
            <line key={x} x1={x} y1="22" x2={x} y2="42" stroke={ink} strokeWidth="0.9" />
          ))}
          <text x="172" y="35" fill={accent} fontSize="9" fontFamily={mono}>3/4</text>
          <text x="96" y="57" fill="var(--muted)" fontSize="9" fontFamily={mono} textAnchor="middle">3/4 = 6/8</text>
          <rect x="30" y="66" width="132" height="20" stroke={ink} strokeWidth="1" />
          <rect x="30" y="66" width="99" height="20" fill={ok} fillOpacity="0.22" />
          {[46.5, 63, 79.5, 96, 112.5, 129, 145.5].map((x) => (
            <line key={x} x1={x} y1="66" x2={x} y2="86" stroke={ink} strokeWidth="0.8" />
          ))}
          <text x="172" y="79" fill={ok} fontSize="9" fontFamily={mono}>6/8</text>
        </>
      ) : null}
      {kind === "ratio-tape" ? (
        <>
          <line x1="28" y1="36" x2="192" y2="36" stroke={ink} strokeWidth="1.25" />
          <line x1="28" y1="78" x2="192" y2="78" stroke={ink} strokeWidth="1.25" />
          <line x1="82" y1="36" x2="82" y2="78" stroke={accent} strokeWidth="1" strokeDasharray="3 3" />
          {[
            [38, "0", "0"],
            [82, "2", "3"],
            [132, "4", "6"],
            [180, "6", "9"],
          ].map(([x, top, bot]) => (
            <g key={String(x)}>
              <circle cx={Number(x)} cy="36" r="2.5" fill={Number(x) === 82 ? accent : ink} />
              <circle cx={Number(x)} cy="78" r="2.5" fill={Number(x) === 82 ? ok : ink} />
              <text x={Number(x)} y="24" fill={Number(x) === 82 ? accent : "var(--muted)"} fontSize="9" fontFamily={mono} textAnchor="middle">{top}</text>
              <text x={Number(x)} y="94" fill={Number(x) === 82 ? ok : "var(--muted)"} fontSize="9" fontFamily={mono} textAnchor="middle">{bot}</text>
            </g>
          ))}
          <rect x="64" y="49" width="36" height="16" fill="var(--surface)" stroke="var(--hairline)" />
          <text x="82" y="60" fill={ink} fontSize="8.5" fontFamily={mono} textAnchor="middle">2 : 3</text>
        </>
      ) : null}
      {kind === "balance-scale" ? (
        <>
          <text x="110" y="24" fill={ink} fontSize="10" fontFamily={mono} textAnchor="middle">2x + 3 = 9</text>
          <line x1="42" y1="68" x2="178" y2="68" stroke={ink} strokeWidth="1.5" />
          <path d="M110 68 L98 92 H122 Z" stroke={ink} strokeWidth="1.25" />
          <line x1="80" y1="92" x2="140" y2="92" stroke={ink} strokeWidth="1.25" />
          <rect x="44" y="42" width="30" height="22" fill={accent} fillOpacity="0.2" stroke={accent} />
          <text x="59" y="56" fill={accent} fontSize="9" fontFamily={mono} textAnchor="middle">2x</text>
          <rect x="78" y="48" width="24" height="16" fill="var(--surface)" stroke="var(--hairline)" />
          <text x="90" y="59" fill={ink} fontSize="8.5" fontFamily={mono} textAnchor="middle">+3</text>
          <rect x="142" y="44" width="32" height="20" fill={ok} fillOpacity="0.2" stroke={ok} />
          <text x="158" y="57" fill={ok} fontSize="9" fontFamily={mono} textAnchor="middle">9</text>
        </>
      ) : null}
      {kind === "slope" ? (
        <>
          <line x1="26" y1="90" x2="196" y2="90" stroke={ink} strokeWidth="1.1" />
          <line x1="42" y1="98" x2="42" y2="18" stroke={ink} strokeWidth="1.1" />
          <path d="M32 94 L182 26" stroke={accent} strokeWidth="1.75" />
          <path d="M74 75 H146 V42" stroke={ok} strokeWidth="1.2" strokeDasharray="3 3" />
          <circle cx="74" cy="75" r="3" fill={accent} />
          <circle cx="146" cy="42" r="3" fill={accent} />
          <text x="110" y="86" fill={ok} fontSize="8.5" fontFamily={mono} textAnchor="middle">Δx</text>
          <text x="156" y="62" fill={warn} fontSize="8.5" fontFamily={mono}>Δy</text>
          <text x="86" y="34" fill={ink} fontSize="9" fontFamily={mono}>m = Δy/Δx</text>
        </>
      ) : null}
      {kind === "systems-lines" ? (
        <>
          <line x1="26" y1="90" x2="196" y2="90" stroke={ink} strokeWidth="1.1" />
          <line x1="44" y1="98" x2="44" y2="18" stroke={ink} strokeWidth="1.1" />
          <path d="M44 86 L184 26" stroke={accent} strokeWidth="1.5" />
          <path d="M44 26 L184 82" stroke={ok} strokeWidth="1.5" />
          <circle cx="112" cy="57" r="4.5" fill="var(--surface)" stroke={warn} strokeWidth="2" />
          <text x="124" y="52" fill={ink} fontSize="9" fontFamily={mono}>(2, 3)</text>
        </>
      ) : null}
      {kind === "right-triangle" ? (
        <>
          <path d="M52 88 L52 28 L168 88 Z" stroke={ink} strokeWidth="1.5" />
          <path d="M52 74 L66 74 L66 88" stroke={accent} strokeWidth="1.2" />
          <text x="42" y="60" fill={ink} fontSize="9" fontFamily={mono} textAnchor="end">a</text>
          <text x="110" y="101" fill={ink} fontSize="9" fontFamily={mono} textAnchor="middle">b</text>
          <text x="118" y="52" fill={accent} fontSize="9" fontFamily={mono}>c</text>
          <text x="166" y="30" fill="var(--muted)" fontSize="8.5" fontFamily={mono} textAnchor="end">a² + b² = c²</text>
        </>
      ) : null}
      {kind === "parabola" ? (
        <>
          <line x1="24" y1="56" x2="196" y2="56" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="110" y1="14" x2="110" y2="98" stroke="var(--hairline)" strokeWidth="1" />
          <path d="M52 18 Q110 122 168 18" stroke={accent} strokeWidth="1.75" />
          <circle cx="80" cy="56" r="3" fill={ok} />
          <circle cx="140" cy="56" r="3" fill={ok} />
          <circle cx="110" cy="70" r="3" fill={accent} />
          <text x="150" y="30" fill="var(--muted)" fontSize="8.5" fontFamily={mono}>Δ &gt; 0</text>
        </>
      ) : null}
      {kind === "radical-rational" ? (
        <>
          <line x1="24" y1="86" x2="196" y2="86" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="110" y1="16" x2="110" y2="96" stroke={warn} strokeWidth="1" strokeDasharray="3 3" />
          <path d="M30 62 Q92 60 104 20" stroke={accent} strokeWidth="1.6" />
          <path d="M116 92 Q128 52 190 50" stroke={accent} strokeWidth="1.6" />
          <text x="116" y="28" fill={warn} fontSize="8.5" fontFamily={mono}>x = a</text>
        </>
      ) : null}
      {kind === "unit-circle" ? (
        <>
          <line x1="34" y1="56" x2="186" y2="56" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="110" y1="14" x2="110" y2="98" stroke="var(--hairline)" strokeWidth="1" />
          <circle cx="110" cy="56" r="34" stroke={ink} strokeWidth="1.25" />
          <path d="M110 56 L138 36" stroke={accent} strokeWidth="1.6" />
          <path d="M110 56 L138 56 L138 36" stroke={ok} strokeWidth="1.2" strokeDasharray="2 2" />
          <circle cx="138" cy="36" r="3" fill={accent} />
          <text x="146" y="34" fill={ink} fontSize="8.5" fontFamily={mono}>(cos θ, sin θ)</text>
        </>
      ) : null}
      {kind === "composition" ? (
        <>
          <rect x="28" y="38" width="48" height="34" fill="var(--surface)" stroke={ink} strokeWidth="1.25" />
          <text x="52" y="58" fill={ink} fontSize="9.5" fontFamily={mono} textAnchor="middle">g(x)</text>
          <rect x="144" y="38" width="48" height="34" fill={ok} fillOpacity="0.16" stroke={ok} strokeWidth="1.25" />
          <text x="168" y="58" fill={ok} fontSize="9.5" fontFamily={mono} textAnchor="middle">f(u)</text>
          <path d="M76 55 H140" stroke={accent} strokeWidth="1.5" />
          <path d="M133 49 L142 55 L133 61" stroke={accent} strokeWidth="1.5" />
          <text x="110" y="45" fill={accent} fontSize="8.5" fontFamily={mono} textAnchor="middle">f(g(x))</text>
        </>
      ) : null}
      {kind === "exp-log" ? (
        <>
          <line x1="26" y1="78" x2="194" y2="78" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="68" y1="16" x2="68" y2="96" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="40" y1="98" x2="170" y2="18" stroke="var(--muted)" strokeWidth="1" strokeDasharray="3 3" />
          <path d="M34 76 Q84 74 114 20" stroke={accent} strokeWidth="1.75" />
          <path d="M72 96 Q84 62 184 44" stroke={ok} strokeWidth="1.75" />
          <circle cx="90" cy="56" r="3" fill={accent} />
          <circle cx="104" cy="65" r="3" fill={ok} />
          <text x="122" y="28" fill={accent} fontSize="8.5" fontFamily={mono}>bˣ</text>
          <text x="150" y="64" fill={ok} fontSize="8.5" fontFamily={mono}>log x</text>
        </>
      ) : null}
      {kind === "limits" ? (
        <>
          <line x1="26" y1="88" x2="196" y2="88" stroke={ink} strokeWidth="1.1" />
          <line x1="40" y1="96" x2="40" y2="16" stroke={ink} strokeWidth="1.1" />
          <line x1="40" y1="48" x2="192" y2="48" stroke={ok} strokeWidth="1" strokeDasharray="3 3" />
          <line x1="50" y1="80" x2="178" y2="20" stroke={accent} strokeWidth="1.75" />
          <circle cx="118" cy="48" r="4.5" fill="var(--surface)" stroke={warn} strokeWidth="2" />
          <circle cx="96" cy="58" r="2.8" fill={accent} />
          <circle cx="140" cy="38" r="2.8" fill={accent} />
          <text x="48" y="42" fill={ok} fontSize="8.5" fontFamily={mono}>L</text>
          <text x="128" y="66" fill={warn} fontSize="8.5" fontFamily={mono}>lim f(x) = L</text>
        </>
      ) : null}
      {kind === "secant-tangent" ? (
        <>
          <line x1="26" y1="88" x2="196" y2="88" stroke={ink} strokeWidth="1.1" />
          <line x1="46" y1="96" x2="46" y2="16" stroke={ink} strokeWidth="1.1" />
          <path d="M52 86 Q116 82 178 20" stroke={ink} strokeWidth="1.6" />
          <line x1="68" y1="90" x2="174" y2="34" stroke={ok} strokeWidth="1.35" strokeDasharray="4 2" />
          <line x1="78" y1="86" x2="180" y2="22" stroke={accent} strokeWidth="1.75" />
          <circle cx="106" cy="68" r="3.4" fill={ok} />
          <circle cx="152" cy="40" r="3.4" fill={accent} />
          <text x="64" y="34" fill={accent} fontSize="8.5" fontFamily={mono}>h → 0</text>
        </>
      ) : null}
      {kind === "extrema" ? (
        <>
          <line x1="26" y1="54" x2="196" y2="54" stroke="var(--hairline)" strokeWidth="1" />
          <line x1="42" y1="16" x2="42" y2="96" stroke="var(--hairline)" strokeWidth="1" />
          <path d="M54 22 Q114 134 174 22" stroke={ink} strokeWidth="1.6" />
          <line x1="82" y1="78" x2="146" y2="78" stroke={ok} strokeWidth="2" />
          <circle cx="114" cy="78" r="3.6" fill={ok} />
          <line x1="64" y1="30" x2="90" y2="70" stroke={accent} strokeWidth="1.5" />
          <circle cx="77" cy="50" r="3" fill={accent} />
          <text x="114" y="96" fill={ok} fontSize="8.5" fontFamily={mono} textAnchor="middle">f&apos;(x) = 0</text>
        </>
      ) : null}
      {kind === "riemann" ? (
        <>
          <line x1="26" y1="88" x2="196" y2="88" stroke={ink} strokeWidth="1.1" />
          <line x1="40" y1="96" x2="40" y2="16" stroke={ink} strokeWidth="1.1" />
          <rect x="58" y="60" width="22" height="28" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1" />
          <rect x="80" y="48" width="22" height="40" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1" />
          <rect x="102" y="36" width="22" height="52" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1" />
          <rect x="124" y="28" width="22" height="60" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1" />
          <path d="M44 76 Q96 66 178 20" stroke={ink} strokeWidth="1.6" />
          <text x="166" y="46" fill={accent} fontSize="9" fontFamily={mono}>∫ f(x)dx</text>
        </>
      ) : null}
    </svg>
  );
}
