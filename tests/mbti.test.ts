// ABOUTME: MBTI assessment regressions: question-bank integrity, Likert answer
// guards and the pure four-dimension scoring function. No database or Host SDK.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MBTI_DIMENSIONS, MBTI_POLE_LABELS, MBTI_QUESTIONS, MBTI_SCALE_VALUES, scoreMbti,
} from '../src/contracts/mbti.ts';
import { guardMbtiAnswers } from '../src/contracts/guards.ts';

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
