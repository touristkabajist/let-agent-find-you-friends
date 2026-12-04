// ABOUTME: Runtime input guards. HTTP/JSON is untrusted: validate unknown before touching fields.

import { ARCHETYPES, COMMUNICATION_STYLES, LOCATIONS, RELATIONSHIP_PREFS, type LocationKey } from './domain.ts';
import { MAX_START_INTERVAL_MINUTES, MIN_START_INTERVAL_MINUTES } from './llm.ts';
import { MBTI_QUESTIONS, MBTI_SCALE_VALUES } from './mbti.ts';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isString(value: unknown): value is string {
  return typeof value === 'string';
}

export function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

export function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

export function optionalString(value: unknown): string | undefined {
  return isString(value) && value.trim().length > 0 ? value : undefined;
}

export function clampText(value: unknown, maxLength: number): string {
  if (!isString(value)) return '';
  return value.slice(0, maxLength);
}

const LOCATION_KEYS = new Set<string>(LOCATIONS.map((location) => location.key));

export function isLocationKey(value: unknown): value is LocationKey {
  return isString(value) && LOCATION_KEYS.has(value);
}

export function isArchetype(value: unknown): boolean {
  return isString(value) && (ARCHETYPES as readonly string[]).includes(value);
}

export function isCommunicationStyle(value: unknown): boolean {
  return isString(value) && (COMMUNICATION_STYLES as readonly string[]).includes(value);
}

export function isRelationshipPref(value: unknown): boolean {
  return isString(value) && (RELATIONSHIP_PREFS as readonly string[]).includes(value);
}

export interface AgentCreateInput {
  name: string;
  archetype: string;
  communicationStyle: string;
  relationshipPref: string;
  interests: string[];
  traits: string[];
  boundaries: string[];
  bio: string;
  avatarEmoji: string;
  color: string;
}

export function guardAgentCreate(body: unknown): AgentCreateInput | null {
  if (!isRecord(body)) return null;
  const name = clampText(body.name, 60).trim();
  const bio = clampText(body.bio, 280);
  const avatarEmoji = clampText(body.avatarEmoji, 8) || '🙂';
  const rawColor = isString(body.color) ? body.color : '';
  const color = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : '#5b8c7a';
  if (!name || !isArchetype(body.archetype) || !isCommunicationStyle(body.communicationStyle) || !isRelationshipPref(body.relationshipPref)) {
    return null;
  }
  if (!isStringArray(body.interests) || body.interests.length === 0 || body.interests.length > 8) return null;
  const interests: string[] = body.interests.slice(0, 8).map((item) => item.slice(0, 40));
  const traits: string[] = isStringArray(body.traits) ? body.traits.slice(0, 8).map((item) => item.slice(0, 60)) : [];
  const boundaries: string[] = isStringArray(body.boundaries) ? body.boundaries.slice(0, 8).map((item) => item.slice(0, 80)) : [];
  return {
    name,
    archetype: body.archetype as string,
    communicationStyle: body.communicationStyle as string,
    relationshipPref: body.relationshipPref as string,
    interests,
    traits,
    boundaries,
    bio,
    avatarEmoji,
    color,
  };
}

export interface AgentPatchInput {
  name?: string;
  bio?: string;
  avatarEmoji?: string;
  color?: string;
  interests?: string[];
  traits?: string[];
  boundaries?: string[];
  equippedAssetId?: string | null;
}

