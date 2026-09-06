# Patrick — MEGA 016 (Prep v3 — learn better / outlines / open-sitting)
# Filename reference: 016-PATRICK-PREP-V3-MEGA (for Spark)

## Feed and operating mode

**Feed model:** Muse Spark 1.3 Contributor Free (**not Omen**).

You are Patrick/Spark. Work only in `~/ai-guest/projects/simplework`. This is a multi-hour mega run: do not wait for King, do not check in, and do not stop after one fix. Use `plan -> implement -> verify -> continue`. If a task is blocked, skip it with one line in the checklist and continue. Execute all 120 tasks in 12 waves of 10. Prep v3 fails if it is not clearly better for opening a sitting and learning on paper tomorrow.

## Hard locks

1. Paper-first **Idea -> Worked -> Try -> Check only**. Do not insert, delete, or reorder desk steps. Goal, Why, and three Teach beats map to Idea; Worked example maps to Worked; 2–4 paper problems map to Try; sealed MC (maximum six choices) maps to Check. Reflect and pitfalls are post-check/Notes, never a fifth rail step.
2. No XP, streaks, live scoreboard, badges, or gamification theater. Progress means sittings completed and ability to explain in own words.
3. No remote push, remotes, secrets sprawl, `.env.local`, Vercel, public deploy, or cloud product work. Personal local only.
4. Guest/local first. No auth or backend requirement for Prep. Do not delete curriculum from disk, including Legacy banks.
5. `/today` is the front door. Personal Today/home is primary; Learn catalog must not return as the main path.
6. Dual ports are sacred: Spark WORK is `http://127.0.0.1:8080`; LOOK is `http://127.0.0.1:8081` and must be left alone. Prefer `PREP_LOOK=1` build verification, or stop 8080 briefly for doctor. King refreshes LOOK after ship.
7. No check-ins. Plan, implement, verify, continue. Record skips honestly.
8. Adult tone: money, kitchen, time, work, and college readiness. No cartoon school voice.

## Already shipped and must not regress

Verify 008–014 rather than undoing them: Prep/local shell and Sitting 01; Prep identity; personal home, Track A, Notes/Pins, backup; Sittings 01–10 and storage v2; 012 audit/depth/reflect/viewport; 013 `/today`, Prep-only navigation, desk v3, ritual, Notes, PWA, and e2e; 014 paper cues/print, sealed Check copy, Sitting 04 and 09 improvements, Prep-only Review, two-port run docs, and e2e/doctor work. The 014 tree is dirty and must be committed by Patrick in Wave 1 before feature work. No remote push.

## Repo truth and key paths

| Area | Real path |
|---|---|
| App | `~/ai-guest/projects/simplework` |
| Content and Track A | `src/features/stem/prep.ts`, `src/features/stem/prep.test.ts` |
| Queue and desk state | `src/features/stem/desk/compileQueue.ts`, `useDeskSession.ts`, `ProblemDesk.tsx`, `ReflectJot.tsx`, `desk.css` |
| Today/home | `src/app/(app)/today/page.tsx`, `dashboard/page.tsx`, `dashboard/HomePersonal.tsx`, `dashboard/RitualPanel.tsx` |
| Local Prep | `src/features/prep/study.ts`, `store.ts`, `profile.ts`, `backup.ts`, `ritual.ts`, `gate.ts` |
| Review | `src/app/(app)/review/`, `src/features/stem/desk/localReview.ts` |
| Notes/Pins/Settings | `src/app/(app)/notebook/`, `pins/`, `settings/` |
| Shell | `src/app/(app)/layout.tsx`, `src/components/MobileNav.tsx`, `src/app/globals.css` |
| Tests/ops | `e2e/prep.spec.ts`, `e2e/viewport.spec.ts`, `e2e/home.spec.ts`, `e2e/review.spec.ts`, `docs/PREP-RUN.md` |
| Truth docs | `notes/trusted/PREP-TRACK-A-SITTINGS.md`, `notes/trusted/PREP-APP-STRUCTURE.md`, `notes/trusted/EDU-APP-ROADMAP.md` |

## Desk mapping (never change)

