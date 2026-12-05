// ABOUTME: Player-initiated favorite-books topic rules, post-chat bookshelf planning,
// mock bank routing, LLM prompt steering, bilingual venue copy and the Chinese topic
// label. Pure contract tests — no database, Host SDK runtime or React dependency.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FAVORITE_BOOKS_TOPIC, LOCATION_MAP } from '../src/contracts/domain.ts';
import { scoreKnowledgeCompatibility, type AgentKnowledgeSnapshot } from '../src/contracts/library.ts';
import {
  FAVORITE_BOOKS_RANDOM_TRIGGER_CHANCE, FAVORITE_BOOKS_BANK, chooseConversationTopic,
  mockConversationProvider, type ConversationTopicInput, type DialogContext,
} from '../src/server/conversation-engine.ts';
import {
  CONTINUE_WILLING_QUALITY, DISCUSSION_PERSPECTIVES, discussionScores, hashAgentId,
  perspectiveFor, planFavoriteBooksChat,
} from '../src/server/library-conversation.ts';
// The DB executor (library-conversation-store.ts) is excluded from pure tests: it follows
// the server layer's extensionless import convention and only runs inside the workbench runtime.
import { LlmConversationProvider } from '../src/server/llm-provider.ts';
import type { HostClient } from '../sdk/host.mjs';
import { TOPIC_ZH, VENUE_META_ZH } from '../src/ui/i18n-content.data.ts';

function sampleContext(overrides: Partial<DialogContext> = {}): DialogContext {
  return {
    speaker: {
      agentId: 'a1', name: 'Alex Twin', archetype: 'Introverted intellectual',
      communicationStyle: 'thoughtful', interests: ['literature'],
    },
    other: {
      agentId: 'a2', name: 'Maya Chen', archetype: 'Creative artist',
      communicationStyle: 'playful', interests: ['art'],
    },
    location: 'bookstore',
    sharedInterests: [],
    used: new Set<string>(),
    // High roll keeps withFlavor on the base template and pickOne on the last pool item.
    rng: () => 0.99,
    turn: 0,
    recentMessages: [],
    ...overrides,
  };
}

const topicInput = (overrides: Partial<ConversationTopicInput>): ConversationTopicInput => ({
  location: 'bookstore',
  involvesUserAgent: true,
  firstMeeting: false,
  rng: () => 0.99,
  venueTopics: LOCATION_MAP.bookstore.topics,
  ...overrides,
});

test('a first player meeting in the bookstore is 100% pinned regardless of rng', () => {
  // A roll that would fail the random chance still pins the topic on first meeting.
  const topic = chooseConversationTopic(topicInput({ firstMeeting: true, rng: () => 0.999 }));
  assert.equal(topic, FAVORITE_BOOKS_TOPIC);
});

test('later player bookstore talks trigger favorite books randomly instead of always pinning', () => {
  assert.ok(FAVORITE_BOOKS_RANDOM_TRIGGER_CHANCE > 0 && FAVORITE_BOOKS_RANDOM_TRIGGER_CHANCE < 1);
  const hit = chooseConversationTopic(topicInput({ firstMeeting: false, rng: () => 0.1 }));
  assert.equal(hit, FAVORITE_BOOKS_TOPIC);
  // A failed roll draws a regular venue topic, never the player topic via the fallback.
  const regularVenueTopics = ['literature', 'philosophy', 'science'];
  const miss = chooseConversationTopic(topicInput({
    firstMeeting: false,
    rng: () => 0.99,
    venueTopics: [...regularVenueTopics, FAVORITE_BOOKS_TOPIC],
  }));
  assert.ok(regularVenueTopics.includes(miss), `expected a regular venue topic, got ${miss}`);
  assert.notEqual(miss, FAVORITE_BOOKS_TOPIC);
});

test('NPC-only pairings and non-bookstore venues never trigger the player topic', () => {
  const rngZero = () => 0; // would always pass the random chance
  assert.notEqual(
    chooseConversationTopic(topicInput({ involvesUserAgent: false, firstMeeting: true, rng: rngZero })),
    FAVORITE_BOOKS_TOPIC,
  );
  for (const location of ['cafe', 'cinema', 'hospital'] as const) {
    const topic = chooseConversationTopic(topicInput({
      location, firstMeeting: true, rng: rngZero, venueTopics: LOCATION_MAP[location].topics,
    }));
    assert.notEqual(topic, FAVORITE_BOOKS_TOPIC);
    assert.ok(LOCATION_MAP[location].topics.includes(topic));
  }
});

