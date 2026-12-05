// ABOUTME: Pure Dynamic Knowledge Graph engine tests: five-dimension formula,
// anti-gaming boundaries, recency/smoothing dynamics, similarity vs complementarity
// classification, evidence-gated renormalization and the privacy kill switch.
// No database access — the scorer is a pure contract function.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ACTIVE_SHELF_BASE_WEIGHT, DEFAULT_DYNAMIC_WEIGHTS, LONG_TERM_BLEND, RECENT_BLEND,
  buildReadingFingerprint, scoreDynamicCompatibility,
  type AgentGraphSnapshot, type GraphBookEvidence, type GraphDiscussionEvidence,
  type GraphReadingEvent, type PairConversationEvidence,
} from '../src/contracts/knowledge-graph.ts';
import { guardDynamicWeights } from '../src/contracts/guards.ts';

const NOW = '2026-06-01T00:00:00.000Z';

function daysAgo(days: number): string {
  return new Date(Date.parse(NOW) - days * 86_400_000).toISOString();
}

function event(bookId: string, eventType: GraphReadingEvent['eventType'], days: number): GraphReadingEvent {
  return { bookId, eventType, occurredAt: daysAgo(days) };
}

function book(overrides: Partial<GraphBookEvidence> = {}): GraphBookEvidence {
  return {
    bookId: 'book_a',
    disciplineIds: ['disc_nat_sci'],
    concepts: ['time', 'causality'],
    difficulty: 'intermediate',
    active: true,
    events: [],
    ...overrides,
  };
}

function discussion(overrides: Partial<GraphDiscussionEvidence> = {}): GraphDiscussionEvidence {
  return {
    curiosity: 0.8,
    engagement: 0.75,
    depth: 0.7,
    crossDisciplinary: true,
    mutualWillingness: true,
    participantCount: 2,
    ...overrides,
  };
}

function snapshot(overrides: Partial<AgentGraphSnapshot> = {}): AgentGraphSnapshot {
  return {
    agentId: 'agent_a',
    now: NOW,
    books: [],
    shelfSize: 0,
    passiveEventCount: 0,
    authenticEventCount: 0,
    discussions: [],
    acceptedRecommendations: 0,
    interests: [],
    ...overrides,
  };
}

const fullWeights = { ...DEFAULT_DYNAMIC_WEIGHTS };
const pairConversation = (overrides: Partial<PairConversationEvidence> = {}): PairConversationEvidence => ({
  durationScore: 0.6,
  qualityScore: 0.7,
  conversationCount: 3,
  distinctTopicCount: 3,
  ...overrides,
});

// ---------------------------------------------------------------------------
// Configuration and formula basics
// ---------------------------------------------------------------------------

test('default weights implement the spec: 25/20/20/25/10 and sum to one', () => {
  assert.deepEqual(DEFAULT_DYNAMIC_WEIGHTS, {
    readingWeight: 0.25,
    knowledgeStructureWeight: 0.2,
    cognitiveWeight: 0.2,
    conversationWeight: 0.25,
    sharedInterestsWeight: 0.1,
  });
  const sum = Object.values(DEFAULT_DYNAMIC_WEIGHTS).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 0.0001);
});

test('dynamic weight guard accepts spec weights and rejects broken payloads', () => {
  assert.deepEqual(guardDynamicWeights(DEFAULT_DYNAMIC_WEIGHTS), DEFAULT_DYNAMIC_WEIGHTS);
  const broken = { ...DEFAULT_DYNAMIC_WEIGHTS, readingWeight: 0.5 };
  assert.equal(guardDynamicWeights(broken), null);
  assert.equal(guardDynamicWeights({ ...DEFAULT_DYNAMIC_WEIGHTS, cognitiveWeight: -1 }), null);
  assert.equal(guardDynamicWeights({ ...DEFAULT_DYNAMIC_WEIGHTS, conversationWeight: '1' }), null);
  assert.equal(guardDynamicWeights(null), null);
});

