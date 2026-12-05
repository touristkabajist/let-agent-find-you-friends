// ABOUTME: Player-initiated favorite-books topic: pinning rule, mock bank routing,
// LLM prompt steering, bilingual venue copy and the Chinese topic label. Pure contract
// tests — no database, Host SDK runtime or React dependency.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FAVORITE_BOOKS_TOPIC, LOCATION_MAP } from '../src/contracts/domain.ts';
import {
  FAVORITE_BOOKS_BANK,
  mockConversationProvider,
  pinnedConversationTopic,
  type DialogContext,
} from '../src/server/conversation-engine.ts';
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

test('bookstore talks involving the player twin are pinned to the favorite-books topic', () => {
  assert.equal(pinnedConversationTopic('bookstore', true), FAVORITE_BOOKS_TOPIC);
  assert.equal(pinnedConversationTopic('bookstore', true), 'favorite books');
  // NPC-only pairings and every other venue keep the existing random-topic behavior.
  assert.equal(pinnedConversationTopic('bookstore', false), null);
  assert.equal(pinnedConversationTopic('cafe', true), null);
  assert.equal(pinnedConversationTopic('cinema', true), null);
  assert.equal(pinnedConversationTopic('hospital', true), null);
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
