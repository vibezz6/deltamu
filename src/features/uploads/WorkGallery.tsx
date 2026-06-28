"use client";

import { useCallback, useEffect, useState } from "react";
import { Lock, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  deleteUpload,
  listLessonUploads,
  type UploadView,
} from "@/features/uploads/actions";

interface Props {
  lessonSlug: string;
  /** Bump to force a reload (e.g. after a sibling uploader saves). */
  refreshKey?: number;
  className?: string;
}

/**
 * WorkGallery — the owner's saved work for one lesson, shown as thumbnails via
 * short-lived SIGNED URLs (never public URLs), newest first, each with a quiet
 * delete.
 *
 * Plug-in-ready: when Supabase is unconfigured or the visitor is signed out, the
 * server action returns an empty snapshot and this renders nothing — the page
 * stays calm and the uploader alongside it carries the "connect to save"
 * message. Everything here is owner-only via the session-scoped server actions.
 */
export function WorkGallery({ lessonSlug, refreshKey = 0, className }: Props) {
  const configured = isSupabaseConfigured();
  const [items, setItems] = useState<UploadView[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busyPath, setBusyPath] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!configured) {
      setLoaded(true);
      return;
    }
    const result = await listLessonUploads(lessonSlug);
    setItems(result.items);
    setLoaded(true);
  }, [configured, lessonSlug]);

  useEffect(() => {
    let active = true;
    void (async () => {
      if (!configured) {
        if (active) setLoaded(true);
        return;
      }
      const result = await listLessonUploads(lessonSlug);
      if (active) {
        setItems(result.items);
        setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [configured, lessonSlug, refreshKey]);

  async function handleDelete(path: string) {
    setBusyPath(path);
    const { ok } = await deleteUpload(path);
    if (ok) {
      setItems((prev) => prev.filter((i) => i.path !== path));
    }
    setBusyPath(null);
    // Re-sync against storage in case a signed URL expired meanwhile.
    if (ok) void load();
  }

  // Nothing to show (and nothing to promise) until there's saved work.
  if (!loaded || items.length === 0) return null;

  return (
    <section className={cn("space-y-3", className)} aria-label="Your saved work for this lesson">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold tracking-tight text-[var(--ink)]">Your saved work</h3>
        <span className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
          <Lock aria-hidden className="h-3 w-3" /> Only you can see this
        </span>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {items.map((item) => (
          <li
            key={item.path}
            className="group relative aspect-square overflow-hidden rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL, not a static asset */}
            <img
              src={item.signedUrl}
              alt="Your saved work"
              className="h-full w-full object-cover"
              loading="lazy"
            />
            <button
              type="button"
              onClick={() => handleDelete(item.path)}
              disabled={busyPath === item.path}
              aria-label="Delete this photo"
              className={cn(
                "absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full",
                "border border-[var(--hairline)] bg-[var(--surface)]/90 text-[var(--muted)] backdrop-blur",
                "opacity-0 transition-opacity hover:text-[var(--ink)] focus-visible:opacity-100 group-hover:opacity-100",
                "disabled:cursor-not-allowed disabled:opacity-50",
              )}
            >
              <Trash2 aria-hidden className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
