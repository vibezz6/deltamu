import type { Metadata } from "next";
import { ConceptLabsGalleryClient } from "@/features/deltamu/ConceptLabsGalleryClient";

export const metadata: Metadata = {
  title: "Concept Labs",
};

export default function LabsPage() {
  return <ConceptLabsGalleryClient />;
}
