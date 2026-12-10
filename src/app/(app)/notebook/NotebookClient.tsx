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

  return (
    <div className="min-w-0 w-full">
      <h1 className="font-display text-xl font-semibold tracking-tight text-[var(--ink)]">
        Discovery Archive
        <span className="sr-only"> Mathematical Codex Sitting notes</span>
      </h1>

      <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2 border border-[var(--hairline)] bg-[var(--sunken)] p-2">
        <div role="tablist" aria-label="Codex views" className="flex min-w-0 border border-[var(--hairline)]">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "theorems"}
            onClick={() => setTab("theorems")}
            className={
              tab === "theorems"
                ? "inline-flex min-h-11 items-center bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--ink)]"
                : "inline-flex min-h-11 items-center px-3 text-xs text-[var(--muted)]"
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
                ? "inline-flex min-h-11 items-center border-l border-[var(--hairline)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--ink)]"
                : "inline-flex min-h-11 items-center border-l border-[var(--hairline)] px-3 text-xs text-[var(--muted)]"
            }
          >
            Field Journal
            <span className="sr-only"> Personal Study Notes</span>
          </button>
        </div>

        <label htmlFor="notebook-search" className="sr-only">
          Search notes
        </label>
        <input
          id="notebook-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search theorems, formulas, notes..."
          className="min-h-11 w-full min-w-0 border border-[var(--hairline)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] sm:w-56"
        />

        <div role="group" aria-label="Codex tier" className="flex max-w-full flex-wrap items-center gap-1">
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
                    ? "tabular inline-flex min-h-10 min-w-8 items-center justify-center px-1 text-xs font-semibold text-[var(--ink)] underline decoration-[var(--accent)]"
                    : "tabular inline-flex min-h-10 min-w-8 items-center justify-center px-1 text-xs text-[var(--muted)]"
                }
              >
                {ROMAN[item]}
              </button>
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={showCharted}
            onClick={() => setShowCharted((value) => !value)}
            className="inline-flex min-h-10 items-center gap-1.5 border border-[var(--hairline)] px-2 text-[11px] text-[var(--cyan)]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--cyan)]" aria-hidden />
            Charted
          </button>
          <button
            type="button"
            aria-pressed={showHorizon}
            onClick={() => setShowHorizon((value) => !value)}
            className="inline-flex min-h-10 items-center gap-1.5 border border-[var(--hairline)] px-2 text-[11px] text-[var(--violet)]"
          >
            <span className="inline-block h-1.5 w-1.5 rotate-45 bg-[var(--violet)]" aria-hidden />
            Horizon
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => downloadFile(`prep-notes-${exportStamp()}.md`, notesMarkdown(notes), "text/markdown")}
            className="inline-flex min-h-10 items-center border border-[var(--hairline)] px-2.5 text-xs text-[var(--ink)]"
          >
            Export MD
          </button>
          <button
            type="button"
            onClick={() => downloadFile(`prep-notes-${exportStamp()}.json`, exportNotesJson(), "application/json")}
            className="inline-flex min-h-10 items-center border border-[var(--hairline)] px-2.5 text-xs text-[var(--ink)]"
          >
            Export JSON
          </button>
        </div>
      </div>

      {tab === "theorems" ? (
        <div className="mt-3 grid min-w-0 gap-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.6fr)]">
          <aside className="flex min-w-0 flex-col border border-[var(--hairline)] bg-[var(--sunken)]">
            <div className="max-h-80 min-w-0 overflow-y-auto lg:max-h-[70vh]">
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
                                }}
                                className={`flex min-h-11 w-full min-w-0 items-center justify-between gap-2 px-3 py-2 text-left ${
                                  current ? "bg-[var(--surface)]" : ""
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
            <div className="border-t border-[var(--hairline)] p-3">
              <button
                type="button"
                onClick={() => {
                  setTab("notes");
                  setFocusDraft(true);
                }}
                className="inline-flex min-h-11 w-full items-center justify-center border border-[var(--hairline)] text-sm text-[var(--ink)]"
              >
                + New Field Note
              </button>
            </div>
          </aside>

          <section className="min-w-0 border border-[var(--hairline)] bg-[var(--surface)]" aria-label="Theorem monograph">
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
        </div>
      ) : (
        <div className="mt-3 min-w-0 border border-[var(--hairline)] bg-[var(--surface)]">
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
        </div>
      )}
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
  const eyebrow = repair
    ? "REPAIR"
    : status === "mastered"
      ? "CHARTED"
      : status === "learning"
        ? "LEARNING"
        : status === "available"
          ? "AVAILABLE"
          : "HORIZON";
  const bridge = node.calculusBridge ?? node.idea;
  const example = node.workedExamples[0];
  const prereqs = getPrerequisites(node.id);

  return (
    <div className="min-w-0 space-y-4 p-4 sm:p-5">
      <div>
        <p className={`font-mono text-[10px] tracking-[0.16em] ${locked ? "text-[var(--violet)]" : "text-[var(--cyan)]"}`}>
          TIER {ROMAN[node.tier]} · {eyebrow}
        </p>
        <h2 className="mt-1 break-words font-display text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
          {node.title}
        </h2>
      </div>

      {locked ? (
        <div className="border border-[var(--hairline)] bg-[var(--sunken)] p-4">
          <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--violet)]">HORIZON DOSSIER</p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            This concept stays on the horizon until every prerequisite below is charted.
          </p>
          <div className="mt-3 max-w-full overflow-x-auto text-[var(--ink)]">
            <MathText text={bridge} />
          </div>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-[var(--hairline)] bg-[var(--sunken)] px-4 py-6 text-center text-[var(--ink)]">
            <MathText text={formulaText(node)} />
          </div>
          <div className="border-l-2 border-[var(--cyan)] pl-3">
            <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--cyan)]">WHY CALCULUS NEEDS THIS</p>
            <div className="mt-1 max-w-full overflow-x-auto text-sm text-[var(--muted)]">
              <MathText text={bridge} />
            </div>
          </div>
          <div className="border border-[var(--hairline)] bg-[var(--sunken)] p-4">
            <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">WORKED INTUITION</p>
            <p className="mt-2 text-sm font-medium text-[var(--ink)]">{example.title}</p>
            <div className="mt-2 max-w-full overflow-x-auto text-sm text-[var(--ink)]">
              <MathText text={example.prompt} />
            </div>
            <ol className="mt-2 space-y-1 text-sm text-[var(--ink)]">
              {example.steps.map((step, index) => (
                <li key={`${index}-${step.slice(0, 24)}`} className="max-w-full overflow-x-auto">
                  <MathText text={step} />
                </li>
              ))}
            </ol>
            <div className="mt-2 max-w-full overflow-x-auto border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]">
              <MathText text={answerMath(example.answer)} />
            </div>
          </div>
        </>
      )}

      <div className="flex min-w-0 flex-wrap gap-2">
        {prereqs.length === 0 ? (
          <span className="text-xs text-[var(--muted)]">No prerequisites</span>
        ) : locked ? (
          prereqs.map((prereq) => (
            <Link
              key={prereq.id}
              href={`/session/${prereq.id}`}
              className="inline-flex min-h-10 max-w-full items-center border border-[var(--hairline)] px-2.5 text-xs text-[var(--violet)]"
            >
              <span className="truncate">{prereq.title}</span>
            </Link>
          ))
        ) : (
          prereqs.map((prereq) => (
            <button
              key={prereq.id}
              type="button"
              onClick={() => onSelect(prereq.id)}
              className="inline-flex min-h-10 max-w-full items-center border border-[var(--hairline)] px-2.5 text-xs text-[var(--cyan)]"
            >
              <span className="truncate">{prereq.title}</span>
            </button>
          ))
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={`/mentor?topic=${node.id}`}
          className="inline-flex min-h-11 items-center border border-[var(--hairline)] px-3 text-sm text-[var(--ink)]"
        >
          Ask AI Mentor
        </Link>
        {locked ? null : (
          <Link
            href={`/session/${node.id}`}
            className="inline-flex min-h-11 items-center bg-[var(--accent)] px-3 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Launch Study Studio →
          </Link>
        )}
        {locked ? null : (
          <button
            type="button"
            onClick={onPin}
            className="inline-flex min-h-11 items-center border border-[var(--hairline)] px-3 text-sm font-medium text-[var(--ink)]"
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
    <div className={layout === "strip" ? "border-t border-[var(--hairline)] p-4" : "p-4"}>
      <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">
        {layout === "strip" ? "FIELD NOTE ATTACHMENT" : "FIELD JOURNAL"}
      </p>
      <div className={layout === "split" ? "mt-3 grid min-w-0 gap-3 lg:grid-cols-2" : "mt-3 grid min-w-0 gap-3 sm:grid-cols-2"}>
        <div className="min-w-0">
          <label htmlFor="notebook-draft" className="text-sm font-medium text-[var(--ink)]">
            New note
          </label>
          <textarea
            id="notebook-draft"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={layout === "split" ? 6 : 3}
            placeholder="One line from today's sitting…"
            className="mt-2 w-full min-w-0 border border-[var(--hairline)] bg-[var(--sunken)] p-3 text-[15px] leading-relaxed text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          />
        </div>
        <div className="min-w-0" aria-label="Note preview" role="region">
          <p className="text-sm font-medium text-[var(--muted)]">Preview</p>
          <div className="mt-2 min-h-11 overflow-x-auto border border-[var(--hairline)] bg-[var(--sunken)] p-3 text-sm text-[var(--ink)]">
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
