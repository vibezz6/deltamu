# PREP-NEW-APP Checklist — 120 tasks

> Wave 1 smell audit (task 1) — "still smells like Simplework":
> - Masthead brand wordmark says "Prep" but nav landed on /dashboard not /today; no /today exists.
> - Landing still carries Sign in block prominently for returning local users; auth emotionally central.
> - `/learn` legacy summary only unless opted in — good — but masthead "Sittings" label points at /learn (catalog wall vibe).
> - Empty states say "Start today's sitting" but route to /dashboard, no /today alias.
> - Review empty CTA says Continue (→ /dashboard) not Today language.
> - Settings Account section still sits second, above Data; Account should tuck below Data for local app.
> - Loading skeletons are title-only on notebook/pins; dashboard loading fine.
> - Desk close primary is Next sitting / Done; no explicit Today/Notebook pairing.
> - No install affordance for the Mac (PWA) anywhere.
> - desk.css body classes fine; try step lacks "work on paper" numbered sheet cue beyond hint line.

- [x] 1. Audit Prep guest path vs King structure; smell list above
- [x] 2. /today alias to personal home
- [x] 3. Nav Prep-only (Today/Review/Notebook/Settings)
- [x] 4. Hide SaaS/auth/marketing bones from guest path
- [x] 5. Kill Learn-catalog as competing front door
- [x] 6. Scrub Simplework identity leftovers
- [x] 7. Landing for returning local users → /today
- [x] 8. Streak/scoreboard off Prep primary
- [x] 9. Regression smoke Sitting 01
- [x] 10. Wave 1 honesty gate + verify
- [x] 11. Home composition redesign (structure)
- [x] 12. Typography system for shell
- [x] 13. Masthead as Prep instrument + aria-current
- [x] 14. Empty states as Prep
- [x] 15. Track A map as Prep map
- [x] 16. Settings shell pass
- [x] 17. Loading/not-found/error as Prep
- [x] 18. Dark-mode shell check
- [x] 19. Mobile shell ~375px
- [x] 20. Wave 2 verify
- [x] 21. Desk v3 stage rail
- [x] 22. Paper cues on Try
- [x] 23. Print-friendly try sheet
- [x] 24. Sealed Check clarity
- [x] 25. ReflectJot polish (post-check only)
- [x] 26. Desk close Prep CTAs
- [x] 27. Mobile desk ~375px
- [x] 28. Desk dark-mode
- [x] 29. Desk a11y smoke
- [x] 30. Wave 3 verify (doctor)
- [x] 31. Sitting 01 deepen
- [x] 32. Sitting 02 deepen
- [x] 33. Sitting 03 deepen
- [x] 34. Sitting 04 deepen
- [x] 35. Sitting 05 deepen
- [x] 36. Depth floors 01–05
- [x] 37. prep.test.ts floors 01–05
- [x] 38. Registry + map honest
- [x] 39. Browser spot-check 01/03/05
- [x] 40. Wave 4 verify
- [x] 41. Sitting 06 deepen
- [x] 42. Sitting 07 deepen
- [x] 43. Sitting 08 deepen
- [x] 44. Sitting 09 deepen
- [x] 45. Sitting 10 deepen
- [x] 46. Depth floors 06–10
- [x] 47. prep.test.ts floors 06–10
- [x] 48. Regression 01–05 open
- [x] 49. Track A complete calm message
- [x] 50. Wave 5 verify
- [x] 51. Review data-source audit
- [x] 52. Prep-miss due list framing
- [x] 53. Review empty → Today
- [x] 54. No scoreboard in ReviewDrill
- [x] 55. Review row → Prep desk
- [x] 56. Review dark + mobile
- [x] 57. Copy scrub lessons → sittings
- [x] 58. Review unit coverage
- [x] 59. Review e2e smoke
- [x] 60. Wave 6 verify (doctor)
- [x] 61. Notebook by sitting (tags/filter)
- [x] 62. Search notes
- [x] 63. Export notes separately
- [x] 64. Reflect prompts library
- [x] 65. Create note from prompt
- [x] 66. Edit/delete reliability + timestamps
- [x] 67. Pins stay quiet
- [x] 68. Notes a11y
- [x] 69. Unit tests for notes helpers
- [x] 70. Wave 7 verify
- [x] 71. Profile prefs (sitting length)
- [x] 72. Migration idempotent
- [x] 73. Backup reminder UI
- [x] 74. Import/export reliability re-verified
- [x] 75. PrepBoot polish
- [x] 76. `fresh` script
- [x] 77. PREP-RUN ops update
- [x] 78. Quota/private-mode calm copy
- [x] 79. No auth invented for backup
- [x] 80. Wave 8 verify
- [x] 81. Open-the-hour ritual on Today
- [x] 82. Ritual wires to next/resume sitting
- [x] 83. Optional quiet timer (elapsed)
- [x] 84. Close checklist
- [x] 85. Ritual prefs day-keyed
- [x] 86. Ritual copy tone
- [x] 87. Mobile ritual ~375px
- [x] 88. Dark-mode ritual
- [x] 89. Ritual tests + e2e
- [x] 90. Wave 9 verify (doctor)
- [x] 91. PWA audit
- [x] 92. Manifest polish
- [x] 93. Offline shell honest decision
- [x] 94. Do not fight ServiceWorkerCleanup
- [x] 95. Install affordance in Settings/About
- [x] 96. Theme-color/apple meta
- [x] 97. Manifest 200 smoke
- [x] 98. No push/Vercel
- [x] 99. SW regression CSS 200
- [x] 100. Wave 10 verify
- [x] 101. Full walk Sitting 01 e2e
- [x] 102. Full walk Sitting 02 e2e
- [x] 103. Full walk mid sitting e2e (06)
- [x] 104. All 10 Idea smoke
- [x] 105. Backup browser e2e
- [x] 106. Viewport 375 measured
- [x] 107. Viewport 1280 measured
- [x] 108. A11y smoke
- [x] 109. Ritual + /today e2e
- [x] 110. Wave 11 verify (counts)
- [x] 111. Doctor green
- [x] 112. PREP-RUN final pass
- [x] 113. Checklist honesty sync
- [x] 114. PREP-NEW-APP-REPORT.md
- [x] 115. Tell King paragraph
- [x] 116. Eyeball path for paper week
- [x] 117. Hard locks attestation
- [x] 118. New-app honesty gate
- [x] 119. Local commit only
- [x] 120. Final verify + stop

> Honest notes on ticks:
> - 93 Offline shell: SKIPPED by design — public/sw.js is a deliberate
>   kill-switch that unregisters itself; registering a caching SW here would
>   reintroduce the CSS-404 footgun it exists to heal. Manifest/install UX
>   polished instead; documented in PREP-RUN.
> - 97 PWA smoke: manifest.json fetches 200 locally (static asset); actual
>   install is a manual browser step — steps written in Settings > About.
> - 83 Ritual timer: elapsed-only (no countdown/alarm), by design.
> - Full parallel e2e had one prior flaky run; clean re-run = 37/37.
