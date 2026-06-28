"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Check, ImageUp, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/client";
import {
  ACCEPT_ATTR,
  formatBytes,
  validateImageFile,
} from "@/features/uploads/validation";
import { WORK_BUCKET, buildStoragePath, resolveLessonFolder } from "@/features/uploads/paths";

interface Props {
  /** Lesson slug — the work is filed under this lesson. */
  lessonSlug: string;
  /** Optional title, woven into the standalone invitation copy. */
  lessonTitle?: string;
  /** Called after a successful upload so a sibling gallery can refresh. */
  onUploaded?: () => void;
  /**
   * Embedded mode: the uploader is revealed beneath an external surface (the
   * "What tripped you up?" note) that already owns the headline and the single
   * privacy line, so its own heading + privacy line are suppressed and it reads
   * as a quiet secondary panel. Standalone (the session debrief) keeps both.
   */
  embedded?: boolean;
  className?: string;
}

type Phase = "idle" | "uploading" | "saved" | "error";

interface Picked {
  file: File;
  previewUrl: string;
  ext: string;
  mime: string;
  width: number | null;
  height: number | null;
}

/**
 * WorkUploader — a calm, optional "attach your work" card for a lesson.
 *
 * Plug-in-ready by design:
 *  - UNCONFIGURED or SIGNED-OUT → a calm "sign in to save" state with a purely
 *    LOCAL preview (object URL). Nothing is persisted; nothing throws. This is
 *    the state that renders without any backend, so it's screenshot-verifiable.
 *  - CONFIGURED + SIGNED-IN → the chosen image uploads to the PRIVATE
 *    `work-uploads` bucket at `{user_id}/{lesson}/{uuid}.{ext}` via the browser
 *    Supabase client (anon key + the user's session, so storage RLS enforces the
 *    own-prefix rule), then a `public.uploads` metadata row is inserted
 *    owner-only. The service-role key never reaches the browser.
 *
 * Privacy stays real (private bucket + own-prefix RLS) but the messaging is
 * calm: a single subtle line, no "Private" eyebrow or shield banner.
 */
