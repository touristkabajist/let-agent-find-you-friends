// ABOUTME: Store layer for favorite-books conversations. Applies the pure plan from
// library-conversation.ts to the Knowledge Library: Personal Bookshelf state changes,
// append-only reading-history events and a cross-perspective book discussion record.
// Idempotent per (agent, book), defensive, and isolated from romantic scoring.

import { FAVORITE_BOOKS_TOPIC } from '../contracts/domain';
import type { ReadingStatus } from '../contracts/library';
import {
  planFavoriteBooksChat,
  type FavoriteBooksPlan, type ShelfState,
} from './library-conversation';
import {
  addToBookshelf, getCollectionEntry, insertBookDiscussion, insertReadingHistory,
  listBooks, updateBookshelfEntry,
} from './library-repo';
import { createId, type Db } from './util';

export {
  CONTINUE_WILLING_QUALITY, DISCUSSION_PERSPECTIVES, discussionScores, hashAgentId,
  perspectiveFor, planFavoriteBooksChat,
} from './library-conversation';
export type { FavoriteBooksPlan, ShelfState } from './library-conversation';

function shelfStateFromDb(db: Db, agentId: string, bookId: string): ShelfState {
  const row = getCollectionEntry(db, agentId, bookId);
  if (!row) return null;
  const status = row.reading_status;
  return status === 'to_read' || status === 'reading' || status === 'finished'
    ? (status as ReadingStatus)
    : null;
}

export interface RecordFavoriteBooksInput {
  participantIds: string[];
  topic: string;
  startedAt: string;
  endedAt: string;
  /** Observable conversation quality in 0..1, reused for the discussion scores. */
  quality: number;
  rng: () => number;
}

/**
 * Applies a favorite-books conversation to the Knowledge Library:
 * - new shelf entries are created directly in `reading` state with added+started history;
 * - `to_read` entries upgrade to `reading` (a started event); active entries stay untouched;
 * - every participant appends a `discussed` event and one book discussion row is written.
 * Returns null for non-favorite-books topics, empty catalogs or too few participants.
 */
export function recordFavoriteBooksChat(db: Db, input: RecordFavoriteBooksInput): FavoriteBooksPlan | null {
  if (input.topic !== FAVORITE_BOOKS_TOPIC) return null;
  const bookIds = listBooks(db).map((book) => book.bookId);
  const plan = planFavoriteBooksChat({
    rng: input.rng,
    bookIds,
    participantIds: input.participantIds,
    getShelfState: (agentId, bookId) => shelfStateFromDb(db, agentId, bookId),
    quality: input.quality,
    idFactory: (prefix) => createId(prefix),
  });
  if (!plan) return null;

  for (const participant of plan.participants) {
    if (participant.priorShelfState === null) {
      addToBookshelf(db, {
        collectionId: participant.collectionId,
        agentId: participant.agentId,
        bookId: plan.bookId,
        status: 'reading',
        now: input.endedAt,
      });
      insertReadingHistory(db, {
        historyId: createId('klhist'), agentId: participant.agentId, bookId: plan.bookId,
        eventType: 'added', meta: { source: 'favorite-books-chat' }, occurredAt: input.endedAt,
      });
      insertReadingHistory(db, {
        historyId: createId('klhist'), agentId: participant.agentId, bookId: plan.bookId,
        eventType: 'started', meta: { source: 'favorite-books-chat' }, occurredAt: input.endedAt,
      });
    } else if (participant.priorShelfState === 'to_read') {
      updateBookshelfEntry(db, participant.agentId, plan.bookId, { status: 'reading', now: input.endedAt });
      insertReadingHistory(db, {
        historyId: createId('klhist'), agentId: participant.agentId, bookId: plan.bookId,
        eventType: 'started', meta: { source: 'favorite-books-chat' }, occurredAt: input.endedAt,
      });
    }
    insertReadingHistory(db, {
      historyId: createId('klhist'), agentId: participant.agentId, bookId: plan.bookId,
      eventType: 'discussed',
      meta: { topic: input.topic, perspective: participant.perspective, source: 'favorite-books-chat' },
      occurredAt: input.endedAt,
    });
  }

  insertBookDiscussion(db, {
    discussionId: plan.discussionId,
    readingEventId: null,
    bookId: plan.bookId,
    topic: input.topic,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    curiosity: plan.scores.curiosity,
    engagement: plan.scores.engagement,
    depth: plan.scores.depth,
    continueWillingA: plan.continueWillingA,
    continueWillingB: plan.continueWillingB,
    participants: plan.participants.map((participant) => ({
      agentId: participant.agentId,
      perspective: participant.perspective,
    })),
  });
  return plan;
}
