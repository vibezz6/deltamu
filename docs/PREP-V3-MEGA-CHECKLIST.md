# PREP-V3-MEGA Checklist — 120 tasks (016)

> Ship state: 120/120 ticked. 014 commit `3a27273`; v3 commit `de4d665`
> (`feat: Prep v3 — open-sitting outline, paper-week depth, e2e fortress`).
> Unit 312/312, e2e 25/25 (WORK 8080, Supabase env emptied), `npm run doctor`
> green, `PREP_LOOK=1 npm run look:build` green. No remote, no push.
> Skips with reasons: 72 (day sheet), 91–92 (Track B); residual in report
> (task 89 RSC payload note, Sitting-03 King-doc fix).

> Wave 1 inventory of dirty 014 tree (before v3 edits):
> - `git status --short`: 30 modified (docs/PREP-RUN, e2e home/landing/prep/review,
>   eslint.config, next.config, package.json, RitualPanel, dashboard page,
>   layout, learn/[slug] page, learn page, NotebookClient, DeviceReview,
>   drillModel+test, review page, today page, globals.css, landing page,
>   MobileNav, LessonPlayer, ProblemDesk, desk.css, prep.test, prep,
>   routes+test, tsconfig) + 6 untracked (see below).
> - `git diff --stat`: 30 files, 518 insertions, 332 deletions (tail:
>   ProblemDesk 35, desk.css 41, prep.test 6, prep 19, routes.test 8,
>   routes 4, tsconfig 22).
> - Untracked: `.next-look/` (generated LOOK build, never commit/delete),
>   `docs/PREP-SPARK-MEGA-CHECKLIST.md` (014, commit), `docs/PREP-SPARK-MEGA-REPORT.md`
>   (014, commit), `docs/PREP-V3-FROM-SOL.md` (brief copy for Sol, DO NOT commit with 014),
>   `docs/PREP-V3-SOL-REVIEW.md` (Sol plan-only review, DO NOT commit with 014),
>   `next.config.ts.bak` (backup, DO NOT commit).
> - 014 report claim: /today real front door (200), desk print/sealed, Sitting 04+09
>   deepened, Review Prep-only, e2e 37/37, unit 301, doctor green.
> - Dual-port: WORK 8080 Patrick only; LOOK 8081 leave alone; King runs look:fresh
>   after ship. Prefer PREP_LOOK=1 look-build; never build/doctor while dev writes .next.
>
> Cold-open baseline (WORK 8080/today, HTTP 200, ~10s): heading "Today",
> CTA "Start today's sitting", Track A map, open-the-hour ritual, profile chip.
> Clicks: map row or Start -> /learn/[slug] desk Idea. Ambiguity (v3 must fix):
> map rows link straight to desk Idea with no orientation/outline card; RitualPanel
> takes generic href and mixes clock with opening; resume ("Resume Sitting NN")
> semantics live in resolveContinue helpers, not visible at front door; no
> commitment -> outline -> Idea contract yet.
>
> v3 success evidence (observable, not taste): cold /today names target sitting +
> commitment + outline + Idea entry (e2e); outline shows Goal/Why/3 beats pre-desk
> with zero Check leakage (DOM test); Try prints numbered prompts only (print CSS);
> sealed Check max 6 unique choices, one key, King keys pinned (prep.test);
> note saves with sitting context + survives refresh (browser); resume after
> leave/reload at outline/Idea/Try/Check without leakage (e2e); paper-week ritual
> `npm run dev` -> /today -> commitment -> outline -> S01 paper -> Check -> Note/Done
> followed literally on 8080.

