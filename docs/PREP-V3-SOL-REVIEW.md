# Sol Review — Prep v3 plan-only

## What is good now

- The product cut is real: `/today` is the intended front door, the home is local-first, and the primary Prep path no longer needs a signup wall or a lesson-catalog detour.
- The desk has a strong paper contract. `ProblemDesk.tsx`, `compileQueue.ts`, and `useDeskSession.ts` preserve Idea -> Worked -> Try -> Check; the 014 paper cue and print behavior make Try materially more usable.
- Track A has unusually concrete King truth in `notes/trusted/PREP-TRACK-A-SITTINGS.md`: ten ordered sittings, adult contexts, worked examples, four paper tries, sealed checks, reflection, and pitfalls.
- The content already has three Teach beats, visuals where they fit, local progress, notes, review, ritual, backup, and broad tests. The 014 report records a real Sitting 04 repair and a Sitting 09 repair rather than claiming every sitting was perfect.
- The local operating discipline is strong in `docs/PREP-RUN.md`: WORK 8080 versus LOOK 8081, safe build guidance, no deploy, and no secret requirement.

## What is weak

- `src/app/(app)/today/page.tsx` renders the map and links rows directly to `/learn/[slug]`. There is no explicit per-sitting orientation card before Idea. A learner must infer the goal and shape of the work from the desk’s first teach item.
- `src/app/(app)/dashboard/RitualPanel.tsx` receives a generic `href` and mixes opening preparation with an optional clock. “Start the sitting” is not yet a distinct commitment -> outline -> Idea contract, and resume semantics are not visible enough at the front door.
- `src/features/stem/desk/compileQueue.ts` intentionally collapses lesson teaching into the desk queue. That is correct for the four-step lock, but v3 needs separate outline data so orientation can be shown before the queue without inventing a fifth rail step.
- `src/features/stem/prep.ts` has good structure and 014 repairs, but the existing tests mostly enforce shape and answer keys. They do not prove that Goal/Why/three beats are surfaced before Idea, that paper prompts teach distinct moves, or that every explanation is deep enough for tomorrow’s study.
- Sitting 04 remains the known thin/content-risk area despite its added money worked example. Sitting 09 has a documented history of placeholder Try material and needs a hard “real writing” acceptance test, not another copy pass.
- `src/features/prep/study.ts` stores a slug but not a richer sitting title/context, so a note can be durable without being maximally useful as a learning record.
- The 014 worktree is dirty. This is operationally important: Patrick must land the known 014 tree first, then make v3 changes, so the baseline and v3 evidence are not mixed.

## Why v3 matters for paper learning tomorrow

Tomorrow’s failure mode is not lack of emerald polish. It is opening the app and still having to guess what to do, why the sitting matters, whether the visible content is enough to learn from, and when it is honest to check an answer. The outline gives a short orientation and commitment before the desk while preserving the sacred four-step queue. The stronger content tasks force every sitting to earn its paper problems, worked reasoning, pitfalls, and sealed check. The open-flow and resume tasks reduce lost time at the front door. Print, ritual, backup, and note tasks make the study block executable away from the screen and leave evidence of what was understood or missed.

The plan deliberately pushes content and learning-path behavior ahead of cosmetic work. It also asks Patrick to fail honestly if the cold WORK path is not clearly better than the 014 LOOK snapshot.

## Scope statement

Sol did **not** implement this work. Sol read the reports, trusted notes, live source structure, tests, and git status, then wrote only the plan and this review. No app source, CSS, TSX, or TS was edited by Sol.
