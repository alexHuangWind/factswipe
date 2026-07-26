export type TrainingScoreInput = {
  incorrectAnswers: number;
  validAnswers: number;
  positiveFeedback: number;
  negativeFeedback: number;
  skipCount: number;
  publishDate: string;
  today?: string;
};

export type TrainingScoreBreakdown = {
  score: number;
  errorRate: number;
  valuableRate: number;
  completionRate: number;
  freshness: number;
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function parseDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function clampRate(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(1, value));
}

export function calculateTrainingScore(
  input: TrainingScoreInput,
): TrainingScoreBreakdown {
  const {
    incorrectAnswers,
    validAnswers,
    positiveFeedback,
    negativeFeedback,
    skipCount,
    publishDate,
    today = new Date().toISOString().slice(0, 10),
  } = input;

  const errorRate =
    validAnswers > 0 ? clampRate(incorrectAnswers / validAnswers) : 0;
  const totalFeedback = positiveFeedback + negativeFeedback;
  const valuableRate =
    totalFeedback > 0 ? clampRate(positiveFeedback / totalFeedback) : 0.5;
  const completionRate =
    validAnswers + skipCount > 0
      ? clampRate(validAnswers / (validAnswers + skipCount))
      : 0;
  const daysSincePublish = Math.max(
    0,
    Math.floor(
      (parseDateOnly(today).getTime() - parseDateOnly(publishDate).getTime()) /
        MS_PER_DAY,
    ),
  );
  const freshness = clampRate(1 - daysSincePublish / 7);
  const score =
    errorRate * 0.45 +
    valuableRate * 0.35 +
    completionRate * 0.1 +
    freshness * 0.1;

  return {
    score,
    errorRate,
    valuableRate,
    completionRate,
    freshness,
  };
}

