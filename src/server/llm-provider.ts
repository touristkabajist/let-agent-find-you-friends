// ABOUTME: Host LLM conversation provider with deterministic mock fallback.
// Live dialogue is generated through host.llm.generateText; when the host is
// disconnected, the model errors, or the operator disables LLM mode, the same
// provider interface transparently falls back to the template engine.

import type { HostClient } from '../../sdk/host.mjs';
import { LOCATION_MAP } from '../contracts/domain.ts';
import {
  mockConversationProvider,
  type ConversationProvider,
  type DialogContext,
} from './conversation-engine.ts';

export const SETTING_LLM_ENABLED = 'llm_enabled';
export const SETTING_LLM_MODEL = 'llm_model';

/** Every Host LLM call in this workbench is pinned to this model unless an explicit settings override exists. */
export const DEFAULT_WORKBENCH_MODEL = 'doubao-seed';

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
  private resolvedModel: string | null = null;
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
      const model = this.resolveModel();
      const text = await this.generate(
        'As a gentle, thoughtful digital twin at a cozy bookstore, write one short friendly greeting to a new acquaintance.',
      );
      return { ok: true, text, model };
    } catch (error) {
      return { ok: false, error: errorMessage(error) };
    }
  }

  currentModel(): string | null {
    return this.resolvedModel;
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
    if (ctx.recentMessages.length > 0) {
      lines.push('', 'Recent exchange (oldest first):');
      for (const message of ctx.recentMessages) {
        lines.push(`${message.senderName}: ${message.content}`);
      }
    }
    return lines.join('\n');
  }

  private async generate(prompt: string): Promise<string> {
    const model = this.resolveModel();
    const result = (await this.host.llm.generateText(
      {
        model,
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
   * Model resolution is pinned: the optional settings override wins, otherwise every
   * call uses DEFAULT_WORKBENCH_MODEL (doubao-seed). The host catalog is intentionally
   * not consulted so the workbench never silently drifts to another model.
   */
  private resolveModel(): string {
    if (!this.resolvedModel) {
      this.resolvedModel = this.getModelOverride?.() ?? DEFAULT_WORKBENCH_MODEL;
    }
    return this.resolvedModel;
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
