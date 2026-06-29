/**
 * Pure, dependency-free note-block model + transforms.
 *
 * This is the calm heart of the block editor: a small discriminated union of
 * block types plus side-effect-free helpers that move / insert / remove / edit
 * blocks and map them to and from the persisted `note_blocks` row shape. Keeping
 * it free of React, the DOM, and Supabase means the same logic runs in the
 * browser editor, on the server (when persisting), in the offline demo, and
 * under the unit test — and that `moveBlock` (the reorder) is verifiable in
 * isolation.
 *
 * Storage mapping (see supabase/migrations/0001_schema.sql):
 *   - `note_blocks.type`      → the block's `type`
 *   - `note_blocks.content`   → a small JSON object per type (text / checked / alt)
 *   - `note_blocks.upload_id` → the image block's upload reference
 *   - `note_blocks.sort_order`→ the block's position (ascending)
 */

import type { Json, NoteBlockType, Tables } from "@/lib/supabase/types";

export type { NoteBlockType };

/** Every block type, in the order the add-block menu offers them. */
export const NOTE_BLOCK_TYPES: readonly NoteBlockType[] = [
  "text",
  "heading",
  "checklist",
  "image",
  "divider",
] as const;

interface BlockBase {
  /** Stable id — a DB uuid when persisted, a local uuid in the demo. */
  id: string;
  type: NoteBlockType;
}

export interface TextBlock extends BlockBase {
  type: "text";
  text: string;
}
export interface HeadingBlock extends BlockBase {
  type: "heading";
  text: string;
}
export interface ChecklistBlock extends BlockBase {
  type: "checklist";
  text: string;
  checked: boolean;
}
export interface ImageBlock extends BlockBase {
  type: "image";
  /** The `uploads` row id backing this image, or null while empty. */
  uploadId: string | null;
  /** A short-lived signed URL resolved for rendering (never persisted). */
  url: string | null;
  alt: string;
}
export interface DividerBlock extends BlockBase {
  type: "divider";
}

export type NoteBlock =
  | TextBlock
  | HeadingBlock
  | ChecklistBlock
  | ImageBlock
  | DividerBlock;

/** Direction for a single-step reorder. */
export type MoveDirection = "up" | "down";

