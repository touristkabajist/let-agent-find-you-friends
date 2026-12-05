// ABOUTME: Simulation hook that records autonomous library browsing. Agents visiting
// the bookstore generate reading-history events (browsed/opened) without touching the
// conversation engine or the romantic compatibility path. Throttled and defensive.

import type { AgentRow } from './agent-repo';
import { listBookshelf, listFeaturedBooks, insertReadingHistory } from './library-repo';
import { createId, createRng, nowIso, pickOne, type Db } from './util';

const BROWSE_THROTTLE_MS = 20_000;
const OPEN_CHANCE = 0.35;

export function createBookstoreTickHook(db: Db): (visitors: AgentRow[]) => void {
  const rng = createRng(20261205);
  const lastBrowseAt = new Map<string, number>();

  return (visitors: AgentRow[]): void => {
    if (visitors.length === 0) return;
    try {
      const now = Date.now();
      const featured = listFeaturedBooks(db, 8);
      for (const visitor of visitors) {
        const last = lastBrowseAt.get(visitor.agentId) ?? 0;
        if (now - last < BROWSE_THROTTLE_MS) continue;
        lastBrowseAt.set(visitor.agentId, now);
        const occurredAt = nowIso();
        insertReadingHistory(db, {
          historyId: createId('klhist'),
          agentId: visitor.agentId,
          bookId: null,
          eventType: 'browsed',
          meta: { location: 'bookstore' },
          occurredAt,
        });
        if (rng() < OPEN_CHANCE) {
          const shelf = listBookshelf(db, visitor.agentId).map((entry) => entry.book);
          const pool = shelf.length > 0 ? shelf : featured;
          const book = pool.length > 0 ? pickOne(rng, pool) : null;
          if (book) {
            insertReadingHistory(db, {
              historyId: createId('klhist'),
              agentId: visitor.agentId,
              bookId: book.bookId,
              eventType: 'opened',
              meta: { title: book.title },
              occurredAt,
            });
          }
        }
      }
    } catch (error) {
      process.stdout.write(`library-tick-failed: ${error instanceof Error ? error.message : String(error)}\n`);
    }
  };
}