| King field | Desk step |
|---|---|
| Goal + Why + Teach beats (3) | Idea |
| Worked example | Worked |
| Paper try (2–4) | Try |
| Sealed MC (<=6) | Check |
| Reflect + pitfalls | Post-check / Notes |

Track A exact titles are the ten titles in `notes/trusted/PREP-TRACK-A-SITTINGS.md`. Keep their order, slugs, and King answer keys unless a documented content error is found.

## Verification rhythm

After every wave run `npm run lint` then `npm test`. After Waves 4, 8, and 12 also use a safe build/doctor path. Never run build/doctor while live dev writes `.next`; use `PREP_LOOK=1 npm run look:build` without refreshing LOOK, or stop 8080, run `npm run doctor`, and restart 8080. E2E targets WORK 8080 only. Do not kill 8081, delete `.next-look`, run `look:fresh`, push, deploy, or add secrets.

## 120-task execution brief

### Wave 1 — Land 014 and establish honest baseline

1. [ ] **Inventory the dirty 014 tree** in `docs/PREP-V3-MEGA-CHECKLIST.md`: record `git status --short`, `git diff --stat`, generated `.next-look/`, `next.config.ts.bak`, and the 014 checklist/report; acceptance: every pre-existing path is named before edits; verify: `git status --short && git diff --stat`.
2. [ ] **Commit 014 locally first**: Patrick stages only the existing 014 implementation, checklist, report, and required run-doc changes in `projects/simplework`; acceptance: one clear local commit, no remote/push, no v3 code mixed into it; verify: `git diff --cached --check && git log -1 --oneline`.
3. [ ] **Preserve dual-port operations** in `docs/PREP-RUN.md`: WORK `8080`, LOOK `8081`, `.next` versus `.next-look`, and safe doctor choice; acceptance: explicit “never touch LOOK mid-run”; verify: `rg "8080|8081|next-look|never" docs/PREP-RUN.md`.
4. [ ] **Capture the cold-open baseline** using WORK `/today`, not LOOK; acceptance: checklist records first visible heading, CTA, target sitting, ritual, map, and clicks to Idea within about 10 seconds; verify: browser/manual curl plus a screenshot or dated note, with no 8081 refresh.
5. [ ] **Trace the current open route** from `src/app/(app)/today/page.tsx`, `HomePersonal.tsx`, `RitualPanel.tsx`, and `learn/[lessonSlug]/page.tsx`; acceptance: checklist names every redirect/link and the current ambiguity; verify: `rg "href|Start|Continue|learn/" src/app/'(app)'/today src/app/'(app)'/dashboard src/app/'(app)'/learn`.
6. [ ] **Trace the resume cursor** in `src/features/stem/desk/useDeskSession.ts`, `cursor.ts`, and `learn/[lessonSlug]/page.tsx`; acceptance: mid-sitting resume behavior and failure cases are written down; verify: existing cursor tests plus a manual leave/reopen on 8080.
7. [ ] **Freeze the 4-step contract** in `src/features/stem/desk/compileQueue.test.ts` and `prep.test.ts`; acceptance: tests assert exactly teach/worked/attempt/check kinds and no outline item enters the queue; verify: `npm test -- prep compileQueue`.
8. [ ] **Audit the 014 content claim** against `PREP-TRACK-A-SITTINGS.md` and `prep.ts`; acceptance: a table names each sitting’s Goal/Why/3 beats/worked/4 tries/check/reflect/pitfalls and any drift; verify: targeted content script or unit assertions.
9. [ ] **Define v3 success evidence** in `docs/PREP-V3-MEGA-CHECKLIST.md`: cold open, outline, paper try, sealed check, note, resume, and paper-week ritual; acceptance: each has an observable browser/test criterion, not a taste claim; verify: checklist review.
10. [ ] **Wave 1 gate**: do not proceed until the local commit exists, `/today` is honest enough to measure, and the plan names current route/content gaps; acceptance: checklist has a pass/fail line; verify: `git status --short`, `npm run lint`, `npm test`.

### Wave 2 — Fix early leftovers and language

