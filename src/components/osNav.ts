/** Numbered DeltaMu OS destinations. Shared by the desktop rail and mobile bars. */
export const APP_NAV_LINKS = [
  { code: "01", href: "/today", label: "Command Center", shortLabel: "Command" },
  { code: "02", href: "/map?view=universe", label: "Universe", shortLabel: "Universe" },
  { code: "03", href: "/map?view=tree", label: "Skill Tree", shortLabel: "Tree" },
  { code: "04", href: "/review", label: "Missions", shortLabel: "Missions" },
  { code: "05", href: "/character", label: "Character", shortLabel: "Profile" },
  { code: "06", href: "/mentor", label: "AI Mentor", shortLabel: "Mentor" },
  { code: "07", href: "/notebook", label: "Codex", shortLabel: "Codex" },
  { code: "08", href: "/labs", label: "Labs", shortLabel: "Labs" },
] as const;

export type OsNavLink = (typeof APP_NAV_LINKS)[number];

export const MOBILE_TAB_CODES = ["01", "02", "04", "06", "07"] as const;

export function isDeskPath(pathname: string): boolean {
  return /^\/learn\/[^/]+$/.test(pathname);
}

export function isStudyPath(pathname: string): boolean {
  return pathname.startsWith("/session/") || isDeskPath(pathname);
}

/**
 * Universe is active on `/map` with no view or `view=universe`.
 * Skill Tree is active only when `view=tree`.
 */
export function isOsNavActive(
  link: { code: string; href: string },
  pathname: string,
  view: string | null,
): boolean {
  if (link.code === "01") {
    return pathname === "/today" || pathname.startsWith("/dashboard");
  }
  const onMap = pathname === "/map" || pathname.startsWith("/map/");
  if (link.code === "02") {
    return onMap && (view === null || view === "universe");
  }
  if (link.code === "03") {
    return onMap && view === "tree";
  }
  const base = link.href.split("?")[0] ?? link.href;
  return pathname === base || pathname.startsWith(`${base}/`);
}
