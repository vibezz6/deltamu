import { NextResponse } from "next/server";
import { APP_NAME, APP_VERSION } from "@/lib/app/meta";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isSupabaseConfigured();
  let supabaseReachable = false;

  if (configured) {
    try {
      const supabase = await createClient();
      const { error } = await supabase
        .from("subjects")
        .select("id", { count: "exact", head: true });
      if (!error) {
        supabaseReachable = true;
      }
    } catch {
      supabaseReachable = false;
    }
  }

  return NextResponse.json({
    ok: !configured || supabaseReachable,
    app: APP_NAME,
    version: APP_VERSION,
    supabaseConfigured: configured,
    supabaseReachable,
    cloudSyncReady: supabaseReachable,
  });
}