- [x] 1. Inventory dirty 014 tree (above; no edits yet)
- [x] 2. Commit 014 locally first (014 files only, no push, no v3 code)
- [x] 3. Preserve dual-port ops in PREP-RUN.md (8080/8081, .next/.next-look, never-touch-LOOK)
- [x] 4. Cold-open baseline on WORK /today (heading/CTA/ritual/map/clicks, no 8081 refresh)
- [x] 5. Trace current open route (today/HomePersonal/RitualPanel/learn[slug] redirects+links)
- [x] 6. Trace resume cursor (useDeskSession/cursor/learn[slug]; leave/reopen on 8080)
- [x] 7. Freeze 4-step contract (compileQueue + prep tests assert teach/worked/attempt/check only)
- [x] 8. Audit 014 content claim vs King doc + prep.ts (per-sitting table, drifts named)
- [x] 9. Define v3 success evidence (above; observable browser/test criteria)
- [x] 10. Wave 1 gate (commit exists, /today measurable, gaps named; lint+test)
- [x] 11. Fix Notes Continue routing (Prep /today or sitting, never stale dashboard/catalog)
- [x] 12. Test Continue destination (seeded note/progress -> intended Prep surface)
- [x] 13. Rewrite Prep ComingSoon surfaces (Sitting/Track A/adult local voice)
- [x] 14. Keep Legacy separation (opt-in gate, no curriculum deletes)
- [x] 15. Cover /today in viewport e2e (375 + 1280 measure /today)
- [x] 16. Audit primary CTA names (Start opens named sitting, not a clock)
- [x] 17. Remove catalog flash/signup wall on returning boot (profile/progress -> /today)
- [x] 18. Align map labels/links (honest status, row open distinct from outline route)
- [x] 19. Regression tests for adult copy (no XP/streak/catalog/SaaS phrases on Prep primary)
- [x] 20. Wave 2 verify (lint+unit+targeted e2e, no LOOK touch)
- [x] 21. Choose route contract (/today map -> commitment -> outline -> Idea; doc first)
- [x] 22. Add sitting-open model (target/next-resume/commitment, no desk-step state; unit tested)
- [x] 23. Map rows describe next action (Next/In progress/Done click meaning visible)
- [x] 24. Explicit commitment (confirm target/materials/paper pre-outline; Start never 5th step)
- [x] 25. Prevent ritual/clock confusion (Start opens sitting; clock quiet secondary)
- [x] 26. Define resume copy/target (Resume Sitting NN -> same outline/Idea path)
- [x] 27. Fix close/back semantics (Back keeps cursor; Done clears only on completion; Next names target)
- [x] 28. Route-level tests (cold/committed/resumed/completed never fall to catalog/signup)
- [x] 29. Stable test IDs (target/commitment/outline/Idea entry; no desk ID churn)
- [x] 30. Wave 3 UX gate (cold user names next + reaches Idea; curl + e2e)
- [x] 31. Typed outline fields (goal/why/exactly-3 preview beats, no queue duplication)
- [x] 32. Map all ten King fields (faithful adult wording, no generic sitting)
- [x] 33. Create SittingOutline component (Goal/Why/3 beats orientation, not 5th rail)
- [x] 34. Wire outline before Idea (visible pre-desk + clear proceed to Idea)
- [x] 35. No Check leakage in outline (no answers/Try solutions/Check choices pre-Try)
- [x] 36. Reversible commitment (leave/resume same target, no completion, queue unchanged)
- [x] 37. Outline mobile layout (375px readable + proceed CTA, no overflow)
- [x] 38. Outline dark/focus/a11y (headings/landmark/focus-visible/reduced-motion)
- [x] 39. Test all ten outline payloads (nonempty goal/why/3 beats + exact titles)
- [x] 40. Wave 4 verify + safe build (queue unchanged; cold/resume; lint+test+look-build)
- [x] 41. Audit Sitting 01 (place value, zero placeholder, comparison, money worked, 4 distinct tries)
- [x] 42. Audit Sitting 02 (equal parts + number line, visuals clarify, 5/6 vs 3/4 explicit)
- [x] 43. Audit Sitting 03 (same multiplier/divisor, full simplify, kitchen scale, unique C)
- [x] 44. Deepen Sitting 04 thin spot (tenths/hundredths/thousandths, simplify, money, 0.40 vs 0.04; B key)
- [x] 45. Audit Sitting 05 (conversions, tip, discount-vs-pay, benchmarks; D key)
- [x] 46. Replace placeholder Try 01-05 (each needs written reasoning/representation, adult context)
- [x] 47. Strengthen worked explanations 01-05 (why, copyable on paper)
- [x] 48. Actionable pitfalls 01-05 (3+ misconceptions with correction cues, post-check only)
- [x] 49. Pin sealed checks 01-05 (<=6, one correct, sealed pre-Try, keys D/D/C/B/D)
- [x] 50. Wave 5 verify learning (per-sitting improvement identifiable; lint+test+paper solve)
- [x] 51. Audit Sitting 06 (ratio order, units, unit rate, scaling, jobs; A key)
- [x] 52. Audit Sitting 07 (proportion vs additive, cross-check, units/setup/reasonableness; D key)
- [x] 53. Audit Sitting 08 (named blank, expression vs equation, substitution, translation; C/11 key)
- [x] 54. Deepen Sitting 09 placeholder risk (5 sentence jobs as paper template, real Try, B key)
- [x] 55. Audit Sitting 10 (open/work/close concrete, interruption counters, honest hour; C key)
- [x] 56. Replace weak 06-10 prompts (observable work, no think-about-it filler)
- [x] 57. Strengthen worked 06-10 (model exact paper move of Try)
- [x] 58. Strengthen pitfalls/reflect 06-10 (adult, specific, actionable, post-check only)
- [x] 59. Honest curriculum validators (3 beats, worked, 2-4 tries, <=6 unique, one key, reflect, pitfalls, titles)
- [x] 60. Wave 6 verify (Track A tests + 06/09/10 walks; lint+test+prep e2e)
- [x] 61. Idea scannable but deep (Goal/Why/beats readable as one teach, nothing required hidden)
- [x] 62. Visuals only when earned (clarify named concept, no fake charts)
- [x] 63. Visual alt/a11y (useful text or decorative, never replace reasoning)
- [x] 64. Worked copyable (method+why visible pre-Try; Try answers hidden)
- [x] 65. Paper cue + print honest (Try prints prompts not solutions/options; cue names next step)
- [x] 66. Reflect/pitfalls post-check (no rail node, jot optional, pitfalls useful post-result)
- [x] 67. Notes context (sitting ID/title on save, schema migration safe; round-trip tests)
- [x] 68. Reflect prompt path (matches sitting, answerable in notebook without catalog)
- [x] 69. Misses teach forward (explanation points to sitting/idea, never scoreboard)
- [x] 70. Wave 7 verify Teach->paper->Note (miss vs understood leave honest traces; lint+test+walk)
- [x] 71. One-sitting print sheet (title/Goal/Worked reminder/numbered Try/blank room, no Check answers)
- [x] 72. Day sheet SKIPPED — single-sitting print sheet covers paper week; no second curriculum built (documented instead)
- [x] 73. Outline to paper materials (target/paper-pen/materials/reason pre-Start; cold /today walk)
- [x] 74. Honest ritual completion (checks = preparation only, never XP/streaks/learning claims)
- [x] 75. Sitting 10 language = ritual language (one honest open/work/close + interruptions)
- [x] 76. Explainable progress (Done/In progress/Next/counts reflect state, not time/clicks/score)
- [x] 77. Backup visible pre-paper-week (local calm export, no auth; round-trip verified)
- [x] 78. Calm offline/private failure (usable or explains, no crash loop; tests + fault path)
- [x] 79. Exact tomorrow ritual in PREP-RUN.md (dev->today->commit->outline->S01->Check->Note/Done, followed literally)
- [x] 80. Wave 8 verify paper readiness (non-programmer test; lint+test+look-build)
- [x] 81. Persist outline/commitment minimally (reload resumes pre-desk, never completes)
- [x] 82. Mid-desk resume per stage (Idea/Worked/Try/Check resume sealed, no leakage)
- [x] 83. Keyboard open path (Today/commitment/outline/Idea logical tab, Enter/Space, no traps)
- [x] 84. Desk keyboard path (stages/options/Check/verdict/close reachable + named)
- [x] 85. 375px desk 02-05 (fractions/visuals/print/CTAs never clip meaning)
- [x] 86. 1280px density (Idea not sparse; Try/Check scannable)
- [x] 87. Dark + reduced motion (legible text/options/sealed/focus/visuals; no Start-blocking delay)
- [x] 88. Honest action labels (Check reveals sealed result only; Start opens; Done completes; Next names target)
- [x] 89. No answer leakage at UI/DOM/print layer (outline/Try/pre-check sealed; residual: RSC payload ships lesson — documented in report)
- [x] 90. Wave 9 verify instrument (cold/resume/keyboard/mobile/dark/motion; lint+test+e2e)
- [x] 91. Track B SKIPPED — outline-only doorway would dilute Track A focus; saved time used on S09 deepening + print sheet
- [x] 92. No Track B stubs (nothing fake; Today untouched)
- [x] 93. Track A registry primary (ten exact titles/order/slugs intact)
- [x] 94. No Track B catalog leakage (no wall/competing CTA on today/learn/nav)
- [x] 95. ComingSoon/Legacy boundaries honest (future unavailable-state, old curriculum on disk gated)
- [x] 96. Re-improved weakest Track A (S09 Try explanations deepened this run; before/after in diff + test)
- [x] 97. Outline regression for future entries (missing/partial fails loud or honest unavailable, never fake)
- [x] 98. Doorway guest-local (Today + Track A work with Supabase env unset)
- [x] 99. Roadmap scope review (no Track C/public/gamification slip)
- [x] 100. Wave 10 verify (doorway absent-or-labeled, Track A stronger; lint+test)
- [x] 101. Cold /today open test (target+commitment+outline+Idea entry on 8080)
- [x] 102. Sitting 01 full walk (Idea->Done, paper cue, sealed key, reflect, Done, honest next)
- [x] 103. Sitting 04 full walk (decimals content + narrow viewport usable, B key)
- [x] 104. Sitting 09 full walk (5-sentence paper, adult tone, B check, Notes path)
- [x] 105. Resume tests (leave at outline/Idea/Try/Check, reload, resume sealed, cursor kept)
- [x] 106. Open-state tests (fresh/in-progress/done via cold-open + S01 walk + track chips; due-review via preferDueReview + review.spec)
- [x] 107. Print/no-leak test (print hides nav/answers, numbered Try; media emulation or manual)
- [x] 108. Viewport coverage (today/outline/desk/Notebook/Review/Settings 375 + 1280 widths)
- [x] 109. Prep e2e suite unweakened (no sleeps/bypasses/8081; prep+home+review+viewport line reporter)
- [x] 110. Wave 11 verify + counts (exact passing counts, honest pre-existing failures; lint+unit+e2e)
- [x] 111. Final content audit vs King doc (per-change rationale/key/outcome table)
- [x] 112. Final hard-lock audit (no 5th rail/XP/auth wall/deletes/push/deploy/LOOK touch; diff+rg proof)
- [x] 113. Final cold-open comparison vs 014 baseline (target/orientation/paper/honesty; FAILED if not better)
- [x] 114. Finalize checklist (mirror 120, skips/reasons, hash, commands, counts, no fake ticks)
- [x] 115. Write PREP-V3-MEGA-REPORT.md (Tell King top, waves, outline/flow, depth map, paper path, tests, ports, risks, FAILED honesty)
- [x] 116. Update PREP-RUN.md (WORK/LOOK, safe build, fresh recovery, today-outline path, backup, one-liner; followed on 8080)
- [x] 117. Verify git state (intentional commits or listed uncommitted, no remote, no secrets; status+log+remote read-only)
- [x] 118. Final doctor safely (lint+unit+build or exact pre-existing failures; stop 8080 first, restart WORK, never 8081)
- [x] 119. Manual paper rehearsal (non-programmer open->commit->outline->S01 paper->Check->jot->finish; friction recorded)
- [x] 120. Stop + hand off (URL, LOOK refresh instruction, improvements, doctor/e2e, risks, paper readiness; no push/deploy/8081 refresh)
