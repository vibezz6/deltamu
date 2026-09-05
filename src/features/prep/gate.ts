/** Cookie that opts into the Legacy archive (old Simplework catalog). */
export const LEGACY_COOKIE = "prep_show_legacy";

/** Legacy is hidden by default; only an explicit "1" opens it. */
export function legacyOpen(raw: unknown): boolean {
  return raw === "1";
}
