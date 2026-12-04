"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckSquare,
  Heading,
  ImageUp,
  Minus,
  Plus,
  Square,
  Trash2,
  X,
} from "lucide-react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { cn } from "@/lib/cn";
import { createClient } from "@/lib/supabase/client";
import {
  ACCEPT_ATTR,
  validateImageFile,
} from "@/features/uploads/validation";
import {
  WORK_BUCKET,
  buildNoteImagePath,
} from "@/features/notes/paths";
import {
  contentForBlock,
  createBlock,
  insertBlock,
  moveBlock,
  newBlockId,
  removeBlock,
  setBlockText,
  toggleChecklist,
  type ImageBlock,
  type NoteBlock,
  type NoteBlockType,
} from "@/features/notes/blocks";
import { readModel } from "@/features/notes/readModel";
import {
  addBlock as addBlockAction,
  attachImageToBlock,
  createUploadSignedUrl,
  deleteBlock as deleteBlockAction,
  reorderBlock as reorderBlockAction,
  toggleChecklistItem as toggleChecklistAction,
  updateBlock as updateBlockAction,
} from "@/features/notes/actions";

interface BlockEditorProps {
  /** DB note id when live, a demo id when offline. */
  noteId: string;
  initialBlocks: NoteBlock[];
  /** True only when configured AND signed in — drives live autosave. */
  persist: boolean;
  /** Render a calm, static read view (no inputs / chrome) instead of the editor. */
  readOnly?: boolean;
}

type SaveState = "idle" | "saving" | "saved";

const TYPE_MENU: { type: NoteBlockType; label: string; icon: typeof Heading }[] = [
  { type: "heading", label: "Heading", icon: Heading },
  { type: "checklist", label: "Checklist", icon: CheckSquare },
  { type: "image", label: "Image", icon: ImageUp },
  { type: "divider", label: "Divider", icon: Minus },
];

/**
 * BlockEditor — the calm centerpiece of the notes workspace.
 *
 * Renders a note's ordered blocks and lets the owner edit them inline with
 * minimal chrome: auto-growing text/heading, toggleable checklist items, inline
 * images (private signed URLs), and dividers. Blocks can be added (a quiet "+"
 * menu or Enter at the end of a line), moved up/down, and deleted. Editing is
 * keyboard-friendly throughout.
 *
 * Persistence is plug-in-ready:
 *  - persist=false (unconfigured or signed out): every edit lives in local
 *    state only — the editor is fully usable + screenshot-able as a preview,
 *    nothing is saved, nothing throws.
 *  - persist=true (configured + signed in): structural edits call owner-only
 *    server actions immediately; text edits debounce (~600ms) before saving.
 */
