"use client";

import { useState } from "react";
import { WorkUploader } from "@/features/uploads/WorkUploader";
import { WorkGallery } from "@/features/uploads/WorkGallery";

interface Props {
  lessonSlug: string;
  lessonTitle?: string;
}

/**
 * WorkArea — the complete "show your work" surface for a lesson page: the
 * uploader plus the owner's gallery, wired so a save instantly refreshes the
 * gallery beneath it. Reachable below the player even with no backend (the
 * uploader shows its calm "sign in to save" + local-preview state), so the flow
 * is screenshot-verifiable; the gallery stays empty until there's saved work.
 */
export function WorkArea({ lessonSlug, lessonTitle }: Props) {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="mx-auto mt-10 max-w-2xl space-y-4">
      <WorkUploader
        lessonSlug={lessonSlug}
        lessonTitle={lessonTitle}
        onUploaded={() => setRefreshKey((k) => k + 1)}
      />
      <WorkGallery lessonSlug={lessonSlug} refreshKey={refreshKey} />
    </div>
  );
}