11. [ ] **Fix Notes Continue routing** in `src/app/(app)/notes/`, `notebook/NotebookClient.tsx`, and any Continue component; acceptance: Continue lands on Prep `/today` or the correct Prep sitting, never a stale dashboard/catalog route; verify: `rg "Continue|dashboard|learn" src/app/'(app)'/notes src/app/'(app)'/notebook` and targeted e2e.
12. [ ] **Test Continue destination** in `e2e/home.spec.ts` or `e2e/prep.spec.ts`; acceptance: a seeded note/progress state clicks Continue and reaches the intended Prep surface; verify: `npx playwright test e2e/home.spec.ts e2e/prep.spec.ts --reporter=line`.
13. [ ] **Rewrite Prep ComingSoon surfaces** in `src/app/(app)/learn/[lessonSlug]/page.tsx` and related components; acceptance: “Sitting”, “Track A”, and adult local language replace browse-lessons/Size-the-book voice on Prep path; verify: `rg -n "Coming soon|Browse lessons|Size the book|lesson" src/app src/components | head -80`.
14. [ ] **Keep Legacy separation** in `src/features/prep/gate.ts`, `settings/LegacyToggle.tsx`, and catalog fallbacks; acceptance: no curriculum file is deleted and Legacy is opt-in; verify: `git diff --name-status` and gate tests.
15. [ ] **Cover `/today` in viewport e2e** in `e2e/viewport.spec.ts`; acceptance: 375 and 1280 measure `/today`, not only an old alias; verify: `npx playwright test e2e/viewport.spec.ts --reporter=line`.
16. [ ] **Audit primary CTA names** in `today/page.tsx`, `RitualPanel.tsx`, and `ProblemDesk.tsx`; acceptance: Start means open the named next/resume sitting, not merely start a clock; verify: browser role assertions and `rg "Start|Continue"`.
17. [ ] **Remove catalog flash or signup wall** on returning local Prep boot in `src/app/page.tsx`, `PrepBoot.tsx`, and route guards; acceptance: local profile/progress reaches `/today` without Learn/auth interruption; verify: `npx playwright test e2e/landing.spec.ts e2e/home.spec.ts --reporter=line`.
18. [ ] **Align map labels and links** in `today/page.tsx` and `prep.ts`; acceptance: map status is honest and a row’s open action is clearly distinct from the future outline route; verify: existing Track A assertions plus manual 375px check.
19. [ ] **Add regression tests for adult copy** in relevant e2e/spec files; acceptance: no primary Prep surface contains cartoon/SaaS/catalog phrases; verify: `rg -n "XP|streak|scoreboard|Browse lessons|Size the book|Sign in to continue" src/app src/components src/features/prep`.
20. [ ] **Wave 2 verify**: all leftovers are fixed or listed with reasons; acceptance: lint, unit, and targeted e2e are green without touching LOOK; verify: `npm run lint && npm test`.

### Wave 3 — Make open-a-sitting explicit

21. [ ] **Choose the route contract** in `src/app/(app)/today/page.tsx` and `learn/[lessonSlug]/page.tsx`: `/today` map -> commitment -> outline -> Idea; acceptance: route names and back/resume semantics are documented before implementation; verify: checklist diagram.
22. [ ] **Add a sitting-open model** in `src/features/prep/study.ts` or a small `openSitting.ts`; acceptance: it represents target slug, next/resume state, commitment state, and no desk-step state; verify: pure unit tests.
23. [ ] **Make map rows describe the next action** in `today/page.tsx`; acceptance: Next/In progress/Done does not hide what clicking does; verify: browser at `/today` with fresh and resumed local state.
24. [ ] **Make commitment explicit** in `RitualPanel.tsx` or a neighboring component; acceptance: user confirms target/materials/paper before the outline, while Start never becomes a fifth desk step; verify: component test and keyboard path.
25. [ ] **Prevent ritual/clock confusion** in `RitualPanel.tsx`; acceptance: “Start the sitting” opens the sitting; optional clock remains quiet and secondary; verify: e2e click sequence.
26. [ ] **Define resume copy and target** in `resolveContinue`/dashboard query helpers; acceptance: a mid-sitting user sees “Resume Sitting NN” and the same sitting’s outline/Idea path; verify: cursor fixture plus browser reopen.
27. [ ] **Fix close/back semantics** in `ProblemDesk.tsx` and `learn/[lessonSlug]/page.tsx`; acceptance: Back to Today never loses cursor, Done clears it only after completion, and Next names the next sitting; verify: existing full-session tests plus manual pause/leave.
28. [ ] **Add route-level tests** for cold, committed, resumed, and completed states; acceptance: no state falls into `/learn` catalog or signup; verify: `npx playwright test e2e/prep.spec.ts e2e/home.spec.ts --reporter=line`.
29. [ ] **Use stable test IDs** for target sitting, commitment, outline, and Idea entry; acceptance: IDs express behavior, not CSS, and do not alter desk test IDs; verify: `rg "data-testid" src/app/'(app)'/today src/features/stem/desk`.
30. [ ] **Wave 3 UX gate**: a cold `/today` user can name what opens next and reach Idea in a few obvious actions; acceptance: written before/after sequence; verify: `curl -I http://127.0.0.1:8080/today` plus targeted e2e.