/** Best-effort unique id for a fresh client-side / demo block. */
export function newBlockId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  return `b_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

/** A fresh, empty block of the given type. */
export function createBlock(type: NoteBlockType, id: string = newBlockId()): NoteBlock {
  switch (type) {
    case "heading":
      return { id, type: "heading", text: "" };
    case "checklist":
      return { id, type: "checklist", text: "", checked: false };
    case "image":
      return { id, type: "image", uploadId: null, url: null, alt: "" };
    case "divider":
      return { id, type: "divider" };
    case "text":
    default:
      return { id, type: "text", text: "" };
  }
}

/**
 * Move one block a single step up or down — the pure reorder. Returns a NEW
 * array (never mutates) and is a no-op when the block is missing or already at
 * the relevant edge, so it is always safe to feed straight back into state.
 */
export function moveBlock(
  blocks: readonly NoteBlock[],
  id: string,
  dir: MoveDirection,
): NoteBlock[] {
  const index = blocks.findIndex((b) => b.id === id);
  if (index === -1) return blocks.slice();

  const target = dir === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= blocks.length) return blocks.slice();

  const next = blocks.slice();
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Insert a block immediately after `afterId`, or at the end when null/missing. */
export function insertBlock(
  blocks: readonly NoteBlock[],
  block: NoteBlock,
  afterId?: string | null,
): NoteBlock[] {
  const next = blocks.slice();
  if (!afterId) {
    next.push(block);
    return next;
  }
  const index = next.findIndex((b) => b.id === afterId);
  if (index === -1) {
    next.push(block);
    return next;
  }
  next.splice(index + 1, 0, block);
  return next;
}

/** Remove a block by id (no-op when absent). Returns a new array. */
export function removeBlock(blocks: readonly NoteBlock[], id: string): NoteBlock[] {
  return blocks.filter((b) => b.id !== id);
}

/** Replace one block by id with the result of `patch`. Returns a new array. */
export function patchBlock(
  blocks: readonly NoteBlock[],
  id: string,
  patch: (block: NoteBlock) => NoteBlock,
): NoteBlock[] {
  return blocks.map((b) => (b.id === id ? patch(b) : b));
}

/** Set the text of a text / heading / checklist block. */
export function setBlockText(
  blocks: readonly NoteBlock[],
  id: string,
  text: string,
): NoteBlock[] {
  return patchBlock(blocks, id, (b) => {
    if (b.type === "text" || b.type === "heading" || b.type === "checklist") {
      return { ...b, text };
    }
    return b;
  });
}

/** Toggle a checklist block's checked state (no-op for other types). */
export function toggleChecklist(blocks: readonly NoteBlock[], id: string): NoteBlock[] {
  return patchBlock(blocks, id, (b) =>
    b.type === "checklist" ? { ...b, checked: !b.checked } : b,
  );
}

/** Does a block carry any user content worth showing in a preview? */
export function isEmptyBlock(block: NoteBlock): boolean {
  switch (block.type) {
    case "text":
    case "heading":
    case "checklist":
      return block.text.trim().length === 0;
    case "image":
      return block.uploadId === null;
    case "divider":
      return true;
  }
}

/**
 * A short, calm one-line preview of a note from its blocks — the first bit of
 * real text, used in the notes list. Falls back to a quiet placeholder.
 */
export function notePreview(blocks: readonly NoteBlock[], max = 80): string {
  for (const block of blocks) {
    if (block.type === "heading" || block.type === "text" || block.type === "checklist") {
      const text = block.text.trim();
      if (text.length > 0) return text.length > max ? `${text.slice(0, max - 1)}…` : text;
    }
    if (block.type === "image" && block.uploadId) return "Image";
  }
  return "No additional text";
}

// ---------------------------------------------------------------------------
// Row <-> model mapping
// ---------------------------------------------------------------------------

type NoteBlockRow = Tables<"note_blocks">;

/** Pull a string field out of an unknown JSON content blob, safely. */
function jsonString(content: Json | null | undefined, key: string): string {
  if (content && typeof content === "object" && !Array.isArray(content)) {
    const value = (content as Record<string, unknown>)[key];
    if (typeof value === "string") return value;
  }
  return "";
}

/** Pull a boolean field out of an unknown JSON content blob, safely. */
function jsonBool(content: Json | null | undefined, key: string): boolean {
  if (content && typeof content === "object" && !Array.isArray(content)) {
    return (content as Record<string, unknown>)[key] === true;
  }
  return false;
}

/**
 * Build a typed {@link NoteBlock} from a persisted row, attaching a resolved
 * signed URL for image blocks when one was looked up by the query layer.
 */
export function blockFromRow(
  row: Pick<NoteBlockRow, "id" | "type" | "content" | "upload_id">,
  signedUrl: string | null = null,
): NoteBlock {
  switch (row.type) {
    case "heading":
      return { id: row.id, type: "heading", text: jsonString(row.content, "text") };
    case "checklist":
      return {
        id: row.id,
        type: "checklist",
        text: jsonString(row.content, "text"),
        checked: jsonBool(row.content, "checked"),
      };
    case "image":
      return {
        id: row.id,
        type: "image",
        uploadId: row.upload_id,
        url: signedUrl,
        alt: jsonString(row.content, "alt"),
      };
    case "divider":
      return { id: row.id, type: "divider" };
    case "text":
    default:
      return { id: row.id, type: "text", text: jsonString(row.content, "text") };
  }
}

/** The `content` JSON to persist for a block (the `upload_id` is a column). */
export function contentForBlock(block: NoteBlock): Json {
  switch (block.type) {
    case "text":
    case "heading":
      return { text: block.text };
    case "checklist":
      return { text: block.text, checked: block.checked };
    case "image":
      return { alt: block.alt };
    case "divider":
      return {};
  }
}

/** The subset of a persisted `note_blocks` row needed to build a preview. */
export type NoteBlockPreviewRow = Pick<
  NoteBlockRow,
  "id" | "type" | "content" | "upload_id"
>;

/**
 * A calm one-line preview built straight from persisted block rows (which must
 * be passed in `sort_order`). Lets the notes list show real first-line text
 * without resolving image signed URLs — same first-text/"Image"/fallback rule
 * as {@link notePreview}.
 */
export function notePreviewFromRows(
  rows: readonly NoteBlockPreviewRow[],
  max = 80,
): string {
  return notePreview(
    rows.map((row) => blockFromRow(row)),
    max,
  );
}
