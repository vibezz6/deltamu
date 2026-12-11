"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MathText } from "@/features/stem/desk/StemMath";
import { saveNote } from "@/features/prep/study";
import {
  getFrontierNodes,
  getNode,
  getNodeStatus,
  KNOWLEDGE_GRAPH,
} from "./graph";
import {
  generateMentorBriefing,
  inlineMathCopy,
  readableMath,
  toPlainMath,
  type MentorCitedNode,
  type MentorStyleMode,
  type MentorSuggestedAction,
} from "./mentorEngine";
import { useOptionalDeltaMuContext } from "./DeltaMuContext";
import { activeMistakeSlips } from "./storage";
import type { DeltaMuState, KnowledgeNode } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";

const THREAD_KEY = "deltamu.mentor.thread.v1";

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

const MODES: { id: MentorStyleMode; label: string }[] = [
  { id: "socratic", label: "Socratic Hint" },
  { id: "walkthrough", label: "Step-by-Step Walkthrough" },
  { id: "diagnose", label: "Diagnose My Slip" },
  { id: "quiz", label: "Quiz Me" },
];

const MODE_LABEL: Record<MentorStyleMode, string> = {
  socratic: "Socratic Hint",
  walkthrough: "Step-by-Step Walkthrough",
  diagnose: "Diagnose My Slip",
  quiz: "Quiz Me",
};

interface ThreadCitedNode extends MentorCitedNode {
  formula: string | null;
}

interface ThreadMessage {
  id: string;
  role: "user" | "mentor";
  text: string;
  citedNodes?: ThreadCitedNode[];
  suggestedActions?: MentorSuggestedAction[];
  formula?: string | null;
  formulaLabel?: string | null;
  derivationSteps?: string[];
  mentorMode?: MentorStyleMode;
}

function mentorContext(state: DeltaMuState) {
  const masteredIds = Object.values(state.mastery)
    .filter((record) => record.status === "mastered")
    .map((record) => record.nodeId);
  const slips = activeMistakeSlips(state);
  const openSlips = slips.map((slip) => ({
    nodeId: slip.nodeId,
    patternId: slip.patternId,
    diagnosis: toPlainMath(slip.diagnosis),
  }));
  const recentMissNodeIds: string[] = [];
  for (const event of [...state.events].reverse()) {
    if (event.correct || recentMissNodeIds.includes(event.nodeId)) continue;
    recentMissNodeIds.push(event.nodeId);
    if (recentMissNodeIds.length >= 8) break;
  }
  const frontierNodeIds = getFrontierNodes(state.mastery)
    .slice(0, 8)
    .map((node) => node.id);
  return { masteredIds, openSlips, recentMissNodeIds, frontierNodeIds };
}

function readThread(): ThreadMessage[] {
  try {
    const raw = sessionStorage.getItem(THREAD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isThreadMessage).map((message, index) => ({
      ...message,
      id: message.id || `restored-${index}`,
    }));
  } catch {
    return [];
  }
}

function isThreadMessage(value: unknown): value is ThreadMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as ThreadMessage;
  return (message.role === "user" || message.role === "mentor") && typeof message.text === "string";
}

function chipsFor(mode: MentorStyleMode, title: string): string[] {
  const topic = title || "this topic";
  if (mode === "walkthrough") {
    return [`Walk through ${topic}`, `Show each move in ${topic}`, `Connect ${topic} to its prerequisite`];
  }
  if (mode === "diagnose") {
    return [`Diagnose my slip on ${topic}`, `What did I confuse in ${topic}?`, `How do I repair ${topic}?`];
  }
  if (mode === "quiz") {
    return [`Quiz me on ${topic}`, `One check question for ${topic}`, `A fresh variation of ${topic}`];
  }
  return [`Why does ${topic} work?`, `What should I notice first in ${topic}?`, `One guiding question on ${topic}`];
}

function formulaCards(node: KnowledgeNode | undefined): { id: string; label: string; formula: string }[] {
  if (!node) return [];
  const cards: { id: string; label: string; formula: string }[] = [];
  if (node.formula) cards.push({ id: node.id, label: node.shortTitle, formula: node.formula });
  for (const prerequisiteId of node.prerequisites) {
    const prerequisite = getNode(prerequisiteId);
    if (!prerequisite?.formula) continue;
    cards.push({ id: prerequisite.id, label: prerequisite.shortTitle, formula: prerequisite.formula });
  }
  return cards;
}

