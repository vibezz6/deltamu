# PREP-009 Report

Tell King: Prep has its own face now — emerald paper identity, Sitting-01 landing, streak-free Today, paneled desk formulas, Track A rows with Legacy trimmed from default HTML; e2e 28/28, doctor green, no push. Eyeball: / → /dashboard → /learn/prep-whole-numbers → /review → /notebook → /settings. Deferred: Sittings 02–10 content, Track B/C, measured viewport passes.

## Identity shift (not renames)
- Tokens: warm paper `#faf7f1`, ink `#1d1a14`, deep-emerald accent
  (`#0b6e4f` light / `#4cc38a` dark, dark fg deep green for contrast),
  warm-charcoal dark surfaces. Favicon + manifest follow. No indigo left
  in src/public. Button/Card/Field already token-driven — untouched.
- Landing: trading preview gone; Sitting 01 preview card (digit×place,
  4,706 expansion, paper tries, sealed check), Track A kicker, Browse
  lessons dropped for See Sitting 01 + Start. Locked strings kept
  (headline, Start→/dashboard, Sign in→/login).
- Today: 7-day streak chrome removed (footer now focused + sittings done);
  CTA stays Start today's sitting → Sitting 01; H1 stays Continue (spec).
- Masthead: Prep brand, Sittings/Review/Notebook. Review empties say
  Sittings. No plan/notes/calibration links (spec holds).
- Desk: formula takeaway is an accent-bar panel; progress rail slim 2px
  rounded; option focus ring; KaTeX overflow guard (007, kept).
- Learn: Track A rows hover + roomier; Legacy demoted to a closed archive
  that ships only summary HTML unless opted in (smaller default payload).
- Notebook/Pins: server-painted headers, no blank flash; Settings Archive
  matches system.

## Verify
- eslint clean, unit 275/275, e2e 28/28 (one flaky toHaveURL on first full
  run, clean on re-run — noted in PREP-RUN.md), doctor green.

## Deferred
Sittings 02–10 content, Track B/C, auth, gamification, measured 375/1280
passes, `/dashboard`→`/today` route rename, archive/ folder move.
