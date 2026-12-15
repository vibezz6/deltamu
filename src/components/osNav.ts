/** DeltaMu Whisper-Clean destinations.
 *  Primary top bar keeps 3 ultra-clean destinations (Today · Map · Review);
 *  secondary tools live cleanly inside the `More` menu and Command Palette (`⌘K`).
 */
export const APP_NAV_LINKS = [
  { code: "01", href: "/today", label: "Today", shortLabel: "Today" },
  { code: "02", href: "/map?view=tree", label: "Map", shortLabel: "Map" },
  { code: "04", href: "/review", label: "Review", shortLabel: "Review" },
  { code: "08", href: "/labs", label: "Labs", shortLabel: "Labs" },
  { code: "06", href: "/mentor", label: "AI Mentor", shortLabel: "Mentor" },
  { code: "07", href: "/notebook", label: "Codex", shortLabel: "Codex" },
  { code: "05", href: "/character", label: "Profile", shortLabel: "Profile" },
] as const;

export type OsNavLink = (typeof APP_NAV_LINKS)[number];

export const PRIMARY_NAV_CODES = ["01", "02", "04"] as const;
export const SECONDARY_NAV_CODES = ["08", "06", "07", "05"] as const;
export const MOBILE_TAB_CODES = ["01", "02", "04", "05"] as const;

export function isDeskPath(pathname: string): boolean {
  return /^\/learn\/[^/]+$/.test(pathname);
}

/** Focus-mode routes hide the global navigation chrome to prevent mental fog. */
export function isStudyPath(pathname: string): boolean {
  return (
    pathname.startsWith("/session/") ||
    pathname === "/diagnostic" ||
    pathname.startsWith("/diagnostic/") ||
    isDeskPath(pathname)
  );
}

export function isOsNavActive(
  link: { code: string; href: string },
  pathname: string,
  view?: string | null,
): boolean {
  void view;
  if (link.code === "01") {
    return pathname === "/today" || pathname.startsWith("/dashboard");
  }
  if (link.code === "02") {
    return pathname === "/map" || pathname.startsWith("/map/");
  }
  const base = link.href.split("?")[0] ?? link.href;
  return pathname === base || pathname.startsWith(`${base}/`);
}
