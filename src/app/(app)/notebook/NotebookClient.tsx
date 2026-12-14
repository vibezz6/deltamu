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
import { KNOWLEDGE_GRAPH, TIER_LABELS } from "@/features/deltamu/graph";
import { MathText } from "@/features/stem/desk/StemMath";
import { ALL_TIERS, type KnowledgeNode } from "@/features/deltamu/types";
import { getMissingPrereqs, getNodeVisibility, getUnlockHint, type NodeVisibility } from "@/features/deltamu/unlocks";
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

function sectionCode(node: KnowledgeNode): string {
  const peers = KNOWLEDGE_GRAPH.filter((item) => item.tier === node.tier);
  const index = Math.max(1, peers.findIndex((item) => item.id === node.id) + 1);
  return `§ ${ROMAN[node.tier]}.${index}`;
}

function tierStamp(node: KnowledgeNode): string {
  const tierName = TIER_LABELS[node.tier].title.replace(/^Tier \d+ · /, "");
  return `${sectionCode(node)} · TIER ${ROMAN[node.tier]} · ${tierName}`;
}

function LockMark() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" aria-hidden>
      <rect x="3.25" y="7" width="9.5" height="6.5" rx="1" fill="none" stroke="var(--muted)" strokeWidth="1.25" />
      <path d="M5.25 7V5.1a2.75 2.75 0 0 1 5.5 0V7" fill="none" stroke="var(--muted)" strokeWidth="1.25" />
    </svg>
  );
}

