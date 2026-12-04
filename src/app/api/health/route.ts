import { NextResponse } from "next/server";
import { APP_NAME, APP_VERSION } from "@/lib/app/meta";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isSupabaseConfigured();
  let supabaseReachable = false;
  let subjectCount: number | null = null;
  let deltamuTablesReady = false;
  let errorMessage: string | null = null;

  if (configured) {
    try {
      const supabase = await createClient();
      const { count, error } = await supabase
        .from("subjects")
        .select("id", { count: "exact", head: true });
      if (error) {
        errorMessage = error.message;
      } else {
        supabaseReachable = true;
        subjectCount = count ?? 0;
      }

      // Check that our DeltaMu mastery tables exist in PostgREST schema cache
      const { error: dmErr, status: dmStatus } = await supabase
        .from("dm_node_mastery" as never)
        .select("id")
        .limit(1);
      if (!dmErr && dmStatus >= 200 && dmStatus < 400) {
        deltamuTablesReady = true;
      }
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : "Unknown error";
    }
  }

  return NextResponse.json({
    ok: !configured || supabaseReachable,
    app: APP_NAME,
    version: APP_VERSION,
    supabaseConfigured: configured,
    supabaseReachable,
    cloudSyncReady: supabaseReachable,
    deltamuTablesReady,
    subjectCount,
    ...(errorMessage ? { error: errorMessage } : {}),
  });
}
