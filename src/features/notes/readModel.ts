/**
 * Pure, side-effect-free projection of a note's blocks for calm read / preview
 * mode. Kept out of the editor component so the read view stays a dumb mapper
 * and this logic is verifiable in isolation (see readModel.test.ts).
 *
 * Read mode shows what the writer laid down, minus the affordances that only
 * make sense while editing:
 *   - empty image placeholders (no upload yet) are dropped wherever they sit —
 *     a "drop a file here" box has nothing to read;
 *   - any run of "empty" blocks at the very end (blank text / heading /
 *     checklist lines and trailing dividers) is trimmed away as tail noise.
 *
 * Content blocks — and the dividers / blank lines that sit *between* content —
 * are kept, so the spacing and rhythm the writer intended survive.
 */

import { isEmptyBlock, type NoteBlock } from "@/features/notes/blocks";

export function readModel(blocks: readonly NoteBlock[]): NoteBlock[] {
  // Empty image placeholders carry nothing to render — drop them anywhere.
  const shown = blocks.filter((b) => !(b.type === "image" && b.uploadId === null));

  // Trim a trailing run of "empty" blocks (blank lines + dividers); they are
  // editing scaffolding, not content worth showing at the foot of a read view.
  let end = shown.length;
  while (end > 0 && isEmptyBlock(shown[end - 1])) end -= 1;

  return shown.slice(0, end);
}