### Wave 4 — Build the learning outline card, safely outside the rail

31. [ ] **Add typed outline fields** in `src/features/stem/prep.ts` or a dedicated `src/features/prep/outline.ts`; acceptance: every Track A sitting exposes goal, why, and exactly three preview beats without duplicating desk queue items; verify: type/unit tests.
32. [ ] **Map all ten King fields** from `PREP-TRACK-A-SITTINGS.md` to outline data; acceptance: wording is faithful, adult, and no sitting is silently generic; verify: content audit test.
33. [ ] **Create `SittingOutline` component** near `today/` or `src/features/prep/`; acceptance: it renders Goal, Why, and 3 Teach beats as orientation, not a fifth rail; verify: RTL/component test.
34. [ ] **Wire outline before Idea** in the open-sitting page/flow; acceptance: from `/today`, outline is visible before desk Idea and a clear proceed action reaches Idea; verify: Playwright route walk.
35. [ ] **Do not duplicate or leak Check** in the outline; acceptance: no answers, Try solutions, or Check choices appear before Try; verify: DOM assertion and `rg "quiz|solution|options"` in outline code.
36. [ ] **Make outline commitment reversible honestly**; acceptance: user may leave and resume the same target without marking completion or changing the desk queue; verify: cursor/progress unit tests.
37. [ ] **Add outline mobile layout** in relevant CSS/global classes; acceptance: 375px has readable Goal/Why/beats and a visible proceed CTA without horizontal overflow; verify: viewport e2e.
38. [ ] **Add outline dark/focus/a11y states**; acceptance: heading hierarchy, landmark/label, focus-visible, and reduced motion are correct; verify: targeted component test and keyboard browser pass.
39. [ ] **Test all ten outline payloads** in `prep.test.ts`; acceptance: every slug has nonempty goal/why, three nonempty beats, and exact title identity; verify: `npm test -- prep`.
40. [ ] **Wave 4 verify and build safely**; acceptance: 4-step queue remains unchanged and outline works cold/resume; verify: `npm run lint && npm test && PREP_LOOK=1 npm run look:build` (or documented safe doctor).

### Wave 5 — Deep content audit and repair Sittings 01–05

41. [ ] **Audit Sitting 01** in `prep.ts` against the King doc; acceptance: place-value explanation, zero placeholder, comparison, money worked example, and four paper prompts each teach a distinct move; verify: content test and manual paper read.
42. [ ] **Audit Sitting 02**; acceptance: equal parts and number-line meaning are both practiced, visuals support rather than decorate, and 5/6 versus 3/4 reasoning is explicit; verify: `prep.test.ts` plus 375px desk.
43. [ ] **Audit Sitting 03**; acceptance: equivalent means same multiplier/divisor, simplification is complete, kitchen scaling is usable, and the unique C answer remains; verify: duplicate-answer unit test.
44. [ ] **Deepen Sitting 04**, the known thin spot, in `prep.ts`; acceptance: tenths/hundredths/thousandths, simplification, money place value, and `0.40 = 0.4` versus `0.04` get separate paper reasoning; verify: four paper prompts and sealed B key test.
45. [ ] **Audit Sitting 05**; acceptance: percent/fraction/decimal conversions, tip, discount versus pay, and a benchmark mental method are taught and practiced; verify: sealed D key and content assertions.
46. [ ] **Replace any placeholder Try prompt** in 01–05; acceptance: each of four prompts requires written reasoning or a representation, with adult context where appropriate; verify: prompt-quality test rejects blank/copy filler.
47. [ ] **Strengthen worked explanations** for 01–05; acceptance: each shows why, not only the answer, and can be copied on paper; verify: nonempty explanation/solution assertions.
48. [ ] **Make pitfalls actionable** for 01–05; acceptance: at least three specific misconceptions each include a correction cue, without entering the desk rail; verify: content test and post-check render.
49. [ ] **Pin sealed checks for 01–05**; acceptance: maximum six choices, one correct option, no answer exposed before paper Try, King keys D/D/C/B/D; verify: `prep.test.ts` and `self-report-lock.spec.ts`.
50. [ ] **Wave 5 verify learning, not paint**; acceptance: a reviewer can identify the instructional improvement per sitting; verify: `npm run lint && npm test` and one manual paper solve per sitting.

