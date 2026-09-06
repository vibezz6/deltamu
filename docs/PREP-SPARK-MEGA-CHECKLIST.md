# PREP-SPARK-MEGA Checklist — 120 tasks (014)

> Wave 1 cold-open honesty audit vs 013 LOOK (WORK 8080/today, 10s):
> - /today is a 307 redirect to /dashboard (flicker, weak front door). /dashboard title says "Continue" not "Today".
> - Masthead brand says Prep (good) but MobileNav /today active misses /dashboard alias.
> - Landing first-run is calm Prep; returning redirects to /today (good) but "Have an account? Sign in" sits mid-hero on Prep path.
> - /learn leads with Track A + collapsed Legacy (good) but page title/metadata says "Learn", legacy index still lists Size-the-book/Adult-money/Odds tracks when opened.
> - Review empty already Prep ("Open Today" + Track A) — keep.
> - No XP/streak/scoreboard chrome on Prep primary (only code comments + signed-in drill streak field, legacy SRS).
> - Desk close Done->home/next honest; Try paper-cue exists but print + sealed-copy can be louder.
> - Spacing/type: prep-display/title/body/meta exist but rhythm 8/12/16/24 not enforced; focus rings exist but uneven; dark tokens exist, low-contrast spots remain.
> - Ritual open-the-hour exists; Start launches desk Idea (good); quiet clock per-mount only.
> - e2e expects /today->/dashboard redirect (legacy); will flip to /today primary.
> Dual-port: Patrick verifies on WORK 8080 only; LOOK 8081 leave alone; King runs look:fresh after ship. Prefer PREP_LOOK=1 look-build for verify.