export function BlockEditor({
  noteId,
  initialBlocks,
  persist,
  readOnly = false,
}: BlockEditorProps) {
  const [blocks, setBlocks] = useState<NoteBlock[]>(
    initialBlocks.length > 0 ? initialBlocks : [createBlock("text", `tmp_${newBlockId()}`)],
  );
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [pendingFocus, setPendingFocus] = useState<string | null>(null);

  // Debounce timers + temp→real id remap, kept in refs so they survive renders.
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const idMap = useRef<Map<string, string>>(new Map());
  // Seeded blocks whose DB row is mid-creation (temp id → in-flight insert), so
  // a fast Enter + the debounce can't insert the same block twice.
  const creating = useRef<Map<string, Promise<string | null>>>(new Map());
  // Always-current blocks, for callbacks that must not depend on render scope.
  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;

  useEffect(() => {
    const map = timers.current;
    return () => {
      for (const t of map.values()) clearTimeout(t);
    };
  }, []);

  /** Resolve a (possibly temporary) block id to its persisted id. */
  const resolveId = useCallback((id: string) => idMap.current.get(id) ?? id, []);

  const markSaved = useCallback(() => {
    setSaveState("saved");
  }, []);

  /**
   * Persist a block that so far lives only in local state — the seeded first
   * block, created lazily so a brand-new note never writes an empty row up
   * front. Reuses the temp→real id remap exactly like {@link addBlock}, and
   * returns the new real id (or null when offline/anon or the insert failed).
   * Safe to call repeatedly: an already-mapped id resolves at once and
   * concurrent callers share one insert.
   */
  const ensurePersisted = useCallback(
    async (tempId: string): Promise<string | null> => {
      const mapped = idMap.current.get(tempId);
      if (mapped) return mapped;
      const inFlight = creating.current.get(tempId);
      if (inFlight) return inFlight;

      const block = blocksRef.current.find((b) => b.id === tempId);
      if (!block) return null;

      const run = (async (): Promise<string | null> => {
        const { ok, id } = await addBlockAction(noteId, block.type);
        if (!ok || !id) return null;
        idMap.current.set(tempId, id);
        setBlocks((prev) => prev.map((b) => (b.id === tempId ? { ...b, id } : b)));
        setPendingFocus((f) => (f === tempId ? id : f));
        return id;
      })();
      creating.current.set(tempId, run);
      try {
        return await run;
      } finally {
        creating.current.delete(tempId);
      }
    },
    [noteId],
  );

  /** Debounced content save for one block (live only). */
  const scheduleSave = useCallback(
    (block: NoteBlock) => {
      if (!persist) return;
      const key = block.id;
      const existing = timers.current.get(key);
      if (existing) clearTimeout(existing);
      setSaveState("saving");
      const content = contentForBlock(block);
      const t = setTimeout(async () => {
        timers.current.delete(key);
        let realId = resolveId(key);
        if (realId.startsWith("tmp_")) {
          // The seeded first block has no DB row yet — create it once, then save
          // its content into the real row (reusing the temp→real remap).
          const created = await ensurePersisted(key);
          if (!created) return; // offline/anon or insert failed; next edit retries
          realId = created;
        }
        const { ok } = await updateBlockAction(realId, content);
        if (ok) markSaved();
      }, 600);
      timers.current.set(key, t);
    },
    [persist, resolveId, markSaved, ensurePersisted],
  );

  // ── text edits ──────────────────────────────────────────────────────────
  const onText = useCallback(
    (id: string, text: string) => {
      setBlocks((prev) => {
        const next = setBlockText(prev, id, text);
        const edited = next.find((b) => b.id === id);
        if (edited) scheduleSave(edited);
        return next;
      });
    },
    [scheduleSave],
  );

  // ── add a block (after `afterId`, or at the end) ─────────────────────────
  const addBlock = useCallback(
    async (type: NoteBlockType, afterId?: string) => {
      const tempId = `tmp_${newBlockId()}`;
      const block = createBlock(type, tempId);
      setBlocks((prev) => insertBlock(prev, block, afterId ?? null));
      if (type === "text" || type === "heading" || type === "checklist") {
        setPendingFocus(tempId);
      }

      if (!persist) return tempId;

      setSaveState("saving");

      // The seeded first block (the only ever-temp block, always at the top)
      // persists lazily — make sure it has its DB row BEFORE we insert anything
      // after it, so the saved order matches what's on screen.
      const seedId = blocksRef.current[0]?.id;
      if (seedId && resolveId(seedId).startsWith("tmp_")) {
        await ensurePersisted(seedId);
      }

      const realAfterId = afterId ? resolveId(afterId) : undefined;
      const { ok, id } = await addBlockAction(
        noteId,
        type,
        realAfterId && !realAfterId.startsWith("tmp_") ? realAfterId : undefined,
      );
      if (ok && id) {
        idMap.current.set(tempId, id);
        setBlocks((prev) => prev.map((b) => (b.id === tempId ? { ...b, id } : b)));
        setPendingFocus((f) => (f === tempId ? id : f));
        markSaved();
        return id;
      }
      return tempId;
    },
    [noteId, persist, resolveId, markSaved, ensurePersisted],
  );

  // ── move / delete / toggle ───────────────────────────────────────────────
  const onMove = useCallback(
    (id: string, dir: "up" | "down") => {
      setBlocks((prev) => moveBlock(prev, id, dir));
      if (persist) {
        const realId = resolveId(id);
        if (!realId.startsWith("tmp_")) void reorderBlockAction(realId, dir).then(markSaved);
      }
    },
    [persist, resolveId, markSaved],
  );

  const onDelete = useCallback(
    (id: string) => {
      setBlocks((prev) => {
        const next = removeBlock(prev, id);
        return next.length > 0 ? next : [createBlock("text", `tmp_${newBlockId()}`)];
      });
      const t = timers.current.get(id);
      if (t) {
        clearTimeout(t);
        timers.current.delete(id);
      }
      if (persist) {
        const realId = resolveId(id);
        if (!realId.startsWith("tmp_")) void deleteBlockAction(realId).then(markSaved);
      }
    },
    [persist, resolveId, markSaved],
  );

  const onToggle = useCallback(
    (id: string) => {
      setBlocks((prev) => toggleChecklist(prev, id));
      if (persist) {
        const realId = resolveId(id);
        if (!realId.startsWith("tmp_")) void toggleChecklistAction(realId).then(markSaved);
      }
    },
    [persist, resolveId, markSaved],
  );

  // ── image attach (live) — store the upload reference + resolved URL ──
  const onImageAttached = useCallback(
    (id: string, uploadId: string | null, url: string | null) => {
      setBlocks((prev) =>
        prev.map((b) => (b.id === id && b.type === "image" ? { ...b, uploadId, url } : b)),
      );
      if (persist && uploadId) {
        const realId = resolveId(id);
        if (!realId.startsWith("tmp_")) void attachImageToBlock(realId, uploadId).then(markSaved);
      }
    },
    [persist, resolveId, markSaved],
  );

  // ── Enter to add a sibling, Backspace to remove an empty block ──
  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>, block: NoteBlock) => {
      const isTextual =
        block.type === "text" || block.type === "heading" || block.type === "checklist";
      if (!isTextual) return;

      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        const nextType = block.type === "checklist" ? "checklist" : "text";
        void addBlock(nextType, block.id);
        return;
      }
      if (event.key === "Backspace" && "text" in block && block.text.length === 0) {
        if (blocks.length <= 1) return;
        event.preventDefault();
        const index = blocks.findIndex((b) => b.id === block.id);
        const prevBlock = blocks[index - 1];
        onDelete(block.id);
        if (prevBlock) setPendingFocus(prevBlock.id);
      }
    },
    [addBlock, blocks, onDelete],
  );

  if (readOnly) return <NoteReadView blocks={blocks} />;

  return (
    <div className="note-editor">
      <ol className="space-y-1">
        {blocks.map((block, index) => (
          <li key={block.id} className="group/block relative">
            <BlockRow
              block={block}
              persist={persist}
              noteId={resolveId(noteId)}
              autoFocus={pendingFocus === block.id}
              onFocused={() => setPendingFocus((f) => (f === block.id ? null : f))}
              isFirst={index === 0}
              isLast={index === blocks.length - 1}
              onText={(text) => onText(block.id, text)}
              onToggle={() => onToggle(block.id)}
              onMoveUp={() => onMove(block.id, "up")}
              onMoveDown={() => onMove(block.id, "down")}
              onDelete={() => onDelete(block.id)}
              onAddBelow={(type) => void addBlock(type, block.id)}
              onKeyDown={(e) => onKeyDown(e, block)}
              onImageAttached={(uploadId, url) => onImageAttached(block.id, uploadId, url)}
            />
          </li>
        ))}
      </ol>

      <div className="mt-3 flex items-center justify-between gap-3">
        <AddBlockButton onAdd={(type) => void addBlock(type)} />
        {persist ? <SaveIndicator state={saveState} /> : <PreviewBadge />}
      </div>
    </div>
  );
}

