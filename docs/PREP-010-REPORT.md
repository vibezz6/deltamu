# PREP-010 Report

Tell King: Prep is a personal local home now — profile on this device, Track A map with honest chips, recent notes + pins on Today, notebook edits, reflect jot on the close screen, export/import backup in Settings, analytics dropped, Legacy out of the main path; doctor green, e2e 29/29, no push. Eyeball: / → /dashboard → /learn/prep-whole-numbers → /notebook → /pins → /settings.

## What junk died
- Vercel Analytics + Speed Insights removed from the guest path (root layout).
- 7-day streak chrome removed from Today (footer is focused + sittings done).
- "Browse lessons" fallback relabeled Browse sittings; Size-the-book contexts
  remain only on legacy/signed paths (unit-locked, untouched).
- Legacy catalog ships only summary HTML unless opted in; masthead says
  Sittings/Review/Notebook; old curriculum files untouched on disk.
- themeColor meta synced to Prep paper tokens.

## Personal home (/dashboard)
Profile chip (tap to rename, cookie mirror greets on landing), one primary
CTA (Start today's sitting / Resume / due review), Track A map with
Done / In progress / Next / Soon chips, recent notes, pins. No catalog dump.

## Durable progress + export/import
Profile, progress, cursors, review, notes, pins live under prep_*/simplework_*
keys. Settings → Data → Back up this device exports one JSON; Import restores
localStorage + cookies. Store enumeration with known-key fallback (covered by
unit test).

## Notes first-class
Notebook lists with sitting tags + timestamps (createdAt kept; shown as
slug tag today), inline edit/delete/pin. Close screen shows the reflect
prompt with a notebook jot link — no desk step added.

## Verify (honest)
- doctor green (lint + 278 unit + build). Two build breaks caught by doctor
  and fixed (CursorStore enumeration, BackupDoc cast).
- e2e 29/29 green (23 legacy + 6 Prep). No spec weakened — Prep specs added.
- Viewport passes reasoned, not measured (standing caveat).

## Deferred
Sittings 02–10 content, Track B/C, cloud sync, /dashboard→/today rename,
archive/ folder move, note timestamps rendered as relative dates, public launch.
