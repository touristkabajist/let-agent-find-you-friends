// ABOUTME: Cross-end MBTI-style four-dimension personality assessment. Original
// question bank (not copied from any published test): 16 statements, four per
// dichotomy, answered on a seven-point Likert scale (-3..+3). Scoring is a pure
// function shared by the HTTP route and unit tests; the UI renders the bilingual
// statement text and the dimension metadata below.

/** Settings key for the persisted answers and computed result. */
export const SETTING_MBTI_ANSWERS = 'mbti_answers';
export const SETTING_MBTI_RESULT = 'mbti_result';
/** ISO timestamp of the most recent Monday 00:00 (UTC+8) boundary already scheduled. */
export const SETTING_MBTI_LAST_SCHEDULED_FOR = 'mbti_last_scheduled_for';

/** How an MBTI result was produced. */
export type MbtiSource = 'scheduled' | 'quiz' | 'custom';

/** UTC+8 offset in milliseconds; the weekly boundary is Monday 00:00 in this timezone. */
export const UTC8_OFFSET_MS = 8 * 60 * 60 * 1000;
export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Most recent Monday 00:00 (UTC+8) boundary not later than `now`, returned as
 * UTC epoch milliseconds. Pure and dependency-free so the weekly schedule is
 * unit-testable without timers.
 */
export function weekBoundaryUtcMs(now: number): number {
  const shifted = now + UTC8_OFFSET_MS;
  const dayStart = Math.floor(shifted / 86_400_000) * 86_400_000;
  // getUTCDay on the shifted wall-clock day: Sunday=0 ... Saturday=6; Monday offset is (day+6)%7.
  const shiftedDay = new Date(dayStart).getUTCDay();
  const daysSinceMonday = (shiftedDay + 6) % 7;
  const boundaryShifted = dayStart - daysSinceMonday * 86_400_000;
  return boundaryShifted - UTC8_OFFSET_MS;
}

/** The next Monday 00:00 (UTC+8) boundary strictly after the current one. */
export function nextWeekBoundaryUtcMs(now: number): number {
  return weekBoundaryUtcMs(now) + WEEK_MS;
}

export type MbtiDimension = 'EI' | 'SN' | 'TF' | 'JP';

/** The pole that an "agree" answer scores toward; disagreement scores the opposite pole. */
export type MbtiPole = 'E' | 'I' | 'S' | 'N' | 'T' | 'F' | 'J' | 'P';

export interface MbtiQuestion {
  id: string;
  dimension: MbtiDimension;
  pole: MbtiPole;
  en: string;
  zh: string;
}

export interface MbtiDimensionScore {
  dimension: MbtiDimension;
  /** Winning letter of this dichotomy. */
  pole: MbtiPole;
  /** Signed sum: positive favors the first letter (E/S/T/J), negative the second. */
  score: number;
  /** 0..100 share of the winning pole, rounded. Both poles always sum to 100. */
  percent: number;
}

export interface MbtiResult {
  /** Four-letter type code, one of the 16 MBTI combinations. */
  type: string;
  dimensions: MbtiDimensionScore[];
  completedAt: string;
}

/**
 * Original statements: two items per pole, balanced across the four dichotomies.
 * Agreement with a statement adds weight to its declared pole; disagreement
 * subtracts from that pole (and therefore favors the opposite one).
 */
export const MBTI_QUESTIONS: MbtiQuestion[] = [
  // Extraversion (E) vs Introversion (I)
  { id: 'ei-1', dimension: 'EI', pole: 'E', en: 'I feel energized after spending time in a lively group of people.', zh: '热闹的人群聚会让我感到精力充沛。' },
  { id: 'ei-2', dimension: 'EI', pole: 'E', en: 'I prefer thinking out loud by talking with others rather than reflecting alone.', zh: '我更喜欢通过与人交谈来理清想法，而不是独自沉思。' },
  { id: 'ei-3', dimension: 'EI', pole: 'I', en: 'I need quiet time alone to recharge after a busy social day.', zh: '忙碌的社交日后，我需要安静独处来恢复精力。' },
  { id: 'ei-4', dimension: 'EI', pole: 'I', en: 'Deep one-on-one conversations interest me more than large gatherings.', zh: '比起大型聚会，我更享受深入的一对一交谈。' },
  // Sensing (S) vs Intuition (N)
  { id: 'sn-1', dimension: 'SN', pole: 'S', en: 'I trust concrete facts and firsthand experience more than abstract theories.', zh: '相比抽象理论，我更相信具体事实和亲身经验。' },
  { id: 'sn-2', dimension: 'SN', pole: 'S', en: 'I focus on what is real and practical rather than on what could only be imagined.', zh: '我关注真实可行的事物，而非只存在于想象中的可能性。' },
  { id: 'sn-3', dimension: 'SN', pole: 'N', en: 'I often think about abstract ideas and future possibilities.', zh: '我经常思考抽象的概念和未来的可能性。' },
  { id: 'sn-4', dimension: 'SN', pole: 'N', en: 'I enjoy discovering hidden patterns and connections behind things.', zh: '我喜欢发掘事物背后隐藏的模式与关联。' },
  // Thinking (T) vs Feeling (F)
  { id: 'tf-1', dimension: 'TF', pole: 'T', en: 'I make decisions based on logic and objective analysis rather than personal feelings.', zh: '我做决定时依据逻辑与客观分析，而非个人感受。' },
  { id: 'tf-2', dimension: 'TF', pole: 'T', en: 'I value fairness and consistency even when the outcome disappoints someone.', zh: '即使结果会让人失望，我也重视公平与一致性。' },
  { id: 'tf-3', dimension: 'TF', pole: 'F', en: 'I carefully consider how my choices will affect other people’s feelings.', zh: '我会认真考虑自己的选择对他人感受的影响。' },
  { id: 'tf-4', dimension: 'TF', pole: 'F', en: 'I prioritize harmony and empathy when resolving a conflict.', zh: '解决冲突时，我优先考虑和谐与同理心。' },
  // Judging (J) vs Perceiving (P)
  { id: 'jp-1', dimension: 'JP', pole: 'J', en: 'I like having a clear plan and sticking to it.', zh: '我喜欢制定清晰的计划并按计划执行。' },
  { id: 'jp-2', dimension: 'JP', pole: 'J', en: 'I feel more comfortable when tasks are settled well before the deadline.', zh: '任务在截止日期之前早早落实，会让我更安心。' },
  { id: 'jp-3', dimension: 'JP', pole: 'P', en: 'I prefer keeping my options open instead of deciding too early.', zh: '我倾向保留多种选择，而不是过早做决定。' },
  { id: 'jp-4', dimension: 'JP', pole: 'P', en: 'I enjoy spontaneous changes more than fixed routines.', zh: '比起固定的日常安排，我更喜欢即兴的变化。' },
];

