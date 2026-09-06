# PREP-UI-MEGA Report — warm study desk (018)

> **Tell King:** UI mega drained 120/120 on WORK 8080; LOOK 8081 never touched.
> Lamplight palette (parchment + espresso + ember) replaces emerald admin
> calm; flow frozen and proven (cold-open → outline → S01 walk green).
> Doctor: lint clean, unit 312/312, PREP_LOOK=1 look:build green (dev kept
> running; no doctor-vs-dev fight). E2E 25/25 on 8080, Supabase env emptied.
> Local commits only, no push. Flow intact: /today → commitment → outline →
> Idea → Try → Check → Notes = OK. Ready for King look:fresh when you say.

## Status: PASS

Visible leap (not token renames): ember accent everywhere the eye lands
(Start, Check, active nav underline, next-row bar, card top-rules, ritual
numbers), poster display headline, paper-sheet desk column on desktop,
numbered ritual rows, status-colored track chips, print-forced ink-on-paper.
SaaS chrome muted: quiet setup card + guest-first links on login/signup,
"Open Today" 404, older-catalog Legacy language, `prep-export-*` filenames,
ember favicon, shadow-free menus.

## Before / after (today · desk · notebook)

- Today: flat cream + emerald buttons + color-only nav → lamplight
  parchment, ember Start, accent-underlined active nav, numbered ritual
  card, next-sitting accent bar, ok/accent track chips, poster H1.
- Desk: full-bleed column, green verdicts → paper-sheet column (sm+),
  ember progress/cue, --ok/--warn sealed verdicts, accent-edged paper cue,
  Back-to-Today link, print-safe (ink forced, chrome hidden).
- Notebook: same journal structure, ember empty-state card, /today CTA,
  shadow-free editor menu, sitting titles on notes (from v3).

## Palette / type / spacing

Lamplight A shipped (parchment #f4eee1, espresso #221a11, ember #b3401e;
dark lamp-off #171209 + amber #e89b4b). Cedar B rejected (furniture, not
lamplight). Inter + JetBrains Mono kept (offline-safe, no downloads);
system serif teach-only. Rhythm 8/12/16/24/40 (+ --space-* vars); radii
6/10 paper cards; hairlines only; focus-ring everywhere; reduced-motion
honored. Contrast: ember-on-parchment ≈5:1, cream-on-ember ≈5.7:1,
amber-on-night ≈7:1.

## SaaS chrome killed

ConnectSupabaseCard → quiet "Optional setup" + guest note; login/signup
"Continue as a guest"; 404 → "Open Today" (/today); Legacy → "older
catalog"; export → prep-export-*; "Start your first lesson" → "sitting";
favicon ember; pins empty → /today; BlockEditor/ThemeToggle/MobileNav
shadows removed.

## Flow intact (proof)

- e2e 25/25: cold-open (target+commitment+outline+Idea), S01/S02/S04/S06/S09
  full walks, resume-reload no-leak, print sheet, keyboard open path, a11y
  smoke, backup round-trip, notebook, viewport 375+1280 (today/outline/
  desk/notebook/review/settings).
- Desk rail untouched: compileQueue kinds teach/worked/attempt/check;
  outline never in queue; unit depth-floors green.

## Dual-port attestation

Dev served 8080 the whole run (review-while-grinding). 8081 never listed,
killed, refreshed, or built-to (only .next-look via look:build, which King
refreshes after ship with look:fresh). `git remote -v` empty. No Vercel, no
secrets, no .env changes. Untracked leftovers stay untracked: .next-look/,
next.config.ts.bak.

## Residuals

1. No screenshots (headless brief run) — verification via curl 200s, DOM
   assertions, and e2e; King eyes the LOOK refresh for final taste call.
2. OnboardingFlow untouched (signed-in only, middleware-gated; guest path
   never renders it).
3. notes/[noteId] read typography inherits NoteScreen (signed-in attic);
   guest journal rows unchanged structurally.
4. Dark-mode proof is token-level (all surfaces var-driven, zero hardcoded
   light hex in Prep surfaces) + print forced light; no dark screenshot.
