// ABOUTME: MBTI assessment regressions: question-bank integrity, Likert answer
// guards and the pure four-dimension scoring function. No database or Host SDK.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MBTI_DIMENSIONS, MBTI_POLE_LABELS, MBTI_QUESTIONS, MBTI_SCALE_VALUES, MBTI_TYPES,
  buildCustomMbti, mbtiTypeFromPercents, scoreMbti,
} from '../src/contracts/mbti.ts';
import { guardMbtiAnswers, guardMbtiPercents } from '../src/contracts/guards.ts';
import { zhDictionary } from '../src/ui/i18n-content.data.ts';

test('question bank has unique ids, bilingual text and four questions per dimension', () => {
  assert.equal(MBTI_QUESTIONS.length, 16);
  const ids = new Set(MBTI_QUESTIONS.map((question) => question.id));
  assert.equal(ids.size, MBTI_QUESTIONS.length);
  for (const question of MBTI_QUESTIONS) {
    assert.ok(question.en.trim().length > 10 && question.zh.trim().length > 5);
    assert.ok(MBTI_DIMENSIONS.includes(question.dimension));
  }
  for (const dimension of MBTI_DIMENSIONS) {
    const group = MBTI_QUESTIONS.filter((question) => question.dimension === dimension);
    assert.equal(group.length, 4);
    const letters = new Set(group.map((question) => question.pole));
    assert.equal(letters.size, 2, `dimension ${dimension} must cover both poles`);
  }
});

test('Likert guard accepts the exact bank length with values in -3..+3 and rejects junk', () => {
  const valid = MBTI_QUESTIONS.map(() => 0);
  assert.deepEqual(guardMbtiAnswers({ answers: valid }), valid);
  assert.equal(guardMbtiAnswers(null), null);
  assert.equal(guardMbtiAnswers({ answers: [] }), null);
  assert.equal(guardMbtiAnswers({ answers: valid.slice(0, 15) }), null);
  assert.equal(guardMbtiAnswers({ answers: [...valid, 0] }), null);
  assert.equal(guardMbtiAnswers({ answers: valid.map((value, index) => (index === 0 ? 4 : value)) }), null);
  assert.equal(guardMbtiAnswers({ answers: valid.map((value, index) => (index === 0 ? -4 : value)) }), null);
  assert.equal(guardMbtiAnswers({ answers: valid.map((value, index) => (index === 0 ? 1.5 : value)) }), null);
  assert.equal(guardMbtiAnswers({ answers: valid.map((value, index) => (index === 0 ? '1' : value)) }), null);
});

test('all-neutral answers resolve to the first pole of every dimension at 50 percent', () => {
  const result = scoreMbti(MBTI_QUESTIONS.map(() => 0), '2026-01-01T00:00:00.000Z');
  assert.equal(result.type, 'ESTJ');
  assert.equal(result.completedAt, '2026-01-01T00:00:00.000Z');
  for (const dimension of result.dimensions) {
    assert.equal(dimension.percent, 50);
  }
});

test('consistent first-pole answers score 100 percent toward the first letter of each dimension', () => {
  const firstPole = new Set(['E', 'S', 'T', 'J']);
  const answers = MBTI_QUESTIONS.map((question) => (firstPole.has(question.pole) ? 3 : -3));
  const result = scoreMbti(answers, '2026-01-02T00:00:00.000Z');
  assert.equal(result.type, 'ESTJ');
  for (const dimension of result.dimensions) {
    assert.equal(dimension.percent, 100);
    assert.equal(dimension.score, 12);
  }
});

test('every result uses valid letters and keeps the two pole shares summing to 100', () => {
  const mixed = MBTI_QUESTIONS.map((question, index) => MBTI_SCALE_VALUES[index % MBTI_SCALE_VALUES.length]);
  const result = scoreMbti(mixed, '2026-01-04T00:00:00.000Z');
  assert.equal(result.type.length, 4);
  assert.match(result.type, /^[EISNTFJP]{4}$/);
  for (const dimension of result.dimensions) {
    assert.ok(dimension.percent >= 0 && dimension.percent <= 100);
  }
});

test('consistent second-pole answers flip every dimension to its opposite letter', () => {
  const firstPole = new Set(['E', 'S', 'T', 'J']);
  const answers = MBTI_QUESTIONS.map((question) => (firstPole.has(question.pole) ? -3 : 3));
  const result = scoreMbti(answers, '2026-01-03T00:00:00.000Z');
  assert.equal(result.type, 'INFP');
  const opposite: Record<string, string> = { EI: 'I', SN: 'N', TF: 'F', JP: 'P' };
  for (const dimension of result.dimensions) {
    assert.equal(dimension.pole, opposite[dimension.dimension]);
    assert.equal(dimension.percent, 100);
    assert.equal(dimension.score, -12);
  }
});

