import { Suspense } from "react";
import type { Metadata } from "next";
import { MentorClient } from "@/features/deltamu/MentorClient";

export const metadata: Metadata = {
  title: "AI Mentor",
};

export default function MentorPage() {
  return (
    <Suspense fallback={<div className="min-h-[50vh]" aria-busy="true" />}>
      <MentorClient />
    </Suspense>
  );
}
