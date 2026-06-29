/**
 * Bundled demo content for the notes workspace.
 *
 * When Supabase is unconfigured (or no one is signed in) the whole workspace
 * renders from this — a notebook, a sample note that shows EVERY block type, a
 * nested subnote, and a gentle review snapshot — entirely in local state. No
 * backend, no throwing: the editor is fully screenshot-able offline and clearly
 * marked a preview ("Connect to save your notes").
 *
 * The shapes mirror the live query results exactly, so a page can swap between
 * demo and live data without changing how it renders.
 */

import { createBlock, type NoteBlock } from "@/features/notes/blocks";
import type { NoteDetail, NoteSummary, NotebookView, ReviewSnapshot } from "@/features/notes/queries";

/** Sentinel ids the demo routes resolve against. */
export const DEMO_NOTEBOOK_ID = "demo-notebook";
export const DEMO_NOTE_ID = "demo-note";
export const DEMO_SUBNOTE_ID = "demo-subnote";

/** The single calm notebook shown in the preview. */
export const demoNotebook: NotebookView = {
  id: DEMO_NOTEBOOK_ID,
  title: "Math notebook",
  color: null,
  sortOrder: 0,
};

function textBlock(text: string): NoteBlock {
  return { ...createBlock("text"), type: "text", text };
}
function headingBlock(text: string): NoteBlock {
  return { ...createBlock("heading"), type: "heading", text };
}
function checklistBlock(text: string, checked: boolean): NoteBlock {
  return { ...createBlock("checklist"), type: "checklist", text, checked };
}

/** Every block type, in a calm order, for the demo note. */
export function demoNoteBlocks(): NoteBlock[] {
  return [
    headingBlock("Working with fractions"),
    textBlock(
      "A quiet place to think on paper. Two fractions add cleanly once they share a denominator — find the common ground first, then combine.",
    ),
    checklistBlock("Rewrite each fraction over a common denominator", true),
    checklistBlock("Add the numerators, keep the denominator", false),
    checklistBlock("Simplify the result", false),
    { ...createBlock("divider"), type: "divider" },
    { ...createBlock("image"), type: "image", uploadId: null, url: null, alt: "" },
    textBlock("Next time: try the same idea with mixed numbers."),
  ];
}

/** The demo note with its blocks + a single nested subnote. */
export function demoNote(): NoteDetail {
  return {
    id: DEMO_NOTE_ID,
    title: "Fractions — first pass",
    notebookId: DEMO_NOTEBOOK_ID,
    parentNoteId: null,
    updatedAt: null,
    blocks: demoNoteBlocks(),
    subnotes: [{ id: DEMO_SUBNOTE_ID, title: "Common mistakes to watch", updatedAt: null }],
  };
}

/** The demo subnote — itself a real note, shown nested under its parent. */
export function demoSubnote(): NoteDetail {
  return {
    id: DEMO_SUBNOTE_ID,
    title: "Common mistakes to watch",
    notebookId: DEMO_NOTEBOOK_ID,
    parentNoteId: DEMO_NOTE_ID,
    updatedAt: null,
    blocks: [
      headingBlock("Sign slips"),
      checklistBlock("Did I keep the negative through every step?", false),
      checklistBlock("Did I read the question's units?", false),
    ],
    subnotes: [],
  };
}

/** Resolve any demo note id to its detail, or null when it isn't a demo id. */
export function demoNoteById(id: string): NoteDetail | null {
  if (id === DEMO_NOTE_ID) return demoNote();
  if (id === DEMO_SUBNOTE_ID) return demoSubnote();
  return null;
}

/** The list of top-level demo notes for the index. */
export function demoNoteSummaries(): NoteSummary[] {
  return [
    {
      id: DEMO_NOTE_ID,
      title: "Fractions — first pass",
      notebookId: DEMO_NOTEBOOK_ID,
      lessonId: null,
      lessonTitle: null,
      updatedAt: null,
      subnoteCount: 1,
      preview: "A quiet place to think on paper.",
    },
  ];
}

/** A gentle, encouraging review snapshot for the offline preview. */
export function demoReviewSnapshot(): ReviewSnapshot {
  return {
    configured: false,
    signedIn: false,
    recentNotes: [
      { id: DEMO_NOTE_ID, title: "Fractions — first pass", updatedAt: null },
      { id: DEMO_SUBNOTE_ID, title: "Common mistakes to watch", updatedAt: null },
    ],
    dueReviews: [
      { label: "Adding fractions", dueAt: null },
      { label: "Percent of a number", dueAt: null },
    ],
    recentMistakes: [
      { label: "Order of operations", mistakeType: "calculation", at: null },
      { label: "Negative signs", mistakeType: "attention", at: null },
    ],
  };
}
