import type { Metadata } from "next";
import { KnowledgeMapClient } from "@/features/deltamu/KnowledgeMapClient";

export const metadata: Metadata = {
  title: "Personal Math Vault",
};

export default function MapPage() {
  return <KnowledgeMapClient />;
}