function displaySteps(message: ThreadMessage): string[] {
  const citedId = message.citedNodes?.[0]?.id;
  const fromGraph = citedId ? getNode(citedId)?.workedExamples[0]?.steps.slice(0, 3) : undefined;
  if (fromGraph && fromGraph.length > 0) return [...fromGraph];
  return message.derivationSteps ?? [];
}

function codexText(text: string, steps: string[] | undefined): string {
  const parts = [readableMath(text)];
  if (steps && steps.length > 0) {
    parts.push(steps.map((step, index) => `${index + 1}. ${readableMath(step)}`).join("\n"));
  }
  return parts.filter((part) => part.length > 0).join("\n\n");
}

function DerivationStrip({ steps }: { steps: string[] }) {
  if (steps.length === 0) return null;
  return (
    <ol className="mt-4 grid min-w-0 grid-cols-2 gap-4 border-y border-[var(--hairline)] py-4 sm:grid-cols-4">
      {steps.map((step, index) => (
        <li key={`${index}-${step.slice(0, 24)}`} className="min-w-0">
          <span className="font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">
            {String(index + 1).padStart(2, "0")}
          </span>
          <p className="mt-1 break-words text-sm leading-6 text-[var(--ink)]">
            <MathText text={inlineMathCopy(step)} />
          </p>
        </li>
      ))}
    </ol>
  );
}

function isFormulaSpace(char: string): boolean {
  return char === " " || char === "\t" || char === "\n" || char === "\r" || char === "\f";
}

/** Split on `,\s*(?:\\quad\s*|\\;\s*)?` only outside `{...}` and `(...)`. */
function splitFormulaClauses(formula: string): string[] {
  const clauses: string[] = [];
  let brace = 0;
  let paren = 0;
  let start = 0;

  for (let i = 0; i < formula.length; i++) {
    const char = formula[i];
    if (char === "\\") {
      i += 1;
      continue;
    }
    if (char === "{") {
      brace += 1;
      continue;
    }
    if (char === "}") {
      if (brace > 0) brace -= 1;
      continue;
    }
    if (char === "(") {
      paren += 1;
      continue;
    }
    if (char === ")") {
      if (paren > 0) paren -= 1;
      continue;
    }
    if (char !== "," || brace !== 0 || paren !== 0) continue;

    let end = i + 1;
    while (end < formula.length && isFormulaSpace(formula[end])) end += 1;
    if (formula.startsWith("\\quad", end)) {
      end += 5;
      while (end < formula.length && isFormulaSpace(formula[end])) end += 1;
    } else if (formula.startsWith("\\;", end)) {
      end += 2;
      while (end < formula.length && isFormulaSpace(formula[end])) end += 1;
    }

    const clause = formula.slice(start, i).trim();
    if (clause.length > 0) clauses.push(clause);
    start = end;
    i = end - 1;
  }

  const tail = formula.slice(start).trim();
  if (tail.length > 0) clauses.push(tail);
  if (clauses.length > 0) return clauses;
  const fallback = formula.trim();
  return fallback.length > 0 ? [fallback] : [];
}

function FormulaClauses({ formula, className }: { formula: string; className: string }) {
  const clauses = splitFormulaClauses(formula);
  return (
    <div className={className}>
      {clauses.map((clause, index) => (
        <span key={`${index}-${clause}`} className="inline-flex max-w-full items-baseline gap-x-3">
          {index > 0 ? <span className="text-[var(--muted)]">·</span> : null}
          <MathText text={`$${clause}$`} />
        </span>
      ))}
    </div>
  );
}

function FormulaWell({ formula, label }: { formula: string; label: string }) {
  return (
    <div className="mt-4 min-w-0 overflow-x-auto border-l-2 border-[var(--accent)] py-2 pl-4">
      <FormulaClauses
        formula={formula}
        className="atelier-serif flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-2 text-xl text-[var(--ink)] sm:text-2xl"
      />
      <span className="mt-2 block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">{label}</span>
    </div>
  );
}

function CodexSave({
  saved,
  text,
  topicId,
  onSave,
}: {
  saved: boolean;
  text: string;
  topicId: string | null;
  onSave: () => void;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <button
        type="button"
        aria-pressed={saved}
        className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent)] underline underline-offset-4 outline-none focus-visible:shadow-[var(--focus-ring)]"
        onClick={() => {
          if (saved) return;
          const body = text.trim();
          if (!body) return;
          saveNote(body, null, topicId);
          onSave();
        }}
      >
        {saved ? "Saved to Codex" : "★ Save to Codex"}
      </button>
      {saved ? (
        <Link href="/notebook?tab=journal" className="font-mono text-[11px] text-[var(--accent)] underline underline-offset-2">
          Field Journal
        </Link>
      ) : null}
    </span>
  );
}

