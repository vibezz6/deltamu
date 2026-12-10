import type { Metadata } from "next";
import { MentorClient } from "@/features/deltamu/MentorClient";

export const metadata: Metadata = {
  title: "AI Mentor",
};

export default function MentorPage() {
  return <MentorClient />;
}