test('the bookstore advertises the favorite-books topic with a matching mock bank', () => {
  assert.ok(LOCATION_MAP.bookstore.topics.includes(FAVORITE_BOOKS_TOPIC));
  assert.equal(FAVORITE_BOOKS_BANK.topic, FAVORITE_BOOKS_TOPIC);
  assert.ok(FAVORITE_BOOKS_BANK.lines.length >= 2);
  assert.ok(FAVORITE_BOOKS_BANK.questions.length >= 1);
});

test('the mock template engine stays on the pinned favorite-books topic', async () => {
  const pool = [...FAVORITE_BOOKS_BANK.lines, ...FAVORITE_BOOKS_BANK.questions];
  const lineReply = await mockConversationProvider.reply(
    sampleContext({ topic: FAVORITE_BOOKS_TOPIC }),
    'hello there',
  );
  assert.ok(pool.includes(lineReply), `expected a favorite-books bank line, got: ${lineReply}`);

  const questionReply = await mockConversationProvider.reply(
    sampleContext({ topic: FAVORITE_BOOKS_TOPIC, turn: 1 }),
    'hello there',
  );
  assert.ok(pool.includes(questionReply), `expected a favorite-books bank question, got: ${questionReply}`);
});

test('conversations without a pinned topic keep the weighted bank selection and never throw', async () => {
  const unpinned = await mockConversationProvider.reply(sampleContext(), 'hello there');
  assert.ok(typeof unpinned === 'string' && unpinned.length > 0);
  // A recorded topic without a dedicated bank (e.g. "ideas") falls back to weighted selection.
  const unbanked = await mockConversationProvider.reply(sampleContext({ topic: 'ideas' }), 'hello there');
  assert.ok(typeof unbanked === 'string' && unbanked.length > 0);
});

function promptCapturingHost(): { host: HostClient; prompts: string[] } {
  const prompts: string[] = [];
  const host = {
    llm: {
      generateText: async (input: { model?: string; prompt: string }) => {
        prompts.push(input.prompt);
        const text = 'Generated line.';
        return {
          type: 'result',
          text,
          model: input.model ?? 'unknown',
          finishReason: 'stop',
          requestId: 'r1',
          assistant: { role: 'assistant', content: text },
        };
      },
    },
  } as unknown as HostClient;
  return { host, prompts };
}

test('the LLM prompt steers the model toward the pinned conversation topic', async () => {
  const { host, prompts } = promptCapturingHost();
  const provider = new LlmConversationProvider(host);
  await provider.reply(sampleContext({ topic: FAVORITE_BOOKS_TOPIC }), 'previous message');
  assert.equal(prompts.length, 1);
  assert.ok(prompts[0].includes(`Conversation topic: ${FAVORITE_BOOKS_TOPIC}. Keep the exchange focused on this topic.`));
});

test('no topic line is added when the conversation context carries no pinned topic', async () => {
  const { host, prompts } = promptCapturingHost();
  const provider = new LlmConversationProvider(host);
  await provider.opener(sampleContext());
  assert.equal(prompts.length, 1);
  assert.ok(!prompts[0].includes('Conversation topic:'));
});

test('venue descriptions open with the new motto in both English and Chinese', () => {
  assert.ok(LOCATION_MAP.cafe.description.startsWith('You are what you eat.'));
  assert.ok(LOCATION_MAP.bookstore.description.startsWith('You are what you read.'));
  assert.ok(VENUE_META_ZH.cafe.description.startsWith('人如其食。'));
  assert.ok(VENUE_META_ZH.bookstore.description.startsWith('人如其读。'));
});

test('the favorite-books topic renders as 聊我喜欢的书 in the Chinese topic table', () => {
  assert.equal(TOPIC_ZH[FAVORITE_BOOKS_TOPIC], '聊我喜欢的书');
});

// ---------------------------------------------------------------------------
// Post-chat bookshelf planning (pure; the DB executor is a thin wrapper)
// ---------------------------------------------------------------------------

let idCounter = 0;
const countingIds = (prefix: string) => `${prefix}_${(idCounter += 1)}`;

