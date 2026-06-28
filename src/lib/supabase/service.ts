import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";
import type { Database } from "./types";

/**
 * Service-role Supabase client. BYPASSES row-level security, so it must NEVER
 * touch the browser.
 *
 * `import "server-only"` makes any client-side import a build error, and the
 * key is read from `SUPABASE_SERVICE_ROLE_KEY` (no `NEXT_PUBLIC_` prefix) so it
 * is never inlined into the client bundle. Use only in trusted server code
 * (admin tasks, seeding, content writes).
 */
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

/** True only when the URL and the secret service-role key are both present. */
export function isServiceRoleConfigured(): boolean {
  return SUPABASE_URL.length > 0 && SERVICE_ROLE_KEY.length > 0;
}

export function createServiceRoleClient() {
  if (!isServiceRoleConfigured()) {
    throw new Error(
      "Service role is not configured. Set SUPABASE_SERVICE_ROLE_KEY " +
        "(server-only secret — never expose it to the browser); see SETUP.md.",
    );
  }

  return createSupabaseClient<Database>(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
