// ABOUTME: Builds the Dynamic Knowledge Graph evidence snapshot from SQLite.
// The anti-gaming boundary lives here together with the pure scorer: only active
// reading (reading/finished), authentic reading events and real discussions enter
// the snapshot. Purchases, entitlements, VIP tier and passive metadata events
// (browsed/opened/added) have no column in the output type and can never reach a score.

import type {
  AgentGraphSnapshot, GraphBookEvidence, GraphDiscussionEvidence, GraphReadingEvent,
} from '../contracts/knowledge-graph';
import { EVENT_ENGAGEMENT_WEIGHT } from '../contracts/knowledge-graph';
import type { ReadingEventType } from '../contracts/library';
import { getBook } from './library-repo';
import { booleanColumn, integer, real, text, textOrNull, type Db, type Row } from './util';

/**
 * Assembles the per-agent DKG snapshot used by the pure five-dimension scorer.
 * `now` is injectable so callers (and tests through the pure layer) get deterministic
 * recency math; the server passes the current wall clock.
 */
export function getAgentGraphSnapshot(db: Db, agentId: string, now: string, interests: string[]): AgentGraphSnapshot {
  const collectionRows = db.prepare(
    'SELECT book_id, reading_status FROM kl_agent_collections WHERE agent_id = ?',
  ).all(agentId) as Row[];
  const shelfSize = collectionRows.length;

  const historyRows = db.prepare(
    'SELECT book_id, event_type, occurred_at FROM kl_reading_history WHERE agent_id = ? ORDER BY occurred_at ASC',
  ).all(agentId) as Row[];

  let passiveEventCount = 0;
  let authenticEventCount = 0;
  const eventsByBook = new Map<string, GraphReadingEvent[]>();
  for (const row of historyRows) {
    const eventType = text(row, 'event_type') as ReadingEventType;
    const event: GraphReadingEvent = {
      bookId: textOrNull(row, 'book_id'),
      eventType,
      occurredAt: text(row, 'occurred_at'),
    };
    if (EVENT_ENGAGEMENT_WEIGHT[eventType] > 0) {
      authenticEventCount += 1;
      if (event.bookId) {
        const list = eventsByBook.get(event.bookId) ?? [];
        list.push(event);
        eventsByBook.set(event.bookId, list);
      }
    } else {
      // Counted for transparency only; the pure scorer assigns these events weight zero.
      passiveEventCount += 1;
    }
  }

  // Ownership is not engagement: to_read entries stay out of the scoring graph entirely.
  const books: GraphBookEvidence[] = [];
  for (const row of collectionRows) {
    const status = text(row, 'reading_status');
    if (status !== 'reading' && status !== 'finished') continue;
    const bookId = text(row, 'book_id');
    const book = getBook(db, bookId);
    if (!book) continue;
    books.push({
      bookId,
      disciplineIds: book.taxonomy.map((ref) => ref.disciplineId),
      concepts: book.keywords,
      difficulty: book.readingDifficulty,
      active: true,
      events: eventsByBook.get(bookId) ?? [],
    });
  }

  const discussionRows = db.prepare(
    `SELECT d.discussion_id, d.curiosity_score, d.engagement_score, d.depth_score,
       d.continue_willing_a, d.continue_willing_b
     FROM kl_book_discussions d
     JOIN kl_discussion_participants p ON p.discussion_id = d.discussion_id
     WHERE p.agent_id = ?`,
  ).all(agentId) as Row[];

  const discussions: GraphDiscussionEvidence[] = discussionRows.map((row) => {
    const discussionId = text(row, 'discussion_id');
    const perspectiveRows = db.prepare(
      'SELECT DISTINCT perspective FROM kl_discussion_participants WHERE discussion_id = ?',
    ).all(discussionId) as Row[];
    const participantCount = perspectiveRows.length;
    const crossDisciplinary = new Set(perspectiveRows.map((entry) => text(entry, 'perspective'))).size > 1;
    return {
      curiosity: real(row, 'curiosity_score'),
      engagement: real(row, 'engagement_score'),
      depth: real(row, 'depth_score'),
      crossDisciplinary,
      mutualWillingness: booleanColumn(row, 'continue_willing_a') && booleanColumn(row, 'continue_willing_b'),
      participantCount,
    };
  });

  const recommendationRow = db.prepare(
    'SELECT COUNT(*) AS total FROM kl_book_recommendations WHERE to_agent = ? AND status = ?',
  ).get(agentId, 'accepted') as Row;
  const acceptedRecommendations = integer(recommendationRow, 'total');

  return {
    agentId,
    now,
    books,
    shelfSize,
    passiveEventCount,
    authenticEventCount,
    discussions,
    acceptedRecommendations,
    interests,
  };
}

/** Pair-level social conversation evidence for the conversation-quality dimension. */
export function buildPairConversationEvidence(input: {
  durationScore: number;
  qualityScore: number;
  conversationCount: number;
  distinctTopicCount: number;
}): import('../contracts/knowledge-graph').PairConversationEvidence {
  return {
    durationScore: input.durationScore,
    qualityScore: input.qualityScore,
    conversationCount: input.conversationCount,
    distinctTopicCount: input.distinctTopicCount,
  };
}
