"use client";

import { useState } from "react";
import { MissedNote } from "@/features/uploads/MissedNote";
import { WorkUploader } from "@/features/uploads/WorkUploader";
import { WorkGallery } from "@/features/uploads/WorkGallery";

interface Props {
  lessonSlug: string;
  lessonTitle?: string;
}

/**
 * WorkArea — the calm "what tripped you up?" surface for a lesson page.
 *
 * PRIMARY is a light reflection note (persists to the owner's notes when live;
 * local-only and throw-free otherwise). SECONDARY is a single quiet "Attach your
 * work" toggle that reveals the EXISTING private-bucket uploader; a successful
 * upload refreshes the owner-only gallery below. Everything no-ops calmly with
 * no backend, so the surface still renders for the bundled/offline demo and the
 * gallery stays empty until there's saved work.
 */
export function WorkArea({ lessonSlug, lessonTitle }: Props) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [attachOpen, setAttachOpen] = useState(false);

  return (
    <div className="mx-auto mt-10 max-w-2xl space-y-4">
      <MissedNote
        lessonSlug={lessonSlug}
        lessonTitle={lessonTitle}
        attachOpen={attachOpen}
        onToggleAttach={() => setAttachOpen((open) => !open)}
      />
      {attachOpen ? (
        <WorkUploader
          lessonSlug={lessonSlug}
          lessonTitle={lessonTitle}
          embedded
          onUploaded={() => setRefreshKey((k) => k + 1)}
        />
      ) : null}
      <WorkGallery lessonSlug={lessonSlug} refreshKey={refreshKey} />
    </div>
  );
}