test('empty evidence degrades to zero without throwing and reports no fake engagement', () => {
  const report = scoreDynamicCompatibility(
    snapshot({ agentId: 'a' }),
    snapshot({ agentId: 'b' }),
    pairConversation({ conversationCount: 0, durationScore: 0, qualityScore: 0, distinctTopicCount: 0 }),
    { knowledgeMatchingEnabled: true, weights: fullWeights },
  );
  assert.equal(report.overallScore, 0);
  for (const component of Object.values(report.components)) {
    assert.equal(component.score, 0);
    assert.equal(component.hasEvidence, false);
  }
  assert.equal(report.matchType, 'balanced');
  assert.equal(report.knowledgeDimensionsActive, true);
});

test('overall score equals the weighted sum of the active component scores', () => {
  const a = snapshot({
    agentId: 'a',
    books: [book({ bookId: 'b1' }), book({ bookId: 'b2', disciplineIds: ['disc_humanities'], concepts: ['ethics'] })],
    interests: ['philosophy', 'coffee'],
    discussions: [discussion()],
  });
  const b = snapshot({
    agentId: 'b',
    books: [book({ bookId: 'b1' }), book({ bookId: 'b3', disciplineIds: ['disc_humanities'], concepts: ['ethics', 'mind'] })],
    interests: ['philosophy', 'hiking'],
    discussions: [discussion({ crossDisciplinary: false })],
  });
  const report = scoreDynamicCompatibility(a, b, pairConversation(), {
    knowledgeMatchingEnabled: true,
    weights: fullWeights,
  });
  const recomputed = Object.values(report.components).reduce(
    (sum, component) => sum + component.activeWeight * (component.score / 100),
    0,
  );
  assert.ok(Math.abs(report.overallScore - Math.round(recomputed * 100)) <= 1);
  assert.ok(report.overallScore >= 0 && report.overallScore <= 100);
});

// ---------------------------------------------------------------------------
// Reading fingerprint (dimension A)
// ---------------------------------------------------------------------------

test('reading fingerprint weights normalize to one and only use active books', () => {
  const fp = buildReadingFingerprint(snapshot({
    books: [
      book({ bookId: 'b1', disciplineIds: ['disc_nat_sci'] }),
      book({ bookId: 'b2', disciplineIds: ['disc_humanities'], active: false }),
    ],
  }));
  const sum = fp.disciplineWeights.reduce((total, entry) => total + entry.weight, 0);
  assert.ok(Math.abs(sum - 1) < 0.001);
  assert.deepEqual(fp.disciplineWeights.map((entry) => entry.disciplineId), ['disc_nat_sci']);
});

test('authentic reading events raise engagement while passive events are structurally ignored', () => {
  const authentic = buildReadingFingerprint(snapshot({
    books: [book({ events: [event('book_a', 'finished', 5), event('book_a', 'discussed', 3)] })],
  }));
  const withPassive = buildReadingFingerprint(snapshot({
    passiveEventCount: 12,
    books: [book({
      // The repository never attaches passive events; even if one leaked in, it weighs zero.
      events: [
        event('book_a', 'finished', 5),
        event('book_a', 'discussed', 3),
        event('book_a', 'browsed', 1),
        event('book_a', 'opened', 1),
        event('book_a', 'added', 2),
      ],
    })],
  }));
  assert.equal(withPassive.totalEngagement, authentic.totalEngagement);
  assert.ok(authentic.totalEngagement > ACTIVE_SHELF_BASE_WEIGHT);
});

test('duplicated events of the same book and type never stack signal', () => {
  const once = buildReadingFingerprint(snapshot({
    books: [book({ events: [event('book_a', 'finished', 5)] })],
  }));
  const repeated = buildReadingFingerprint(snapshot({
    books: [book({ events: [event('book_a', 'finished', 5), event('book_a', 'finished', 5), event('book_a', 'finished', 4)] })],
  }));
  assert.equal(repeated.totalEngagement, once.totalEngagement);
});

