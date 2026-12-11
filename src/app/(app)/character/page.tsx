import type { Metadata } from "next";
import { CharacterClient } from "@/features/deltamu/CharacterClient";

export const metadata: Metadata = {
  title: "Character",
};

export default function CharacterPage() {
  return (
    <div className="min-w-0">
      <CharacterClient />
    </div>
  );
}
