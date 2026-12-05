// ABOUTME: Pure business-rule tests: input guards, scoring math and domain formatting. No database access.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  guardAgentCreate, guardConnectionRequest, guardDynamicWeights, guardLlmModel, guardStartInterval,
} from '../src/contracts/guards.ts';
import { DEFAULT_DYNAMIC_WEIGHTS } from '../src/contracts/knowledge-graph.ts';
import { scoreDialog, durationScore } from '../src/server/conversation-engine.ts';
import { formatMinutes, relationshipLabel } from '../src/contracts/domain.ts';

const validAgentBody = {
  name: 'Alex Twin',
  archetype: 'Calm thoughtful communicator',
  communicationStyle: 'thoughtful',
  relationshipPref: 'deep connection',
  interests: ['coffee', 'literature'],
  traits: ['curious'],
  boundaries: ['public venues only'],
  bio: 'test bio',
  avatarEmoji: '🙂',
  color: '#5b8c7a',
};

test('agent creation guard accepts a complete profile and rejects broken input', () => {
  assert.equal(guardAgentCreate(null), null);
  assert.equal(guardAgentCreate({ ...validAgentBody, name: '   ' }), null);
  assert.equal(guardAgentCreate({ ...validAgentBody, archetype: 'made-up archetype' }), null);
  assert.equal(guardAgentCreate({ ...validAgentBody, interests: [] }), null);
  const parsed = guardAgentCreate(validAgentBody);
  assert.ok(parsed);
  assert.equal(parsed?.name, 'Alex Twin');
  assert.equal(parsed?.color, '#5b8c7a');
  // invalid colors fall back to the safe default
  const fallback = guardAgentCreate({ ...validAgentBody, color: 'not-a-color' });
  assert.equal(fallback?.color, '#5b8c7a');
});

test('dynamic weight guard enforces the 0..1 range and five-weight sum-to-one rule', () => {
  assert.deepEqual(guardDynamicWeights(DEFAULT_DYNAMIC_WEIGHTS), DEFAULT_DYNAMIC_WEIGHTS);
  const valid = {
    readingWeight: 0.25, knowledgeStructureWeight: 0.2, cognitiveWeight: 0.2,
    conversationWeight: 0.25, sharedInterestsWeight: 0.1,
  };
  assert.deepEqual(guardDynamicWeights(valid), valid);
  assert.equal(guardDynamicWeights({ ...valid, conversationWeight: 0.35 }), null); // sums to 1.1
  assert.equal(guardDynamicWeights({ ...valid, readingWeight: -0.1 }), null);
  assert.equal(guardDynamicWeights({ ...valid, cognitiveWeight: '0.2' }), null);
  assert.equal(guardDynamicWeights(null), null);
});

test('connection request guard requires a target agent id', () => {
  assert.equal(guardConnectionRequest({ note: 'hi' }), null);
  assert.deepEqual(
    guardConnectionRequest({ targetAgentId: 'agent_npc_1', note: 'hello' }),
    { targetAgentId: 'agent_npc_1', note: 'hello' },
  );
});

test('start-interval guard accepts only integer minutes from 1 to 1440 per start', () => {
  assert.equal(guardStartInterval(null), null);
  assert.equal(guardStartInterval({ minutes: '1' }), null);
  assert.equal(guardStartInterval({ minutes: 0 }), null);
  assert.equal(guardStartInterval({ minutes: 0.5 }), null);
  assert.equal(guardStartInterval({ minutes: 1.5 }), null);
  assert.equal(guardStartInterval({ minutes: 1441 }), null);
  assert.equal(guardStartInterval({ minutes: 1 }), 1);
  assert.equal(guardStartInterval({ minutes: 5 }), 5);
  assert.equal(guardStartInterval({ minutes: 60 }), 60);
  assert.equal(guardStartInterval({ minutes: 1440 }), 1440);
});

test('LLM model guard accepts bounded non-empty string ids and rejects junk', () => {
  assert.equal(guardLlmModel(null), null);
  assert.equal(guardLlmModel({ model: '   ' }), null);
  assert.equal(guardLlmModel({ model: 42 }), null);
  assert.equal(guardLlmModel({ model: 'doubao-seed-evolving' }), 'doubao-seed-evolving');
  const longId = 'x'.repeat(81);
  assert.equal(guardLlmModel({ model: longId }), null);
});

test('dialog scoring rewards balanced turns, depth cues and continuity', () => {
  const empty = scoreDialog([], ['coffee']);
  assert.equal(empty.quality, 0);

  const oneSided = scoreDialog(
    [
      { senderId: 'a', content: 'Hi there!', kind: 'dialog' },
      { senderId: 'a', content: 'I really love the coffee here, it makes me think about life and why routines feel meaningful.', kind: 'dialog' },
      { senderId: 'a', content: 'Do you come here often? What do you believe makes a great conversation?', kind: 'dialog' },
    ],
    ['coffee'],
  );
  assert.equal(oneSided.reciprocity, 0);

  const balanced = scoreDialog(
    [
      { senderId: 'a', content: 'The coffee here always makes slow mornings feel meaningful, I think that is why I keep returning.', kind: 'dialog' },
      { senderId: 'b', content: 'I know what you mean! Why do routines feel so comforting? Do you read much philosophy about everyday life?', kind: 'dialog' },
      { senderId: 'a', content: 'Actually yes — I believe small repeated experiences build the story of who we become.', kind: 'dialog' },
      { senderId: 'b', content: 'That perspective gives me something to think about on my walk home, thank you.', kind: 'dialog' },
    ],
    ['coffee', 'philosophy'],
  );
  assert.equal(balanced.reciprocity, 1);
  assert.ok(balanced.quality > 0.5, `expected quality above 0.5, got ${balanced.quality}`);
  assert.ok(balanced.depth > 0);
  assert.ok(balanced.continuity > 0);
});

test('duration score saturates at the full-scale meaningful conversation length', () => {
  assert.equal(durationScore(0), 0);
  assert.equal(durationScore(900), 1);
  assert.equal(durationScore(450), 0.5);
  assert.equal(durationScore(99999), 1);
});

test('domain formatters stay stable for the dashboard', () => {
  assert.equal(formatMinutes(45), '45s');
  assert.equal(formatMinutes(150), '2m 30s');
  assert.equal(relationshipLabel(0), 'Stranger');
  assert.equal(relationshipLabel(4), 'Trusted bond');
  assert.equal(relationshipLabel(99), 'Trusted bond');
});
