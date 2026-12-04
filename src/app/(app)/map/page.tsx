import type { Metadata } from "next";
import { KnowledgeMapClient } from "@/features/deltamu/KnowledgeMapClient";

export const metadata: Metadata = {
  title: "Knowledge Map",
};

export default function MapPage() {
  return <KnowledgeMapClient />;
}