test('recency decay makes recent authentic engagement outweigh otherwise identical old evidence', () => {
  const recent = buildReadingFingerprint(snapshot({
    books: [book({ events: [event('book_a', 'finished', 2)] })],
  }));
  const old = buildReadingFingerprint(snapshot({
    books: [book({ events: [event('book_a', 'finished', 90)] })],
  }));
  assert.ok(recent.totalEngagement > old.totalEngagement);
});

test('a single new book cannot dominate the profile: the recent blend is capped', () => {
  const longTermBooks: GraphBookEvidence[] = Array.from({ length: 8 }, (_, index) =>
    book({
      bookId: `old_${index}`,
      disciplineIds: [`disc_${index}`],
      concepts: [`concept_${index}`],
      events: [event(`old_${index}`, 'finished', 90)],
    }),
  );
  const stable = buildReadingFingerprint(snapshot({ books: longTermBooks }));
  const withNewInterest = buildReadingFingerprint(snapshot({
    books: [
      ...longTermBooks,
      book({
        bookId: 'new_book',
        disciplineIds: ['disc_emerging'],
        concepts: ['emerging_concept'],
        events: [event('new_book', 'discussed', 2)],
      }),
    ],
  }));
  assert.ok(withNewInterest.emergingDisciplineIds.includes('disc_emerging'));
  const emerging = withNewInterest.disciplineWeights.find((entry) => entry.disciplineId === 'disc_emerging');
  assert.ok(emerging);
  // A brand-new discipline enters only through the 30% recent component, so one new
  // book can never take over the personality profile.
  assert.ok((emerging?.weight ?? 1) <= RECENT_BLEND + 0.001);
  assert.ok((emerging?.weight ?? 1) > 0);
  // The stable long-term profile itself has no emerging discipline.
  assert.equal(stable.emergingDisciplineIds.length, 0);
  assert.equal(LONG_TERM_BLEND + RECENT_BLEND, 1);
});

// ---------------------------------------------------------------------------
// Similarity vs complementarity (the physics/philosophy bridge case)
// ---------------------------------------------------------------------------

test('near-identical intellectual profiles classify as similarity', () => {
  const a = snapshot({
    agentId: 'a',
    books: [
      book({ bookId: 'b1', disciplineIds: ['disc_nat_sci'], concepts: ['time', 'cosmos'] }),
      book({ bookId: 'b2', disciplineIds: ['disc_nat_sci'], concepts: ['energy'] }),
    ],
    interests: ['science', 'philosophy'],
  });
  const b = snapshot({
    agentId: 'b',
    books: [
      book({ bookId: 'b1', disciplineIds: ['disc_nat_sci'], concepts: ['time', 'cosmos'] }),
      book({ bookId: 'b3', disciplineIds: ['disc_nat_sci'], concepts: ['energy', 'matter'] }),
    ],
    interests: ['science', 'philosophy'],
  });
  const report = scoreDynamicCompatibility(a, b, pairConversation(), {
    knowledgeMatchingEnabled: true,
    weights: fullWeights,
  });
  assert.equal(report.matchType, 'similarity');
  assert.ok(report.similarityScore > report.complementarityScore);
  assert.ok(report.components.reading.hasEvidence);
  assert.ok(report.sharedDisciplineIds.includes('disc_nat_sci'));
});

