import type { Metadata } from "next";
import { ConceptLabsGalleryClient } from "@/features/deltamu/ConceptLabsGalleryClient";

export const metadata: Metadata = {
  title: "Concept Labs · DeltaMu",
};

export default function LabsPage() {
  return <ConceptLabsGalleryClient />;
}