- [x] 1. Cold-open honesty audit vs 013 LOOK (list above, fix later waves)
- [x] 2. Kill remaining Simplework genetics on Prep primary (titles/copy/chrome, keep package name + curriculum)
- [x] 3. /today polish — real front door, no redirect flicker, primary CTA + open-the-hour + Track A honesty
- [x] 4. Nav honesty — NAV_LINKS + MobileNav Prep-only, aria-current on /today + desk
- [x] 5. Landing returning-user path — calm /today, 1-2 adult paper-first lines, scrub Sign-in walls
- [x] 6. Streak/scoreboard ghost hunt — remove XP/streak/live scoreboard/badges from Prep primary
- [x] 7. Empty-state language audit — adult Prep, CTAs to Today/Start, ban Browse/Size-the-book
- [x] 8. Regression smoke Sitting 01 — Idea->Worked->Try->Check sealed + ReflectJot -> Done on 8080
- [x] 9. Dual-port reminder in checklist notes (done above)
- [x] 10. Wave 1 honesty gate + verify (lint + unit, no 8081 touch)
- [x] 11. Spacing rhythm leap — 8/12/16/24 on home/review/notebook/settings
- [x] 12. Type scale leap 2 — prep-display/title/body/meta, Today scans as instrument
- [x] 13. Motion with reduced-motion — transitions respect prefers-reduced-motion, no Start delay
- [x] 14. Focus-visible polish — CTAs/nav/desk/ritual, light+dark
- [x] 15. Dark mode measured pass — home/masthead/ritual/desk/review/notebook/settings contrast
- [x] 16. Hairlines + surfaces — calm paper, kill noisy shadows on Prep path
- [x] 17. Mobile ~375 visual — no overflow, CTA >=44px, MobileNav match
- [x] 18. Desktop ~1280 calm — Track map + home readable measure
- [x] 19. No identity regression — chrome says Prep, no Simplework marketing via CSS/alt
- [x] 20. Wave 2 verify (lint + unit, WORK /today light+dark, no 8081)
- [x] 21. Print try-sheet quality — numbered Try, chrome hidden, inked stem
- [x] 22. Paper cue unmistakable — loud Try affordance, no keys before Check, keep paper-cue testid
- [x] 23. Sealed-check UX leap — locked until Try, obvious unlock, no dual-CTA confusion
- [x] 24. KaTeX/fraction overflow — 02-05 no blowups at 375/1280
- [x] 25. Mobile desk 375 instrument — no clipped actions, sticky row safe, taps >=44px
- [x] 26. Desk dark-mode readability — stem/math/hint/options/unlock/ReflectJot
- [x] 27. ReflectJot post-check only — never 5th rail, saves with sittingId, pitfalls post-check
- [x] 28. Desk close CTAs Prep-only — Done->Home/Today, Next, Notebook, never Learn catalog
- [x] 29. Desk a11y smoke — focus order, named unlock, aria-current stage
- [x] 30. Wave 3 verify (lint+unit+look-build safe path, desk 01+02 on 8080, no LOOK refresh)
- [x] 31. QA Sitting 01 vs King (D for 6 in 56,078)
- [x] 32. QA Sitting 02 vs King (farthest-right D)
- [x] 33. QA Sitting 03 vs King (unique C, kitchen scale kept)
- [x] 34. QA Sitting 04 vs King (0.08 = B)
- [x] 35. QA Sitting 05 vs King (10% of 250 = D)
- [x] 36. Identify weakest of 01-05 in checklist
- [x] 37. Deepen weakest 01-05 (real depth, adult, keys intact unless King-driven)
- [x] 38. Depth floors 01-05 + prep.test.ts (3 beats, >=1 worked, 4 tries, <=6 options, reflect, >=3 pitfalls)
- [x] 39. Browser spot-check 01/03/05 on 8080
- [x] 40. Wave 4 verify (lint + unit prep modules)
- [x] 41. QA Sitting 06 vs King (broth-per-bowl A)
- [x] 42. QA Sitting 07 vs King (5/8=x/24 D)
- [x] 43. QA Sitting 08 vs King (2a+3 a=4 C)
- [x] 44. QA Sitting 09 vs King (best ratio definition B)
- [x] 45. QA Sitting 10 vs King (strong close C, align ritual)
- [x] 46. Identify + deepen weakest of 06-10
- [x] 47. Depth floors 06-10 + full Track A (PREP_TRACK_SLUGS length 10, indices pinned)
- [x] 48. Regression 01-05 still open, keys unchanged unless documented
- [x] 49. Track A complete calm message (Review/Notes only, no streaks)
- [x] 50. Wave 5 verify (lint + unit all prep sittings)
- [x] 51. Audit Review data source (list old SRS/catalog vs Prep misses)
- [x] 52. Prep-miss due list only (no old catalog queue as Prep Review)
- [x] 53. Spaced revisit honesty (Prep-scoped calm revisit, no backend SRS theater)
- [x] 54. Empty -> Today (Review empty CTA Prep language, never Learn catalog)
- [x] 55. Row open -> Prep desk (Idea/resume, not legacy player unless Legacy)
- [x] 56. No live scoreboard in ReviewDrill (calm mid-drill, no XP/streak)
- [x] 57. Copy scrub lessons->sittings, remove Browse/Size-the-book sticky links
- [x] 58. Dark + mobile Review (readable, >=44px, skeleton matches tokens)
- [x] 59. Tests for Prep-miss filtering / empty->Today + e2e smoke without catalog dump
- [x] 60. Wave 6 verify (lint+unit+look-build safe, no 8081)
- [x] 61. Notebook by sitting quality (group/filter, empty->Start, exact King titles)
- [x] 62. Search quality (client body/title/tags, calm no-matches, case/whitespace fixed)
- [x] 63. Reflect library quality (prompts 01-10 adult, King match, picker, no desk step)
- [x] 64. Create note from prompt (prefill body/title + sitting tag, durable)
- [x] 65. Export notes separately (JSON and/or md, filename pattern, download on 8080)
- [x] 66. Edit/delete reliability (durable, relative + absolute tooltip kept)
- [x] 67. Pins quiet (pin sitting/note, home shows pins, unpin, no dupes, empty->Today)
- [x] 68. Notes a11y (labels, focus visible, heading hierarchy)
- [x] 69. Unit tests store/search/filter/export-notes/reflect-library (no flaky time)
- [x] 70. Wave 7 verify (lint+unit, Notebook search+export on 8080)
- [x] 71. Profile prefs reliability (45/60, theme, migrate safe, Settings wired)
- [x] 72. Migration idempotent (fresh/dirty/vNext safe, unit tests)
- [x] 73. Backup reminder UI (Settings Data Last backup + nudge, local only)
- [x] 74. Import/export reliability (full blob, validate, overwrite confirm, corrupt calm, round-trip on 8080)
- [x] 75. PrepBoot polish (migrate once, private-mode safe, no double-migrate, no first-paint block)
- [x] 76. fresh script footguns (WORK cache only, never LOOK cache/port, never node_modules/curriculum; fix script + PREP-RUN)
- [x] 77. PREP-RUN two-port draft (WORK/LOOK, never-kill-LOOK, refresh after ship, doctor vs live)
- [x] 78. Quota/private-mode calm copy (no crash loops)
- [x] 79. No auth invented for backup (guest local only)
- [x] 80. Wave 8 verify (lint+unit, fresh docs, no LOOK refresh/cache delete)
- [x] 81. Open-the-hour polish (target/materials/phone-away <5s, Start loudest, not a desk step)
- [x] 82. Wire ritual -> next/resume (correct slug, Start->Idea or honest resume)
- [x] 83. Quiet timer honesty (elapsed/countdown quiet dismissible, no spam/points; elapsed-only fallback + reason if flaky)
- [x] 84. Close-the-hour polish (pack/one-line reflect/optional pin, links Jot/Notebook, align Sitting 10)
- [x] 85. Day-key persistence (local, resets next day, no streaks; UTC vs local documented)
- [x] 86. Copy tone for tomorrow paper block (adult local paper-first, what-to-put-on-table)
- [x] 87. Mobile ritual ~375 (usable, Start loudest, checks >=44px)
- [x] 88. Dark-mode ritual (readable, masthead harmony)
- [x] 89. Tests day-key reset / pref defaults + e2e Today open-hour -> Start -> Idea on 8080
- [x] 90. Wave 9 verify (lint+unit+look-build safe, no 8081)
- [x] 91. Keyboard Today/home (Tab chip->ritual->Start->map->pins/notes, no traps)
- [x] 92. Keyboard desk (Idea->Worked->Try->Check->Reflect, options by keyboard, unlock reachable)
- [x] 93. Keyboard notebook/review/settings (search/filters/export/nav, skip link/main landmark)
- [x] 94. Focus visible everywhere Prep primary (icon buttons/custom checks re-audit)
- [x] 95. Empty states a11y (headings + named primary CTA, not color-only)
- [x] 96. ARIA honesty (aria-current nav/stage, sealed unlock named, correct roles)
- [x] 97. Reduced-motion recheck (Wave 2 motion still respected)
- [x] 98. Screen-reader smoke notes (intended names for Start/unlock/Print/Export, Playwright roles)
- [x] 99. No a11y fixes break paper-first (no auto-reveal, sealed stays, locked described)
- [x] 100. Wave 10 verify (lint+unit, keyboard Start->Idea on 8080)
- [x] 101. Full walk Sitting 01 (Idea->Done->home Done+next, WORK 8080)
- [x] 102. Full walk Sitting 02 (sealed D, progress honest)
- [x] 103. Full walk one mid sitting 05/06/08 (document which, stable testids, no waitForTimeout bandaids)
- [x] 104. All 10 Idea smoke (every slug opens to Idea)
- [x] 105. Backup browser e2e (export->clear->import->survive, corrupt calm)
- [x] 106. Viewport 375 (home/desk/notebook/review/settings scrollWidth<=innerWidth)
- [x] 107. Viewport 1280 (same, Track map + desk calm)
- [x] 108. A11y e2e smoke (main landmark, active nav, sealed unlock named, roles)
- [x] 109. Ritual + /today + Review e2e (/today flow, open-hour not blocking Start, Start->Idea, Review empty->Today)
- [x] 110. Wave 11 verify (lint+unit+e2e Prep green, no weaken, counts recorded, never 8081)
- [x] 111. Doctor green without fighting LOOK (stop-8080->doctor->restart or PREP_LOOK build, no LOOK refresh, reds proven if any)
- [x] 112. PREP-RUN final two-port pass (WORK/LOOK, never-kill-LOOK, refresh after ship, stale cache, doctor vs live, paper-week one-liner, no Vercel)
- [x] 113. Checklist honesty sync (ticks match reality, skips reasoned, better-than-013 surfaces named)
- [x] 114. Write docs/PREP-SPARK-MEGA-REPORT.md (Tell King top, Waves 1-12, cold-open, leap2, desk, sittings, Review/Notes/ritual/OS, a11y, e2e/doctor, two-port, edges, eyeball, refresh ask)
- [x] 115. Tell King paragraph (WORK 8080, LOOK leave/refresh, /today Start, Sitting 01 paper, better vs 013, doctor/e2e, no push/Vercel)
- [x] 116. Eyeball path for vibezz on 8080 (5-8 steps纸上 + refresh ask, no mid-run LOOK kill)
- [x] 117. Hard locks attestation (1-8 held)
- [x] 118. Better-than-013 honesty gate (cold open WORK clearly better? else FAILED + leftovers)
- [x] 119. Local commit optional (only if norm, never push, no Vercel, leave 8081)
- [x] 120. Final verify + stop (lint+unit+doctor safe, Tell King top of report + final message, no victory-lap features)