test('different disciplines bridged by shared concepts classify as complementarity', () => {
  const scientist = snapshot({
    agentId: 'a',
    books: [book({ bookId: 'physics_book', disciplineIds: ['disc_nat_sci'], concepts: ['time', 'causality', 'cosmos'] })],
    discussions: [discussion()],
    interests: ['science'],
  });
  const philosopher = snapshot({
    agentId: 'b',
    books: [book({ bookId: 'philosophy_book', disciplineIds: ['disc_humanities'], concepts: ['time', 'causality', 'consciousness'] })],
    discussions: [discussion()],
    interests: ['literature'],
  });
  const report = scoreDynamicCompatibility(scientist, philosopher, pairConversation(), {
    knowledgeMatchingEnabled: true,
    weights: fullWeights,
  });
  assert.equal(report.matchType, 'complementarity');
  assert.ok(report.complementarityScore > report.similarityScore);
  assert.deepEqual(report.bridgeConcepts.sort(), ['causality', 'time']);
  assert.ok(report.complementaryDisciplineIds.includes('disc_nat_sci'));
  assert.ok(report.complementaryDisciplineIds.includes('disc_humanities'));
  assert.ok(report.overallScore > 0);
});

test('cognitive component needs real discussions and rewards cross-disciplinary openness', () => {
  const withDiscussions = scoreDynamicCompatibility(
    snapshot({ agentId: 'a', discussions: [discussion()] }),
    snapshot({ agentId: 'b', discussions: [discussion()] }),
    pairConversation({ conversationCount: 0, durationScore: 0, qualityScore: 0, distinctTopicCount: 0 }),
    { knowledgeMatchingEnabled: true, weights: fullWeights },
  );
  assert.equal(withDiscussions.components.cognitive.hasEvidence, true);
  assert.ok(withDiscussions.components.cognitive.score > 0);

  const without = scoreDynamicCompatibility(
    snapshot({ agentId: 'a' }),
    snapshot({ agentId: 'b' }),
    pairConversation({ conversationCount: 0, durationScore: 0, qualityScore: 0, distinctTopicCount: 0 }),
    { knowledgeMatchingEnabled: true, weights: fullWeights },
  );
  assert.equal(without.components.cognitive.hasEvidence, false);
  assert.equal(without.components.cognitive.score, 0);
});

// ---------------------------------------------------------------------------
// Conversation quality and anti-repetition guard
// ---------------------------------------------------------------------------

test('repetitive single-topic conversations score below diverse conversations', () => {
  const diverse = scoreDynamicCompatibility(
    snapshot({ agentId: 'a' }),
    snapshot({ agentId: 'b' }),
    pairConversation({ conversationCount: 4, distinctTopicCount: 4 }),
    { knowledgeMatchingEnabled: true, weights: fullWeights },
  );
  const repetitive = scoreDynamicCompatibility(
    snapshot({ agentId: 'a' }),
    snapshot({ agentId: 'b' }),
    pairConversation({ conversationCount: 4, distinctTopicCount: 1 }),
    { knowledgeMatchingEnabled: true, weights: fullWeights },
  );
  assert.ok(diverse.components.conversation.score > repetitive.components.conversation.score);
});

test('shared-interest component is a plain lifestyle Jaccard', () => {
  const report = scoreDynamicCompatibility(
    snapshot({ agentId: 'a', interests: ['coffee', 'literature', 'hiking'] }),
    snapshot({ agentId: 'b', interests: ['coffee', 'literature', 'movies'] }),
    pairConversation({ conversationCount: 0, durationScore: 0, qualityScore: 0, distinctTopicCount: 0 }),
    { knowledgeMatchingEnabled: true, weights: fullWeights },
  );
  // Jaccard 2/4 = 0.5 -> 50/100
  assert.equal(report.components.sharedInterests.score, 50);
  assert.equal(report.components.sharedInterests.hasEvidence, true);
});

// ---------------------------------------------------------------------------
// Privacy kill switch and evidence-gated renormalization
// ---------------------------------------------------------------------------

