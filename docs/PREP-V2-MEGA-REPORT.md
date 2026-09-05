# PREP-V2-MEGA Report

Tell King: Prep v2 mega done in simplework — personal local home remains sole front door; schema v2 profile/progress/notes/pins + export/import hardened; Track A sittings 01–10 desk-playable from PREP-TRACK-A-SITTINGS (Idea→Worked→Try→Check, sealed check, adult tone); desk/shell polished; Learn catalog not main path; doctor green; no push / no Vercel. Ready for vibezz paper study tomorrow.

## Waves summary
- W1 (1–10) audit: Prep chrome has no Simplework identity leftovers (only
  Legacy-archive context + account-export filename); home is the front door;
  Sitting 01 flow intact.
- W2 (11–20) storage v2: `store.ts` (schema doc, idempotent migrate, honest
  per-sitting status, resume-beats-next), backup v1+v2, boot-time migrate via
  `<PrepBoot/>`, TrackMap uses the helper. Tests green.
- W3–W7 sittings 02–10: all content from the King doc (goal/why/3 beats,
  worked, 4 tries, sealed ≤6-option checks with King-correct answers, reflect
  + 3 pitfalls each). Registry + `PREP_TRACK_SLUGS` grow per wave; Next chains
  01→…→10 via `trackSlugsFor`; map shows Done/In progress/Next/Soon.
- W8 desk: 44px action buttons via one CSS rule; rail slim; formula panel;
  close actions never touch Learn catalog.
- W9: notebook timestamps + edit, empty states → Start today's sitting,
  review Prep-clean, settings branded. Doctor caught + fixed a type error.
- W10 QA: e2e smoke opens all 10 desks to Idea; export/import round-trip
  covered by unit test (no browser-download e2e — stated, not faked).

## Sittings 02–10 shipped map
02 fractions-parts-line (3/4) · 03 equivalent (10/12) · 04 decimals (8/100) ·
05 percents (25) · 06 ratio (2/3 cup/bowl) · 07 proportions (15) ·
08 letters (11) · 09 writing (ratio definition) · 10 study-close (sealed close).
All: 3 teach beats, worked, 4 tries, sealed 6-option check, reflect, pitfalls.

## Storage schema v2 notes
Keys: prep_profile/profile-cookie, prep_notebook, prep_pins,
prep_show_legacy cookie, simplework_local_progress/review/cursors.
migrate() heals corrupt keys only. Backup v2 accepted, v1 still imported.

## Junk killed
Analytics/SpeedInsights off guest path; streak chrome off Today;
Browse-lessons fallback relabeled; Legacy ships summary-only HTML;
themeColor synced to Prep paper.

## Eyeball URLs (`npm run dev` → 127.0.0.1:8080)
/ → /dashboard → /learn (Track A) → /learn/prep-proportions →
/notebook → /pins → /settings → /settings#archive.

## Remaining sharp edges (honest)
- Viewport passes reasoned, not measured at exactly 375/1280.
- Export/import e2e is unit-level (download flows untested in browser).
- Note timestamps render relative; no absolute dates.
- `/dashboard` route name kept (links/e2e stability).

## Verify
- eslint clean, unit 280+/280+, e2e 30/30, doctor green (lint+test+build).
