// ABOUTME: Runtime input guards. HTTP/JSON is untrusted: validate unknown before touching fields.

import { ARCHETYPES, COMMUNICATION_STYLES, LOCATIONS, RELATIONSHIP_PREFS, type LocationKey } from './domain.ts';
import { MAX_START_INTERVAL_MINUTES, MIN_START_INTERVAL_MINUTES } from './llm.ts';
import { MBTI_QUESTIONS, MBTI_SCALE_VALUES } from './mbti.ts';
import {
  isReadingDifficulty, isReadingStatus, READING_EVENT_STATUSES, RECOMMENDATION_STATUSES,
  type ReadingDifficulty, type ReadingStatus,
} from './library.ts';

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

const DYNAMIC_WEIGHT_KEYS = [
  'readingWeight', 'knowledgeStructureWeight', 'cognitiveWeight',
  'conversationWeight', 'sharedInterestsWeight',
] as const;

/** Five-dimension DKG compatibility weights; each in [0,1] and together summing to 1. */
export function guardDynamicWeights(body: unknown): import('./knowledge-graph').DynamicWeights | null {
  if (!isRecord(body)) return null;
  const weights: Record<string, number> = {};
  for (const key of DYNAMIC_WEIGHT_KEYS) {
    const value = body[key];
    if (!isNumber(value) || value < 0 || value > 1) return null;
    weights[key] = value;
  }
  const sum = DYNAMIC_WEIGHT_KEYS.reduce((total, key) => total + weights[key], 0);
  if (Math.abs(sum - 1) > 0.001) return null;
  return {
    readingWeight: weights.readingWeight,
    knowledgeStructureWeight: weights.knowledgeStructureWeight,
    cognitiveWeight: weights.cognitiveWeight,
    conversationWeight: weights.conversationWeight,
    sharedInterestsWeight: weights.sharedInterestsWeight,
  };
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

// ---------------------------------------------------------------------------
// Knowledge Library guards. HTTP/JSON stays untrusted: every admin/bookshelf
// payload is validated before touching the database.
// ---------------------------------------------------------------------------

export interface BookUpsertInput {
  title: string;
  titleZh: string | null;
  edition: string | null;
  language: string;
  publicationDate: string | null;
  isbn: string | null;
  summary: string;
  summaryZh: string;
  description: string | null;
  readingDifficulty: ReadingDifficulty;
  coverColor: string;
  keywords: string[];
  sourceReference: string | null;
  authors: string[];
  publishers: string[];
  taxonomy: Array<{ disciplineId: string; subdisciplineId: string | null }>;
}

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/** ISBN-10 (may end with X) or ISBN-13, hyphens allowed; anything else is rejected. */
export function isValidIsbn(value: string): boolean {
  const compact = value.replace(/-/g, '').toUpperCase();
  if (compact.length === 10) return /^[0-9]{9}[0-9X]$/.test(compact);
  if (compact.length === 13) return /^[0-9]{13}$/.test(compact);
  return false;
}

function optionalBoundedString(value: unknown, maxLength: number): string | null {
  if (value === null || value === undefined) return null;
  if (!isString(value)) return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed.slice(0, maxLength);
}

export function guardBookUpsert(body: unknown): BookUpsertInput | null {
  if (!isRecord(body)) return null;
  const title = clampText(body.title, 200).trim();
  const summary = clampText(body.summary, 600).trim();
  const summaryZh = clampText(body.summaryZh, 600).trim();
  if (!title || !summary || !summaryZh) return null;
  if (!isStringArray(body.authors) || body.authors.length === 0 || body.authors.length > 6) return null;
  const authors = body.authors.map((item) => item.trim().slice(0, 120)).filter(Boolean);
  if (authors.length === 0) return null;
  const publishers = isStringArray(body.publishers)
    ? body.publishers.map((item) => item.trim().slice(0, 120)).filter(Boolean).slice(0, 4)
    : [];
  const keywords = isStringArray(body.keywords)
    ? body.keywords.map((item) => item.trim().slice(0, 40)).filter(Boolean).slice(0, 12)
    : [];
  if (!isReadingDifficulty(body.readingDifficulty)) return null;
  const rawColor = isString(body.coverColor) ? body.coverColor : '';
  const coverColor = HEX_COLOR.test(rawColor) ? rawColor : '#5b8c7a';
  const rawIsbn = optionalBoundedString(body.isbn, 20);
  if (rawIsbn !== null && !isValidIsbn(rawIsbn)) return null;
  const publicationDate = optionalBoundedString(body.publicationDate, 20);
  const language = clampText(body.language, 8).trim() || 'en';
  if (!Array.isArray(body.taxonomy) || body.taxonomy.length === 0 || body.taxonomy.length > 6) return null;
  const taxonomy: BookUpsertInput['taxonomy'] = [];
  for (const entry of body.taxonomy) {
    if (!isRecord(entry) || !isString(entry.disciplineId) || entry.disciplineId.length > 80) return null;
    const sub = optionalBoundedString(entry.subdisciplineId, 80);
    taxonomy.push({ disciplineId: entry.disciplineId, subdisciplineId: sub });
  }
  return {
    title,
    titleZh: optionalBoundedString(body.titleZh, 200),
    edition: optionalBoundedString(body.edition, 60),
    language: language.slice(0, 8),
    publicationDate,
    isbn: rawIsbn,
    summary,
    summaryZh,
    description: optionalBoundedString(body.description, 1200),
    readingDifficulty: body.readingDifficulty,
    coverColor,
    keywords,
    sourceReference: optionalBoundedString(body.sourceReference, 300),
    authors,
    publishers,
    taxonomy,
  };
}

export function guardShelfAdd(body: unknown): { bookId: string; readingStatus: ReadingStatus } | null {
  if (!isRecord(body) || !isString(body.bookId) || body.bookId.trim().length === 0 || body.bookId.length > 80) return null;
  if (!isReadingStatus(body.readingStatus)) return null;
  return { bookId: body.bookId, readingStatus: body.readingStatus };
}

export function guardShelfPatch(body: unknown): { readingStatus?: ReadingStatus; personalNote?: string | null } | null {
  if (!isRecord(body)) return null;
  const patch: { readingStatus?: ReadingStatus; personalNote?: string | null } = {};
  if ('readingStatus' in body) {
    if (!isReadingStatus(body.readingStatus)) return null;
    patch.readingStatus = body.readingStatus;
  }
  if ('personalNote' in body) {
    patch.personalNote = optionalBoundedString(body.personalNote, 280);
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

export function guardReadingEventInput(body: unknown): {
  titleEn: string; titleZh: string; descriptionEn: string; descriptionZh: string;
  scheduledAt: string; bookId: string | null; status: (typeof READING_EVENT_STATUSES)[number];
} | null {
  if (!isRecord(body)) return null;
  const titleEn = clampText(body.titleEn, 160).trim();
  const titleZh = clampText(body.titleZh, 160).trim();
  const descriptionEn = clampText(body.descriptionEn, 600).trim();
  const descriptionZh = clampText(body.descriptionZh, 600).trim();
  const scheduledAt = clampText(body.scheduledAt, 40).trim();
  if (!titleEn || !titleZh || !descriptionEn || !descriptionZh || !scheduledAt) return null;
  if (Number.isNaN(Date.parse(scheduledAt))) return null;
  const status = isString(body.status) && (READING_EVENT_STATUSES as readonly string[]).includes(body.status)
    ? body.status as (typeof READING_EVENT_STATUSES)[number]
    : 'upcoming';
  return {
    titleEn, titleZh, descriptionEn, descriptionZh, scheduledAt,
    bookId: optionalBoundedString(body.bookId, 80),
    status,
  };
}

export function guardDiscussionInput(body: unknown): {
  bookId: string; topic: string; participantIds: string[]; readingEventId: string | null;
} | null {
  if (!isRecord(body) || !isString(body.bookId) || body.bookId.length > 80) return null;
  const topic = clampText(body.topic, 200).trim();
  if (!topic) return null;
  if (!isStringArray(body.participantIds) || body.participantIds.length !== 2) return null;
  const participantIds = body.participantIds.map((id) => id.trim()).filter((id) => id.length > 0 && id.length <= 80);
  if (participantIds.length !== 2 || new Set(participantIds).size !== 2) return null;
  return {
    bookId: body.bookId,
    topic,
    participantIds,
    readingEventId: optionalBoundedString(body.readingEventId, 80),
  };
}

export function guardRecommendationInput(body: unknown): { toAgent: string; bookId: string; message: string } | null {
  if (!isRecord(body) || !isString(body.toAgent) || body.toAgent.trim().length === 0 || body.toAgent.length > 80) return null;
  if (!isString(body.bookId) || body.bookId.trim().length === 0 || body.bookId.length > 80) return null;
  return { toAgent: body.toAgent, bookId: body.bookId, message: clampText(body.message, 280) };
}

export function guardDisciplineInput(body: unknown): {
  kind: 'discipline' | 'subdiscipline'; parentId: string | null;
  nameEn: string; nameZh: string; icon: string; color: string;
} | null {
  if (!isRecord(body) || !isString(body.kind)) return null;
  if (body.kind !== 'discipline' && body.kind !== 'subdiscipline') return null;
  const nameEn = clampText(body.nameEn, 80).trim();
  const nameZh = clampText(body.nameZh, 80).trim();
  if (!nameEn || !nameZh) return null;
  const parentId = body.kind === 'subdiscipline' ? optionalBoundedString(body.parentId, 80) : null;
  if (body.kind === 'subdiscipline' && !parentId) return null;
  const rawColor = isString(body.color) ? body.color : '';
  const icon = clampText(body.icon, 8) || '📚';
  return { kind: body.kind, parentId, nameEn, nameZh, icon, color: HEX_COLOR.test(rawColor) ? rawColor : '#5b8c7a' };
}

export function guardRecommendationResolution(body: unknown): { status: 'accepted' | 'declined' } | null {
  if (!isRecord(body) || !isString(body.status)) return null;
  if (body.status !== 'accepted' && body.status !== 'declined') return null;
  if (!(RECOMMENDATION_STATUSES as readonly string[]).includes(body.status)) return null;
  return { status: body.status };
}

/** Bulk bibliographic import: a bounded JSON array validated row-by-row by the route. */
export function guardBookImport(body: unknown): unknown[] | null {
  if (!isRecord(body) || !Array.isArray(body.records) || body.records.length === 0 || body.records.length > 50) {
    return null;
  }
  return body.records;
}