function plannerInput(overrides: Partial<Parameters<typeof planFavoriteBooksChat>[0]> = {}) {
  return {
    rng: () => 0.42,
    bookIds: ['book_a', 'book_b', 'book_c'],
    participantIds: ['agent_user', 'agent_npc'],
    getShelfState: () => null,
    quality: 0.72,
    idFactory: countingIds,
    ...overrides,
  };
}

test('the planner returns null without catalog books or fewer than two participants', () => {
  assert.equal(planFavoriteBooksChat(plannerInput({ bookIds: [] })), null);
  assert.equal(planFavoriteBooksChat(plannerInput({ participantIds: ['agent_user'] })), null);
});

test('the planner chooses a catalog book and covers both participants with distinct perspectives', () => {
  const plan = planFavoriteBooksChat(plannerInput());
  assert.ok(plan);
  assert.ok(['book_a', 'book_b', 'book_c'].includes(plan.bookId));
  assert.equal(plan.participants.length, 2);
  assert.deepEqual(plan.participants.map((p) => p.agentId), ['agent_user', 'agent_npc']);
  const perspectives = plan.participants.map((p) => p.perspective);
  assert.notEqual(perspectives[0], perspectives[1]);
  for (const perspective of perspectives) {
    assert.ok((DISCUSSION_PERSPECTIVES as readonly string[]).includes(perspective));
  }
  assert.match(plan.discussionId, /^kl_disc_/);
});

test('perspective hashing is deterministic and the avoid argument always yields a different angle', () => {
  assert.equal(perspectiveFor('agent_user'), perspectiveFor('agent_user'));
  assert.equal(hashAgentId('agent_user'), hashAgentId('agent_user'));
  const first = perspectiveFor('agent_npc');
  const avoided = perspectiveFor('agent_npc', first);
  // When the natural angle collides with the partner, the fallback still differs.
  assert.notEqual(avoided, first);
});

test('the planner records prior shelf state so the executor can transition without duplicates', () => {
  const fresh = planFavoriteBooksChat(plannerInput({ getShelfState: () => null }));
  assert.deepEqual(fresh.participants.map((p) => p.priorShelfState), [null, null]);
  const mixed = planFavoriteBooksChat(plannerInput({
    getShelfState: (agentId) => (agentId === 'agent_user' ? 'to_read' : 'reading'),
  }));
  assert.equal(mixed.participants[0].priorShelfState, 'to_read');
  assert.equal(mixed.participants[1].priorShelfState, 'reading');
  // Collection ids stay stable per (agent, book), matching the UNIQUE(agent_id, book_id) constraint.
  assert.equal(mixed.participants[0].collectionId, `kl_coll_agent_user_${mixed.bookId}`);
});

test('discussion scores derive from conversation quality and the willingness threshold is stable', () => {
  const scores = discussionScores(0.72);
  for (const value of Object.values(scores)) {
    assert.ok(value >= 0 && value <= 1);
  }
  assert.equal(scores.depth, 0.72);
  const willing = planFavoriteBooksChat(plannerInput({ quality: CONTINUE_WILLING_QUALITY }));
  assert.equal(willing.continueWillingA, true);
  const reluctant = planFavoriteBooksChat(plannerInput({ quality: CONTINUE_WILLING_QUALITY - 0.01 }));
  assert.equal(reluctant.continueWillingA, false);
  // Out-of-range quality is clamped instead of producing invalid scores.
  const clamped = discussionScores(4);
  assert.ok(Object.values(clamped).every((value) => value <= 1));
});

test('shelving the same book for both chat participants creates shared knowledge evidence', () => {
  // Closed loop: the post-chat executor adds the discussed book to both residents'
  // active shelves, so the library evidence scorer surfaces it as a shared book; the
  // DKG engine consumes the same authentic signals while purchases and ownership stay
  // out of every scorer input type.
  const plan = planFavoriteBooksChat(plannerInput());
  const snapshot = (agentId: string): AgentKnowledgeSnapshot => ({
    agentId,
    disciplineIds: [],
    shelfBookIds: [plan.bookId],
    activeBookIds: [plan.bookId], // 'reading' entries count as active
    discussionCount: 1,
    avgCuriosity: 0.7,
    avgEngagement: 0.7,
    avgDepth: 0.7,
    crossDisciplinaryDiscussions: 1,
  });
  const block = scoreKnowledgeCompatibility(snapshot('agent_user'), snapshot('agent_npc'));
  assert.deepEqual(block.sharedBookIds, [plan.bookId]);
  assert.equal(block.authenticEngagementOnly, true);
});
