import { Suspense } from "react";
import type { Metadata } from "next";
import { KnowledgeMapClient } from "@/features/deltamu/KnowledgeMapClient";

export const metadata: Metadata = {
  title: "Personal Math Vault",
};

export default function MapPage() {
  return (
    <Suspense fallback={<div className="min-h-[85vh] min-w-0 px-4 py-6 sm:px-6" aria-busy="true" />}>
      <KnowledgeMapClient />
    </Suspense>
  );
}
