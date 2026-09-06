import { redirect } from "next/navigation";

/**
 * /dashboard — backwards-compat alias. The Prep front door is /today;
 * redirect here so old links, tests, and bookmarks land on Today.
 */
export default function DashboardPage() {
  redirect("/today");
}
