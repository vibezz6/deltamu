"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
    <ol className="grid min-w-0 gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 p-4 sm:grid-cols-3">
      {steps.map((step, index) => (
        <li key={`${index}-${step.slice(0, 24)}`} className="min-w-0">
          <span className="font-mono text-[10px] tracking-[0.14em] text-[var(--accent-text)]">
            {String(index + 1).padStart(2, "0")}
          </span>
          <p className="mt-1 break-words text-sm leading-relaxed text-[var(--ink)]">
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

function CopyFormulaButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  async function copyFormula() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      try {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        ok = document.execCommand("copy");
        document.body.removeChild(area);
      } catch {
        ok = false;
      }
    }
    if (!ok) return;
    setCopied(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button
      type="button"
      aria-label="Copy formula"
      className="inline-flex min-h-9 shrink-0 items-center rounded-[var(--radius)] px-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] outline-none transition-colors hover:bg-[var(--surface)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
      onClick={() => void copyFormula()}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function FormulaWell({ formula, label }: { formula: string; label: string }) {
  return (
    <div className="min-w-0 overflow-x-auto rounded-[var(--radius)] border-l-2 border-[var(--accent)] bg-[var(--surface-2)] px-4 py-3">
      <FormulaClauses
        formula={formula}
        className="atelier-serif flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-2 text-lg text-[var(--ink)] sm:text-xl"
      />
      <span className="mt-1.5 flex items-center justify-between gap-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">{label}</span>
        <CopyFormulaButton text={formula} />
      </span>
    </div>
  );
}

const MATH_SYMBOLS: { symbol: string; label: string }[] = [
  { symbol: "^", label: "Insert exponent" },
  { symbol: "√", label: "Insert square root" },
  { symbol: "÷", label: "Insert divide" },
  { symbol: "π", label: "Insert pi" },
  { symbol: "≤", label: "Insert less than or equal" },
  { symbol: "∫", label: "Insert integral" },
];

const PILL_SECONDARY =
  "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)]";

const PILL_ACCENT =
  "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-text)] outline-none transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] focus-visible:shadow-[var(--focus-ring)]";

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
  const [railOpen, setRailOpen] = useState(false);
  const [showLocked, setShowLocked] = useState(false);
  const [lastFailed, setLastFailed] = useState<{ text: string; mode: MentorStyleMode } | null>(null);
  const threadRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setMessages(readThread());
    setHydrated(true);
  }, []);

  useEffect(() => {
    const area = textareaRef.current;
    if (!area) return;
    area.style.height = "auto";
    area.style.height = `${Math.min(area.scrollHeight, 120)}px`;
  }, [question]);

  useEffect(() => {
    const pane = threadRef.current;
    if (!pane) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pane.scrollTo({ top: pane.scrollHeight, behavior: reduceMotion ? "auto" : "smooth" });
  }, [messages, pending]);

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

  const topicGroups = useMemo(() => {
    const needle = topicQueryText.trim().toLowerCase();
    const matches = needle
      ? KNOWLEDGE_GRAPH.filter((node) => {
          const haystack = `${node.title} ${node.shortTitle} ${node.id}`.toLowerCase();
          return haystack.includes(needle);
        })
      : KNOWLEDGE_GRAPH;
    const isShownUnlocked = (node: KnowledgeNode) =>
      repairIds.has(node.id) || getNodeStatus(node.id, state.mastery) !== "locked";
    const unlocked = matches.filter(isShownUnlocked);
    const locked = needle || showLocked ? matches.filter((node) => !isShownUnlocked(node)) : [];
    return { unlocked, locked };
  }, [topicQueryText, showLocked, state.mastery, repairIds]);

  function insertSymbol(symbol: string) {
    const area = textareaRef.current;
    const start = area?.selectionStart ?? question.length;
    const end = area?.selectionEnd ?? question.length;
    const next = `${question.slice(0, start)}${symbol}${question.slice(end)}`;
    setQuestion(next);
    window.requestAnimationFrame(() => {
      const node = textareaRef.current;
      if (!node) return;
      node.focus();
      const caret = start + symbol.length;
      node.setSelectionRange(caret, caret);
    });
  }

  async function transmit(
    text: string,
    mode: MentorStyleMode = mentorMode,
    pinId: string | null = pinnedId,
    isRetry = false,
  ) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    setQuestion("");
    setError("");
    setLastFailed(null);
    setPending(true);
    if (!isRetry) {
      const userId = `user-${Date.now()}`;
      setMessages((current) => [...current, { id: userId, role: "user", text: toPlainMath(trimmed) }]);
    }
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
      setLastFailed({ text: trimmed, mode });
    } finally {
      setPending(false);
    }
  }

  if (!ready || !briefing) {
    return <div className="min-h-[50vh]" aria-busy="true" />;
  }

  const activeFrontier = frontier[0];
  const promptChips = chipsFor(mentorMode, focusNode?.title ?? "").slice(0, 3);
  const references = formulaCards(focusNode);
  const workedExample = focusNode?.workedExamples[0] ?? null;
  const focusSlip = slips.find((slip) => slip.nodeId === focusNode?.id) ?? slips[0] ?? null;
  const welcomeNote = codexText(
    `${briefing.headline}. ${briefing.body}`,
    welcomeSteps.map((step) => readableMath(step)),
  );
  const seminarPeers = focusNode ? KNOWLEDGE_GRAPH.filter((node) => node.tier === focusNode.tier) : [];
  const seminarIndex = focusNode ? Math.max(1, seminarPeers.findIndex((node) => node.id === focusNode.id) + 1) : 1;
  const seminarRoman = ROMAN[focusNode?.tier ?? 1] ?? "I";
  const marginalia = focusNode?.calculusBridge ?? focusNode?.idea ?? "";
  const topicCount = topicGroups.unlocked.length + topicGroups.locked.length;

  const renderTopicItem = (node: KnowledgeNode) => {
    const status = getNodeStatus(node.id, state.mastery);
    const repair = repairIds.has(node.id);
    const tone = repair
      ? "text-[var(--warn)]"
      : status === "locked"
        ? "text-[var(--muted)]"
        : status === "available" || status === "learning"
          ? "text-[var(--accent-text)]"
          : "text-[var(--ink)]";
    const badge = repair ? "REPAIR" : status === "locked" ? "LOCKED" : status === "mastered" ? "CHARTED" : "FRONTIER";
    const isPinned = pinnedId === node.id;
    return (
      <li
        key={node.id}
        className={`flex min-w-0 items-center justify-between gap-2 rounded-[var(--radius)] px-2.5 py-1.5 ${
          isPinned ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--surface-2)]"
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
                ? "inline-flex min-h-9 items-center rounded-full bg-[var(--accent)] px-2.5 font-mono text-[10px] text-[var(--accent-fg)] outline-none focus-visible:shadow-[var(--focus-ring)]"
                : "inline-flex min-h-9 items-center rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-[10px] text-[var(--muted)] outline-none hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
            }
            onClick={() => setPinnedId(isPinned ? null : node.id)}
          >
            {isPinned ? "PINNED" : "PIN"}
          </button>
        </span>
      </li>
    );
  };

  return (
    <div className="mx-auto flex min-h-0 w-full min-w-0 max-w-3xl flex-col lg:h-[calc(100dvh-6rem)] lg:max-h-[calc(100dvh-6rem)]">
      {/* Compact Header: Mode tabs + Active topic selector pill */}
      <header className="shrink-0 space-y-3 border-b border-[var(--hairline)] pb-3">
        <div
          role="tablist"
          aria-label="Mentor mode"
          className="flex flex-nowrap items-center gap-x-4 overflow-x-auto whitespace-nowrap sm:gap-x-5"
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
                    ? "inline-flex min-h-10 shrink-0 items-center border-b-2 border-[var(--accent)] text-left text-xs font-medium text-[var(--ink)] outline-none focus-visible:shadow-[var(--focus-ring)] sm:text-sm"
                    : "inline-flex min-h-10 shrink-0 items-center border-b-2 border-transparent text-left text-xs text-[var(--muted)] outline-none transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:text-sm"
                }
                onClick={() => setMentorMode(mode.id)}
              >
                {mode.label}
              </button>
            );
          })}
          <span className="ml-auto inline-flex shrink-0 items-center gap-2 pl-2">
            {messages.length > 0 ? (
              <button
                type="button"
                className="inline-flex min-h-9 shrink-0 items-center rounded-[var(--radius)] px-2.5 text-xs text-[var(--muted)] outline-none transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
                onClick={() => {
                  setMessages([]);
                  setError("");
                  setLastFailed(null);
                }}
              >
                Clear thread
              </button>
            ) : null}
          </span>
        </div>

        {/* Active-topic selector pill + collapsible Formula Sheet trigger */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1 text-xs shadow-[var(--sheet-shadow)]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden />
            <button
              type="button"
              onClick={() => setRailOpen((open) => !open)}
              className="min-w-0 truncate text-left font-medium text-[var(--ink)] outline-none hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)]"
            >
              {pinned ? `Pinned: ${pinned.title}` : `Topic: ${focusNode?.shortTitle ?? "Frontier"}`}
            </button>
            <span className="shrink-0 font-mono text-[10px] text-[var(--muted)]">
              § {seminarRoman}.{seminarIndex}
            </span>
            {pinned ? (
              <button
                type="button"
                aria-label="Remove pinned topic"
                className="ml-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--muted)] outline-none transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
                onClick={() => setPinnedId(null)}
              >
                ×
              </button>
            ) : null}
          </div>

          <button
            type="button"
            aria-expanded={railOpen}
            aria-controls="mentor-formula-drawer"
            aria-label="Formula Sheet"
            className={
              railOpen
                ? "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-3 text-xs font-medium text-[var(--accent-text)] outline-none focus-visible:shadow-[var(--focus-ring)]"
                : "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
            }
            onClick={() => setRailOpen((open) => !open)}
          >
            Formula Sheet
          </button>
        </div>

        {/* Collapsible Reference & Topic Picker Drawer */}
        {railOpen ? (
          <aside
            id="mentor-formula-drawer"
            className="max-h-[46vh] space-y-5 overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-[var(--sheet-shadow)] sm:p-5"
            aria-label="Pinned formula sheet"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--hairline)] pb-2.5">
              <p className="os-kicker text-[var(--muted)]">Context &amp; Reference</p>
              <button
                type="button"
                aria-label="Close formula sheet"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base text-[var(--muted)] outline-none transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
                onClick={() => setRailOpen(false)}
              >
                ×
              </button>
            </div>

            {focusSlip ? (
              <section
                aria-label="Active slip diagnosis"
                className="space-y-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--warn)]">
                  Active slip diagnosis
                </p>
                <p className="text-sm leading-relaxed text-[var(--ink)]">
                  <MathText text={inlineMathCopy(focusSlip.diagnosis)} />
                </p>
                <Link
                  href="/session/slips"
                  className="inline-flex min-h-9 items-center text-xs font-medium text-[var(--accent-text)] underline underline-offset-4"
                >
                  Repair Slip →
                </Link>
              </section>
            ) : null}

            <div className="grid gap-5 md:grid-cols-2">
              <section className="space-y-2.5" aria-label="Pinned formulas">
                <h2 className="os-kicker text-[var(--muted)]">Key formula</h2>
                {references.length === 0 ? (
                  <p className="text-sm text-[var(--muted)]">This topic has no stored formula yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {references.map((card) => (
                      <li
                        key={card.id}
                        className="min-w-0 overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="min-w-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                            {card.label}
                          </p>
                          <CopyFormulaButton text={card.formula} />
                        </div>
                        <FormulaClauses
                          formula={card.formula}
                          className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1.5 text-base text-[var(--ink)]"
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {workedExample ? (
                <section className="space-y-2.5" aria-label="Worked example">
                  <h2 className="os-kicker text-[var(--muted)]">Worked example</h2>
                  <p className="text-sm font-medium leading-relaxed text-[var(--ink)]">
                    <MathText text={inlineMathCopy(workedExample.prompt)} />
                  </p>
                  <ol className="space-y-2">
                    {workedExample.steps.slice(0, 3).map((step, index) => (
                      <li key={`${index}-${step.slice(0, 24)}`} className="flex min-w-0 gap-2.5">
                        <span className="shrink-0 font-mono text-[10px] leading-5 tracking-[0.14em] text-[var(--accent-text)]">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <p className="min-w-0 break-words text-sm leading-relaxed text-[var(--ink)]">
                          <MathText text={inlineMathCopy(step)} />
                        </p>
                      </li>
                    ))}
                  </ol>
                </section>
              ) : null}
            </div>

            <section className="space-y-2.5 border-t border-[var(--hairline)] pt-4" aria-label="Pin curriculum topic">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="os-kicker text-[var(--muted)]">Topic pins</h2>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[10px] text-[var(--muted)]">
                    {`${topicCount} ${topicCount === 1 ? "topic" : "topics"}`}
                  </span>
                  <button
                    type="button"
                    aria-pressed={showLocked}
                    className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] underline underline-offset-4 outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
                    onClick={() => setShowLocked((value) => !value)}
                  >
                    {showLocked ? "Unlocked only" : "Show locked syllabus"}
                  </button>
                </div>
              </div>
              <p className="sr-only">Pin curriculum topic ({KNOWLEDGE_GRAPH.length})</p>
              <input
                type="search"
                value={topicQueryText}
                onChange={(event) => setTopicQueryText(event.target.value)}
                placeholder="Pin a concept..."
                aria-label="Pin a concept"
                className="min-h-10 w-full min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:bg-[var(--surface)]"
              />
              {topicGroups.unlocked.length + topicGroups.locked.length === 0 ? (
                <p className="px-2 py-2 text-sm text-[var(--muted)]">No concept matches.</p>
              ) : (
                <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                  <ul className="space-y-1">{topicGroups.unlocked.map(renderTopicItem)}</ul>
                  {topicGroups.locked.length > 0 ? (
                    <>
                      <p className="pt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                        Locked
                      </p>
                      <ul className="space-y-1">{topicGroups.locked.map(renderTopicItem)}</ul>
                    </>
                  ) : null}
                </div>
              )}
            </section>
          </aside>
        ) : null}
      </header>

      {/* Single-column calm conversation stream */}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="Research thread">
        <div ref={threadRef} id="mentor-thread" className="min-h-0 min-w-0 flex-1 overflow-y-auto py-5">
          <div className="min-w-0 space-y-5" aria-live="polite">
            {/* Initial Briefing Card */}
            <article className="min-w-0 space-y-4 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] sm:p-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                Δμ Mentor · {activeFrontier ? "Frontier briefing" : "Day 1 briefing"}
              </p>
              <h1 className="atelier-serif text-2xl tracking-tight text-[var(--ink)] sm:text-3xl">
                {toPlainMath(briefing.headline)}
              </h1>
              <p className="text-sm leading-relaxed text-[var(--ink)]">
                <MathText text={inlineMathCopy(briefing.body)} />
              </p>
              {marginalia ? (
                <blockquote className="rounded-[var(--radius)] border-l-2 border-[var(--accent)] bg-[var(--surface-2)] px-4 py-3">
                  <p className="atelier-serif text-base italic leading-relaxed text-[var(--ink)]">
                    <MathText text={inlineMathCopy(marginalia)} />
                  </p>
                </blockquote>
              ) : null}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link href={focusNode ? `/session/${focusNode.id}` : briefing.ctaHref} className={PILL_ACCENT}>
                  {focusNode ? `Practice ${focusNode.shortTitle} →` : `${toPlainMath(briefing.ctaLabel)} →`}
                </Link>
                {savedIds.includes("briefing") ? (
                  <Link href="/notebook?tab=journal" className={PILL_SECONDARY}>
                    Saved to Codex · Field Journal
                  </Link>
                ) : (
                  <button
                    type="button"
                    aria-pressed={false}
                    className={PILL_SECONDARY}
                    onClick={() => {
                      const body = welcomeNote.trim();
                      if (!body) return;
                      saveNote(body, null, focusNode?.id ?? null);
                      setSavedIds((current) => [...current, "briefing"]);
                    }}
                  >
                    ★ Save to Codex
                  </button>
                )}
              </div>
            </article>

            {/* Conversation Messages */}
            {messages.map((message) => {
              if (message.role === "user") {
                return (
                  <article
                    key={message.id}
                    className="ml-auto min-w-0 max-w-[85%] rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-3"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                      You
                    </p>
                    <p className="atelier-serif mt-1 text-base leading-relaxed break-words text-[var(--ink)]">
                      <MathText text={toPlainMath(message.text)} />
                    </p>
                  </article>
                );
              }

              const primaryCited = message.citedNodes?.[0];
              const primaryNode = primaryCited ? getNode(primaryCited.id) : focusNode;
              const practiceHref = primaryNode
                ? `/session/${primaryNode.id}`
                : message.suggestedActions?.[0]?.href ?? "/today";
              const practiceLabel = primaryNode
                ? `Practice ${primaryNode.shortTitle} →`
                : message.suggestedActions?.[0]?.label ?? "Practice topic →";
              const isSaved = savedIds.includes(message.id);

              return (
                <article
                  key={message.id}
                  className="min-w-0 space-y-4 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] sm:p-6"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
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

                  {/* Capped to at most 3 clean follow-up pills */}
                  <div className="flex flex-wrap items-center gap-2 pt-1" aria-label="Quick follow-up actions">
                    <button
                      type="button"
                      className={PILL_SECONDARY}
                      onClick={() => {
                        setMentorMode("socratic");
                        void transmit("Show a smaller hint", "socratic");
                      }}
                    >
                      Smaller hint
                    </button>

                    {isSaved ? (
                      <Link href="/notebook?tab=journal" className={PILL_SECONDARY}>
                        Saved to Codex · Journal
                      </Link>
                    ) : (
                      <button
                        type="button"
                        aria-pressed={false}
                        className={PILL_SECONDARY}
                        onClick={() => {
                          const body = codexText(message.text, message.derivationSteps).trim();
                          if (!body) return;
                          saveNote(body, null, message.citedNodes?.[0]?.id ?? focusNode?.id ?? null);
                          setSavedIds((current) => [...current, message.id]);
                        }}
                      >
                        ★ Save to Codex
                      </button>
                    )}

                    <Link href={practiceHref} className={PILL_ACCENT}>
                      {practiceLabel}
                    </Link>
                  </div>
                </article>
              );
            })}

            {pending ? (
              <p
                role="status"
                className="flex items-center gap-2 px-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)] motion-reduce:animate-none"
                />
                Δμ Mentor · Thinking…
              </p>
            ) : null}

            {error ? (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--warn)]/40 bg-[var(--surface)] px-4 py-3 shadow-[var(--sheet-shadow)]"
              >
                <p className="min-w-0 flex-1 text-sm text-[var(--warn)]">{error}</p>
                {lastFailed ? (
                  <button
                    type="button"
                    className="inline-flex min-h-9 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:shadow-[var(--focus-ring)]"
                    onClick={() => void transmit(lastFailed.text, lastFailed.mode, pinnedId, true)}
                  >
                    Retry
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        {/* Calm Bottom Composer */}
        <div className="shrink-0 space-y-2.5 border-t border-[var(--hairline)] pt-3 pb-2">
          {messages.length === 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {promptChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className="inline-flex min-h-9 max-w-full items-center rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-1.5 text-left text-xs break-words text-[var(--muted)] outline-none transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
                  onClick={() => {
                    setQuestion(chip);
                    void transmit(chip);
                  }}
                >
                  {chip}
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div role="group" aria-label="Math symbols" className="flex flex-wrap items-center gap-1">
              {MATH_SYMBOLS.map((entry) => (
                <button
                  key={entry.symbol}
                  type="button"
                  aria-label={entry.label}
                  title={entry.label}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] text-sm text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface-2)] focus-visible:shadow-[var(--focus-ring)]"
                  onClick={() => insertSymbol(entry.symbol)}
                >
                  {entry.symbol}
                </button>
              ))}
            </div>
            <p className="hidden text-[11px] text-[var(--muted)] sm:block">
              Enter to send · Shift+Enter for newline
            </p>
          </div>

          <form
            aria-label="Ask AI Mentor"
            className="flex min-w-0 items-end gap-2 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-2 shadow-[var(--sheet-shadow)] transition-colors focus-within:border-[var(--accent)]"
            onSubmit={(event) => {
              event.preventDefault();
              void transmit(question);
            }}
          >
            <label htmlFor="mentor-question" className="sr-only">
              Ask AI Mentor
            </label>
            <textarea
              ref={textareaRef}
              id="mentor-question"
              name="question"
              rows={1}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void transmit(question);
                }
              }}
              placeholder="Ask the mentor…"
              className="atelier-field max-h-[120px] min-h-10 w-full min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-2.5 py-2 text-sm leading-6 text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
            />
            <button
              type="submit"
              aria-busy={pending || undefined}
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)] outline-none transition-colors hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)]"
            >
              Send<span aria-hidden="true">→</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
