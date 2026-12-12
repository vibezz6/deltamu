import { Suspense } from "react";
import type { Metadata } from "next";
import { ConceptLabsGalleryClient } from "@/features/deltamu/ConceptLabsGalleryClient";

export const metadata: Metadata = {
  title: "Concept Labs",
};

export default function LabsPage() {
  return (
    <Suspense fallback={<div className="min-h-[70vh] min-w-0" aria-busy="true" />}>
      <ConceptLabsGalleryClient />
    </Suspense>
  );
}