export function WorkUploader({
  lessonSlug,
  lessonTitle,
  onUploaded,
  embedded = false,
  className,
}: Props) {
  const configured = isSupabaseConfigured();
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const [signedIn, setSignedIn] = useState<boolean | null>(configured ? null : false);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [previewBroke, setPreviewBroke] = useState(false);

  // Resolve sign-in status once (only when configured). Anonymous stays a calm,
  // local-only experience.
  useEffect(() => {
    if (!configured) return;
    let active = true;
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        if (active) setSignedIn(Boolean(data.user));
      })
      .catch(() => {
        if (active) setSignedIn(false);
      });
    return () => {
      active = false;
    };
  }, [configured]);

  // Revoke object URLs so a long session doesn't leak blobs.
  useEffect(() => {
    return () => {
      if (picked) URL.revokeObjectURL(picked.previewUrl);
    };
  }, [picked]);

  const canSave = configured && signedIn === true;

  function clearPicked() {
    setPicked((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    setPreviewBroke(false);
    setError(null);
    setPhase("idle");
    if (inputRef.current) inputRef.current.value = "";
    if (cameraRef.current) cameraRef.current.value = "";
  }

  function handleFiles(fileList: FileList | null) {
    setError(null);
    setPhase("idle");
    const file = fileList?.[0];
    if (!file) return;

    const result = validateImageFile(file);
    if (!result.ok) {
      setError(result.message);
      if (inputRef.current) inputRef.current.value = "";
      if (cameraRef.current) cameraRef.current.value = "";
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setPreviewBroke(false);
    setPicked({ file, previewUrl, ext: result.ext, mime: result.mime, width: null, height: null });
  }

  // Capture natural dimensions cheaply from the loaded preview (best-effort).
  function handlePreviewLoad(event: React.SyntheticEvent<HTMLImageElement>) {
    const img = event.currentTarget;
    setPicked((prev) =>
      prev ? { ...prev, width: img.naturalWidth || null, height: img.naturalHeight || null } : prev,
    );
  }

  async function handleSave() {
    if (!picked || !canSave) return;
    setPhase("uploading");
    setError(null);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setSignedIn(false);
        setPhase("idle");
        return;
      }

      const { folder, lessonId } = await resolveLessonFolder(supabase, lessonSlug);
      const path = buildStoragePath(user.id, folder, crypto.randomUUID(), picked.ext);

      const { error: uploadError } = await supabase.storage
        .from(WORK_BUCKET)
        .upload(path, picked.file, { contentType: picked.mime, upsert: false });
      if (uploadError) throw uploadError;

      // Owner-only metadata row (RLS: auth.uid() = user_id). Best-effort — the
      // file is what matters; a metadata failure shouldn't lose the upload.
      await supabase.from("uploads").insert({
        user_id: user.id,
        lesson_id: lessonId,
        storage_path: path,
        mime: picked.mime,
        size_bytes: picked.file.size,
        width: picked.width,
        height: picked.height,
      });

      setPhase("saved");
      clearPicked();
      onUploaded?.();
    } catch {
      setPhase("error");
      setError("That didn't save — check your connection and try again.");
    }
  }

  return (
    <Card
      variant={embedded ? "default" : "accent"}
      density={embedded ? "normal" : "roomy"}
      className={cn("space-y-4", className)}
    >
      {/* ── Header: a calm invitation. Suppressed when embedded — the note above
          already owns the headline. ── */}
      {embedded ? null : (
        <div className="space-y-1.5">
          <h3 className="text-lg font-semibold tracking-tight text-[var(--ink)]">
            Show your work
          </h3>
          <p className="text-sm leading-relaxed text-[var(--muted)]">
            Snap a photo of your work{lessonTitle ? ` on ${lessonTitle}` : ""}. Optional, and no
            pressure.
          </p>
        </div>
      )}

      {/* Hidden inputs: one for the library, one that opens the camera on mobile. */}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        className="sr-only"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {picked ? (
        // ── Local preview thumbnail (works with or without a backend) ──
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)]">
              {previewBroke ? (
                <span className="flex h-full w-full items-center justify-center font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
                  {picked.ext}
                </span>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- local object URL, not a remote asset
                <img
                  src={picked.previewUrl}
                  alt="Preview of the work you're about to save"
                  className="h-full w-full object-cover"
                  onLoad={handlePreviewLoad}
                  onError={() => setPreviewBroke(true)}
                />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate text-sm text-[var(--ink)]">{picked.file.name}</p>
              <p className="font-mono text-[11px] tabular text-[var(--muted)]">
                {formatBytes(picked.file.size)}
                {picked.width && picked.height ? ` · ${picked.width}×${picked.height}` : ""}
              </p>
              <button
                type="button"
                onClick={clearPicked}
                className="inline-flex items-center gap-1 text-[12px] text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-2 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)]"
              >
                <X aria-hidden className="h-3 w-3" /> Choose a different photo
              </button>
            </div>
          </div>

          {canSave ? (
            <Button
              variant="primary"
              className="w-full"
              loading={phase === "uploading"}
              onClick={handleSave}
            >
              {phase === "uploading" ? "Saving…" : "Save"}
            </Button>
          ) : (
            <div className="rounded-[var(--radius)] border border-dashed border-[var(--hairline)] bg-[color-mix(in_srgb,var(--accent)_5%,transparent)] px-4 py-3">
              <p className="text-[13px] leading-relaxed text-[var(--ink)]">
                Sign in and connect Supabase to save your work.
              </p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--muted)]">
                For now this preview stays on your device — nothing is uploaded.
              </p>
            </div>
          )}
        </div>
      ) : (
        // ── Empty state: the two calm ways to add a photo ──
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => inputRef.current?.click()}>
            <ImageUp aria-hidden className="h-4 w-4" /> Choose a photo
          </Button>
          <Button variant="ghost" onClick={() => cameraRef.current?.click()}>
            <Camera aria-hidden className="h-4 w-4" /> Take a photo
          </Button>
        </div>
      )}

      {error ? (
        <p role="alert" className="text-[12.5px] leading-relaxed text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}

      {phase === "saved" ? (
        <p role="status" className="flex items-center gap-1.5 text-[12.5px] text-[var(--accent)]">
          <Check aria-hidden className="h-3.5 w-3.5" /> Saved.
        </p>
      ) : null}

      {/* One subtle privacy line — only in standalone mode; when embedded, the
          note above already states it for the whole surface. */}
      {embedded ? null : (
        <p className="border-t border-[var(--hairline)] pt-3 text-[11px] leading-relaxed text-[var(--muted)]">
          Only you can see your uploads.
        </p>
      )}
    </Card>
  );
}
