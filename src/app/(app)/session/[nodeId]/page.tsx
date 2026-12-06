import type { Metadata } from "next";
import { SessionPlayer } from "@/features/deltamu/SessionPlayer";
import { getNode } from "@/features/deltamu/graph";

interface SessionPageProps {
  params: Promise<{ nodeId: string }>;
  searchParams: Promise<{ mode?: string; tier?: string | string[] }>;
}

function parseQuizTier(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw == null) return undefined;
  const trimmed = raw.trim();
  if (!/^[1-9]\d*$/.test(trimmed)) return undefined;
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 10) return undefined;
  return parsed;
}

export async function generateMetadata({
  params,
}: SessionPageProps): Promise<Metadata> {
  const { nodeId } = await params;
  if (nodeId === "quiz") return { title: "Mastery Quiz" };
  if (nodeId === "review") return { title: "Interleaved Review" };
  if (nodeId === "slips") return { title: "Slip Repair" };
  const node = getNode(nodeId);
  return { title: node?.title ?? "Study Session" };
}

export default async function SessionPage({
  params,
  searchParams,
}: SessionPageProps) {
  const { nodeId } = await params;
  const { mode, tier } = await searchParams;

  if (nodeId === "quiz") {
    return <SessionPlayer mode="quiz" tier={parseQuizTier(tier)} />;
  }

  if (nodeId === "review") {
    return <SessionPlayer mode="review" />;
  }

  if (nodeId === "slips") {
    return <SessionPlayer mode="slips" />;
  }

  return (
    <SessionPlayer
      mode={mode === "review" ? "review" : "lesson"}
      nodeId={nodeId}
    />
  );
}
