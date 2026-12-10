import type { Metadata } from "next";
import { NotebookClient } from "./NotebookClient";

export const metadata: Metadata = {
  title: "Mathematical Codex",
};

export default function NotebookPage() {
  return <NotebookClient />;
}