### Wave 6 — Deep content audit and repair Sittings 06–10

51. [ ] **Audit Sitting 06** in `prep.ts`; acceptance: ratio order, rate units, unit rate, scaling, and job comparison each have usable paper work; sealed A remains correct.
52. [ ] **Audit Sitting 07**; acceptance: proportion versus additive story, cross-product check, units, setup, and reasonableness are explicit; sealed D remains correct.
53. [ ] **Audit Sitting 08**; acceptance: letter-as-named-blank, expression versus equation, substitution, and English-to-expression translation are distinct; sealed C/11 remains correct.
54. [ ] **Deepen Sitting 09**, known placeholder risk, in `prep.ts`; acceptance: the five sentence jobs are a paper template, the Try requires a real explanation, and the ratio-definition check remains B.
55. [ ] **Audit Sitting 10**; acceptance: open/work/close is concrete, interruptions have counters, and the hour is honest rather than a timer theater feature; sealed C remains correct.
56. [ ] **Replace weak 06–10 prompts**; acceptance: four prompts per sitting produce observable work, not “think about it” filler; verify: prompt-quality test.
57. [ ] **Strengthen worked examples and explanations** for 06–10; acceptance: examples model the exact paper move expected in Try; verify: content assertions and manual read.
58. [ ] **Strengthen pitfalls/reflect prompts** for 06–10; acceptance: adult, specific, actionable, and post-check only; verify: render after Check and Notes save.
59. [ ] **Add honest curriculum validators** in `prep.test.ts`; acceptance: all ten enforce 3 beats, worked example, 2–4 paper tries, <=6 unique choices, one correct answer, reflect, pitfalls, and title/key mapping.
60. [ ] **Wave 6 verify**: run full Track A content tests and a browser walk of 06, 09, and 10; acceptance: no 4-step regression; verify: `npm run lint && npm test && npx playwright test e2e/prep.spec.ts --reporter=line`.

### Wave 7 — Teach UX and Notes learning loop

61. [ ] **Make Idea scannable but deep** in `ProblemDesk.tsx`/`desk.css`; acceptance: Goal/Why/beat body/example/takeaway are readable as one teach, with no hidden required text; verify: desk 375/1280 inspection.
62. [ ] **Use visuals only when content earns them** in `TeachVisual.tsx` and `prep.ts`; acceptance: number line/place value/fraction/percent visuals clarify a named concept, with no fake chart; verify: visual snapshots/manual review.
63. [ ] **Audit visual alt/accessibility**; acceptance: SVGs have useful accessible text or are correctly decorative and never replace written reasoning; verify: RTL/DOM assertions.
64. [ ] **Keep Worked copyable** in `ProblemDesk.tsx`; acceptance: method and why are visible before paper Try, while answers for Try remain hidden; verify: browser DOM checks.
65. [ ] **Keep paper cue and print behavior honest** in `ProblemDesk.tsx`/`desk.css`; acceptance: Try prints prompts, not solutions/options, and cue says what to do next; verify: print media inspection.
66. [ ] **Keep Reflect and pitfalls post-check** in `ReflectJot.tsx` and `CloseScreen`; acceptance: no new rail node, jot is optional for completion, and pitfalls are useful after the result; verify: queue test and full walk.
67. [ ] **Improve Notes context** in `study.ts` and `NotebookClient.tsx`; acceptance: saved note includes sitting ID/title context while preserving local schema migration safety; verify: store round-trip tests.
68. [ ] **Expose a useful reflect prompt path**; acceptance: the prompt matches the sitting and can be answered in the notebook without reopening a catalog; verify: browser save/refresh.
69. [ ] **Make misses teach forward** in `localReview.ts`, `ReviewDrill.tsx`, and `drillModel.ts`; acceptance: miss explanation points to the relevant sitting/idea and never becomes a scoreboard; verify: review unit/e2e.
70. [ ] **Wave 7 verify Teach -> paper -> Note**; acceptance: one miss and one understood sitting leave different but honest learning traces; verify: `npm run lint && npm test` plus manual 8080 walk.

