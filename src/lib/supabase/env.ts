/**
 * Supabase environment access.
 *
 * Only the PUBLIC (anon) values live here — they are safe to ship to the
 * browser. The service-role key is read exclusively in `service.ts`, which is
 * marked `server-only`.
 *
 * `process.env.NEXT_PUBLIC_*` is statically inlined by Next at build time, so
 * these constants resolve in both server and client bundles. When the vars are
 * unset every consumer treats Supabase as "not connected" and stays a no-op.
 */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** True only when both public Supabase values are present. */
export function isSupabaseConfigured(): boolean {
  return SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;
}
