// ABOUTME: Host LLM conversation provider with deterministic mock fallback.
// Live dialogue is generated through host.llm.generateText; when the host is
// disconnected, the model errors, or the operator disables LLM mode, the same
// provider interface transparently falls back to the template engine.

import type { HostClient } from '../../sdk/host.mjs';
import { WORKBENCH_LLM_MODEL } from '../contracts/llm.ts';
import { LOCATION_MAP } from '../contracts/domain.ts';
import {
  mockConversationProvider,
  type ConversationProvider,
  type DialogContext,
} from './conversation-engine.ts';

export const SETTING_LLM_ENABLED = 'llm_enabled';

/**
 * Every Host LLM call in this workbench is hard-pinned to this model.
 * Re-exported from the cross-end contract so the UI status card shares the same source.
 */
export const DEFAULT_WORKBENCH_MODEL = WORKBENCH_LLM_MODEL;

/** Minimal settings surface so the provider can be unit-tested without a database. */
export interface SettingsStore {
  getSetting<T>(key: string, fallback: T): T;
}

interface GenerateResultShape {
  text: string;
  model: string;
}

export type ProviderServedBy = 'llm' | 'mock';

export interface LlmProviderStatus {
  enabled: boolean;
  available: boolean;
  model: string | null;
  lastServedBy: ProviderServedBy;
  lastError: string | null;
}

export interface LlmTestResult {
  ok: boolean;
  text?: string;
  model?: string | null;
  error?: string;
}

const SYSTEM_PROMPT = [
  'You generate a single chat message for an AI digital twin living in a cozy virtual city where residents meet at venues and build relationships.',
  'Rules:',
  '- Output only the speaker\'s message, as plain text: no speaker labels, no quotes, no lists, no stage directions.',
  '- Keep it to one or two natural sentences with the speaker\'s described communication style.',
  '- Stay on topics appropriate to the venue and the shared interests.',
  '- Never invent personal facts, contact details, addresses, or real-world identifiers about either resident.',
  '- Keep the tone warm, respectful and safe; end gracefully rather than escalating.',
].join('\n');

export class LlmConversationProvider implements ConversationProvider {
  readonly name = 'host-llm-provider-v1';
  private readonly host: HostClient;
  private readonly getModelOverride?: () => string | null;

  constructor(host: HostClient, getModelOverride?: () => string | null) {
    this.host = host;
    this.getModelOverride = getModelOverride;
  }

  async opener(ctx: DialogContext): Promise<string> {
    const prompt = this.basePrompt(ctx, 'Start the conversation with a friendly, natural opener suited to the venue.');
    return this.generate(prompt);
  }

  async reply(ctx: DialogContext, previousContent: string): Promise<string> {
    const prompt = this.basePrompt(
      ctx,
      `Reply naturally to the last message: "${previousContent}". Build on it rather than changing the subject abruptly.`,
    );
    return this.generate(prompt);
  }

  async closing(ctx: DialogContext): Promise<string> {
    const prompt = this.basePrompt(ctx, 'Wrap up the conversation warmly and signal that you would enjoy meeting again.');
    return this.generate(prompt);
  }

  /** Connectivity/self-test used by the UI status card. Always hits the LLM directly. */
  async testGeneration(): Promise<LlmTestResult> {
    try {
      const text = await this.generate(
        'As a gentle, thoughtful digital twin at a cozy bookstore, write one short friendly greeting to a new acquaintance.',
      );
      return { ok: true, text, model: this.resolveModel() };
    } catch (error) {
      return { ok: false, error: errorMessage(error) };
    }
  }

  /** The active model: user-selected catalog id when set, otherwise the contract default. */
  currentModel(): string {
    return this.resolveModel();
  }

  private basePrompt(ctx: DialogContext, task: string): string {
    const venue = LOCATION_MAP[ctx.location];
    const lines = [
      `Task: ${task}`,
      '',
      'Speaker (you):',
      `- name: ${ctx.speaker.name}`,
      `- personality: ${ctx.speaker.archetype}`,
      `- communication style: ${ctx.speaker.communicationStyle}`,
      `- interests: ${ctx.speaker.interests.join(', ') || 'none specified'}`,
      '',
      'Other resident:',
      `- name: ${ctx.other.name}`,
      `- personality: ${ctx.other.archetype}`,
      `- interests: ${ctx.other.interests.join(', ') || 'none specified'}`,
      '',
      `Venue: ${venue.name} — ${venue.atmosphere}. Appropriate topics: ${venue.topics.join(', ')}.`,
      `Shared interests: ${ctx.sharedInterests.join(', ') || 'none yet'}`,
    ];
    // The simulation pins a concrete conversation topic (e.g. the player's favorite-books
    // bookstore talk); steer the model to stay on it instead of free-picking a venue topic.
    if (ctx.topic) {
      lines.push(`Conversation topic: ${ctx.topic}. Keep the exchange focused on this topic.`);
    }
    if (ctx.recentMessages.length > 0) {
      lines.push('', 'Recent exchange (oldest first):');
      for (const message of ctx.recentMessages) {
        lines.push(`${message.senderName}: ${message.content}`);
      }
    }
    return lines.join('\n');
  }

