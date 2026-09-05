# New Lessons Plan - Claude Style

## Authoring Template (exact from successful batches)
Use this structure for every new lesson (from sampleLessons.ts + 0019 etc.):

```json
{
  "hook": "Real-world hook sentence.",
  "concept": "Precise definition.",
  "teach": [
    {"title": "Beat 1", "body": "...", "example": {"problem": "...", "result": "..."}, "takeaway": "...", "visual": {"kind": "circle", ...} },
    ...
  ],
  "workedExamples": [
    {"problem": "...", "solution": "...", "explanation": "Rich why explanation."},
    ...
  ],
  "tryIt": [
    {"prompt": "...", "solution": "...", "explanation": "..."}
  ],
  "practice": ["...", {"prompt": "...", "solution": "..."}],
  "pitfalls": ["Common mistake 1", ...],
  "reflectPrompt": "Personal jot prompt."
}
```

Then 3 MC problems in separate INSERT with sort_order matching quiz indices.

Update topics.ts + test.
Add migration, verify with doctor + db:verify + e2e + prod.

## Recommended New Lessons (4-6, judgment: gaps, visuals fit, progression, real value)
1. ✅ **Prime Factorization** (0025) — shipped.
2. ✅ **Intro to Functions** (0026) — shipped.
3. ✅ **Similar Triangles** (0027) — shipped.
4. ✅ **Histograms & Frequency** (0028, Data & Statistics, percentgrid) — shipped.
5. **Multi-step Word Problems** (cross)
6. **Error Analysis & Pitfalls Review** (cross).

## How to Implement in Grok Build
- Use composer-2.5-fast or grok-4.3 for drafting content.
- Copy 0019 migration structure.
- Use subagents for parallel draft + verify.
- After migration, run apply via MCP/script, update AGENTS, doctor.

Example full content for "prime-factorization" (draft):

{
  "hook": "Prime factors are the building blocks of every number — like DNA for math.",
  "concept": "...",
  "teach": [ ... ],
  ...
}

See AGENTS.md for full plan.
