// ABOUTME: LLM provider tests: pinned model routing, fallback resilience and output sanitization. No host or database.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ConfigurableConversationProvider,
  DEFAULT_WORKBENCH_MODEL,
  LlmConversationProvider,
  sanitizeLlmText,
  type SettingsStore,
} from '../src/server/llm-provider.ts';
import type { HostClient } from '../sdk/host.mjs';
import type { DialogContext } from '../src/server/conversation-engine.ts';

interface FakeHostOptions {
  text?: string;
  fail?: boolean;
}

function fakeHost(impl: FakeHostOptions = {}) {
  const calls: Array<{ model?: string }> = [];
  const host = {
    llm: {
      generateText: async (input: { model?: string }) => {
        calls.push({ model: input.model });
        if (impl.fail) throw new Error('HOST_NOT_CONNECTED');
        const text = impl.text ?? 'Generated line.';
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
  return { host, calls };
}

function settingsStore(enabled: boolean): SettingsStore {
  return { getSetting: <T,>(_key: string, fallback: T): T => (enabled ? (true as T) : (false as T)) };
}

function sampleContext(): DialogContext {
  return {
    speaker: { agentId: 'a1', name: 'Alex Twin', archetype: 'Calm thoughtful communicator', communicationStyle: 'thoughtful', interests: ['coffee'] },
    other: { agentId: 'a2', name: 'Maya Chen', archetype: 'Creative artist', communicationStyle: 'playful', interests: ['art'] },
    location: 'cafe',
    sharedInterests: [],
    used: new Set<string>(),
    rng: Math.random,
    turn: 0,
    recentMessages: [],
  };
}

test('the workbench model is pinned to the contract Doubao model by default', async () => {
  assert.equal(DEFAULT_WORKBENCH_MODEL, 'doubao-seed-evolving');
  const { host, calls } = fakeHost({ text: '  Maya Chen: "The coffee here always makes slow mornings feel meaningful."\n ' });
  const provider = new LlmConversationProvider(host);
  const text = await provider.opener(sampleContext());
  assert.equal(text, 'The coffee here always makes slow mornings feel meaningful.');
  assert.equal(provider.currentModel(), 'doubao-seed-evolving');
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.model, 'doubao-seed-evolving');
});

test('every generation call is hard-pinned to the contract model with no override path', async () => {
  const { host, calls } = fakeHost();
  const provider = new LlmConversationProvider(host);
  assert.equal(provider.currentModel(), 'doubao-seed-evolving');
  await provider.opener(sampleContext());
  await provider.reply(sampleContext(), 'previous message');
  await provider.closing(sampleContext());
  assert.equal(calls.length, 3);
  assert.ok(calls.every((call) => call.model === 'doubao-seed-evolving'));
  assert.equal(provider.currentModel(), 'doubao-seed-evolving');
});

test('configurable provider serves LLM output and records the provider used', async () => {
  const { host } = fakeHost({ text: 'A live model greeting.' });
  const provider = new ConfigurableConversationProvider(settingsStore(true), new LlmConversationProvider(host));
  const text = await provider.opener(sampleContext());
  assert.equal(text, 'A live model greeting.');
  const status = provider.status();
  assert.equal(status.lastServedBy, 'llm');
  assert.equal(status.available, true);
  assert.equal(status.enabled, true);
  assert.equal(status.model, 'doubao-seed-evolving');
});

test('configurable provider falls back to the template engine when the host errors', async () => {
  const { host } = fakeHost({ fail: true });
  const provider = new ConfigurableConversationProvider(settingsStore(true), new LlmConversationProvider(host));
  const text = await provider.opener(sampleContext());
  assert.ok(text.length > 0, 'fallback text must not be empty');
  const status = provider.status();
  assert.equal(status.lastServedBy, 'mock');
  assert.equal(status.available, false);
  assert.match(status.lastError ?? '', /HOST_NOT_CONNECTED/);
});

test('disabled LLM mode never calls the host and uses the template engine', async () => {
  let calls = 0;
  const host = {
    llm: {
      generateText: async () => { calls += 1; throw new Error('should not be called'); },
    },
  } as unknown as HostClient;
  const provider = new ConfigurableConversationProvider(settingsStore(false), new LlmConversationProvider(host));
  const text = await provider.reply(sampleContext(), 'previous message');
  assert.ok(text.length > 0);
  assert.equal(calls, 0);
  assert.equal(provider.status().lastServedBy, 'mock');
});

test('self-test reports failure without throwing when the host is unavailable', async () => {
  const provider = new ConfigurableConversationProvider(
    settingsStore(true),
    new LlmConversationProvider(fakeHost({ fail: true }).host),
  );
  const result = await provider.testGeneration();
  assert.equal(result.ok, false);
  assert.match(result.error ?? '', /HOST_NOT_CONNECTED/);
});

test('sanitizeLlmText rejects empty output and clamps long messages', async () => {
  assert.throws(() => sanitizeLlmText('   '));
  assert.throws(() => sanitizeLlmText(42));
  const long = 'word '.repeat(120);
  const clamped = sanitizeLlmText(long);
  assert.ok(clamped.length <= 280);
  assert.ok(clamped.endsWith('…'));
  assert.equal(sanitizeLlmText('"Hello there"'), 'Hello there');
});