### Wave 8 — Paper-week readiness and ritual honesty

71. [ ] **Design a one-sitting print sheet** in a small Prep component or print CSS; acceptance: title, Goal, Worked reminder, numbered Try prompts, blank working room, and no Check answers; verify: browser print preview/manual PDF inspection.
72. [ ] **Add optional day sheet only if cheap**; acceptance: if added it links one target sitting and does not become a second curriculum or fifth desk step; otherwise document skip reason.
73. [ ] **Connect outline to paper materials** in `RitualPanel.tsx`/outline; acceptance: user sees target, paper/pen/materials, and the reason before Start; verify: cold `/today` walk.
74. [ ] **Make ritual completion honest** in `ritual.ts`/`RitualPanel.tsx`; acceptance: checks record preparation only, never award XP/streaks or imply learning happened; verify: ritual tests and storage inspection.
75. [ ] **Align Sitting 10 language with ritual**; acceptance: open/work/close in content and UI agree on one honest block, including interruption handling; verify: content/UI review.
76. [ ] **Make progress explainable** in `today/page.tsx`/store; acceptance: Done, In progress, Next, and completed count reflect actual state, not time, clicks, or score; verify: fresh/resume/complete fixtures.
77. [ ] **Make backup visible before paper week** in `DataPrivacySection.tsx`/`backup.ts`; acceptance: export is local, calm, and does not require auth; verify: browser export/import round trip.
78. [ ] **Make offline/private storage failure calm** in `store.ts`, `study.ts`, and `PrepBoot.tsx`; acceptance: app remains usable or explains limitation without a crash loop; verify: unit tests and browser fault path if available.
79. [ ] **Write the exact tomorrow ritual** in `docs/PREP-RUN.md`; acceptance: `npm run dev` -> `/today` -> commitment -> outline -> Sitting 01 paper -> sealed Check -> Note/Done is accurate; verify: follow it literally on 8080.
80. [ ] **Wave 8 verify paper readiness**; acceptance: a non-programmer can print or follow the ritual with no ambiguity; verify: `npm run lint && npm test` and safe `PREP_LOOK=1 npm run look:build`.

### Wave 9 — Resume, accessibility, mobile, and desk instrument

81. [ ] **Persist outline/commitment state only where needed** in `store.ts`/cursor helpers; acceptance: reload resumes the intended pre-desk state and does not mark a sitting complete; verify: reload e2e.
82. [ ] **Test mid-desk resume after every rail stage**; acceptance: Idea, Worked, Try, and sealed Check resume correctly without revealing answers; verify: cursor tests plus Playwright.
83. [ ] **Audit keyboard open path** across Today, commitment, outline, and Idea; acceptance: tab order is logical, Enter/Space works, and no trap exists; verify: `e2e/prep.spec.ts` keyboard assertions.
84. [ ] **Audit desk keyboard path** in `ProblemDesk.tsx`; acceptance: stage actions, options, Check, miss verdict, and close actions remain reachable and named; verify: existing a11y e2e plus targeted additions.
85. [ ] **Audit 375px desk content** for sittings 02–05 in `desk.css`/math components; acceptance: fractions, visuals, print action, and CTAs do not clip or obscure meaning; verify: `npx playwright test e2e/viewport.spec.ts --reporter=line`.
86. [ ] **Audit 1280px density**; acceptance: Idea is not a sparse card wall and Try/Check remain scannable; verify: measured browser inspection.
87. [ ] **Audit dark mode and reduced motion** in globals/desk CSS; acceptance: text, selected options, sealed state, focus rings, and visuals remain legible; no decorative delay blocks Start.
88. [ ] **Fix misleading action labels** in desk and home; acceptance: “Check” only reveals the sealed choice result, “Start” opens sitting, “Done” completes, and “Next” names target; verify: role-name assertions.
89. [ ] **Test no answer leakage** across server HTML, outline, Try, print styles, and pre-check DOM; acceptance: solutions/options are absent or appropriately sealed until the permitted moment; verify: Playwright DOM/print assertions.
90. [ ] **Wave 9 verify instrument quality**; acceptance: cold, resume, keyboard, mobile, dark, and reduced-motion paths pass; verify: `npm run lint && npm test` plus targeted e2e.

