// ABOUTME: Pure planning for favorite-books conversations (聊我喜欢的书). Decides which
// book the residents discuss, how each Personal Bookshelf transitions and which
// cross-perspective discussion record to write. No database access: the store layer
// (library-conversation-store.ts) applies these plans, so the rules stay unit-testable.

import type { ReadingStatus } from '../contracts/library.ts';
import { pickOne } from './util.ts';

/**
 * Perspective keys reuse the i18n `perspective` enum so discussion chips render
 * localized in both languages (see maps.perspective in the i18n dictionaries).
 */
export const DISCUSSION_PERSPECTIVES = [
  'physics', 'philosophy', 'humanities', 'social_sciences',
  'fine arts', 'design', 'generalist', 'interdisciplinary',
] as const;

/** Quality threshold above which both residents signal willingness to continue. */
export const CONTINUE_WILLING_QUALITY = 0.45;

/** FNV-1a style deterministic hash so the same agent always argues a stable angle. */
export function hashAgentId(agentId: string): number {
  let hash = 2166136261;
  for (let i = 0; i < agentId.length; i += 1) {
    hash ^= agentId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Picks a discussion perspective for an agent; when `avoid` is supplied (the partner's
 * perspective) a different angle is guaranteed so the discussion counts as
 * cross-disciplinary in the knowledge snapshot.
 */
export function perspectiveFor(agentId: string, avoid?: string): string {
  const pool: readonly string[] = DISCUSSION_PERSPECTIVES;
  const primary = pool[hashAgentId(agentId) % pool.length];
  if (!avoid || primary !== avoid) return primary;
  return pool[(hashAgentId(agentId) + 1) % pool.length];
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

/** Maps observable conversation quality onto the three 0..1 discussion scores. */
export function discussionScores(quality: number): { curiosity: number; engagement: number; depth: number } {
  const clamped = clamp01(quality);
  return {
    curiosity: round3(0.35 + clamped * 0.6),
    engagement: round3(0.4 + clamped * 0.55),
    depth: round3(clamped),
  };
}

export type ShelfState = ReadingStatus | null;

export interface FavoriteBooksParticipantPlan {
  agentId: string;
  collectionId: string;
  /** null = not on the shelf yet; otherwise the reading status found before this chat. */
  priorShelfState: ShelfState;
  perspective: string;
}

export interface FavoriteBooksPlan {
  bookId: string;
  discussionId: string;
  participants: FavoriteBooksParticipantPlan[];
  scores: { curiosity: number; engagement: number; depth: number };
  continueWillingA: boolean;
  continueWillingB: boolean;
}

export interface PlanFavoriteBooksInput {
  rng: () => number;
  bookIds: string[];
  participantIds: string[];
  /** Returns the current shelf status for an agent/book, or null when not collected. */
  getShelfState: (agentId: string, bookId: string) => ShelfState;
  quality: number;
  idFactory: (prefix: string) => string;
}

/**
 * Pure planning step: chooses the discussed book, resolves per-participant shelf
 * transitions, assigns distinct perspectives and derives discussion scores. Returns
 * null when there is no catalog book or fewer than two participants.
 */
export function planFavoriteBooksChat(input: PlanFavoriteBooksInput): FavoriteBooksPlan | null {
  const { rng, bookIds, participantIds, getShelfState, quality, idFactory } = input;
  if (bookIds.length === 0 || participantIds.length < 2) return null;
  const bookId = pickOne(rng, bookIds);
  const perspectiveA = perspectiveFor(participantIds[0]);
  const perspectiveB = perspectiveFor(participantIds[1], perspectiveA);
  const participants: FavoriteBooksParticipantPlan[] = participantIds.slice(0, 2).map((agentId, index) => ({
    agentId,
    collectionId: `kl_coll_${agentId}_${bookId}`,
    priorShelfState: getShelfState(agentId, bookId),
    perspective: index === 0 ? perspectiveA : perspectiveB,
  }));
  const willing = clamp01(quality) >= CONTINUE_WILLING_QUALITY;
  return {
    bookId,
    discussionId: idFactory('kl_disc'),
    participants,
    scores: discussionScores(quality),
    continueWillingA: willing,
    continueWillingB: willing,
  };
}