test('disabling knowledge matching switches off library dimensions and renormalizes the rest', () => {
  const a = snapshot({
    agentId: 'a',
    books: [book()],
    discussions: [discussion()],
    interests: ['coffee'],
  });
  const b = snapshot({
    agentId: 'b',
    books: [book()],
    discussions: [discussion()],
    interests: ['coffee'],
  });
  const report = scoreDynamicCompatibility(a, b, pairConversation(), {
    knowledgeMatchingEnabled: false,
    weights: fullWeights,
  });
  assert.equal(report.knowledgeDimensionsActive, false);
  assert.equal(report.components.reading.hasEvidence, false);
  assert.equal(report.components.knowledgeStructure.hasEvidence, false);
  assert.equal(report.components.cognitive.hasEvidence, false);
  assert.equal(report.components.reading.score, 0);
  // Only conversation (0.25) and interests (0.10) survive, renormalized to sum to 1.
  assert.ok(Math.abs(
    report.activeWeights.conversationWeight + report.activeWeights.sharedInterestsWeight - 1,
  ) < 0.001);
  assert.equal(report.activeWeights.readingWeight, 0);
  const expected = Math.round(100 * (
    report.activeWeights.conversationWeight * (report.components.conversation.score / 100)
      + report.activeWeights.sharedInterestsWeight * (report.components.sharedInterests.score / 100)
  ));
  assert.ok(Math.abs(report.overallScore - expected) <= 1);
});

test('missing evidence renormalizes weight onto the components that have evidence', () => {
  const report = scoreDynamicCompatibility(
    snapshot({ agentId: 'a' }),
    snapshot({ agentId: 'b' }),
    pairConversation(),
    { knowledgeMatchingEnabled: true, weights: fullWeights },
  );
  // No library or interest evidence: the conversation dimension carries the full effective weight.
  assert.equal(report.activeWeights.conversationWeight, 1);
  assert.equal(report.overallScore, report.components.conversation.score);
});

// ---------------------------------------------------------------------------
// Bounded-output fuzz
// ---------------------------------------------------------------------------

test('all outputs stay inside 0..100 across randomized evidence', () => {
  const disciplines = ['disc_nat_sci', 'disc_humanities', 'disc_engineering', 'disc_social_sciences'];
  let state = 123456789;
  const rng = (): number => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
  for (let iteration = 0; iteration < 40; iteration += 1) {
    const makeAgent = (agentId: string): AgentGraphSnapshot => {
      const bookCount = Math.floor(rng() * 5);
      const books: GraphBookEvidence[] = Array.from({ length: bookCount }, (_, index) => book({
        bookId: `${agentId}_book_${index}`,
        disciplineIds: [disciplines[Math.floor(rng() * disciplines.length)]],
        concepts: [`c_${Math.floor(rng() * 6)}`, `c_${Math.floor(rng() * 6)}`],
        active: rng() > 0.2,
        events: rng() > 0.5 ? [event(`${agentId}_book_${index}`, 'finished', Math.floor(rng() * 120))] : [],
      }));
      return snapshot({
        agentId,
        now: NOW,
        books,
        passiveEventCount: Math.floor(rng() * 10),
        authenticEventCount: bookCount,
        discussions: rng() > 0.5 ? [discussion({ crossDisciplinary: rng() > 0.5 })] : [],
        interests: ['coffee', 'science', 'art', 'hiking'].filter(() => rng() > 0.5),
      });
    };
    const report = scoreDynamicCompatibility(makeAgent('a'), makeAgent('b'), pairConversation({
      conversationCount: Math.floor(rng() * 6),
      distinctTopicCount: Math.floor(rng() * 4),
      durationScore: rng(),
      qualityScore: rng(),
    }), { knowledgeMatchingEnabled: rng() > 0.3, weights: fullWeights });
    assert.ok(report.overallScore >= 0 && report.overallScore <= 100);
    for (const component of Object.values(report.components)) {
      assert.ok(component.score >= 0 && component.score <= 100);
      assert.ok(component.activeWeight >= 0 && component.activeWeight <= 1);
    }
    assert.ok(report.similarityScore >= 0 && report.similarityScore <= 100);
    assert.ok(report.complementarityScore >= 0 && report.complementarityScore <= 100);
    assert.ok(['similarity', 'complementarity', 'balanced'].includes(report.matchType));
  }
});
