"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { formatRelativeTime } from "@/lib/relativeTime";
import { reflectLibrary } from "@/features/prep/reflectLibrary";
import { PREP_TRACK_A } from "@/features/stem/prep";
import { KNOWLEDGE_GRAPH, TIER_LABELS } from "@/features/deltamu/graph";
import { MathText } from "@/features/stem/desk/StemMath";
import { ALL_TIERS, type MathTier } from "@/features/deltamu/types";
import { useDeltaMuState } from "@/features/deltamu/useDeltaMuState";
import {
  deleteNote,
  exportNotesJson,
  pinNote,
  readNotes,
  saveNote,
  searchNotes,
  updateNote,
  type StudyNote,
} from "@/features/prep/study";

type CodexTab = "theorems" | "notes";
type CodexStatus = "mastered" | "progress" | "all";

function plainMath(text: string): string {
  return text.replace(/\$/g, "");
}

/**
 * /notebook — Mathematical Codex plus guest-safe sitting notes.
 * Search, sitting tags, reflect prompt library, notes-only export.
 */
export function NotebookClient() {
  const { state } = useDeltaMuState();
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [tab, setTab] = useState<CodexTab>("notes");
  const [status, setStatus] = useState<CodexStatus>("all");
  const [tier, setTier] = useState<"all" | MathTier>("all");

  useEffect(() => {
    setNotes(readNotes());
    setReady(true);
  }, []);

  const masteredCount = useMemo(
    () => KNOWLEDGE_GRAPH.filter((node) => state.mastery[node.id]?.status === "mastered").length,
    [state.mastery],
  );

  function save() {
    const text = draft.trim();
    if (!text) return;
    saveNote(text);
    setNotes(readNotes());
    setDraft("");
  }

  function pinFormula(nodeId: string) {
    const node = KNOWLEDGE_GRAPH.find((item) => item.id === nodeId);
    if (!node) return;
    const lines = [
      node.title,
      node.formula ? `Formula: ${node.formula}` : "",
      plainMath(node.idea),
      node.calculusBridge ? plainMath(node.calculusBridge) : "",
    ].filter((line) => line.length > 0);
    saveNote(lines.join("\n"));
    setNotes(readNotes());
    setQuery("");
    setTab("notes");
  }

  const shown = query.trim() ? searchNotes(query) : notes;
  const needle = query.trim().toLowerCase();
  const theorems = KNOWLEDGE_GRAPH.filter((node) => {
    const record = state.mastery[node.id];
    if (status === "mastered" && record?.status !== "mastered") return false;
    if (status === "progress" && record?.status !== "available" && record?.status !== "learning") {
      return false;
    }
    if (tier !== "all" && node.tier !== tier) return false;
    if (!needle) return true;
    const haystack = `${node.title} ${node.shortTitle} ${node.idea} ${node.formula ?? ""} ${node.calculusBridge ?? ""}`.toLowerCase();
    return haystack.includes(needle);
  });

  if (!ready) {
    return (
      <div className="w-full" aria-busy="true">
        <p className="os-kicker text-[var(--muted)]">07 Codex</p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[var(--ink)]">
          Codex Discovery Archive
          <span className="sr-only"> Mathematical Codex Sitting notes</span>
        </h1>
      </div>
    );
  }

  return (
    <div className="min-w-0 w-full">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="os-kicker text-[var(--muted)]">07 Codex</p>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[var(--ink)]">
            Codex Discovery Archive
            <span className="sr-only"> Mathematical Codex Sitting notes</span>
          </h1>
        </div>
        <p className="tabular font-mono text-xs text-[var(--muted)]">
          <span className="text-[var(--cyan)]">{masteredCount}</span>
          {" / "}
          {KNOWLEDGE_GRAPH.length} Charted
        </p>
      </div>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">
        Discovered theorems live beside personal study notes. Notes stay on this device until you export them.
      </p>

      <div className="mt-6">
        <label htmlFor="notebook-search" className="os-kicker text-[var(--muted)]">
          Search notes
        </label>
        <input
          id="notebook-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search the archive"
          className="mt-2 min-h-11 w-full rounded-[4px] border border-[var(--hairline)] bg-[var(--sunken)] px-3 py-2.5 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:shadow-[var(--focus-ring)]"
        />
      </div>

      <div role="tablist" aria-label="Codex views" className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "theorems"}
          onClick={() => setTab("theorems")}
          className={
            tab === "theorems"
              ? "inline-flex min-h-11 items-center bg-[var(--accent)] px-3 text-sm font-semibold text-[var(--accent-fg)]"
              : "inline-flex min-h-11 items-center border border-[var(--hairline)] px-3 text-sm text-[var(--ink)]"
          }
        >
          Discovered Theorems &amp; Formulas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "notes"}
          onClick={() => setTab("notes")}
          className={
            tab === "notes"
              ? "inline-flex min-h-11 items-center bg-[var(--accent)] px-3 text-sm font-semibold text-[var(--accent-fg)]"
              : "inline-flex min-h-11 items-center border border-[var(--hairline)] px-3 text-sm text-[var(--ink)]"
          }
        >
          Personal Study Notes
        </button>
      </div>

      {tab === "theorems" ? (
        <section className="mt-6 min-w-0" aria-label="Discovered theorems">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["mastered", "Discovered / Mastered"],
                ["progress", "In Progress"],
                ["all", "All 63"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={status === key}
                onClick={() => setStatus(key)}
                className={
                  status === key
                    ? "inline-flex min-h-11 items-center bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-fg)]"
                    : "inline-flex min-h-11 items-center border border-[var(--hairline)] px-3 text-xs text-[var(--ink)]"
                }
              >
                {label}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Codex tier" className="mt-2 flex max-w-full flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={tier === "all"}
              onClick={() => setTier("all")}
              className={
                tier === "all"
                  ? "tabular inline-flex min-h-11 min-w-11 items-center justify-center bg-[var(--accent)] px-2 text-xs text-[var(--accent-fg)]"
                  : "tabular inline-flex min-h-11 min-w-11 items-center justify-center border border-[var(--hairline)] px-2 text-xs text-[var(--ink)]"
              }
            >
              All tiers
            </button>
            {ALL_TIERS.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={tier === item}
                aria-label={`Codex tier ${item}`}
                onClick={() => setTier(item)}
                className={
                  tier === item
                    ? "tabular inline-flex min-h-11 min-w-11 items-center justify-center bg-[var(--accent)] px-2 text-xs text-[var(--accent-fg)]"
                    : "tabular inline-flex min-h-11 min-w-11 items-center justify-center border border-[var(--hairline)] px-2 text-xs text-[var(--ink)]"
                }
              >
                {item}
              </button>
            ))}
          </div>

          {theorems.length === 0 ? (
            <p className="os-frame mt-4 p-4 text-sm text-[var(--muted)]">No theorems match that filter.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {theorems.map((node) => {
                const record = state.mastery[node.id];
                const badge =
                  record?.status === "mastered"
                    ? "Mastered"
                    : record?.status === "learning"
                      ? "In progress"
                      : record?.status === "available"
                        ? "Ready"
                        : "Undiscovered";
                return (
                  <li key={node.id} className="os-frame min-w-0 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink)]">
                          {node.title}
                        </p>
                        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                          {TIER_LABELS[node.tier].title}
                        </p>
                      </div>
                      <span
                        className={
                          record?.status === "mastered"
                            ? "font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ok)]"
                            : record?.status === "learning" || record?.status === "available"
                              ? "font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)]"
                              : "font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]"
                        }
                      >
                        {badge}
                      </span>
                    </div>
                    {node.formula ? (
                      <div className="mt-3 max-w-full overflow-x-auto border border-[var(--hairline)] bg-[var(--sunken)] px-3 py-2">
                        <MathText text={`$${node.formula}$`} />
                      </div>
                    ) : null}
                    <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                      <MathText text={node.idea} />
                    </p>
                    {node.calculusBridge ? (
                      <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">
                        <MathText text={node.calculusBridge} />
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link
                        href={`/session/${node.id}`}
                        className="inline-flex min-h-11 items-center bg-[var(--accent)] px-3 text-sm font-semibold text-[var(--accent-fg)]"
                      >
                        Practice →
                      </Link>
                      <button
                        type="button"
                        onClick={() => pinFormula(node.id)}
                        className="inline-flex min-h-11 items-center border border-[var(--hairline)] px-3 text-sm font-medium text-[var(--ink)]"
                      >
                        Pin to Notes
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : (
        <div>
          <div className="os-frame mt-8 p-4">
            <label htmlFor="notebook-draft" className="text-sm font-medium text-[var(--ink)]">
              New note
            </label>
            <textarea
              id="notebook-draft"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              rows={3}
              placeholder="One line from today's sitting…"
              className="mt-2 w-full border border-[var(--hairline)] bg-[var(--sunken)] p-3 text-[15px] leading-relaxed text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus-visible:shadow-[var(--focus-ring)]"
            />
            <div className="mt-3">
              <Button onClick={save} disabled={!draft.trim()}>
                Save note
              </Button>
            </div>
          </div>

          <details className="os-frame mt-6 p-4">
            <summary className="cursor-pointer list-none text-sm font-medium text-[var(--ink)] [&::-webkit-details-marker]:hidden">
              Reflect prompts · Track A
            </summary>
            <ul className="mt-3 space-y-2">
              {reflectLibrary().map((entry) => (
                <li key={entry.slug}>
                  <button
                    type="button"
                    onClick={() => setDraft(`${entry.prompt}\n\n(Sitting ${entry.n} · ${entry.title})`)}
                    className="block min-h-11 w-full border border-[var(--hairline)] bg-[var(--sunken)] px-3 py-2 text-left text-sm text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
                  >
                    <span className="font-mono text-[11px] text-[var(--accent)]">{entry.n}</span> {entry.prompt}
                  </button>
                </li>
              ))}
            </ul>
          </details>

          <div className="mt-6">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const blob = new Blob([exportNotesJson()], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const anchor = document.createElement("a");
                anchor.href = url;
                anchor.download = `prep-notes-${new Date().toISOString().slice(0, 10)}.json`;
                document.body.appendChild(anchor);
                anchor.click();
                anchor.remove();
                URL.revokeObjectURL(url);
              }}
              disabled={notes.length === 0}
            >
              Export notes
            </Button>
          </div>

          {notes.length === 0 ? (
            <div className="os-frame mt-10 p-6">
              <p className="text-[15px] font-medium text-[var(--ink)]">Nothing here yet.</p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                Do a sitting, then jot the one line you want to keep.
              </p>
              <Link
                href="/today"
                className="mt-4 inline-flex min-h-11 items-center bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)]"
              >
                Start today&rsquo;s sitting
              </Link>
            </div>
          ) : shown.length === 0 ? (
            <p className="mt-10 text-sm leading-relaxed text-[var(--muted)]">No notes match that search.</p>
          ) : (
            <ul className="mt-10 space-y-3">
              {shown.map((note) => (
                <li key={note.id} className="os-frame p-4">
                  {editingId === note.id ? (
                    <>
                      <textarea
                        value={editDraft}
                        onChange={(event) => setEditDraft(event.target.value)}
                        rows={3}
                        aria-label="Edit note"
                        className="w-full border border-[var(--hairline)] bg-[var(--sunken)] p-3 text-[15px] leading-relaxed text-[var(--ink)] outline-none focus-visible:shadow-[var(--focus-ring)]"
                      />
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            setNotes(updateNote(note.id, editDraft));
                            setEditingId(null);
                          }}
                        >
                          Save
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setEditingId(null)}>
                          Cancel
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-[var(--ink)]">{note.text}</p>
                      <p className="mt-1 font-mono text-[11px] text-[var(--muted)]">
                        {note.slug
                          ? `${PREP_TRACK_A.find((entry) => entry.slug === note.slug)?.title ?? note.slug} · `
                          : ""}
                        {formatRelativeTime(new Date(note.createdAt).toISOString())}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setEditDraft(note.text);
                            setEditingId(note.id);
                          }}
                        >
                          Edit
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => pinNote(note)}>
                          Pin
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setNotes(deleteNote(note.id))}>
                          Delete
                        </Button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
