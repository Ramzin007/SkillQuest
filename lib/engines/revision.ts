/**
 * SM-2 inspired spaced-repetition interval calculator.
 * quality: 1 (Again), 3 (Hard), 4 (Good), 5 (Easy)
 */
export function computeNextReview(params: {
  quality: number;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
}) {
  const q = Math.max(0, Math.min(5, Math.round(params.quality)));
  let { repetitions, intervalDays, easeFactor } = params;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }
    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    Number((easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2))
  );

  const nextReviewAt = new Date();
  nextReviewAt.setUTCDate(nextReviewAt.getUTCDate() + intervalDays);
  nextReviewAt.setUTCHours(8, 0, 0, 0);

  return {
    repetitions,
    intervalDays,
    easeFactor,
    nextReviewAt,
    lastQuality: q,
  };
}
