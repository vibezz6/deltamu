# PREP UI Direction — warm study desk (018)

**North star:** Prep feels like a lamp-lit study desk at night — paper, ink,
one warm accent — not a SaaS dashboard. vibezz should want to sit down and
open a sitting. Flow from v3 is frozen: /today → commitment → outline →
Idea → paper Try → sealed Check → Notes/Done. No XP, no streaks, no
scoreboard, no Track B, no catalog upsell.

## Palette A — Lamplight (DEFAULT, ship this)

Warm parchment + espresso ink + ember accent.

Light (paper in lamplight):

| token | value | use |
|---|---|---|
| --bg | #f4eee1 | page parchment |
| --surface | #fffdf6 | cards, desk paper |
| --ink | #221a11 | espresso text |
| --muted | #6e6252 | warm taupe meta |
| --hairline | #e2d7bf | sand hairlines |
| --accent | #b3401e | ember — CTAs, active, progress |
| --accent-hover | #93330f | pressed ember |
| --accent-fg | #fff9ef | text on ember |
| --ok | #2f7a3d | sealed-correct (light) |
| --warn | #b3261e | sealed-wrong (light) |

Dark (lamp-off desk, brown-black, never OLED gamer black):

| token | value | use |
|---|---|---|
| --bg | #171209 | deep espresso night |
| --surface | #221b11 | raised paper |
| --ink | #f0e7d3 | parchment text |
| --muted | #b3a586 | dim lamp meta |
| --hairline | #3a3122 | dark sand line |
| --accent | #e89b4b | lamplight amber |
| --accent-hover | #f2b26c | hover glow |
| --accent-fg | #241303 | text on amber |
| --ok | #7fd08c | sealed-correct (dark) |
| --warn | #f08a80 | sealed-wrong (dark) |

Contrast (checked): ember #b3401e on parchment ≈ 5:1; white-cream on ember
≈ 5.7:1; amber #e89b4b on espresso night ≈ 7:1. Accent-fg pairs chosen so
CTA text passes at button sizes.

## Palette B — Ink & Cedar (candidate, NOT shipped)

Deep green-charcoal paper #eef0e8 / #10140f, cedar accent #8a5a2b light /
#d9a45f dark. Warmer than SaaS, cooler than Lamplight. Rejected for v1:
cedar reads furniture, not lamplight; ember wins for Start/Check energy.

## Type (keep Inter + JetBrains Mono — justification)

No new webfonts: offline-safe, zero downloads, guest Chromebook friendly.
Inter carries UI + display; JetBrains Mono carries meta/instrument voice
(kickers, counts, chips); system serif stack (`Iowan Old Style, Palatino,
Georgia`) carries teach/worked prose ONLY — the teacher's voice on paper.

Roles: .prep-display (poster sit-down headline, tight tracking, balance) /
.prep-title (section titles) / .prep-body (relaxed reading, 38rem measure) /
.prep-meta (mono micro-labels, 0.2em tracking). Desk keeps desk.css
companions (.desk-stem serif, .desk-prose, .desk-kicker).

## Spacing rhythm

8 / 12 / 16 / 24 / 40. Tailwind map: gap-2/3/4/6, p-2/3/4/5/6/8/10,
mt-2/3/4/6/10, sections mt-10 (40 = 16+24). CSS vars --space-2/3/4/6/10
mirror the rhythm for raw CSS (desk-shell, masthead). Radii: --radius 6px,
--radius-lg 10px — paper cards, never pill SaaS. Borders: 1px hairline only,
no shadow stacks (focus-ring shadow excepted). Motion: instant by default;
150ms color ease only when motion OK; reduced-motion kills all.

## Token recipe (intended use)

--bg page · --surface cards/paper · --ink primary text · --muted secondary
and meta · --hairline every divider/border · --accent the ONE action color
(Start, Check, active nav, progress fill, links that act) · --accent-hover
pressed · --accent-fg text on accent · --ok/--warn sealed verdicts only
(never decoration) · --radius/--radius-lg paper corners · --focus-ring the
single visible focus · --space-* rhythm steps.

Tailwind map (@theme inline): bg-bg, bg-surface, text-ink, text-muted,
border-hairline, bg-accent, text-accent, bg-accent-hover, text-accent-fg,
plus font-sans/font-mono.

## SaaS chrome to mute (Wave 4/5 hit list)

- ConnectSupabaseCard on /login + /signup: quiet footnote-card, guest path
  first (Prep needs no account).
- login/signup pages: calm guest-first, no growth banners.
- learn/page.tsx "Legacy archive · old Simplework catalog": keep gated,
  quiet utility language.
- Export filenames `simplework-export-*`: rename to `prep-*` (task 36
  covers brand strings; filename is user-visible).
- Masthead: warm desk header, hairline bottom, accent-underline active nav
  (no pills), quiet settings gear, skip link already present.
- isDeskPath: desk pages already shed chrome (layout returns bare div).

## Shell map

- Masthead: src/app/(app)/layout.tsx (NAV_LINKS, viewer chip, settings gear,
  skip link, isDeskPath branch).
- MobileNav: src/components/MobileNav.tsx. ThemeToggle:
  src/lib/theme/ThemeToggle.tsx (+ theme.ts primitives, root layout boot
  script in src/app/layout.tsx).
- UI atoms: src/components/ui/Button.tsx, Field.tsx, Card.tsx, Modal.tsx,
  Skeleton.tsx.
- Today: src/app/(app)/today/page.tsx (ContinueCard, RitualPanel,
  TrackMap, HomePins, HomeNotes), dashboard/RitualPanel.tsx,
  dashboard/HomePersonal.tsx, dashboard/ProfileChip.tsx.
- Outline: src/features/prep/SittingOutline.tsx,
  src/app/(app)/learn/[lessonSlug]/page.tsx (PrepOpenFlow + PrepPrintSheet).
- Desk: src/features/stem/desk/ProblemDesk.tsx, desk.css, ReflectJot.tsx.
- Notes: notebook/NotebookClient.tsx, notes/page.tsx, BlockEditor,
  pins/PinsClient.tsx, review/ReviewDrill.tsx.
- Settings: settings/page.tsx, DataPrivacySection.tsx, AccountSection.tsx,
  LegacyToggle.