export function MentorClient() {
  const context = useOptionalDeltaMuContext();
  const local = useDeltaMuState();
  const { state, ready } = context ?? local;
  const searchParams = useSearchParams();
  const topicQuery = searchParams.get("topic") ?? searchParams.get("node");
  const now = ready ? Date.now() : 0;
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [mentorMode, setMentorMode] = useState<MentorStyleMode>("socratic");
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [topicQueryText, setTopicQueryText] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setMessages(readThread());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!topicQuery) return;
    const node = getNode(topicQuery);
    if (node) setPinnedId(node.id);
  }, [topicQuery]);

  useEffect(() => {
    if (!hydrated) return;
    sessionStorage.setItem(THREAD_KEY, JSON.stringify(messages));
  }, [hydrated, messages]);

  const slips = useMemo(() => (ready ? activeMistakeSlips(state) : []), [ready, state]);
  const frontier = ready ? getFrontierNodes(state.mastery) : [];
  const pinned = pinnedId ? getNode(pinnedId) : undefined;
  const focusNode = pinned ?? frontier[0] ?? KNOWLEDGE_GRAPH[0];
  const briefing = ready ? generateMentorBriefing(state, now) : null;
  const welcomeSteps = focusNode?.workedExamples[0]?.steps.slice(0, 3) ?? [];
  const repairIds = useMemo(() => new Set(slips.map((slip) => slip.nodeId)), [slips]);

  const filteredTopics = useMemo(() => {
    const needle = topicQueryText.trim().toLowerCase();
    if (!needle) return KNOWLEDGE_GRAPH;
    return KNOWLEDGE_GRAPH.filter((node) => {
      const haystack = `${node.title} ${node.shortTitle} ${node.id}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [topicQueryText]);

  async function transmit(text: string, mode: MentorStyleMode = mentorMode, pinId: string | null = pinnedId) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    setQuestion("");
    setError("");
    setPending(true);
    const userId = `user-${Date.now()}`;
    setMessages((current) => [...current, { id: userId, role: "user", text: toPlainMath(trimmed) }]);
    try {
      const response = await fetch("/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          state,
          mentorMode: mode,
          ...(pinId ? { pinnedNodeId: pinId } : {}),
          ...mentorContext(state),
        }),
      });
      const body = (await response.json()) as {
        ok?: boolean;
        error?: string;
        reply?: string;
        formula?: string | null;
        derivationSteps?: unknown;
        mentorMode?: MentorStyleMode;
        citedNodes?: MentorCitedNode[];
        suggestedActions?: MentorSuggestedAction[];
      };
      if (!response.ok || !body.ok || typeof body.reply !== "string") {
        throw new Error(typeof body.error === "string" ? body.error : "The mentor link did not answer.");
      }
      const citedNodes = (body.citedNodes ?? []).map((node) => ({
        ...node,
        formula: getNode(node.id)?.formula ?? null,
      }));
      const top = citedNodes[0] ? getNode(citedNodes[0].id) : undefined;
      const formula =
        typeof body.formula === "string" && body.formula.length > 0 && !body.formula.includes("$")
          ? body.formula
          : top?.formula && !top.formula.includes("$")
            ? top.formula
            : null;
      const derivationSteps = Array.isArray(body.derivationSteps)
        ? body.derivationSteps.filter((step): step is string => typeof step === "string").map((step) => readableMath(step))
        : [];
      setMessages((current) => [
        ...current,
        {
          id: `mentor-${Date.now()}`,
          role: "mentor",
          text: toPlainMath(body.reply ?? ""),
          citedNodes,
          formula,
          formulaLabel: top?.shortTitle ?? "Core formula",
          derivationSteps,
          mentorMode: body.mentorMode ?? mode,
          suggestedActions: (body.suggestedActions ?? []).map((action) => ({
            label: toPlainMath(action.label),
            href: action.href,
          })),
        },
      ]);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "The mentor link did not answer.";
      setError(toPlainMath(message));
    } finally {
      setPending(false);
    }
  }

  if (!ready || !briefing) {
    return <div className="min-h-[50vh]" aria-busy="true" />;
  }

  const activeFrontier = frontier[0];
  const promptChips = chipsFor(mentorMode, focusNode?.title ?? "");
  const referenceNode = focusNode;
  const references = formulaCards(referenceNode);
  const welcomeFormula = focusNode?.formula && !focusNode.formula.includes("$") ? focusNode.formula : null;
  const welcomeNote = codexText(
    `${briefing.headline}. ${briefing.body}`,
    welcomeSteps.map((step) => readableMath(step)),
  );
  const seminarPeers = focusNode ? KNOWLEDGE_GRAPH.filter((node) => node.tier === focusNode.tier) : [];
  const seminarIndex = focusNode ? Math.max(1, seminarPeers.findIndex((node) => node.id === focusNode.id) + 1) : 1;
  const seminarRoman = ROMAN[focusNode?.tier ?? 1] ?? "I";
  const marginalia = focusNode?.calculusBridge ?? focusNode?.idea ?? "";

  return (
    <div className="flex min-h-0 min-w-0 flex-col lg:h-[calc(100dvh-6rem)] lg:max-h-[calc(100dvh-6rem)] lg:overflow-hidden">
      <div
        role="tablist"
        aria-label="Mentor mode"
        className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-1 border-b border-[var(--hairline)] pb-2"
      >
        {MODES.map((mode) => {
          const selected = mentorMode === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={
                selected
                  ? "inline-flex min-h-11 items-center border-b-2 border-[var(--accent)] text-left text-sm text-[var(--ink)] outline-none focus-visible:shadow-[var(--focus-ring)]"
                  : "inline-flex min-h-11 items-center border-b-2 border-transparent text-left text-sm text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
              }
              onClick={() => setMentorMode(mode.id)}
            >
              {mode.label}
            </button>
          );
        })}
        <span className="inline-flex flex-wrap items-center gap-x-5 lg:ml-auto">
          <button
            type="button"
            className="inline-flex min-h-11 items-center text-xs text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
            onClick={() => {
              setMessages([]);
              setError("");
            }}
          >
            Clear thread
          </button>
          <button
            type="button"
            aria-expanded={drawerOpen}
            aria-controls="mentor-formula-drawer"
            aria-label="Formula Sheet"
            className={
              drawerOpen
                ? "inline-flex min-h-11 items-center border-b-2 border-[var(--accent)] font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink)] outline-none focus-visible:shadow-[var(--focus-ring)]"
                : "inline-flex min-h-11 items-center border-b-2 border-transparent font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
            }
            onClick={() => setDrawerOpen((open) => !open)}
          >
            Formula Sheet
          </button>
        </span>
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row">
      <section
        className="flex min-h-0 min-w-0 flex-1 flex-col"
        aria-label="Research thread"
      >
        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl px-1 py-5 sm:px-2">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="os-kicker text-[var(--muted)]">
            Seminar · {focusNode?.shortTitle ?? "Frontier"}
          </p>
          <p className="font-mono text-[11px] tracking-[0.12em] text-[var(--muted)]">
            § {seminarRoman}.{seminarIndex}
          </p>
        </div>

        <div className="mt-6 min-w-0 space-y-6" aria-live="polite">
          <article className="min-w-0 space-y-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
              Δμ Mentor · {activeFrontier ? "Frontier briefing" : "Day 1 briefing"}
            </p>
            <h1 className="atelier-serif text-2xl tracking-tight text-[var(--ink)] sm:text-3xl">{toPlainMath(briefing.headline)}</h1>
            <p className="text-sm leading-relaxed text-[var(--ink)]">
              <MathText text={inlineMathCopy(briefing.body)} />
            </p>
            {focusNode ? (
              <p className="max-w-prose text-sm leading-relaxed text-[var(--muted)]">
                <MathText text={inlineMathCopy(focusNode.idea)} />
              </p>
            ) : null}
            {welcomeFormula ? <FormulaWell formula={welcomeFormula} label={focusNode?.shortTitle ?? "Core formula"} /> : null}
            <DerivationStrip steps={welcomeSteps} />
            {marginalia ? (
              <blockquote className="border-l-2 border-[var(--ochre)] py-1 pl-4">
                <p className="atelier-serif text-base italic leading-relaxed text-[var(--ink)]">
                  <MathText text={inlineMathCopy(marginalia)} />
                </p>
              </blockquote>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex flex-wrap items-center gap-4">
                <Link href={briefing.ctaHref} className="text-sm text-[var(--accent)] underline underline-offset-4">
                  {toPlainMath(briefing.ctaLabel)}
                </Link>
                {focusNode ? (
                  <Link href="/map?view=universe" className="text-sm text-[var(--ink)] underline underline-offset-4">
                    Universe
                  </Link>
                ) : null}
              </span>
              <CodexSave
                saved={savedIds.includes("briefing")}
                text={welcomeNote}
                topicId={focusNode?.id ?? null}
                onSave={() => setSavedIds((current) => [...current, "briefing"])}
              />
            </div>
          </article>

          {messages.map((message) =>
            message.role === "user" ? (
              <article
                key={message.id}
                className="ml-auto min-w-0 max-w-[85%] border-l-2 border-[var(--hairline)] py-1 pl-4"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">Operative</p>
                <p className="mt-2 text-sm break-words text-[var(--ink)]">
                  <MathText text={toPlainMath(message.text)} />
                </p>
              </article>
            ) : (
              <article key={message.id} className="min-w-0 max-w-[40rem] space-y-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--cyan)]">
                  Δμ Mentor
                  {message.mentorMode ? ` · ${MODE_LABEL[message.mentorMode]}` : ""}
                </p>
                <p className="text-sm leading-relaxed break-words text-[var(--ink)]">
                  <MathText text={inlineMathCopy(message.text)} />
                </p>
                {message.formula ? (
                  <FormulaWell formula={message.formula} label={message.formulaLabel ?? "Core formula"} />
                ) : null}
                <DerivationStrip steps={displaySteps(message)} />
                {message.citedNodes && message.citedNodes.length > 0 ? (
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {message.citedNodes.map((node) => {
                      const shortTitle = getNode(node.id)?.shortTitle ?? node.title;
                      return (
                        <span key={node.id} className="inline-flex flex-wrap gap-x-4 gap-y-1">
                          <Link
                            href={`/session/${node.id}`}
                            className="text-xs text-[var(--accent)] underline underline-offset-2"
                          >
                            ↗ {shortTitle} · Study Studio
                          </Link>
                          <Link
                            href="/map?view=universe"
                            className="text-xs text-[var(--accent)] underline underline-offset-2"
                          >
                            ↗ View on Universe
                          </Link>
                        </span>
                      );
                    })}
                  </div>
                ) : null}
                {message.suggestedActions && message.suggestedActions.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {message.suggestedActions.map((action) => (
                      <Link
                        key={`${action.href}-${action.label}`}
                        href={action.href}
                        className="inline-flex min-h-11 items-center border border-[var(--hairline)] px-3 text-xs text-[var(--ink)]"
                      >
                        {action.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
                <CodexSave
                  saved={savedIds.includes(message.id)}
                  text={codexText(message.text, message.derivationSteps)}
                  topicId={message.citedNodes?.[0]?.id ?? null}
                  onSave={() => setSavedIds((current) => [...current, message.id])}
                />
              </article>
            ),
          )}
          {pending ? (
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">Transmitting</p>
          ) : null}
          {error ? <p className="text-sm text-[var(--warn)]">{error}</p> : null}
        </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-[var(--hairline)] pt-3">
          <div className="mx-auto w-full max-w-3xl space-y-2 px-1 sm:px-2">
          <p className="os-kicker text-[var(--muted)]">{pinned ? "Pinned topic" : "Ask the seminar"}</p>
          <div className="flex flex-wrap items-center gap-2">
            {pinned ? (
              <span className="inline-flex max-w-full items-center gap-1.5 text-xs text-[var(--ink)]">
                <span className="min-w-0 break-words">Pinned: {pinned.title}</span>
                <button
                  type="button"
                  aria-label="Remove pinned topic"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
                  onClick={() => setPinnedId(null)}
                >
                  ×
                </button>
              </span>
            ) : null}
            {promptChips.map((chip) => (
              <button
                key={chip}
                type="button"
                className="inline-flex min-h-11 max-w-full items-center border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-left text-xs break-words text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
                onClick={() => {
                  setQuestion(chip);
                  void transmit(chip);
                }}
              >
                {chip}
              </button>
            ))}
          </div>
          <form
            aria-label="Ask AI Mentor"
            className="flex min-w-0 items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void transmit(question);
            }}
          >
            <label htmlFor="mentor-question" className="sr-only">
              Ask AI Mentor
            </label>
            <input
              id="mentor-question"
              name="question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask the mentor…"
              className="min-h-11 w-full min-w-0 flex-1 border border-[var(--hairline)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:shadow-[var(--focus-ring)]"
            />
            <button
              type="submit"
              aria-busy={pending || undefined}
              className="inline-flex min-h-11 shrink-0 items-center justify-center bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)] outline-none hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)]"
            >
              Send<span aria-hidden="true"> →</span>
            </button>
          </form>
          </div>
        </div>
      </section>

      {drawerOpen ? (
      <aside
        id="mentor-formula-drawer"
        className="flex min-h-0 w-full shrink-0 flex-col gap-4 overflow-y-auto border-t border-[var(--hairline)] bg-[var(--surface)] p-4 lg:h-auto lg:w-[320px] lg:border-l lg:border-t-0"
        aria-label="Pinned formula sheet"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="os-kicker text-[var(--muted)]">Formula sheet</p>
          <button
            type="button"
            aria-label="Close formula sheet"
            className="inline-flex h-11 w-11 items-center justify-center text-lg text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
            onClick={() => setDrawerOpen(false)}
          >
            ×
          </button>
        </div>
        <section className="space-y-3 border-b border-[var(--hairline)] pb-4" aria-label="Pin curriculum topic">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="os-kicker text-[var(--muted)]">Topic pins</h2>
            <span className="font-mono text-[10px] text-[var(--muted)]">{KNOWLEDGE_GRAPH.length} topics</span>
          </div>
          <p className="sr-only">Pin curriculum topic ({KNOWLEDGE_GRAPH.length})</p>
          <input
            type="search"
            value={topicQueryText}
            onChange={(event) => setTopicQueryText(event.target.value)}
            placeholder="Pin a concept..."
            aria-label="Pin a concept"
            className="min-h-11 w-full min-w-0 border-0 border-b border-[var(--hairline)] bg-transparent px-0 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:border-[var(--accent)]"
          />
          <ul className="divide-y divide-[var(--hairline)]">
            {filteredTopics.length === 0 ? (
              <li className="px-3 py-2 text-sm text-[var(--muted)]">No concept matches.</li>
            ) : (
              filteredTopics.map((node) => {
                const status = getNodeStatus(node.id, state.mastery);
                const repair = repairIds.has(node.id);
                const tone = repair
                  ? "text-[var(--warn)]"
                  : status === "locked"
                    ? "text-[var(--muted)]"
                    : status === "available" || status === "learning"
                      ? "text-[var(--cyan)]"
                      : "text-[var(--ink)]";
                const badge = repair ? "REPAIR" : status === "locked" ? "LOCKED" : status === "mastered" ? "CHARTED" : "FRONTIER";
                const isPinned = pinnedId === node.id;
                return (
                  <li
                    key={node.id}
                    className={`flex min-w-0 items-center justify-between gap-2 px-2 py-1.5 ${
                      isPinned ? "bg-[color-mix(in_srgb,var(--accent)_12%,transparent)]" : ""
                    }`}
                  >
                    <span className={`min-w-0 truncate text-sm ${tone}`}>{node.shortTitle}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className={`font-mono text-[10px] ${tone}`}>{badge}</span>
                      <button
                        type="button"
                        aria-pressed={isPinned}
                        aria-label={isPinned ? `PINNED ${node.shortTitle}` : `PIN ${node.shortTitle}`}
                        className={
                          isPinned
                            ? "inline-flex min-h-11 items-center font-mono text-[10px] text-[var(--cyan)] outline-none focus-visible:shadow-[var(--focus-ring)]"
                            : "inline-flex min-h-11 items-center font-mono text-[10px] text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
                        }
                        onClick={() => setPinnedId(isPinned ? null : node.id)}
                      >
                        {isPinned ? "PINNED" : "PIN"}
                      </button>
                    </span>
                  </li>
                );
              })
            )}
          </ul>
        </section>

        <section className="space-y-3" aria-label="Pinned formulas">
          <h2 className="os-kicker text-[var(--muted)]">Pinned formula</h2>
          {references.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">This topic has no stored formula yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--hairline)]">
              {references.map((card) => (
                <li key={card.id} className="min-w-0 overflow-x-auto border-l-2 border-[var(--accent)] py-3 pl-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">{card.label}</p>
                  <FormulaClauses
                    formula={card.formula}
                    className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1.5 text-sm text-[var(--ink)]"
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
      ) : null}
      </div>
    </div>
  );
}