// ===========================================================================
// One block row
// ===========================================================================

interface BlockRowProps {
  block: NoteBlock;
  persist: boolean;
  noteId: string;
  autoFocus: boolean;
  isFirst: boolean;
  isLast: boolean;
  onFocused: () => void;
  onText: (text: string) => void;
  onToggle: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
  onAddBelow: (type: NoteBlockType) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => void;
  onImageAttached: (uploadId: string | null, url: string | null) => void;
}

function BlockRow({
  block,
  persist,
  noteId,
  autoFocus,
  isFirst,
  isLast,
  onFocused,
  onText,
  onToggle,
  onMoveUp,
  onMoveDown,
  onDelete,
  onAddBelow,
  onKeyDown,
  onImageAttached,
}: BlockRowProps) {
  return (
    <div className="flex items-start gap-1.5 rounded-[var(--radius)] px-1 py-0.5 transition-colors hover:bg-[color-mix(in_srgb,var(--ink)_3%,transparent)]">
      {/* quiet per-block controls — appear on hover / focus-within */}
      <BlockControls
        isFirst={isFirst}
        isLast={isLast}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
        onDelete={onDelete}
        onAddBelow={onAddBelow}
      />

      <div className="min-w-0 flex-1 py-0.5">
        <BlockBody
          block={block}
          persist={persist}
          noteId={noteId}
          autoFocus={autoFocus}
          onFocused={onFocused}
          onText={onText}
          onToggle={onToggle}
          onKeyDown={onKeyDown}
          onImageAttached={onImageAttached}
        />
      </div>
    </div>
  );
}

