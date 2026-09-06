import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Today",
};

/**
 * /today — the Prep front door. The personal home is the study day; this
 * alias exists so the copy ("open Today") has a real address. Returning
 * users land here from the masthead and landing; first-run explains itself
 * on the same surface.
 */
export default function TodayPage() {
  redirect("/dashboard");
}