### Wave 10 — Optional Track B doorway only if cheap

91. [ ] **Decide Track B scope** in `docs/PREP-V3-MEGA-CHECKLIST.md`; acceptance: default is skip unless an outline-only doorway costs little and cannot weaken Track A; verify: explicit decision and reason.
92. [ ] **If included, add typed Track B stubs** outside `prep.ts`’s Track A curriculum; acceptance: stubs are labeled “Track B doorway”, contain no fake lessons, and do not alter primary Today; verify: type/unit tests.
93. [ ] **Keep Track A registry primary** in `prep.ts`/topics; acceptance: ten exact titles/order/slugs remain intact; verify: existing registry tests.
94. [ ] **Prevent Track B catalog leakage** in `today/page.tsx`, `learn/page.tsx`, and navigation; acceptance: no new catalog wall or competing CTA appears; verify: cold `/today` e2e.
95. [ ] **Audit all ComingSoon/Legacy boundaries**; acceptance: future content is honest and old curriculum remains on disk behind the gate; verify: `git diff --name-status` and phrase search.
96. [ ] **Improve weakest Track A sitting again if Track B skipped**; acceptance: use saved time on the weakest measured 01–10 content, not paint; verify: before/after checklist and content test.
97. [ ] **Add outline regression for future entries**; acceptance: a missing/partial future outline fails loudly or renders an honest unavailable state, never fake Goal/Why; verify: validator test.
98. [ ] **Keep auth/backend absent from doorway**; acceptance: guest/local `/today` and Track A work with Supabase env unset; verify: `NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= npm test` and targeted e2e.
99. [ ] **Review product scope against roadmap** in `EDU-APP-ROADMAP.md`; acceptance: no Track C/public product/gamification work slipped in; verify: checklist scope review.
100. [ ] **Wave 10 verify**; acceptance: optional doorway is either safely absent or clearly labeled, and Track A learning is stronger; verify: `npm run lint && npm test`.

### Wave 11 — E2E fortress for the real learning path

101. [ ] **Add cold `/today` open test** in `e2e/prep.spec.ts`; acceptance: within the page, target + commitment + outline + clear Idea entry are proven on WORK 8080.
102. [ ] **Add Sitting 01 full walk**; acceptance: Idea -> Worked -> Try -> Check, paper cue, sealed answer, post-check reflect, Done, and honest next state all pass.
103. [ ] **Add Sitting 04 full walk**; acceptance: decimals/fractions content and narrow viewport remain usable, with B sealed key.
104. [ ] **Add Sitting 09 full walk**; acceptance: five-sentence paper prompt, adult tone, B check, and Notes path are proven.
105. [ ] **Add resume tests**; acceptance: leave at outline, Idea, Try, and sealed Check, reload, and resume without leakage or lost cursor.
106. [ ] **Add open-state tests**; acceptance: fresh, completed, due-review, and in-progress Today targets each choose the honest action.
107. [ ] **Add print/no-leak test**; acceptance: print stylesheet hides navigation/answers and includes numbered Try work; verify with media emulation or documented manual print.
108. [ ] **Extend viewport coverage** in `e2e/viewport.spec.ts`; acceptance: `/today`, outline, desk, Notebook, Review, and Settings pass 375 and 1280 width assertions.
109. [ ] **Run the Prep e2e suite without weakening assertions**; acceptance: no arbitrary sleeps, catalog bypasses, or 8081 baseURL; verify: `npx playwright test e2e/prep.spec.ts e2e/home.spec.ts e2e/review.spec.ts e2e/viewport.spec.ts --reporter=line`.
110. [ ] **Wave 11 verify and record counts**; acceptance: checklist records exact passing test counts and any honest pre-existing failure; verify: lint, unit, targeted e2e.