interface BlockBodyProps {
  block: NoteBlock;
  persist: boolean;
  noteId: string;
  autoFocus: boolean;
  onFocused: () => void;
  onText: (text: string) => void;
  onToggle: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => void;
  onImageAttached: (uploadId: string | null, url: string | null) => void;
}

function BlockBody({
  block,
  persist,
  noteId,
  autoFocus,
  onFocused,
  onText,
  onToggle,
  onKeyDown,
  onImageAttached,
}: BlockBodyProps) {
  switch (block.type) {
    case "heading":
      return (
        <AutoTextarea
          value={block.text}
          autoFocus={autoFocus}
          onFocused={onFocused}
          onChange={onText}
          onKeyDown={onKeyDown}
          placeholder="Heading"
          ariaLabel="Heading"
          className="text-xl font-semibold tracking-tight text-[var(--ink)]"
        />
      );
    case "text":
      return (
        <AutoTextarea
          value={block.text}
          autoFocus={autoFocus}
          onFocused={onFocused}
          onChange={onText}
          onKeyDown={onKeyDown}
          placeholder="Write something… (use $x^2$ for inline math, $$ for display)"
          ariaLabel="Text"
          className="text-[15px] leading-relaxed text-[var(--ink)]"
        />
      );
    case "checklist":
      return (
        <div className="flex items-start gap-2.5">
          <button
            type="button"
            onClick={onToggle}
            aria-pressed={block.checked}
            aria-label={block.checked ? "Mark not done" : "Mark done"}
            className="mt-1 shrink-0 text-[var(--muted)] transition-colors hover:text-[var(--accent)]"
          >
            {block.checked ? (
              <CheckSquare className="h-[18px] w-[18px] text-[var(--accent)]" aria-hidden />
            ) : (
              <Square className="h-[18px] w-[18px]" aria-hidden />
            )}
          </button>
          <AutoTextarea
            value={block.text}
            autoFocus={autoFocus}
            onFocused={onFocused}
            onChange={onText}
            onKeyDown={onKeyDown}
            placeholder="To-do"
            ariaLabel="Checklist item"
            className={cn(
              "text-[15px] leading-relaxed",
              block.checked
                ? "text-[var(--muted)] line-through decoration-[var(--hairline)]"
                : "text-[var(--ink)]",
            )}
          />
        </div>
      );
    case "image":
      return (
        <ImageBlockBody
          block={block}
          persist={persist}
          noteId={noteId}
          onImageAttached={onImageAttached}
        />
      );
    case "divider":
      return <hr className="my-3 border-0 border-t border-[var(--hairline)]" />;
  }
}

// ===========================================================================
// Auto-growing textarea
// ===========================================================================

