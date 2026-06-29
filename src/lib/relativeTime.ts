/**
 * A calm, locale-free relative time: "just now", "5m ago", "3h ago",
 * "yesterday", "4d ago", "2w ago", "3mo ago", "1y ago".
 *
 * Pure and deterministic (no Intl, no locale, no Date formatting), so it is
 * stable across server/client renders and trivially unit-testable. Returns
 * `null` for null / invalid input so callers can render nothing.
 */
export function formatRelativeTime(
  iso: string | null | undefined,
  now: number = Date.now(),
): string | null {
  if (!iso) return null;
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return null;

  const sec = Math.max(0, Math.round((now - then) / 1000));
  const min = Math.floor(sec / 60);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);

  if (sec < 60) return "just now";
  if (min < 60) return `${min}m ago`;
  if (hr < 24) return `${hr}h ago`;
  if (day === 1) return "yesterday";
  if (day < 7) return `${day}d ago`;
  if (day < 30) return `${Math.floor(day / 7)}w ago`;
  if (day < 365) return `${Math.floor(day / 30)}mo ago`;
  return `${Math.floor(day / 365)}y ago`;
}