### Wave 12 — Final honesty, docs, and handoff

111. [ ] **Run final content audit** against `PREP-TRACK-A-SITTINGS.md`; acceptance: every changed sitting has named rationale, key, and learning outcome; verify: test plus checklist table.
112. [ ] **Run final hard-lock audit**; acceptance: no fifth rail, XP/streaks, auth wall, curriculum deletion, push, deploy, or LOOK touch; verify: `git diff --check`, `rg "XP|streak|scoreboard|badge" src/app src/components src/features/prep`.
113. [ ] **Run final cold-open comparison** on WORK 8080 against the recorded 014 baseline; acceptance: v3 is clearly better specifically at target clarity, orientation, paper work, and learning honesty; if not, mark FAILED.
114. [ ] **Finalize `docs/PREP-V3-MEGA-CHECKLIST.md`**; acceptance: it mirrors all 120 boxes, records skips/reasons, commit hash, commands, counts, and no fake ticks; verify: checkbox count script/`rg -c '^\s*[0-9]+\. \[.\]'`.
115. [ ] **Write `docs/PREP-V3-MEGA-REPORT.md`**; acceptance: Tell King at top, wave summary, outline/open flow, sitting depth map, paper-week path, tests, dual-port attestation, residual risks, and FAILED honesty if applicable.
116. [ ] **Update `docs/PREP-RUN.md`**; acceptance: WORK/LOOK rules, safe build, fresh recovery, `/today` outline path, backup, and paper-week one-liner match shipped behavior; verify: follow the instructions on 8080.
117. [ ] **Verify local git state**; acceptance: v3 code/docs are in intentional local commits or clearly listed uncommitted, no remote exists/was added, and no generated secret is present; verify: `git status --short && git log --oneline -3 && git remote -v` (read-only).
118. [ ] **Run final doctor safely**; acceptance: lint, unit, and build pass, or report exact pre-existing failures with proof; verify: stop 8080 before `npm run doctor`, then restart WORK. Never touch 8081.
119. [ ] **Perform final manual paper rehearsal**; acceptance: a non-programmer can open `/today`, commit, read outline, do Sitting 01 on paper, unlock/check honestly, jot, and finish without guessing; record residual friction.
120. [ ] **Stop and hand off to King**; acceptance: report includes open URL, refresh instruction for LOOK, what improved, doctor/e2e status, residual risks, and paper-week readiness; no victory-lap feature, push, deploy, or 8081 refresh.

## Patrick deliverables

- `docs/PREP-V3-MEGA-CHECKLIST.md` with the 120 boxes mirrored and honest evidence.
- `docs/PREP-V3-MEGA-REPORT.md` with wave summary, content/depth map, outline/open-sitting explanation, test counts, two-port attestation, residual risks, and Tell King at the top.
- Updated `docs/PREP-RUN.md` if implementation changes its truthful run path.
- Local commit(s) only. No push, remotes, Vercel, secrets, auth/backend requirement, or curriculum deletion.

## Honesty bar

If Prep does not feel clearly better for opening a sitting and learning on paper tomorrow than the current 014 LOOK snapshot, the mega is **FAILED**. Say which route, sitting, or ritual failed. Do not count visual polish as learning improvement. The outline is orientation, not a fifth step; the desk remains Idea -> Worked -> Try -> Check; progress is completion plus explanation, never gamification.

Tell King:

Patrick/Spark should work only on WORK `http://127.0.0.1:8080`; leave LOOK `http://127.0.0.1:8081` alone and refresh it only after ship with `npm run look:fresh`. Prep v3 is ready only if `/today` clearly leads through commitment -> Goal/Why/three-beat outline -> Sitting 01 Idea, then paper Try -> sealed Check -> optional reflect/Notes, with stronger 01–10 lessons and honest paper-week ritual. Report exact doctor/e2e results, local commit state, residual risks, and whether tomorrow’s paper rehearsal passed. No push, no Vercel, no secrets, no auth requirement, no curriculum deletion.