interface AutoTextareaProps {
  value: string;
  onChange: (value: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  placeholder: string;
  ariaLabel: string;
  className?: string;
  autoFocus?: boolean;
  onFocused?: () => void;
}

function AutoTextarea({
  value,
  onChange,
  onKeyDown,
  placeholder,
  ariaLabel,
  className,
  autoFocus,
  onFocused,
}: AutoTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const resize = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  useEffect(() => {
    resize();
  }, [value, resize]);

  useEffect(() => {
    if (autoFocus && ref.current) {
      const el = ref.current;
      el.focus();
      const end = el.value.length;
      el.setSelectionRange(end, end);
      onFocused?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFocus]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      aria-label={ariaLabel}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onInput={resize}
      onKeyDown={onKeyDown}
      className={cn(
        "block w-full resize-none border-0 bg-transparent p-0 outline-none",
        "placeholder:text-[var(--muted)]",
        className,
      )}
    />
  );
}

// ===========================================================================
// Image block
// ===========================================================================

interface ImageBlockBodyProps {
  block: ImageBlock;
  persist: boolean;
  noteId: string;
  onImageAttached: (uploadId: string | null, url: string | null) => void;
}

type ImagePhase = "idle" | "uploading" | "error";

function ImageBlockBody({ block, persist, noteId, onImageAttached }: ImageBlockBodyProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<ImagePhase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [broke, setBroke] = useState(false);

  async function handleFile(fileList: FileList | null) {
    const file = fileList?.[0];
    if (inputRef.current) inputRef.current.value = "";
    if (!file) return;

    const valid = validateImageFile(file);
    if (!valid.ok) {
      setError(valid.message);
      return;
    }
    setError(null);

    // Offline / preview: a purely local object-URL preview, nothing uploaded.
    if (!persist) {
      const localUrl = URL.createObjectURL(file);
      setBroke(false);
      onImageAttached(null, localUrl);
      return;
    }

    setPhase("uploading");
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setPhase("error");
        setError("Sign in to add an image.");
        return;
      }

      const path = buildNoteImagePath(user.id, noteId, crypto.randomUUID(), valid.ext);
      const { error: uploadError } = await supabase.storage
        .from(WORK_BUCKET)
        .upload(path, file, { contentType: valid.mime, upsert: false });
      if (uploadError) throw uploadError;

      const { data: inserted } = await supabase
        .from("uploads")
        .insert({
          user_id: user.id,
          note_id: noteId,
          storage_path: path,
          mime: valid.mime,
          size_bytes: file.size,
        })
        .select("id")
        .single();
      const uploadId = inserted?.id ?? null;

      const { url } = uploadId ? await createUploadSignedUrl(uploadId) : { url: null };
      setBroke(false);
      onImageAttached(uploadId, url ?? URL.createObjectURL(file));
      setPhase("idle");
    } catch {
      setPhase("error");
      setError("That didn't upload — check your connection and try again.");
    }
  }

