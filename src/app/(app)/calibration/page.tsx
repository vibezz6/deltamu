import type { Metadata } from "next";
import { CalibrationRunner } from "@/features/calibration/CalibrationRunner";

export const metadata: Metadata = {
  title: "Find your starting line",
};

/**
 * /calibration — the low-stakes placement/calibration shell.
 *
 * This page is intentionally Supabase-agnostic: the entire intro → questions →
 * result flow lives in the client {@link CalibrationRunner} with bundled
 * placeholder questions and a pure client-side computation, so it renders and
 * completes end-to-end even when no project is connected (the middleware passes
 * unconfigured requests straight through). Persistence to placement_* is an
 * owner-only, no-op-unless-connected concern handled inside the runner's
 * completion action.
 */
export default function CalibrationPage() {
  return <CalibrationRunner />;
}
