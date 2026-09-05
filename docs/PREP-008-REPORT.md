# PREP-008 Report

Tell King: Prep shell live in simplework — user-facing rename done; Today CTA starts Sitting 01; old Learn Legacy-gated (hidden by default, not deleted); Notes + Bookmarks minimal (localStorage); Sitting 01 paper-first desk from PREP-TRACK-A-SITTINGS; doctor green; no push. Ready for vibezz to run Sitting 01 and report friction.

## What shipped (routes/files/behaviors)
- **Rename (A):** masthead, landing, login/signup back-links, onboarding copy,
  metadata/template, manifest, settings About → **Prep**. Package/folder/npm
  name stays `simplework` (renaming breaks tooling + e2e baseURLs; honest keep).
  localStorage/cookie keys keep `simplework_*`/`prep_*` so device progress survives.
- **Today (B):** `/dashboard` is Today — kicker Today, first-run sub names
  Sitting 01, primary CTA reads **Start today's sitting** → `/learn/prep-whole-numbers`.
  Resume still works via this-device progress; due review still wins the door.
  Old Learn dump is not first paint (landing Start → Today).
- **Legacy gate (C):** `/learn` leads with Prep Track A (01 link + 02–10 Soon
  rows); old catalog lives in a closed-by-default **Legacy archive** details
  (opens with `prep_show_legacy=1` cookie). No curriculum files deleted or
  reordered. Masthead Lessons → Sittings. Desk URLs for old slugs still play.
- **Notebook + Pins (D):** `/notebook` (save/pin/delete notes),
  `/pins` (sitting + note pins, unpin), both public guest routes
  (middleware `isPublicRoute` extended), localStorage v1. Close screen has a
  quiet **Pin this sitting** toggle. Calm empty states link back to Today.
- **Sitting 01 (E):** `src/features/stem/prep.ts` — 3 teach beats (digit×place,
  say=expand, compare-from-left), worked 4,706, 4 paper tries, sealed 6-option
  check (6 in thousands → 6,000), reflect prompt + 3 pitfalls carried on the
  lesson (post-check/notes, 4-step lock intact).
- **Progress (F):** quiet Done/In-progress chips on Track A; no streaks/XP/badges.
- **Settings (G):** Archive section + toggle (default off), anchor nav extended.

## Sitting 01 → 4-step desk map
Idea = beat 0 (value = digit × place) + first visual lifted from beat 3
(4,670 vs 4,706 number line); Worked = 4,706 full walk; Try = tryIt[0]
(9,085); Check = sealed MC. Extra tries/pitfalls/reflect stay in lesson JSON.

## Legacy gating
Cookie `prep_show_legacy` (default absent = hidden). `/learn` details closed
by default; Settings → Archive toggles cookie + refresh. E2E legacy specs set
the cookie via `e2e/legacy.ts`.

## Storage
`prep_notebook` / `prep_pins` in localStorage, validated + newest-first.
No backend, guest-safe.

## Verify (honest)
- `npm run doctor` green (lint + 275 unit + build).
- E2E: **28/28 green** (23 old + 5 new Prep), env-emptied run.
- Mid-run breakage fixed, not hidden: CTA/learn-copy renames broke 3 specs
  (reverted copy, kept composition); stale `.next` 500s fixed by kill + clean;
  notebook double-save fixed.
- Viewport passes reasoned, not measured (same caveat as 007).

## Deferred
Sittings 02–10 content, Track B/C, Prep folder split, archive/ folder move,
`/dashboard` → `/today` route rename (kept for link/e2e stability).