export const MBTI_DIMENSIONS: MbtiDimension[] = ['EI', 'SN', 'TF', 'JP'];

/** First (left) letter of each dichotomy; ties resolve toward these poles. */
const FIRST_POLE: Record<MbtiDimension, MbtiPole> = { EI: 'E', SN: 'S', TF: 'T', JP: 'J' };
const SECOND_POLE: Record<MbtiDimension, MbtiPole> = { EI: 'I', SN: 'N', TF: 'F', JP: 'P' };

/** Seven-point Likert scale, index 0..6 maps to values -3..+3. */
export const MBTI_SCALE_VALUES = [-3, -2, -1, 0, 1, 2, 3] as const;

const QUESTIONS_PER_DIMENSION = MBTI_QUESTIONS.length / MBTI_DIMENSIONS.length;
const MAX_ABS_SUM = 3 * QUESTIONS_PER_DIMENSION;

/**
 * Compute the four-dimension result from one Likert value per question.
 * A value of 0 is neutral; agreement adds to the question's pole, disagreement
 * adds to the opposite pole. Ties (signed sum of zero) resolve to the first
 * letter at exactly 50%, mirroring a neutral midpoint.
 */
export function scoreMbti(answers: number[], completedAt: string): MbtiResult {
  const dimensions = MBTI_DIMENSIONS.map((dimension) => {
    let signed = 0;
    MBTI_QUESTIONS.forEach((question, index) => {
      if (question.dimension !== dimension) return;
      const answer = answers[index] ?? 0;
      signed += question.pole === FIRST_POLE[dimension] ? answer : -answer;
    });
    const pole: MbtiPole = signed >= 0 ? FIRST_POLE[dimension] : SECOND_POLE[dimension];
    const firstPolePercent = Math.round(((signed + MAX_ABS_SUM) / (2 * MAX_ABS_SUM)) * 100);
    const percent = pole === FIRST_POLE[dimension] ? firstPolePercent : 100 - firstPolePercent;
    return { dimension, pole, score: signed, percent };
  });
  return {
    type: dimensions.map((entry) => entry.pole).join(''),
    dimensions,
    completedAt,
  };
}

/** Bilingual display names for each dichotomy pole. */
export const MBTI_POLE_LABELS: Record<MbtiPole, { en: string; zh: string }> = {
  E: { en: 'Extraversion', zh: '外向' },
  I: { en: 'Introversion', zh: '内向' },
  S: { en: 'Sensing', zh: '实感' },
  N: { en: 'Intuition', zh: '直觉' },
  T: { en: 'Thinking', zh: '思考' },
  F: { en: 'Feeling', zh: '情感' },
  J: { en: 'Judging', zh: '判断' },
  P: { en: 'Perceiving', zh: '知觉' },
};

/** All 16 MBTI type codes, ordered by the four dichotomies. */
export const MBTI_TYPES: readonly string[] = MBTI_DIMENSIONS.reduce<string[]>(
  (acc, dimension) => {
    const [first, second] = [...dimension] as [MbtiPole, MbtiPole];
    if (acc.length === 0) return [first, second];
    return acc.flatMap((prefix) => [`${prefix}${first}`, `${prefix}${second}`]);
  },
  [],
);

/**
 * Derive a four-letter type from first-pole percentages (E/S/T/J share,
 * integer 0..100 each). A share of 50 or more resolves to the first pole,
 * mirroring the tie rule of scoreMbti.
 */
export function mbtiTypeFromPercents(percents: number[]): string {
  return MBTI_DIMENSIONS.map((dimension, index) => {
    const firstPolePercent = percents[index] ?? 50;
    return firstPolePercent >= 50 ? FIRST_POLE[dimension] : SECOND_POLE[dimension];
  }).join('');
}

/**
 * Build a persisted-style result from manually configured first-pole
 * percentages. The signed score is back-projected onto the Likert scale
 * (range -MAX_ABS_SUM..+MAX_ABS_SUM) so custom and quiz results share one shape.
 */
export function buildCustomMbti(percents: number[], completedAt: string): MbtiResult {
  const dimensions = MBTI_DIMENSIONS.map((dimension, index) => {
    const firstPolePercent = percents[index] ?? 50;
    const pole: MbtiPole = firstPolePercent >= 50 ? FIRST_POLE[dimension] : SECOND_POLE[dimension];
    const percent = pole === FIRST_POLE[dimension] ? firstPolePercent : 100 - firstPolePercent;
    const score = Math.round(((firstPolePercent - 50) / 50) * MAX_ABS_SUM);
    return { dimension, pole, score, percent };
  });
  return {
    type: dimensions.map((entry) => entry.pole).join(''),
    dimensions,
    completedAt,
  };
}
