"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { formatRelativeTime } from "@/lib/relativeTime";
import { reflectLibrary } from "@/features/prep/reflectLibrary";
import {
  deleteNote,
  exportNotesJson,
  pinNote,
  readNotes,
  readPins,
  saveNote,
  unpin,
  updateNote,
  type StudyNote,
  type StudyPin,
} from "@/features/prep/study";
import { PREP_TRACK_A } from "@/features/stem/prep";
import { getNodeStatus, getPrerequisites, KNOWLEDGE_GRAPH, TIER_LABELS } from "@/features/deltamu/graph";
import { activeMistakeSlips } from "@/features/deltamu/storage";
import { getRecentQuizMissedNodeIds } from "@/features/deltamu/taskFeed";
import { MathText } from "@/features/stem/desk/StemMath";
import { ALL_TIERS, type KnowledgeNode, type MasteryStatus, type MathTier } from "@/features/deltamu/types";
import { useDeltaMuState } from "@/features/deltamu/useDeltaMuState";

type CodexTab = "theorems" | "notes";

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

function formulaText(node: KnowledgeNode): string {
  if (!node.formula) return node.idea;
  return node.formula.includes("$") ? node.formula : `$${node.formula}$`;
}

function answerMath(answer: string): string {
  if (answer.includes("$")) return answer;
  if (/[\\^_{}]/.test(answer)) return `$${answer}$`;
  return answer;
}

function downloadFile(filename: string, contents: string, type: string) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function notesMarkdown(notes: StudyNote[]): string {
  const lines = ["# Field Journal", ""];
  for (const note of notes) {
    const topic = note.topicId ? KNOWLEDGE_GRAPH.find((node) => node.id === note.topicId)?.title : "";
    lines.push(`## ${new Date(note.createdAt).toISOString()}`);
    if (topic) lines.push(`Topic: ${topic}`);
    if (note.slug) lines.push(`Sitting: ${note.slug}`);
    lines.push("", note.text, "");
  }
  return lines.join("\n");
}

