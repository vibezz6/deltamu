"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MathText } from "@/features/stem/desk/StemMath";
import { getFrontierNodes, getNode } from "./graph";
import {
  generateMentorBriefing,
  toPlainMath,
  type MentorCitedNode,
  type MentorSuggestedAction,
} from "./mentorEngine";
import { useOptionalDeltaMuContext } from "./DeltaMuContext";
import { activeMistakeSlips } from "./storage";
import type { DeltaMuState } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";

const THREAD_KEY = "deltamu.mentor.thread.v1";

const QUICK_PROMPTS = [
  "Diagnose my weak spots",
  "Explain my next frontier topic",
  "Fastest path to Calculus I",
  "Worked example for Point-Slope",
] as const;

const TAP =
  "inline-flex min-h-11 items-center border border-[var(--hairline)] bg-[var(--bg)] px-3 text-left text-sm text-[var(--ink)] outline-none hover:border-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]";

interface ThreadCitedNode extends MentorCitedNode {
  formula: string | null;
}

interface ThreadMessage {
  role: "user" | "mentor";
  text: string;
  citedNodes?: ThreadCitedNode[];
  suggestedActions?: MentorSuggestedAction[];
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
    return parsed.filter(isThreadMessage);
  } catch {
    return [];
  }
}

function isThreadMessage(value: unknown): value is ThreadMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as ThreadMessage;
  return (message.role === "user" || message.role === "mentor") && typeof message.text === "string";
}

export function MentorClient() {
  const context = useOptionalDeltaMuContext();
  const local = useDeltaMuState();
  const { state, ready } = context ?? local;
  const now = ready ? Date.now() : 0;
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setMessages(readThread());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    sessionStorage.setItem(THREAD_KEY, JSON.stringify(messages));
  }, [hydrated, messages]);

  if (!ready) {
    return <div className="min-h-[50vh]" aria-busy="true" />;
  }

  const briefing = generateMentorBriefing(state, now);
  const slips = activeMistakeSlips(state);
  const frontier = getFrontierNodes(state.mastery).slice(0, 5);

  async function transmit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    setQuestion("");
    setError("");
    setPending(true);
    setMessages((current) => [...current, { role: "user", text: toPlainMath(trimmed) }]);
    try {
      const response = await fetch("/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          state,
          ...mentorContext(state),
        }),
      });
      const body = (await response.json()) as {
        ok?: boolean;
        error?: string;
        reply?: string;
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
      setMessages((current) => [
        ...current,
        {
          role: "mentor",
          text: toPlainMath(body.reply ?? ""),
          citedNodes,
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

  return (
    <div className="min-w-0 space-y-4">
      <section className="os-frame os-frame-focal p-4 sm:p-5" aria-label="AI Mentor briefing">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
          AI MENTOR // BRIEFING
        </p>
        <h1 className="mt-2 font-display text-xl text-[var(--ink)]">{toPlainMath(briefing.headline)}</h1>
        <p className="mt-2 max-w-3xl text-sm text-[var(--muted)]">
          <MathText text={toPlainMath(briefing.body)} />
        </p>
        <Link href={briefing.ctaHref} className={`${TAP} mt-3`}>
          {toPlainMath(briefing.ctaLabel)}
        </Link>
      </section>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <section className="os-frame min-w-0 p-4 sm:p-5" aria-label="Research console">
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className={TAP}
                onClick={() => {
                  setQuestion(prompt);
                  void transmit(prompt);
                }}
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="mt-4 max-h-[28rem] space-y-3 overflow-y-auto pr-1" aria-live="polite">
            {messages.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">
                Ask about a topic, a slip, or the path toward calculus. Replies stay inside the curriculum.
              </p>
            ) : (
              messages.map((message, index) => (
                <article
                  key={`${message.role}-${index}`}
                  className="border border-[var(--hairline)] bg-[var(--bg)] p-3"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                    {message.role === "user" ? "Operative" : "Mentor"}
                  </p>
                  <p className="mt-2 text-sm text-[var(--ink)]">
                    <MathText text={toPlainMath(message.text)} />
                  </p>
                  {message.citedNodes && message.citedNodes.length > 0 ? (
                    <ul className="mt-3 space-y-2">
                      {message.citedNodes.map((node) => (
                        <li key={node.id} className="border border-[var(--hairline)] p-3">
                          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                            Cited curriculum node · Tier <span className="tabular">{node.tier}</span>
                          </p>
                          <p className="mt-1 text-sm text-[var(--ink)]">{toPlainMath(node.title)}</p>
                          {node.formula ? (
                            <p className="mt-2 text-sm text-[var(--ink)]">
                              <MathText text={`$$${node.formula}$$`} />
                            </p>
                          ) : null}
                          <Link href={`/session/${node.id}`} className={`${TAP} mt-3`}>
                            Enter Study Studio →
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {message.suggestedActions && message.suggestedActions.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {message.suggestedActions.map((action) => (
                        <Link key={`${action.href}-${action.label}`} href={action.href} className={TAP}>
                          {action.label}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </article>
              ))
            )}
            {pending ? (
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
                Transmitting
              </p>
            ) : null}
            {error ? <p className="text-sm text-[var(--warn)]">{error}</p> : null}
          </div>

          <form
            aria-label="Ask AI Mentor"
            className="mt-4 flex flex-col gap-2 sm:flex-row"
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
              placeholder="Ask a research question"
              className="min-h-11 w-full min-w-0 flex-1 border border-[var(--hairline)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:shadow-[var(--focus-ring)]"
            />
            <button
              type="submit"
              aria-busy={pending || undefined}
              className="inline-flex min-h-11 items-center justify-center bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)] outline-none hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)]"
            >
              {pending ? "Transmitting" : "Transmit"}
            </button>
            <button
              type="button"
              className={TAP}
              onClick={() => {
                setMessages([]);
                setError("");
              }}
            >
              Clear Thread
            </button>
          </form>
        </section>

        <aside className="os-frame min-w-0 p-4" aria-label="Live study context">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
            Open slip diagnostics
          </h2>
          {slips.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--muted)]">0 open slips — trajectory clean</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {slips.slice(0, 6).map((slip) => {
                const node = getNode(slip.nodeId);
                return (
                  <li key={`${slip.nodeId}-${slip.patternId}`} className="border border-[var(--hairline)] p-3">
                    <p className="text-sm text-[var(--ink)]">{node?.title ?? slip.nodeId}</p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      <MathText text={slip.diagnosis} />
                    </p>
                    <Link href={`/session/${slip.nodeId}`} className={`${TAP} mt-2 text-xs`}>
                      Repair slip
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          <h2 className="mt-5 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
            Quick frontier nodes
          </h2>
          <ul className="mt-3 space-y-2">
            {frontier.length === 0 ? (
              <li className="text-sm text-[var(--muted)]">The frontier is clear.</li>
            ) : (
              frontier.map((node) => (
                <li key={node.id}>
                  <Link href={`/session/${node.id}`} className={`${TAP} w-full`}>
                    <span className="tabular mr-2 font-mono text-[10px] text-[var(--muted)]">
                      T{node.tier}
                    </span>
                    <span className="min-w-0 truncate">{node.title}</span>
                  </Link>
                </li>
              ))
            )}
          </ul>
        </aside>
      </div>
    </div>
  );
}
