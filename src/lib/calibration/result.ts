/**
 * Pure, transparent calibration result computation.
 *
 * Given the learner's responses, this decides a single calm recommendation:
 * a good *starting line* topic, the things they clearly already have a feel for
 * ("strengths"), and the things worth building on next ("buildOn").
 *
 * Framing rules baked into the shape itself:
 *   - There is NO score, NO pass/fail, NO "X of Y correct", NO per-topic deficit.
 *   - "buildOn" is phrased as the next thing to grow into, never as a weakness.
 *   - Skipped questions simply carry no signal — they never count against anyone.
 *
 * The function is deliberately side-effect free and dependency-light so it can
 * run identically in the browser (the unconfigured, screenshot-able flow) and
 * on the server, and so it is trivially unit-testable.
 */

import { CALIBRATION_TOPICS, topicTitle, type TopicSlug } from "./questions";

/** One captured answer. `selectedIndex === null` means the learner skipped it. */
export interface CalibrationResponse {
  questionId: string;
  topicSlug: TopicSlug;
  selectedIndex: number | null;
  /** Whether the selection matched the intended answer. Always false when skipped. */
  correct: boolean;
}

export interface CalibrationResult {
  /** The topic we suggest starting from — always a real, seeded topic slug. */
  recommendedTopicSlug: TopicSlug;
  /** Topic titles the learner clearly already has a feel for. May be empty. */
  strengths: string[];
  /** Topic titles worth building on next — framed as growth, never as gaps. */
  buildOn: string[];
}

/** A topic counts as a "strength" once a learner is comfortably past half. */
const STRENGTH_THRESHOLD = 0.7;

/** The ordered progression of topic slugs we calibrate against. */
const TOPIC_ORDER: TopicSlug[] = CALIBRATION_TOPICS.map((t) => t.slug);

interface TopicTally {
  slug: TopicSlug;
  answered: number;
  correct: number;
}

/**
 * Compute a calm, encouraging recommendation from a set of responses.
 *
 * Logic, in plain English:
 *   1. Tally answered + correct per topic (skips are ignored entirely).
 *   2. A topic is a "strength" when at least one question was answered and the
 *      share correct is at or above {@link STRENGTH_THRESHOLD}.
 *   3. The recommended starting line is the FIRST topic in the natural
 *      progression that was attempted but isn't yet a strength — the gentlest
 *      place there's room to grow.
 *   4. If every attempted topic is already a strength, we nudge one step
 *      further along the progression (capped at the last topic) so a confident
 *      learner still gets somewhere to push into.
 *   5. If nothing was answered at all, we recommend the gentlest entry point
 *      and leave strengths empty — there's simply no signal yet, and that's ok.
 */
export function computeCalibration(
  responses: readonly CalibrationResponse[],
): CalibrationResult {
  const tallies = new Map<TopicSlug, TopicTally>(
    TOPIC_ORDER.map((slug) => [slug, { slug, answered: 0, correct: 0 }]),
  );

  for (const response of responses) {
    if (response.selectedIndex === null) continue; // skipped → no signal
    const tally = tallies.get(response.topicSlug);
    if (!tally) continue; // unknown topic → ignore defensively
    tally.answered += 1;
    if (response.correct) tally.correct += 1;
  }

  const attempted = TOPIC_ORDER.map((slug) => tallies.get(slug)!).filter(
    (t) => t.answered > 0,
  );

  // No signal at all → calm starting line, no strengths claimed.
  if (attempted.length === 0) {
    const start = TOPIC_ORDER[0];
    return {
      recommendedTopicSlug: start,
      strengths: [],
      buildOn: [topicTitle(start)],
    };
  }

  const isStrength = (t: TopicTally) => t.correct / t.answered >= STRENGTH_THRESHOLD;

  const strengthSlugs = attempted.filter(isStrength).map((t) => t.slug);
  const growthSlugs = attempted.filter((t) => !isStrength(t)).map((t) => t.slug);

  let recommendedTopicSlug: TopicSlug;
  let buildOnSlugs: TopicSlug[];

  if (growthSlugs.length > 0) {
    // Start at the earliest topic (in progression order) with room to grow.
    recommendedTopicSlug = TOPIC_ORDER.find((slug) =>
      growthSlugs.includes(slug),
    )!;
    buildOnSlugs = TOPIC_ORDER.filter((slug) => growthSlugs.includes(slug));
  } else {
    // Everything attempted is already a strength — push one step further.
    const lastStrengthIndex = Math.max(
      ...strengthSlugs.map((slug) => TOPIC_ORDER.indexOf(slug)),
    );
    const nextIndex = Math.min(lastStrengthIndex + 1, TOPIC_ORDER.length - 1);
    recommendedTopicSlug = TOPIC_ORDER[nextIndex];
    buildOnSlugs = [recommendedTopicSlug];
  }

  return {
    recommendedTopicSlug,
    strengths: strengthSlugs.map(topicTitle),
    buildOn: buildOnSlugs.map(topicTitle),
  };
}
