// ABOUTME: Pure rate-gate tests for the per-interval conversation start throttle.
// Fake clock only — no database, Host SDK or native modules.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ConversationStartGate, MIN_CONVERSATION_START_INTERVAL_MS } from '../src/server/conversation-gate.ts';

test('the default throttle window is exactly one minute', () => {
  assert.equal(MIN_CONVERSATION_START_INTERVAL_MS, 60_000);
});

test('first start is always allowed, then starts inside the window are blocked', () => {
  let now = 1_000_000;
  const gate = new ConversationStartGate(MIN_CONVERSATION_START_INTERVAL_MS, () => now);
  assert.equal(gate.canStart(), true);
  gate.markStarted();
  assert.equal(gate.canStart(), false);
  now += 30_000;
  assert.equal(gate.canStart(), false);
  assert.equal(gate.msUntilNextStart(), 30_000);
  now += 29_999;
  assert.equal(gate.canStart(), false);
});

test('the gate reopens after the full interval and slides the window on each mark', () => {
  let now = 2_000_000;
  const gate = new ConversationStartGate(MIN_CONVERSATION_START_INTERVAL_MS, () => now);
  gate.markStarted();
  now += 60_000;
  assert.equal(gate.canStart(), true);
  assert.equal(gate.msUntilNextStart(), 0);
  gate.markStarted();
  now += 10_000;
  assert.equal(gate.canStart(), false);
  assert.equal(gate.msUntilNextStart(), 50_000);
  now += 50_000;
  assert.equal(gate.canStart(), true);
});

test('a fresh gate with no recorded start never blocks', () => {
  const gate = new ConversationStartGate(MIN_CONVERSATION_START_INTERVAL_MS, () => 42);
  assert.equal(gate.canStart(), true);
  assert.equal(gate.msUntilNextStart(), 0);
});

test('a live getter source lets settings changes take effect without rebuilding the gate', () => {
  let now = 5_000_000;
  let intervalMs = 60_000;
  const gate = new ConversationStartGate(() => intervalMs, () => now);
  gate.markStarted();
  now += 30_000;
  assert.equal(gate.canStart(), false);
  // A shorter live window (e.g. a 30s setting) takes effect without rebuilding the gate.
  intervalMs = 30_000;
  assert.equal(gate.canStart(), true);
  assert.equal(gate.msUntilNextStart(), 0);
  gate.markStarted();
  now += 15_000;
  assert.equal(gate.canStart(), false);
});

test('an invalid interval source falls back to the default one-minute window', () => {
  let now = 7_000_000;
  const gate = new ConversationStartGate(() => Number.NaN, () => now);
  gate.markStarted();
  now += 30_000;
  assert.equal(gate.canStart(), false);
  now += 30_000;
  assert.equal(gate.canStart(), true);
});