function VisibilityMark({ visibility }: { visibility: NodeVisibility }) {
  if (visibility === "mastered") {
    return <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--ok)]" aria-hidden />;
  }
  if (visibility === "frontier") {
    return <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden />;
  }
  return <LockMark />;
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
  const [peekFullSyllabus, setPeekFullSyllabus] = useState(false);
  const [selectedId, setSelectedId] = useState("place-value");
  const [topicId, setTopicId] = useState("");
  const [focusDraft, setFocusDraft] = useState(false);

  useEffect(() => {
    setNotes(readNotes());
    setPins(readPins());
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (requested === "journal" || requested === "notes") {
      setTab("notes");
      setFocusDraft(true);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!focusDraft || tab !== "notes") return;
    document.getElementById("notebook-draft")?.focus();
    setFocusDraft(false);
  }, [focusDraft, tab]);

  const visibilityById = useMemo(() => {
    const map = new Map<string, NodeVisibility>();
    for (const node of KNOWLEDGE_GRAPH) map.set(node.id, getNodeVisibility(node.id, state.mastery));
    return map;
  }, [state.mastery]);

  const needle = query.trim().toLowerCase();
  const theorems = KNOWLEDGE_GRAPH.filter((node) => {
    if (!needle) return true;
    const haystack = `${node.title} ${node.shortTitle} ${node.idea} ${node.formula ?? ""} ${sectionCode(node)}`.toLowerCase();
    return haystack.includes(needle);
  });
  const selected = KNOWLEDGE_GRAPH.find((node) => node.id === selectedId) ?? theorems[0] ?? null;
  const selectedVisibility = selected ? visibilityById.get(selected.id) ?? "sealed" : "sealed";
  const plateOpen =
    Boolean(selected) &&
    (peekFullSyllabus || selectedVisibility === "mastered" || selectedVisibility === "frontier");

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

  let masteredCount = 0;
  let unsealedCount = 0;
  for (const visibility of visibilityById.values()) {
    if (visibility === "mastered") {
      masteredCount += 1;
      unsealedCount += 1;
    } else if (visibility === "frontier") {
      unsealedCount += 1;
    }
  }

  function selectNode(id: string) {
    setSelectedId(id);
    setTopicId(id);
    setTab("theorems");
  }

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
    setFocusDraft(true);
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

  const nextSealed = selected
    ? (() => {
        const start = KNOWLEDGE_GRAPH.findIndex((node) => node.id === selected.id);
        const order = [...KNOWLEDGE_GRAPH.slice(start + 1), ...KNOWLEDGE_GRAPH.slice(0, Math.max(0, start))];
        return (
          order.find((node) => {
            const visibility = visibilityById.get(node.id);
            return visibility === "next-wave" || visibility === "sealed";
          }) ?? null
        );
      })()
    : null;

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
    <div className="flex min-h-0 w-full min-w-0 flex-col lg:h-[calc(100dvh-6rem)] lg:max-h-[calc(100dvh-6rem)] lg:overflow-hidden">
      <h1 className="sr-only">
        Discovery Archive
        <span> Mathematical Codex Sitting notes</span>
      </h1>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(260px,0.34fr)_minmax(0,0.66fr)]">
        <aside className="flex min-h-0 min-w-0 flex-col pr-0 lg:border-r lg:border-[var(--hairline)] lg:pr-6">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--hairline)] pb-3">
            <button
              type="button"
              role="switch"
              aria-checked={peekFullSyllabus}
              onClick={() => setPeekFullSyllabus((value) => !value)}
              className="inline-flex min-h-11 items-center gap-2 text-left text-sm text-[var(--ink)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              Peek Full Syllabus
              <span
                aria-hidden
                className={
                  peekFullSyllabus
                    ? "inline-block h-3 w-6 border border-[var(--accent)] bg-[var(--accent)]"
                    : "inline-block h-3 w-6 border border-[var(--hairline)] bg-[var(--sunken)]"
                }
              />
            </button>
          </div>

          <div className="shrink-0 py-2">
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

          <div className="relative flex min-h-0 flex-1 flex-col">
            <div className="max-h-[210px] min-h-0 flex-1 overflow-y-auto border-b border-[var(--hairline)] pb-6 lg:max-h-none lg:border-b-0">
              {theorems.length === 0 ? (
                <p className="py-4 text-sm text-[var(--muted)]">No theorems match that filter.</p>
              ) : (
                ALL_TIERS.filter((item) => theorems.some((node) => node.tier === item)).map((item) => (
                  <div key={item}>
                    <p className="px-1 pb-1 pt-3 font-mono text-[10px] tracking-[0.16em] text-[var(--muted)]">
                      TIER {ROMAN[item]}
                    </p>
                    <ul>
                      {theorems
                        .filter((node) => node.tier === item)
                        .map((node) => {
                          const visibility = visibilityById.get(node.id) ?? "sealed";
                          const current = selected?.id === node.id;
                          return (
                            <li key={node.id}>
                              <button
                                type="button"
                                aria-label={node.title}
                                aria-current={current ? "true" : undefined}
                                onClick={() => selectNode(node.id)}
                                className={`flex min-h-10 w-full min-w-0 items-center gap-2 px-2 py-1.5 text-left ${
                                  current
                                    ? "bg-[color-mix(in_srgb,var(--accent)_12%,transparent)]"
                                    : ""
                                }`}
                              >
                                <VisibilityMark visibility={visibility} />
                                <span className="min-w-0 truncate text-sm text-[var(--ink)]">
                                  <span className="font-mono text-[10px] text-[var(--muted)]">{sectionCode(node)} </span>
                                  {node.shortTitle}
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
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-6 bg-gradient-to-t from-[var(--bg)] to-transparent lg:block"
            />
          </div>

          <div className="mt-2 flex shrink-0 items-baseline justify-between gap-3 border-t border-[var(--hairline)] pt-2 font-mono text-[10px] tracking-[0.12em] text-[var(--muted)]">
            <span>Folio archive</span>
            <span className="tabular">
              {unsealedCount} / {KNOWLEDGE_GRAPH.length} Unsealed
              <span className="sr-only"> · {masteredCount} mastered</span>
            </span>
          </div>
        </aside>

        <section className="flex min-h-0 min-w-0 flex-col overflow-hidden pt-4 lg:pt-0 lg:pl-8" aria-label="Codex folio">
          <div role="tablist" aria-label="Codex folio" className="flex shrink-0 items-center gap-6 border-b border-[var(--hairline)]">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "theorems"}
              onClick={() => setTab("theorems")}
              className={
                tab === "theorems"
                  ? "inline-flex min-h-11 items-center border-b-2 border-[var(--accent)] text-sm font-medium text-[var(--ink)]"
                  : "inline-flex min-h-11 items-center border-b-2 border-transparent text-sm text-[var(--muted)]"
              }
            >
              Theorem Plate
              <span className="sr-only"> Discovered Theorems &amp; Formulas</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "notes"}
              onClick={() => {
                setTab("notes");
                setFocusDraft(true);
              }}
              className={
                tab === "notes"
                  ? "inline-flex min-h-11 items-center border-b-2 border-[var(--accent)] text-sm font-medium text-[var(--ink)]"
                  : "inline-flex min-h-11 items-center border-b-2 border-transparent text-sm text-[var(--muted)]"
              }
            >
              Field Journal
              <span className="sr-only"> Personal Study Notes</span>
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto pt-4">
            {tab === "theorems" ? (
              selected ? (
                plateOpen ? (
                  <TheoremPlate
                    node={selected}
                    nextSealed={nextSealed}
                    onSelect={selectNode}
                    onPin={() => pinFormula(selected.id)}
                  />
                ) : (
                  <SealedPlate
                    node={selected}
                    hint={getUnlockHint(selected.id, state.mastery)}
                    missing={getMissingPrereqs(selected.id, state.mastery)}
                    onPeek={() => setPeekFullSyllabus(true)}
                    onSelect={selectNode}
                  />
                )
              ) : (
                <p className="text-sm text-[var(--muted)]">No theorems match that filter.</p>
              )
            ) : (
              <div className="min-w-0 space-y-4" aria-label="Field journal">
                <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tracking-[0.08em] text-[var(--muted)]">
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
        </section>
      </div>
    </div>
  );
}

function TheoremPlate({
  node,
  nextSealed,
  onSelect,
  onPin,
}: {
  node: KnowledgeNode;
  nextSealed: KnowledgeNode | null;
  onSelect: (id: string) => void;
  onPin: () => void;
}) {
  const example = node.workedExamples[0];
  const bridge = node.calculusBridge ?? node.idea;

  return (
    <div className="min-w-0 space-y-5" aria-label="Theorem monograph" role="region">
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent)]">{tierStamp(node)}</p>
      <h2 className="atelier-serif break-words text-4xl leading-[1.05] tracking-tight text-[var(--ink)]">{node.title}</h2>
      <div className="overflow-x-auto border-y border-[var(--hairline)] px-4 py-6 text-center">
        <div className="atelier-serif text-2xl text-[var(--ink)]">
          <MathText text={formulaText(node)} />
        </div>
      </div>
      <div className="border-t border-[var(--hairline)] pt-4">
        <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">WORKED INTUITION</p>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">
          <MathText text={node.idea} />
        </p>
      </div>
      <blockquote className="border-l-2 border-[var(--ochre)] py-1 pl-4">
        <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--ochre)]">WHY CALCULUS NEEDS THIS</p>
        <div className="atelier-serif mt-2 text-base italic leading-relaxed text-[var(--ink)]">
          <MathText text={bridge} />
        </div>
      </blockquote>
      {example ? (
        <div className="min-w-0 border-t border-[var(--hairline)] pt-4">
          <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">WORKED EXAMPLE</p>
          <p className="mt-2 text-sm font-medium text-[var(--ink)]">{example.title}</p>
          <div className="mt-2 overflow-x-auto text-sm text-[var(--ink)]">
            <MathText text={example.prompt} />
          </div>
          <div className="mt-2 overflow-x-auto text-sm text-[var(--ink)]">
            <MathText text={answerMath(example.answer)} />
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link
          href={`/session/${node.id}`}
          className="inline-flex min-h-11 items-center font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent)] underline underline-offset-4"
        >
          Launch Study Studio →
        </Link>
        <Link
          href={`/mentor?topic=${node.id}`}
          className="inline-flex min-h-11 items-center font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink)] underline underline-offset-4"
        >
          Ask AI Mentor
        </Link>
        <button
          type="button"
          onClick={onPin}
          className="inline-flex min-h-11 items-center font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] underline underline-offset-4"
        >
          Pin to Notes
        </button>
      </div>
      {nextSealed ? (
        <button
          type="button"
          onClick={() => onSelect(nextSealed.id)}
          className="flex w-full min-w-0 items-center justify-between gap-3 border-t border-[var(--hairline)] pt-3 pb-1 text-left"
        >
          <span className="flex min-w-0 items-center gap-2 text-sm text-[var(--ink)]">
            <LockMark />
            <span className="min-w-0 break-words">Master prerequisites to unseal {sectionCode(nextSealed)}</span>
          </span>
          <span className="shrink-0 font-mono text-[10px] tracking-[0.12em] text-[var(--muted)]">
            TIER {ROMAN[nextSealed.tier]} · {nextSealed.shortTitle}
          </span>
        </button>
      ) : null}
    </div>
  );
}

function SealedPlate({
  node,
  hint,
  missing,
  onPeek,
  onSelect,
}: {
  node: KnowledgeNode;
  hint: string;
  missing: KnowledgeNode[];
  onPeek: () => void;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="min-w-0 space-y-6" role="region" aria-label="Sealed folio plate">
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">{tierStamp(node)}</p>
      <h2 className="atelier-serif break-words text-4xl leading-[1.05] tracking-tight text-[var(--ink)]">{node.title}</h2>
      <div className="space-y-4 border-y border-[var(--hairline)] px-1 py-6">
        <div className="flex items-center gap-2 text-[var(--muted)]">
          <LockMark />
          <p className="text-sm text-[var(--ink)]">Master prerequisites to unseal {sectionCode(node)}</p>
        </div>
        <p className="text-sm leading-relaxed text-[var(--muted)]">{hint}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            onClick={onPeek}
            className="inline-flex min-h-11 items-center text-sm text-[var(--accent)] underline underline-offset-4"
          >
            Peek Full Syllabus
          </button>
          {missing.map((prereq) => (
            <button
              key={prereq.id}
              type="button"
              onClick={() => onSelect(prereq.id)}
              className="inline-flex min-h-11 max-w-full items-center text-sm text-[var(--ink)] underline underline-offset-4"
            >
              <span className="break-words">{prereq.title}</span>
            </button>
          ))}
        </div>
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
            rows={layout === "split" ? 4 : 3}
            placeholder="One line from today's sitting…"
            className="atelier-field mt-2 w-full min-w-0 border border-[var(--hairline)] bg-[var(--surface)] p-3 text-[15px] leading-relaxed text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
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
            className="atelier-field mt-1 min-h-11 w-full min-w-0 border border-[var(--hairline)] bg-[var(--surface)] px-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          >
            <option value="">Untagged</option>
            {KNOWLEDGE_GRAPH.map((node) => (
              <option key={node.id} value={node.id}>
                {node.shortTitle}
              </option>
            ))}
          </select>
        </div>
        <Button
          onClick={onSave}
          disabled={!draft.trim()}
          variant={draft.trim() ? "primary" : "secondary"}
          className="rounded-none"
        >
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
                      className="atelier-field w-full min-w-0 border border-[var(--hairline)] bg-[var(--sunken)] p-3 text-[15px] text-[var(--ink)] outline-none focus:border-[var(--accent)]"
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
