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
1. **Prime Factorization** (Number Sense/Pre-Algebra)
   - Hook: Factor trees for simplifying fractions and finding GCF/LCM.
   - 3 teach: Factors definition + tree example, primes vs composites, using for GCF.
   - Visual: Tree diagram (new or extend rectangle).
   - 3 worked, tryIt, practice on trees, pitfalls (missing factors), reflect on real factorization (e.g. passwords?).

2. **Intro to Functions** (Algebra Basics)
   - Hook: Machines that take input and give output (vending, recipes).
   - 3 teach: Input/output, rules as f(x), tables/graphs.
   - Visual: Coordinate (new) or table.
   - Ties expressions + coordinate-plane.

3. **Similar Triangles** (Geometry)
   - Hook: Shadows, maps, scale models.
   - 3 teach: Corresponding angles, proportions, scale factor.
   - Visual: Triangle overlays + coordinate.

4. **Histograms** (Data & Statistics)
   - Hook: Seeing patterns in data (test scores, weather).
   - 3 teach: Bins, frequency, reading shape.
   - Visual: Bar-like (new or percentgrid reuse).

5. **Error Analysis Capstone** (cross)
   - Collect common pitfalls from all topics, analyze why.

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
