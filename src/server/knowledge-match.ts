// ABOUTME: Thin server wrapper around the pure library evidence scorer. This block
// supplies collection-level Knowledge Library detail for the report modal; the
// integrated five-dimension compatibility score lives in knowledge-graph.ts and is
// fed only by authentic engagement signals, never by purchases or entitlements.

import { scoreKnowledgeCompatibility, type KnowledgeMatchBlock } from '../contracts/library';
import { getKnowledgeSnapshot } from './library-repo';
import type { Db } from './util';

/**
 * Returns the library evidence block for one candidate, or undefined when library
 * evidence is unavailable. Failures degrade to undefined so matchmaking never breaks
 * because of an optional knowledge dimension.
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