export function guardAgentPatch(body: unknown): AgentPatchInput | null {
  if (!isRecord(body)) return null;
  const patch: AgentPatchInput = {};
  if ('name' in body) {
    const name = clampText(body.name, 60).trim();
    if (!name) return null;
    patch.name = name;
  }
  if ('bio' in body) patch.bio = clampText(body.bio, 280);
  if ('avatarEmoji' in body) {
    const emoji = clampText(body.avatarEmoji, 8);
    if (!emoji) return null;
    patch.avatarEmoji = emoji;
  }
  if ('color' in body) {
    if (!isString(body.color) || !/^#[0-9a-fA-F]{6}$/.test(body.color)) return null;
    patch.color = body.color;
  }
  if ('interests' in body) {
    if (!isStringArray(body.interests) || body.interests.length === 0 || body.interests.length > 8) return null;
    patch.interests = body.interests.slice(0, 8);
  }
  if ('traits' in body) {
    if (!isStringArray(body.traits)) return null;
    patch.traits = body.traits.slice(0, 8);
  }
  if ('boundaries' in body) {
    if (!isStringArray(body.boundaries)) return null;
    patch.boundaries = body.boundaries.slice(0, 8);
  }
  if ('equippedAssetId' in body) {
    patch.equippedAssetId = body.equippedAssetId === null ? null : optionalString(body.equippedAssetId) ?? null;
  }
  return patch;
}

export function guardImportAnalyze(body: unknown): { fileName: string; content: string } | null {
  if (!isRecord(body)) return null;
  const fileName = clampText(body.fileName, 180) || 'chat-export.txt';
  if (!isString(body.content) || body.content.trim().length < 20) return null;
  return { fileName, content: body.content.slice(0, 20000) };
}

export function guardCheckout(body: unknown): { productId: string } | null {
  if (!isRecord(body) || !isString(body.productId) || body.productId.length > 80) return null;
  return { productId: body.productId };
}

export function guardWeights(body: unknown): { durationWeight: number; qualityWeight: number } | null {
  if (!isRecord(body) || !isNumber(body.durationWeight) || !isNumber(body.qualityWeight)) return null;
  if (body.durationWeight < 0 || body.durationWeight > 1 || body.qualityWeight < 0 || body.qualityWeight > 1) return null;
  const sum = body.durationWeight + body.qualityWeight;
  if (Math.abs(sum - 1) > 0.001) return null;
  return { durationWeight: body.durationWeight, qualityWeight: body.qualityWeight };
}

export function guardConnectionRequest(body: unknown): { targetAgentId: string; note: string } | null {
  if (!isRecord(body) || !isString(body.targetAgentId) || body.targetAgentId.length > 80) return null;
  return { targetAgentId: body.targetAgentId, note: clampText(body.note, 280) };
}

/** MBTI answers: exactly one Likert value (-3..+3) per question, integers only. */
export function guardMbtiAnswers(body: unknown): number[] | null {
  if (!isRecord(body) || !Array.isArray(body.answers)) return null;
  if (body.answers.length !== MBTI_QUESTIONS.length) return null;
  const allowed = new Set<number>(MBTI_SCALE_VALUES);
  if (!body.answers.every((value) => typeof value === 'number' && Number.isInteger(value) && allowed.has(value))) return null;
  return body.answers as number[];
}

/** Custom MBTI configuration: exactly four integer first-pole percentages from 0 to 100. */
export function guardMbtiPercents(body: unknown): number[] | null {
  if (!isRecord(body) || !Array.isArray(body.percents)) return null;
  if (body.percents.length !== 4) return null;
  if (!body.percents.every((value) => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100)) return null;
  return body.percents as number[];
}

export function guardId(value: unknown): string | null {
  return isString(value) && value.length > 0 && value.length <= 80 ? value : null;
}

export function guardLlmModel(body: unknown): string | null {
  if (!isRecord(body) || !isString(body.model)) return null;
  const model = body.model.trim();
  return model.length > 0 && model.length <= 80 ? model : null;
}

/** Conversation start frequency in minutes per start; integer values from 1 to 1440 only. */
export function guardStartInterval(body: unknown): number | null {
  if (!isRecord(body) || !isNumber(body.minutes)) return null;
  if (!Number.isInteger(body.minutes)) return null;
  const minutes = body.minutes;
  if (minutes < MIN_START_INTERVAL_MINUTES || minutes > MAX_START_INTERVAL_MINUTES) return null;
  return minutes;
}