test('pole labels cover all eight letters in both languages', () => {
  for (const pole of ['E', 'I', 'S', 'N', 'T', 'F', 'J', 'P'] as const) {
    const label = MBTI_POLE_LABELS[pole];
    assert.ok(label.en.length > 0 && label.zh.length > 0);
  }
  assert.equal(MBTI_SCALE_VALUES.length, 7);
});

test('the Chinese module title is renamed to 四维人格（MBTI）', () => {
  assert.equal(zhDictionary.mbti.title, '四维人格（MBTI）');
});

test('the type catalog contains exactly the 16 MBTI combinations', () => {
  assert.equal(MBTI_TYPES.length, 16);
  assert.equal(new Set(MBTI_TYPES).size, 16);
  for (const type of MBTI_TYPES) {
    assert.match(type, /^[EI][SN][TF][JP]$/);
  }
});

test('type preview resolves first poles at 50 percent or above and second poles below', () => {
  assert.equal(mbtiTypeFromPercents([50, 50, 50, 50]), 'ESTJ');
  assert.equal(mbtiTypeFromPercents([100, 100, 100, 100]), 'ESTJ');
  assert.equal(mbtiTypeFromPercents([0, 0, 0, 0]), 'INFP');
  assert.equal(mbtiTypeFromPercents([49, 51, 30, 80]), 'ISFJ');
  assert.equal(mbtiTypeFromPercents([75, 25, 75, 25]), 'ENTP');
});

test('custom percent builder keeps integer percents and back-projects signed scores', () => {
  const result = buildCustomMbti([75, 40, 50, 100], '2026-02-01T00:00:00.000Z');
  assert.equal(result.type, 'ENTJ');
  assert.equal(result.completedAt, '2026-02-01T00:00:00.000Z');
  const byDimension = Object.fromEntries(result.dimensions.map((entry) => [entry.dimension, entry]));
  assert.equal(byDimension.EI.pole, 'E');
  assert.equal(byDimension.EI.percent, 75);
  assert.equal(byDimension.EI.score, 6);
  assert.equal(byDimension.SN.pole, 'N');
  assert.equal(byDimension.SN.percent, 60);
  assert.equal(byDimension.TF.pole, 'T');
  assert.equal(byDimension.TF.percent, 50);
  assert.equal(byDimension.TF.score, 0);
  assert.equal(byDimension.JP.pole, 'J');
  assert.equal(byDimension.JP.percent, 100);
  assert.equal(byDimension.JP.score, 12);
});

test('percent guard accepts exactly four integers 0..100 and rejects everything else', () => {
  assert.deepEqual(guardMbtiPercents({ percents: [0, 50, 100, 1] }), [0, 50, 100, 1]);
  assert.equal(guardMbtiPercents(null), null);
  assert.equal(guardMbtiPercents({}), null);
  assert.equal(guardMbtiPercents({ percents: [] }), null);
  assert.equal(guardMbtiPercents({ percents: [50, 50, 50] }), null);
  assert.equal(guardMbtiPercents({ percents: [50, 50, 50, 50, 50] }), null);
  assert.equal(guardMbtiPercents({ percents: [-1, 50, 50, 50] }), null);
  assert.equal(guardMbtiPercents({ percents: [50, 101, 50, 50] }), null);
  assert.equal(guardMbtiPercents({ percents: [50.5, 50, 50, 50] }), null);
  assert.equal(guardMbtiPercents({ percents: ['50', 50, 50, 50] }), null);
});

test('quiz and custom builders agree on the same first-pole percentages', () => {
  // Neutral quiz answers resolve to 50/50 first poles, matching a neutral custom build.
  const quiz = scoreMbti(MBTI_QUESTIONS.map(() => 0), '2026-03-01T00:00:00.000Z');
  const custom = buildCustomMbti([50, 50, 50, 50], '2026-03-01T00:00:00.000Z');
  assert.equal(quiz.type, custom.type);
  for (const dimension of MBTI_DIMENSIONS) {
    const a = quiz.dimensions.find((entry) => entry.dimension === dimension);
    const b = custom.dimensions.find((entry) => entry.dimension === dimension);
    assert.equal(a?.pole, b?.pole);
    assert.equal(a?.percent, b?.percent);
  }
});