  if (block.url) {
    return (
      <figure className="relative my-1 overflow-hidden rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)]">
        {broke ? (
          <div className="flex h-40 items-center justify-center font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
            Image unavailable
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL / local preview, not a static asset
          <img
            src={block.url}
            alt={block.alt || "Note image"}
            className="block max-h-[28rem] w-full object-contain"
            onError={() => setBroke(true)}
          />
        )}
        <button
          type="button"
          onClick={() => onImageAttached(null, null)}
          aria-label="Remove image"
          className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--surface)]/90 text-[var(--muted)] backdrop-blur transition-colors hover:text-[var(--ink)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      </figure>
    );
  }

  return (
    <div className="my-1">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        className="sr-only"
        onChange={(e) => void handleFile(e.target.files)}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={phase === "uploading"}
        className={cn(
          "flex w-full items-center justify-center gap-2 rounded-[var(--radius)] border border-dashed border-[var(--hairline)]",
          "bg-[color-mix(in_srgb,var(--accent)_4%,transparent)] px-4 py-8 text-sm text-[var(--muted)]",
          "transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] disabled:opacity-60",
        )}
      >
        <ImageUp className="h-4 w-4" aria-hidden />
        {phase === "uploading" ? "Adding image…" : "Add an image"}
      </button>
      {!persist ? (
        <p className="mt-1.5 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
          Preview only · connect to save images privately
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-1.5 text-[12.5px] text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}

// ===========================================================================
// Controls + add-block affordances
// ===========================================================================

interface BlockControlsProps {
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
  onAddBelow: (type: NoteBlockType) => void;
}

function BlockControls({
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onDelete,
  onAddBelow,
}: BlockControlsProps) {
  const ctrlClass =
    "inline-flex h-6 w-6 items-center justify-center rounded text-[var(--muted)] transition-colors hover:bg-[color-mix(in_srgb,var(--ink)_8%,transparent)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-30";
  return (
    <div className="flex shrink-0 flex-col items-center gap-0.5 pt-1 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover/block:opacity-100">
      <div className="flex items-center gap-0.5">
        <AddBlockButton onAdd={onAddBelow} compact />
      </div>
      <div className="flex items-center gap-0.5">
        <button type="button" className={ctrlClass} onClick={onMoveUp} disabled={isFirst} aria-label="Move up">
          <ArrowUp className="h-3.5 w-3.5" aria-hidden />
        </button>
        <button type="button" className={ctrlClass} onClick={onMoveDown} disabled={isLast} aria-label="Move down">
          <ArrowDown className="h-3.5 w-3.5" aria-hidden />
        </button>
        <button type="button" className={ctrlClass} onClick={onDelete} aria-label="Delete block">
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}

interface AddBlockButtonProps {
  onAdd: (type: NoteBlockType) => void;
  compact?: boolean;
}

function AddBlockButton({ onAdd, compact }: AddBlockButtonProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Add a block"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-[var(--radius)] text-[var(--muted)] transition-colors hover:text-[var(--ink)]",
          compact
            ? "h-6 w-6 justify-center hover:bg-[color-mix(in_srgb,var(--ink)_8%,transparent)]"
            : "px-2 py-1 text-[13px] hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)]",
        )}
      >
        <Plus className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} aria-hidden />
        {compact ? null : "Add a block"}
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute left-0 z-10 mt-1 w-40 overflow-hidden rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] py-1"
        >
          {TYPE_MENU.map(({ type, label, icon: Icon }) => (
            <button
              key={type}
              type="button"
              role="menuitem"
              onClick={() => {
                onAdd(type);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-sm text-[var(--ink)] transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]"
            >
              <Icon className="h-4 w-4 text-[var(--muted)]" aria-hidden />
              {label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function SaveIndicator({ state }: { state: SaveState }) {
  if (state === "idle") return <span className="sr-only">Ready</span>;
  return (
    <span
      role="status"
      className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]"
    >
      {state === "saving" ? (
        <>
          <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-current border-r-transparent opacity-60" />
          Saving
        </>
      ) : (
        <>
          <Check className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden /> Saved
        </>
      )}
    </span>
  );
}

function PreviewBadge() {
  return (
    <span className="font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
      Preview · not saved
    </span>
  );
}

// ===========================================================================
// Read / preview mode — a calm, static rendering (no inputs, no chrome)
// ===========================================================================

/**
 * The note's blocks rendered for reading: same type styling as the editor,
 * minus every editing affordance. {@link readModel} drops the empty image
 * placeholders and trailing blank lines so the page reads like a finished note.
 */
function NoteReadView({ blocks }: { blocks: NoteBlock[] }) {
  const visible = readModel(blocks);

  if (visible.length === 0) {
    return <p className="text-[15px] leading-relaxed text-[var(--muted)]">Nothing written yet.</p>;
  }

  return (
    <div className="note-read space-y-3">
      {visible.map((block) => (
        <ReadBlock key={block.id} block={block} />
      ))}
    </div>
  );
}

function renderTextWithMath(text: string) {
  // Simple support for inline $...$ and display $$...$$ math using KaTeX.
  // This is a notes improvement so math study notes can include equations naturally.
  if (!text.includes("$")) return text;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  // Match $$...$$ first (display), then $...$
  const regex = /\$\$([\s\S]+?)\$\$|\$([^\$]+?)\$/g;
  let match;
  let key = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const latex = match[1] || match[2];
    const isDisplay = !!match[1];
    try {
      const html = katex.renderToString(latex, {
        throwOnError: false,
        displayMode: isDisplay,
        trust: false,
        maxSize: 20,
        maxExpand: 200,
      });
      parts.push(
        <span
          key={key++}
          className={isDisplay ? "block my-2" : "inline"}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } catch {
      parts.push(match[0]);
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function ReadBlock({ block }: { block: NoteBlock }) {
  switch (block.type) {
    case "heading":
      return (
        <h2 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
          {renderTextWithMath(block.text)}
        </h2>
      );
    case "text":
      return (
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-[var(--ink)]">
          {renderTextWithMath(block.text)}
        </p>
      );
    case "checklist":
      return (
        <div className="flex items-start gap-2.5">
          {block.checked ? (
            <CheckSquare
              className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--accent)]"
              aria-hidden
            />
          ) : (
            <Square className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--muted)]" aria-hidden />
          )}
          <span
            className={cn(
              "whitespace-pre-wrap text-[15px] leading-relaxed",
              block.checked
                ? "text-[var(--muted)] line-through decoration-[var(--hairline)]"
                : "text-[var(--ink)]",
            )}
          >
            {block.text}
          </span>
        </div>
      );
    case "image":
      if (!block.url) {
        return (
          <div className="flex h-40 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
            Image unavailable
          </div>
        );
      }
      return (
        <figure className="overflow-hidden rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL / local preview, not a static asset */}
          <img
            src={block.url}
            alt={block.alt || "Note image"}
            className="block max-h-[28rem] w-full object-contain"
          />
        </figure>
      );
    case "divider":
      return <hr className="border-0 border-t border-[var(--hairline)]" />;
  }
}
