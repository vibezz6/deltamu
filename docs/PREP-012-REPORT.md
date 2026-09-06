# PREP-012 Report

Tell King: Sittings 01–10 audited against the King doc — one real bug found and fixed (Sitting 03 had two right answers; now exactly one); weakest sittings deepened; reflect jot saves to the notebook; backup round-trips in a real browser; viewports measured at 375/1280 with zero overflow; doctor green, e2e 33/33, no push. How vibezz starts Sitting 01 tomorrow: open Prep → Start today's sitting → work 4,706 on paper → check → jot the reflect → Done. Pin it if it mattered.

## Wave A — audit (docs/PREP-012-SITTING-AUDIT.md)
Every sitting: 3 beats, worked, 4 tries + solutions recomputed, sealed key
checked against the doc, pitfalls ×3, reflect, tone. Result: 9 clean, 1 real
bug (03: B 15/18 also equals 5/6 → replaced with 15/16 + explain + unit test).
Stale prep.ts header fixed.

## Wave B — depth (07/09/10)
07: sauce-scaling framing, no-match rule, reasonableness close. 09: pick the
shaky idea, cover-test for filler, classmate-not-teacher. 10: phone-in-other-
room, margin-itch rule, pack-materials shutdown. No visuals where none fit —
stated, not faked.

## Wave C — tomorrow readiness
Close screen: reflect prompt + jot textarea that saves tagged notes (not a
desk step). E2E proves: walk 01 → jot saves → Done → dashboard shows Done +
"Sitting 02 is next". Resume via started-lessonCookies; map chips honest.

## Wave D — local systems
Browser round-trip e2e: export → file contains note → delete → import →
note back; corrupt file → calm error. Migration idempotent (unit). No
prep_* key drift (profile/notebook/pins/legacy-cookie + inherited progress).

## Wave E — measured QA
Viewport spec asserts scrollWidth ≤ innerWidth at 375 + 1280 across home,
desk (fractions-heavy sitting), notes, review, settings — measured green.
PREP-RUN unchanged (still accurate). Full: eslint clean, unit 291+,
e2e 33/33, doctor green.

## Honest remains
- Note timestamps relative + title-absolute; no absolute column.
- Export/import download e2e covers one round-trip path, not every browser.
- KaTeX answers live in the JS bundle (sealed by flow, not by crypto).
