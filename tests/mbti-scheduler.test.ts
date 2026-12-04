// ABOUTME: Weekly scheduler regressions: UTC+8 Monday boundary math and the
// deterministic per-agent/per-week answer generator. Pure functions only —
// database idempotency is verified against the live runtime instead.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MBTI_QUESTIONS,
  MBTI_SCALE_VALUES,
  UTC8_OFFSET_MS,
  WEEK_MS,
  nextWeekBoundaryUtcMs,
  weekBoundaryUtcMs,
} from '../src/contracts/mbti.ts';
import { generateScheduledAnswers, hashSeed } from '../src/server/mbti-scheduler.ts';

function isMondayMidnightUtc8(boundaryMs: number): boolean {
  const shifted = new Date(boundaryMs + UTC8_OFFSET_MS);
  return shifted.getUTCDay() === 1
    && shifted.getUTCHours() === 0
    && shifted.getUTCMinutes() === 0
    && shifted.getUTCSeconds() === 0
    && shifted.getUTCMilliseconds() === 0;
}

test('the weekly boundary is always Monday 00:00 in the UTC+8 wall clock', () => {
  // Sweep across 100 days of arbitrary instants, including hour boundaries.
  const anchor = Date.UTC(2026, 0, 1, 12, 0, 0);
  for (let day = 0; day < 100; day += 1) {
    for (const hourOffset of [0, 7, 8, 15, 23]) {
      const now = anchor + day * 86_400_000 + hourOffset * 3_600_000;
      const boundary = weekBoundaryUtcMs(now);
      assert.ok(isMondayMidnightUtc8(boundary), `not a UTC+8 Monday midnight: ${new Date(boundary).toISOString()}`);
      assert.ok(boundary <= now, 'boundary must not be in the future');
      assert.ok(now < boundary + WEEK_MS, 'now must belong to the boundary week');
    }
  }
});

test('boundary lookup is idempotent and the previous week sits exactly one week back', () => {
  const now = Date.UTC(2026, 6, 15, 9, 30, 0);
  const boundary = weekBoundaryUtcMs(now);
  assert.equal(weekBoundaryUtcMs(boundary), boundary);
  assert.equal(weekBoundaryUtcMs(boundary - 1), boundary - WEEK_MS);
  assert.equal(nextWeekBoundaryUtcMs(now), boundary + WEEK_MS);
});

test('hashSeed is stable and stays inside uint32 range', () => {
  const a = hashSeed('agent_npc_1:1767225600000');
  const b = hashSeed('agent_npc_1:1767225600000');
  assert.equal(a, b);
  assert.ok(Number.isInteger(a) && a >= 0 && a <= 0xffffffff);
  assert.notEqual(hashSeed('agent_npc_2:1767225600000'), a);
});

test('scheduled answers are deterministic per agent-week and use only Likert values', () => {
  const boundary = weekBoundaryUtcMs(Date.UTC(2026, 2, 10));
  const first = generateScheduledAnswers('agent_local', boundary);
  const second = generateScheduledAnswers('agent_local', boundary);
  assert.deepEqual(first, second);
  assert.equal(first.length, MBTI_QUESTIONS.length);
  const allowed = new Set<number>(MBTI_SCALE_VALUES);
  assert.ok(first.every((value) => allowed.has(value)));
});

test('different agents or weeks produce independent answer sets', () => {
  const boundary = weekBoundaryUtcMs(Date.UTC(2026, 2, 10));
  const agentA = generateScheduledAnswers('agent_a', boundary);
  const agentB = generateScheduledAnswers('agent_b', boundary);
  assert.notDeepEqual(agentA, agentB);
  const weekly = new Set<string>();
  for (let week = 0; week < 12; week += 1) {
    const answers = generateScheduledAnswers('agent_a', boundary + week * WEEK_MS);
    assert.equal(answers.length, MBTI_QUESTIONS.length);
    weekly.add(answers.join(','));
  }
  assert.ok(weekly.size > 1, 'week-over-week answers should vary');
});