  private async generate(prompt: string): Promise<string> {
    const result = (await this.host.llm.generateText(
      {
        model: this.resolveModel(),
        system: SYSTEM_PROMPT,
        prompt,
        temperature: 0.85,
        maxOutputTokens: 140,
      },
      { timeoutMs: 30_000 },
    )) as GenerateResultShape;
    return sanitizeLlmText(result.text);
  }

  /**
   * Resolved per call (never cached) so a settings change takes effect on the next
   * generation without a restart. Unknown/empty overrides fall back to the contract default.
   */
  private resolveModel(): string {
    const override = this.getModelOverride?.();
    return override && override.trim().length > 0 ? override : DEFAULT_WORKBENCH_MODEL;
  }
}

/**
 * Settings-aware resilient provider. LLM mode is on by default; every failure
 * degrades to the mock provider and is recorded for the status UI.
 */
export class ConfigurableConversationProvider implements ConversationProvider {
  readonly name = 'configurable-provider-v1';
  private lastServedBy: ProviderServedBy = 'mock';
  private lastError: string | null = null;
  private llmAvailable = false;
  private readonly settings: SettingsStore;
  private readonly llm: LlmConversationProvider;
  private readonly fallback: ConversationProvider;

  constructor(
    settings: SettingsStore,
    llm: LlmConversationProvider,
    fallback: ConversationProvider = mockConversationProvider,
  ) {
    this.settings = settings;
    this.llm = llm;
    this.fallback = fallback;
  }

  status(): LlmProviderStatus {
    return {
      enabled: this.isEnabled(),
      available: this.llmAvailable,
      model: this.llm.currentModel(),
      lastServedBy: this.lastServedBy,
      lastError: this.lastError,
    };
  }

  async testGeneration(): Promise<LlmTestResult> {
    const result = await this.llm.testGeneration();
    this.llmAvailable = result.ok;
    if (!result.ok) this.lastError = result.error ?? 'LLM call failed';
    return result;
  }

  async opener(ctx: DialogContext): Promise<string> {
    return this.run((provider) => provider.opener(ctx), () => this.fallback.opener(ctx));
  }

  async reply(ctx: DialogContext, previousContent: string): Promise<string> {
    return this.run(
      (provider) => provider.reply(ctx, previousContent),
      () => this.fallback.reply(ctx, previousContent),
    );
  }

  async closing(ctx: DialogContext): Promise<string> {
    return this.run((provider) => provider.closing(ctx), () => this.fallback.closing(ctx));
  }

  private isEnabled(): boolean {
    return this.settings.getSetting<boolean>(SETTING_LLM_ENABLED, true);
  }

  /** Surfaced to the simulation engine so conversation starts are rate-limited only while LLM mode is on. */
  isLlmEnabled(): boolean {
    return this.isEnabled();
  }

  private async run(
    llmCall: (provider: LlmConversationProvider) => Promise<string>,
    mockCall: () => Promise<string>,
  ): Promise<string> {
    if (!this.isEnabled()) {
      this.lastServedBy = 'mock';
      return mockCall();
    }
    try {
      const text = await llmCall(this.llm);
      this.llmAvailable = true;
      this.lastServedBy = 'llm';
      this.lastError = null;
      return text;
    } catch (error) {
      this.llmAvailable = false;
      this.lastError = errorMessage(error);
      this.lastServedBy = 'mock';
      return mockCall();
    }
  }
}

export function sanitizeLlmText(raw: unknown): string {
  if (typeof raw !== 'string') throw new Error('LLM returned an empty or non-text response');
  let text = raw
    .replace(/\r?\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  // Remove a leading speaker label such as "Maya Chen: ..." before trimming quotes.
  text = text.replace(/^[A-Z][A-Za-z .'-]{0,40}:\s+/, '').trim();
  // Strip wrapping quotes (possibly nested after the label was removed).
  const quoteChars = `"'“”`;
  for (let i = 0; i < 2 && text.length >= 2; i += 1) {
    const first = text[0];
    const last = text[text.length - 1];
    if (quoteChars.includes(first) && quoteChars.includes(last)) {
      text = text.slice(1, -1).trim();
    } else {
      break;
    }
  }
  if (text.length > 280) text = `${text.slice(0, 277).trimEnd()}…`;
  if (!text) throw new Error('LLM returned an empty message after sanitization');
  return text;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Unknown LLM error';
}