function IndexMarker({ kind }: { kind: "repair" | "horizon" | "charted" | "open" }) {
  if (kind === "horizon") {
    return <span className="inline-block h-2 w-2 shrink-0 rotate-45 bg-[var(--violet)]" aria-hidden />;
  }
  const tone =
    kind === "repair" ? "bg-[var(--warn)]" : kind === "charted" ? "bg-[var(--cyan)]" : "bg-[var(--muted)]";
  return <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${tone}`} aria-hidden />;
}

export function NotebookClient() {
  const { state } = useDeltaMuState();
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [pins, setPins] = useState<StudyPin[]>([]);
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [tab, setTab] = useState<CodexTab>("theorems");
  const [tier, setTier] = useState<"all" | MathTier>("all");
  const [showCharted, setShowCharted] = useState(false);
  const [showHorizon, setShowHorizon] = useState(false);
  const [selectedId, setSelectedId] = useState("place-value");
  const [topicId, setTopicId] = useState("");
  const [focusDraft, setFocusDraft] = useState(false);

  useEffect(() => {
    setNotes(readNotes());
    setPins(readPins());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!focusDraft || tab !== "notes") return;
    document.getElementById("notebook-draft")?.focus();
    setFocusDraft(false);
  }, [focusDraft, tab]);

  const repairIds = useMemo(() => {
    const ids = new Set(getRecentQuizMissedNodeIds(state));
    for (const slip of activeMistakeSlips(state)) ids.add(slip.nodeId);
    return ids;
  }, [state]);

  const needle = query.trim().toLowerCase();
  const theorems = KNOWLEDGE_GRAPH.filter((node) => {
    const status = getNodeStatus(node.id, state.mastery);
    const charted = status !== "locked";
    const horizon = status === "locked";
    if (showCharted && !showHorizon && !charted) return false;
    if (showHorizon && !showCharted && !horizon) return false;
    if (tier !== "all" && node.tier !== tier) return false;
    if (!needle) return true;
    const haystack = `${node.title} ${node.shortTitle} ${node.idea} ${node.formula ?? ""} ${node.calculusBridge ?? ""}`.toLowerCase();
    return haystack.includes(needle);
  });
  const selected = theorems.find((node) => node.id === selectedId) ?? theorems[0] ?? null;

  const visibleNotes = tab === "notes" && needle
    ? notes.filter((note) => {
        const topic = note.topicId ? KNOWLEDGE_GRAPH.find((node) => node.id === note.topicId)?.title ?? "" : "";
        return (
          note.text.toLowerCase().includes(needle) ||
          topic.toLowerCase().includes(needle) ||
          (note.slug ?? "").toLowerCase().includes(needle)
        );
      })
    : notes;

  function save() {
    const text = draft.trim();
    if (!text) return;
    saveNote(text, null, topicId || null);
    setNotes(readNotes());
    setDraft("");
  }

  function pinFormula(nodeId: string) {
    const node = KNOWLEDGE_GRAPH.find((item) => item.id === nodeId);
    if (!node) return;
    const text = node.formula ? `${node.formula} — ${node.idea}` : node.idea;
    saveNote(text, null, node.id);
    setNotes(readNotes());
    setQuery("");
    setTab("notes");
  }

  function togglePin(note: StudyNote) {
    const existing = readPins().find((pin) => pin.kind === "note" && pin.noteId === note.id);
    if (existing) unpin(existing.id);
    else pinNote(note);
    setPins(readPins());
  }

  function exportStamp() {
    return new Date().toISOString().slice(0, 10);
  }

  if (!ready) {
    return (
      <div className="w-full min-w-0" aria-busy="true">
        <h1 className="font-display text-xl font-semibold tracking-tight text-[var(--ink)]">
          Discovery Archive
          <span className="sr-only"> Mathematical Codex Sitting notes</span>
        </h1>
      </div>
    );
  }

  let chartedCount = 0;
  let horizonCount = 0;
  for (const node of KNOWLEDGE_GRAPH) {
    if (getNodeStatus(node.id, state.mastery) === "locked") horizonCount += 1;
    else chartedCount += 1;
  }
  const repairCount = KNOWLEDGE_GRAPH.filter((node) => repairIds.has(node.id)).length;

  return (
    <div className="min-w-0 w-full">
      <h1 className="sr-only">
        Discovery Archive
        <span> Mathematical Codex Sitting notes</span>
      </h1>

      <div className="grid min-w-0 lg:grid-cols-[270px_minmax(0,1fr)] lg:divide-x lg:divide-[var(--hairline)]">
        <aside className="min-w-0 space-y-5 pr-0 lg:pr-7">
          <div className="space-y-3">
            <p className="os-kicker text-[var(--muted)]">Discovery archive · {KNOWLEDGE_GRAPH.length} theorems</p>
            <div role="tablist" aria-label="Codex views" className="flex min-w-0 flex-col items-start gap-1">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "theorems"}
            onClick={() => setTab("theorems")}
            className={
              tab === "theorems"
                ? "inline-flex min-h-11 items-center text-left text-sm font-medium text-[var(--ink)] underline decoration-[var(--accent)] underline-offset-4"
                : "inline-flex min-h-11 items-center text-left text-sm text-[var(--muted)]"
            }
          >
            Discovery Archive ({KNOWLEDGE_GRAPH.length})
            <span className="sr-only"> Discovered Theorems &amp; Formulas</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "notes"}
            onClick={() => setTab("notes")}
            className={
              tab === "notes"
                ? "inline-flex min-h-11 items-center text-left text-sm font-medium text-[var(--ink)] underline decoration-[var(--accent)] underline-offset-4"
                : "inline-flex min-h-11 items-center text-left text-sm text-[var(--muted)]"
            }
          >
            Field Journal
            <span className="sr-only"> Personal Study Notes</span>
          </button>
        </div>
          </div>

          <div role="group" aria-label="Codex tier" className="flex max-w-full flex-wrap items-center gap-x-2 gap-y-1">
          <button
            type="button"
            aria-pressed={tier === "all"}
            aria-label="All tiers"
            onClick={() => setTier("all")}
            className={
              tier === "all"
                ? "inline-flex min-h-10 items-center px-1.5 text-xs font-semibold text-[var(--ink)] underline decoration-[var(--accent)]"
                : "inline-flex min-h-10 items-center px-1.5 text-xs text-[var(--muted)]"
            }
          >
            All
          </button>
          {ALL_TIERS.map((item) => (
            <span key={item} className="inline-flex items-center">
              <span className="text-[var(--hairline)]" aria-hidden>
                ·
              </span>
              <button
                type="button"
                aria-pressed={tier === item}
                aria-label={`Codex tier ${item}`}
                onClick={() => setTier(item)}
            className={
              tier === item
                ? "tabular inline-flex min-h-10 min-w-8 items-center justify-center px-0.5 text-xs font-semibold text-[var(--accent)]"
                : "tabular inline-flex min-h-10 min-w-8 items-center justify-center px-0.5 text-xs text-[var(--muted)]"
            }
          >
            {tier === item ? `[${ROMAN[item]}]` : ROMAN[item]}
          </button>
            </span>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2 border-y border-[var(--hairline)] py-3 font-mono text-[11px]">
          <button
            type="button"
            aria-pressed={showCharted}
            aria-label="Charted"
            onClick={() => setShowCharted((value) => !value)}
            className="inline-flex min-h-10 items-center text-left text-[var(--ok)]"
          >
            <span aria-hidden>Charted {String(chartedCount).padStart(2, "0")}</span>
          </button>
          <p className="inline-flex min-h-10 items-center justify-center text-[var(--ochre)]">
            Repair {String(repairCount).padStart(2, "0")}
          </p>
          <button
            type="button"
            aria-pressed={showHorizon}
            aria-label="Horizon"
            onClick={() => setShowHorizon((value) => !value)}
            className="inline-flex min-h-10 items-center justify-end text-[var(--accent)]"
          >
            <span aria-hidden>Horizon {String(horizonCount).padStart(2, "0")}</span>
          </button>
        </div>

        <div>
          <label htmlFor="notebook-search" className="sr-only">
            Search notes
          </label>
          <input
            id="notebook-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search the codex"
            className="min-h-11 w-full min-w-0 border-0 border-b border-[var(--hairline)] bg-transparent px-0 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:border-[var(--accent)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-[0.08em] text-[var(--muted)]">
          <button
            type="button"
            onClick={() => downloadFile(`prep-notes-${exportStamp()}.md`, notesMarkdown(notes), "text/markdown")}
            className="inline-flex min-h-10 items-center underline underline-offset-4"
          >
            Export MD
          </button>
          <span aria-hidden>·</span>
          <button
            type="button"
            onClick={() => downloadFile(`prep-notes-${exportStamp()}.json`, exportNotesJson(), "application/json")}
            className="inline-flex min-h-10 items-center underline underline-offset-4"
          >
            Export JSON
          </button>
        </div>

        <div className="min-w-0">
          <p className="os-kicker border-b border-[var(--hairline)] pb-2 text-[var(--muted)]">Field-note index</p>
          <div className="max-h-80 min-w-0 overflow-y-auto lg:max-h-[46vh]">
              {theorems.length === 0 ? (
                <p className="p-4 text-sm text-[var(--muted)]">No theorems match that filter.</p>
              ) : (
                ALL_TIERS.filter((item) => theorems.some((node) => node.tier === item)).map((item) => (
                  <div key={item}>
                    <p className="border-b border-[var(--hairline)] px-3 py-2 font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">
                      TIER {ROMAN[item]} · {TIER_LABELS[item].title.replace(/^Tier \d+ · /, "")}
                    </p>
                    <ul>
                      {theorems
                        .filter((node) => node.tier === item)
                        .map((node) => {
                          const status = getNodeStatus(node.id, state.mastery);
                          const repair = repairIds.has(node.id);
                          const kind = repair
                            ? "repair"
                            : status === "locked"
                              ? "horizon"
                              : status === "mastered"
                                ? "charted"
                                : "open";
                          const current = selected?.id === node.id;
                          return (
                            <li key={node.id} className="border-b border-[var(--hairline)]">
                              <button
                                type="button"
                                aria-label={node.title}
                                aria-current={current ? "true" : undefined}
                                onClick={() => {
                                  setSelectedId(node.id);
                                  setTopicId(node.id);
                                  setTab("theorems");
                                }}
                                className={`flex min-h-11 w-full min-w-0 items-center gap-2 border-l-2 py-2 pl-3 text-left ${
                                  current
                                    ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]"
                                    : "border-transparent"
                                }`}
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <IndexMarker kind={kind} />
                                  <span className="min-w-0 break-words text-sm text-[var(--ink)]">{node.shortTitle}</span>
                                </span>
                                <span
                                  className={`shrink-0 font-mono text-[10px] ${
                                    repair
                                      ? "text-[var(--warn)]"
                                      : status === "locked"
                                        ? "text-[var(--violet)]"
                                        : "text-[var(--muted)]"
                                  }`}
                                >
                                  {repair ? "REPAIR" : status === "locked" ? "LOCKED" : ROMAN[item]}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                    </ul>
                  </div>
                ))
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setTab("notes");
                setFocusDraft(true);
              }}
              className="inline-flex min-h-11 items-center text-sm text-[var(--accent)] underline underline-offset-4"
            >
              + New Field Note
            </button>
          </div>
        </aside>

        {tab === "theorems" ? (
          <section className="min-w-0 space-y-7 pt-8 pl-0 lg:pt-0 lg:pl-10" aria-label="Theorem monograph">
            {selected ? (
              <Monograph
                node={selected}
                status={getNodeStatus(selected.id, state.mastery)}
                repair={repairIds.has(selected.id)}
                onSelect={(id) => {
                  setSelectedId(id);
                  setTopicId(id);
                  setTier("all");
                  setShowCharted(false);
                  setShowHorizon(false);
                }}
                onPin={() => pinFormula(selected.id)}
              />
            ) : (
              <p className="p-4 text-sm text-[var(--muted)]">No theorems match that filter.</p>
            )}
            <FieldComposer
              layout="strip"
              notes={notes}
              pins={pins}
              draft={draft}
              setDraft={setDraft}
              topicId={topicId}
              setTopicId={setTopicId}
              onSave={save}
              editingId={editingId}
              editDraft={editDraft}
              setEditDraft={setEditDraft}
              onEdit={(note) => {
                setEditDraft(note.text);
                setEditingId(note.id);
              }}
              onCancel={() => setEditingId(null)}
              onUpdate={(id) => {
                setNotes(updateNote(id, editDraft));
                setEditingId(null);
              }}
              onDelete={(id) => setNotes(deleteNote(id))}
              onTogglePin={togglePin}
              showPrompts={false}
            />
          </section>
        ) : (
          <section className="min-w-0 space-y-7 pt-8 pl-0 lg:pt-0 lg:pl-10" aria-label="Field journal">
          <FieldComposer
            layout="split"
            notes={visibleNotes}
            pins={pins}
            draft={draft}
            setDraft={setDraft}
            topicId={topicId}
            setTopicId={setTopicId}
            onSave={save}
            editingId={editingId}
            editDraft={editDraft}
            setEditDraft={setEditDraft}
            onEdit={(note) => {
              setEditDraft(note.text);
              setEditingId(note.id);
            }}
            onCancel={() => setEditingId(null)}
            onUpdate={(id) => {
              setNotes(updateNote(id, editDraft));
              setEditingId(null);
            }}
            onDelete={(id) => setNotes(deleteNote(id))}
            onTogglePin={togglePin}
            showPrompts
          />
          </section>
        )}
      </div>
    </div>
  );
}

function Monograph({
  node,
  status,
  repair,
  onSelect,
  onPin,
}: {
  node: KnowledgeNode;
  status: MasteryStatus;
  repair: boolean;
  onSelect: (id: string) => void;
  onPin: () => void;
}) {
  const locked = status === "locked";
  const eyebrow = repair ? "REPAIR" : locked ? "HORIZON" : status === "mastered" ? "CHARTED" : "OPEN";
  const bridge = node.calculusBridge ?? node.idea;
  const example = node.workedExamples[0];
  const prereqs = getPrerequisites(node.id);
  const peers = KNOWLEDGE_GRAPH.filter((item) => item.tier === node.tier);
  const index = Math.max(1, peers.findIndex((item) => item.id === node.id) + 1);
  const tierName = TIER_LABELS[node.tier].title.replace(/^Tier \d+ · /, "");

  return (
    <div className="min-w-0 space-y-7">
      <div className="flex flex-wrap items-baseline justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
        <span>Theorem</span>
        <span>
          § {ROMAN[node.tier]}.{index} · {tierName}
          {eyebrow === "HORIZON" || eyebrow === "REPAIR" ? ` · ${eyebrow}` : ""}
        </span>
      </div>
      <h2 className="atelier-serif break-words text-4xl leading-[1.06] tracking-tight text-[var(--ink)] sm:text-[3.25rem]">
        {node.title}
      </h2>

      <div className="overflow-x-auto border-y border-[var(--hairline)] py-7 text-center text-[var(--ink)]">
        <div className="atelier-serif text-2xl sm:text-3xl">
          <MathText text={formulaText(node)} />
        </div>
      </div>

      {locked ? (
        <p className="text-sm text-[var(--muted)]">
          This concept stays on the horizon until every prerequisite below is charted.
        </p>
      ) : null}

      <blockquote className="border-l-2 border-[var(--ochre)] py-1 pl-5">
        <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--ochre)]">WHY CALCULUS NEEDS THIS</p>
        <div className="atelier-serif mt-2 max-w-full overflow-x-auto text-lg italic leading-relaxed text-[var(--ink)]">
          <MathText text={bridge} />
        </div>
      </blockquote>

      <div className="grid min-w-0 items-start gap-6 md:grid-cols-2">
        <div className="min-w-0">
          <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">WORKED INTUITION</p>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">
            <MathText text={node.idea} />
          </p>
          <ol className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--muted)]">
            {example.steps.map((step, stepIndex) => (
              <li key={`${stepIndex}-${step.slice(0, 24)}`} className="max-w-full overflow-x-auto">
                <MathText text={step} />
              </li>
            ))}
          </ol>
        </div>
        <div className="min-w-0 border border-[var(--hairline)] bg-[var(--surface)] p-4">
          <p className="text-sm font-medium text-[var(--ink)]">{example.title}</p>
          <div className="mt-3 max-w-full overflow-x-auto text-sm text-[var(--ink)]">
            <MathText text={example.prompt} />
          </div>
          <div className="mt-3 max-w-full overflow-x-auto text-sm text-[var(--ink)]">
            <MathText text={answerMath(example.answer)} />
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-wrap gap-x-4 gap-y-2">
        {prereqs.length === 0 ? (
          <span className="text-xs text-[var(--muted)]">No prerequisites</span>
        ) : locked ? (
          prereqs.map((prereq) => (
            <Link
              key={prereq.id}
              href={`/session/${prereq.id}`}
              className="inline-flex min-h-10 max-w-full items-center text-sm text-[var(--accent)] underline underline-offset-4"
            >
              <span className="break-words">{prereq.title}</span>
            </Link>
          ))
        ) : (
          prereqs.map((prereq) => (
            <button
              key={prereq.id}
              type="button"
              onClick={() => onSelect(prereq.id)}
              className="inline-flex min-h-10 max-w-full items-center text-sm text-[var(--accent)] underline underline-offset-4"
            >
              <span className="break-words">{prereq.title}</span>
            </button>
          ))
        )}
      </div>

      <div className="flex flex-wrap items-center gap-6">
        {locked ? null : (
          <Link
            href={`/session/${node.id}`}
            className="inline-flex min-h-11 items-center font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent)] underline underline-offset-4"
          >
            Launch Study Studio →
          </Link>
        )}
        <Link
          href={`/mentor?topic=${node.id}`}
          className="inline-flex min-h-11 items-center font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink)] underline underline-offset-4"
        >
          Ask AI Mentor
        </Link>
        {locked ? null : (
          <button
            type="button"
            onClick={onPin}
            className="inline-flex min-h-11 items-center font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] underline underline-offset-4"
          >
            Pin to Notes
          </button>
        )}
      </div>
    </div>
  );
}

function FieldComposer({
  layout,
  notes,
  pins,
  draft,
  setDraft,
  topicId,
  setTopicId,
  onSave,
  editingId,
  editDraft,
  setEditDraft,
  onEdit,
  onCancel,
  onUpdate,
  onDelete,
  onTogglePin,
  showPrompts,
}: {
  layout: "strip" | "split";
  notes: StudyNote[];
  pins: StudyPin[];
  draft: string;
  setDraft: (value: string) => void;
  topicId: string;
  setTopicId: (value: string) => void;
  onSave: () => void;
  editingId: string | null;
  editDraft: string;
  setEditDraft: (value: string) => void;
  onEdit: (note: StudyNote) => void;
  onCancel: () => void;
  onUpdate: (id: string) => void;
  onDelete: (id: string) => void;
  onTogglePin: (note: StudyNote) => void;
  showPrompts: boolean;
}) {
  return (
    <div className={layout === "strip" ? "border-t border-[var(--hairline)] pt-7" : "min-w-0"}>
      <p className="os-kicker text-[var(--muted)]">
        Field journal · {notes.length} {notes.length === 1 ? "note" : "notes"} · Live KaTeX
      </p>
      <div className="mt-4 grid min-w-0 gap-6 md:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor="notebook-draft" className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
            New note
          </label>
          <textarea
            id="notebook-draft"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={layout === "split" ? 6 : 3}
            placeholder="One line from today's sitting…"
            className="mt-2 w-full min-w-0 border border-[var(--hairline)] bg-[var(--surface)] p-3 text-[15px] leading-relaxed text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          />
        </div>
        <div className="min-w-0" aria-label="Note preview" role="region">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Preview</p>
          <div className="mt-2 min-h-11 overflow-x-auto border border-[var(--hairline)] bg-[var(--surface)] p-4 text-sm text-[var(--ink)]">
            <MathText text={draft.trim() ? draft : "Preview appears as you write."} />
          </div>
        </div>
      </div>

      <div className="mt-3 flex min-w-0 flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1">
          <label htmlFor="note-topic" className="font-mono text-[10px] tracking-[0.12em] text-[var(--muted)]">
            Topic
          </label>
          <select
            id="note-topic"
            value={topicId}
            onChange={(event) => setTopicId(event.target.value)}
            className="mt-1 min-h-11 w-full min-w-0 border border-[var(--hairline)] bg-[var(--sunken)] px-2 text-sm text-[var(--ink)]"
          >
            <option value="">Untagged</option>
            {KNOWLEDGE_GRAPH.map((node) => (
              <option key={node.id} value={node.id}>
                {node.shortTitle}
              </option>
            ))}
          </select>
        </div>
        <Button onClick={onSave} disabled={!draft.trim()}>
          Save note
        </Button>
      </div>

      {showPrompts ? (
        <details className="mt-4 border border-[var(--hairline)] p-3">
          <summary className="cursor-pointer text-sm font-medium text-[var(--ink)]">Reflect prompts · Track A</summary>
          <ul className="mt-3 space-y-2">
            {reflectLibrary().map((entry) => (
              <li key={entry.slug}>
                <button
                  type="button"
                  onClick={() => setDraft(`${entry.prompt}\n\n(Sitting ${entry.n} · ${entry.title})`)}
                  className="block min-h-11 w-full border border-[var(--hairline)] bg-[var(--sunken)] px-3 py-2 text-left text-sm text-[var(--muted)]"
                >
                  <span className="font-mono text-[11px] text-[var(--accent)]">{entry.n}</span> {entry.prompt}
                </button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {notes.length === 0 ? (
        <p className="mt-4 text-sm text-[var(--muted)]">Nothing here yet.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {notes.map((note) => {
            const pinned = pins.some((pin) => pin.kind === "note" && pin.noteId === note.id);
            const topic = note.topicId ? KNOWLEDGE_GRAPH.find((node) => node.id === note.topicId) : undefined;
            const sitting = note.slug ? PREP_TRACK_A.find((entry) => entry.slug === note.slug)?.title ?? note.slug : "";
            return (
              <li key={note.id} className="border border-[var(--hairline)] p-3">
                {editingId === note.id ? (
                  <>
                    <textarea
                      value={editDraft}
                      onChange={(event) => setEditDraft(event.target.value)}
                      rows={3}
                      aria-label="Edit note"
                      className="w-full min-w-0 border border-[var(--hairline)] bg-[var(--sunken)] p-3 text-[15px] text-[var(--ink)] outline-none"
                    />
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => onUpdate(note.id)}>
                        Save
                      </Button>
                      <Button variant="ghost" size="sm" onClick={onCancel}>
                        Cancel
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-[var(--ink)]">{note.text}</p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--muted)]">
                      {sitting ? `${sitting} · ` : ""}
                      {topic ? `${layout === "split" ? topic.title : topic.shortTitle} · ` : ""}
                      {formatRelativeTime(new Date(note.createdAt).toISOString())}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Button variant="secondary" size="sm" onClick={() => onEdit(note)}>
                        Edit
                      </Button>
                      <Button variant="secondary" size="sm" aria-pressed={pinned} onClick={() => onTogglePin(note)}>
                        <span aria-hidden>{pinned ? "★" : "☆"}</span>
                        {pinned ? "Pinned" : "Pin"}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => onDelete(note.id)}>
                        Delete
                      </Button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
