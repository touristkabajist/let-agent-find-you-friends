// ABOUTME: Thin server wrapper around the pure knowledge-compatibility scorer.
// Intellectual compatibility is a SEPARATE indicator: the romantic compatibility
// formula in matching.ts never reads bookshelves, purchases or entitlements.

import { scoreKnowledgeCompatibility, type KnowledgeMatchBlock } from '../contracts/library';
import { getKnowledgeSnapshot } from './library-repo';
import type { Db } from './util';

/**
 * Returns the intellectual-compatibility block for one candidate, or undefined when
 * library evidence is unavailable. Failures degrade to undefined so matchmaking never
 * breaks because of an optional knowledge dimension.
 */
export function buildKnowledgeBlock(
  db: Db,
  userAgentId: string,
  candidateAgentId: string,
): KnowledgeMatchBlock | undefined {
  try {
    const snapshotA = getKnowledgeSnapshot(db, userAgentId);
    const snapshotB = getKnowledgeSnapshot(db, candidateAgentId);
    return scoreKnowledgeCompatibility(snapshotA, snapshotB);
  } catch {
    return undefined;
  }
}
