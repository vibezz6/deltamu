# Modern Audit — Simplework

Tell King: Simplework is calm and working — Continue → paper → check is solid, guest study needs no login, and the desk flow is clean. The fastest visual win is unifying the landing + dashboard + learn headers and spacing into one quiet system, then polishing mobile nav, desk type scale, and review empty states. No curriculum rewrite needed.

## What the app is
Paper-first math desk: one problem on screen, work on paper, check, next.
Continue on /dashboard is the home: one click to a lesson or due review.
Lessons live on /learn: Size the book on top, Math from zero, English below.
A sitting is 4 desk steps: Idea → Worked → paper Try → one Check.
Close is “That’s the sitting.” Misses go to /review on this device, no login needed.

## Whats already good
- Calm Ink & Paper system: CSS vars, hairlines, small radii, generous whitespace.
- Guest-first: works with no Supabase env, no throw when signed out.
- Desk queue is tight: compileQueue teach/worked/attempt/check, 4 steps only.
- Continue logic is subject-scoped: English misses don’t steal math door.
- Tests are strong: 266+ unit, 23 e2e, doctor = lint+test+build.
- Offline catalog + playable lessons keep /learn fast without backend.

## Whats dated / cluttered / confusing
- Landing (/) vs dashboard vs learn headers don’t share one hero system: sizes jump 4xl → 3xl → 2xl.
- Masthead is thin on mobile: hamburger panel feels bolted on, no active pill.
- Desk type scale is small old-serif + mono mix: kicker/count/body compete.
- /learn is very long: 4 FormulaTracks + full Math + English, no sticky index or collapse.
- Review empty state (“CaughtUp”) is quiet to a fault: no next action.
- Settings mixes appearance + account + privacy + about in one long scroll.
- Buttons/Cards have 3 similar variants but no single primary/secondary story.
- Dark mode uses .dark override but few visual checks in e2e.
- Notes section is attic (URL only) but still in code/routes — confusing for new readers.
- Coming-soon lesson page is polite but dead-end: no suggested next sitting.

## Top 8 modernization tasks (ranked, #1 = best first visual win)

### 1. Unify hero/header system
Files: src/app/page.tsx, src/app/(app)/dashboard/page.tsx, src/app/(app)/learn/page.tsx, src/components/ui/Card.tsx
Effort: S
Risk: Low — copy/spacing only, no logic.

### 2. Desk readability pass
Files: src/features/stem/desk/desk.css, src/features/stem/desk/ProblemDesk.tsx
Effort: S
Risk: Low — type scale, line-height, spacing; keep 4-step queue unchanged.

### 3. Mobile nav + masthead polish
Files: src/components/MobileNav.tsx, src/app/(app)/layout.tsx
Effort: S
Risk: Low — active state, touch target, panel shadow.

### 4. Learn page wayfinding
Files: src/app/(app)/learn/page.tsx, src/features/stem/FormulaTrack.tsx
Effort: M
Risk: Medium — sticky mini-index / collapse; don’t change slug order.

### 5. Review empty + due states
Files: src/app/(app)/review/page.tsx, src/app/(app)/review/DeviceReview.tsx, src/app/(app)/review/ReviewDrill.tsx
Effort: S
Risk: Low — add one clear next action when caught up.

### 6. Button/Card tokens cleanup
Files: src/components/ui/Button.tsx, src/components/ui/Card.tsx, src/app/globals.css
Effort: M
Risk: Medium — consolidate variants, keep data-testid hooks.

### 7. Settings IA split
Files: src/app/(app)/settings/page.tsx, src/app/(app)/settings/AccountSection.tsx, src/app/(app)/settings/DataPrivacySection.tsx
Effort: M
Risk: Low — split into Appearance / Account / Data tabs or anchors.

### 8. Coming-soon → next-sitting nudge
Files: src/app/(app)/learn/[lessonSlug]/page.tsx
Effort: S
Risk: Low — add Continue/next link; no curriculum change.

## Prompt 002 done
Task #1: unified hero/header rhythm — landing h1 4xl/5xl → 3xl, sub to 15px/max-w-xl/mt-3; dashboard sub mt-2 → mt-3. Learn already matched, Card untouched. Logic, routes, Continue, data-testid unchanged. Lint clean on touched files. Eyeball: open /, /dashboard, /learn side by side — same kicker, same 3xl title, same muted sub, first card/CTA at mt-10.

## Prompt 003 done
Tell King: A–D shipped, visual only, queue/SRS/curriculum untouched.
A Desk: desk.css stem 1.6–2rem/1.4, prose 1.08/1.7, hint 0.95, actions mt-2rem, options gap/padding up. Eyeball: /learn/points-times-value reads roomier.
B Nav: MobileNav 10×10 touch, w-52 + shadow panel, active pill bg. Eyeball: small screen menu, active Lessons/Review.
C Review: CaughtUp adds ghost Lessons link next to Continue. Eyeball: /review with nothing due.
D Coming-soon: header to 3xl/mt-3 system, card mt-10 + Continue → /dashboard. Eyeball: any unauthored lesson slug.
Checks: eslint clean, compileQueue + lifeMath tests 11/11. No blockers.

## Prompt 004 done
Tell King: Learn has sticky index, buttons/cards have one job each, settings has anchor nav. Doctor green.
A Learn: sticky LearnIndex (Size the book / Adult money / Odds / Hours / Math / English) above catalog, anchor links only, no order change. Eyeball: /learn top bar stays while scrolling.
B Tokens: Button + Card role comments; quiet Card now borderless so default/accent/quiet stop looking alike. No data-testid change. Eyeball: empty-state card vs lesson rows.
C Settings: anchor nav Appearance/Account/Data/About + section ids, guest still renders. Eyeball: /settings jump links.
Checks: eslint clean on touched files, doctor green (lint+266+ tests+build).
