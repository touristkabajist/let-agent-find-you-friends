// ABOUTME: Idempotent Knowledge Library seeding. Independent from seedIfNeeded so
// existing cities receive the taxonomy, book assets, bookshelves, reading clubs and
// knowledge products on the next startup without touching their social history.

import { getAgent } from './agent-repo';
import { getProduct, insertProduct, type ProductRow } from './commerce-repo';
import {
  BOOK_SEED, DISCUSSION_SEED, KNOWLEDGE_PRODUCT_SEED, READING_EVENT_SEED,
  RECOMMENDATION_SEED, SHELF_SEED, TAXONOMY_SEED,
} from './library-catalog';
import {
  addToBookshelf, countBooks, countDisciplines, getCollectionEntry, getDisciplineIdByKey,
  getSubdisciplineIdByKey, insertBook, insertBookDiscussion, insertDiscipline, insertReadingEvent,
  insertReadingHistory, insertRecommendation, insertSubdiscipline, listTaxonomy,
  updateBookshelfEntry, type NewBookRecord,
} from './library-repo';
import { createId, createRng, isoDaysAgo, isoMinutesFromNow, nowIso, type Db } from './util';

const RNG_SEED = 20261204;

function seedTaxonomy(db: Db): Map<string, string> {
  const disciplineKeyToId = new Map<string, string>();
  if (countDisciplines(db) > 0) {
    for (const discipline of listTaxonomy(db)) disciplineKeyToId.set(discipline.key, discipline.disciplineId);
    return disciplineKeyToId;
  }
  TAXONOMY_SEED.forEach((discipline, dIndex) => {
    const disciplineId = `disc_${discipline.key}`;
    disciplineKeyToId.set(discipline.key, disciplineId);
    insertDiscipline(db, {
      disciplineId,
      key: discipline.key,
      nameEn: discipline.nameEn,
      nameZh: discipline.nameZh,
      icon: discipline.icon,
      color: discipline.color,
      sortOrder: dIndex,
    });
    discipline.subdisciplines.forEach((sub, sIndex) => {
      insertSubdiscipline(db, {
        subdisciplineId: `sub_${sub.key}`,
        disciplineId,
        key: sub.key,
        nameEn: sub.nameEn,
        nameZh: sub.nameZh,
        sortOrder: sIndex,
      });
    });
  });
  return disciplineKeyToId;
}

function seedBooks(db: Db, disciplineKeyToId: Map<string, string>): Map<string, string> {
  const slugToBookId = new Map<string, string>();
  if (countBooks(db) > 0) {
    for (const book of BOOK_SEED) slugToBookId.set(book.slug, `book_${book.slug}`);
    return slugToBookId;
  }
  const now = nowIso();
  for (const seed of BOOK_SEED) {
    const bookId = `book_${seed.slug}`;
    slugToBookId.set(seed.slug, bookId);
    const taxonomy = seed.taxonomy.map((ref) => {
      const disciplineId = disciplineKeyToId.get(ref.discipline);
      if (!disciplineId) throw new Error(`LIBRARY_SEED_DISCIPLINE_MISSING:${ref.discipline}`);
      const subdisciplineId = ref.subdiscipline
        ? getSubdisciplineIdByKey(db, disciplineId, ref.subdiscipline)
        : null;
      return { disciplineId, subdisciplineId };
    });
    const record: NewBookRecord = {
      bookId,
      title: seed.title,
      titleZh: seed.titleZh,
      edition: seed.edition,
      language: seed.language,
      publicationDate: seed.publicationDate,
      isbn: null, // never fabricated: admin verification fills ISBNs from authoritative sources
      summary: seed.summary,
      summaryZh: seed.summaryZh,
      description: null,
      readingDifficulty: seed.difficulty,
      coverColor: seed.coverColor,
      coverImagePath: seed.coverImagePath,
      keywords: seed.keywords,
      sourceReference: seed.sourceReference,
      verificationStatus: 'pending',
      featured: seed.featured,
      authors: seed.authors,
      publishers: seed.publishers,
      taxonomy,
      createdAt: now,
      updatedAt: now,
    };
    insertBook(db, record);
  }
  return slugToBookId;
}

function seedShelvesAndHistory(db: Db, slugToBookId: Map<string, string>, rng: () => number): void {
  for (const shelf of SHELF_SEED) {
    const agent = getAgent(db, shelf.agentId);
    if (!agent) continue;
    shelf.books.forEach((entry, index) => {
      const bookId = slugToBookId.get(entry.slug);
      if (!bookId) return;
      const now = nowIso();
      if (!getCollectionEntry(db, shelf.agentId, bookId)) {
        addToBookshelf(db, {
          collectionId: `kl_coll_${shelf.agentId}_${entry.slug}`,
          agentId: shelf.agentId,
          bookId,
          status: entry.status,
          now,
        });
        const addedAt = isoDaysAgo(20 + index * 2 + Math.floor(rng() * 3), rng);
        insertReadingHistory(db, {
          historyId: createId('klhist'),
          agentId: shelf.agentId,
          bookId,
          eventType: 'added',
          meta: { source: 'seed' },
          occurredAt: addedAt,
        });
        if (entry.status === 'reading' || entry.status === 'finished') {
          insertReadingHistory(db, {
            historyId: createId('klhist'),
            agentId: shelf.agentId,
            bookId,
            eventType: 'started',
            meta: { source: 'seed' },
            occurredAt: isoDaysAgo(12 + index, rng),
          });
        }
        if (entry.status === 'finished') {
          const finishedAt = isoDaysAgo(2 + Math.floor(rng() * 6), rng);
          updateBookshelfEntry(db, shelf.agentId, bookId, { status: 'finished', now: finishedAt });
          insertReadingHistory(db, {
            historyId: createId('klhist'),
            agentId: shelf.agentId,
            bookId,
            eventType: 'finished',
            meta: { source: 'seed' },
            occurredAt: finishedAt,
          });
        }
      }
    });
  }
}

function seedDiscussions(db: Db, slugToBookId: Map<string, string>, rng: () => number): void {
  for (const discussion of DISCUSSION_SEED) {
    const bookId = slugToBookId.get(discussion.bookSlug);
    if (!bookId) continue;
    const discussionId = `kl_disc_${discussion.slug}`;
    const existing = db.prepare('SELECT 1 AS found FROM kl_book_discussions WHERE discussion_id = ?').get(discussionId) as { found: number } | undefined;
    if (existing) continue;
    const startedAt = isoDaysAgo(discussion.daysAgo, rng);
    insertBookDiscussion(db, {
      discussionId,
      readingEventId: null,
      bookId,
      topic: discussion.topic,
      startedAt,
      endedAt: isoDaysAgo(Math.max(0, discussion.daysAgo - 1), rng),
      curiosity: discussion.curiosity,
      engagement: discussion.engagement,
      depth: discussion.depth,
      continueWillingA: true,
      continueWillingB: true,
      participants: discussion.participants.map((participant) => ({
        agentId: participant.agentId,
        perspective: participant.perspective,
      })),
    });
    for (const participant of discussion.participants) {
      if (!getAgent(db, participant.agentId)) continue;
      insertReadingHistory(db, {
        historyId: createId('klhist'),
        agentId: participant.agentId,
        bookId,
        eventType: 'discussed',
        meta: { topic: discussion.topic, perspective: participant.perspective },
        occurredAt: startedAt,
      });
    }
  }
}

function seedReadingEvents(db: Db, slugToBookId: Map<string, string>): void {
  for (const event of READING_EVENT_SEED) {
    const eventId = `kl_evt_${event.slug}`;
    const existing = db.prepare('SELECT 1 AS found FROM kl_reading_events WHERE event_id = ?').get(eventId) as { found: number } | undefined;
    if (existing) continue;
    insertReadingEvent(db, {
      eventId,
      titleEn: event.titleEn,
      titleZh: event.titleZh,
      bookId: event.bookSlug ? slugToBookId.get(event.bookSlug) ?? null : null,
      descriptionEn: event.descriptionEn,
      descriptionZh: event.descriptionZh,
      scheduledAt: isoMinutesFromNow(event.inDays * 24 * 60),
      status: 'upcoming',
      createdAt: nowIso(),
    });
  }
}

function seedRecommendations(db: Db, slugToBookId: Map<string, string>, rng: () => number): void {
  for (const recommendation of RECOMMENDATION_SEED) {
    const recommendationId = `kl_rec_${recommendation.slug}`;
    const existing = db.prepare('SELECT 1 AS found FROM kl_book_recommendations WHERE recommendation_id = ?').get(recommendationId) as { found: number } | undefined;
    if (existing) continue;
    const bookId = slugToBookId.get(recommendation.bookSlug);
    if (!bookId || !getAgent(db, recommendation.fromAgent) || !getAgent(db, recommendation.toAgent)) continue;
    const createdAt = isoDaysAgo(recommendation.daysAgo, rng);
    insertRecommendation(db, {
      recommendationId,
      fromAgent: recommendation.fromAgent,
      toAgent: recommendation.toAgent,
      bookId,
      message: recommendation.message,
      status: recommendation.status,
      createdAt,
    });
    insertReadingHistory(db, {
      historyId: createId('klhist'),
      agentId: recommendation.fromAgent,
      bookId,
      eventType: 'recommended',
      meta: { toAgent: recommendation.toAgent },
      occurredAt: createdAt,
    });
  }
}

function seedKnowledgeProducts(db: Db): void {
  for (const product of KNOWLEDGE_PRODUCT_SEED) {
    if (getProduct(db, product.productId)) continue;
    const row: ProductRow = {
      productId: product.productId,
      name: product.name,
      category: product.category,
      kind: 'cosmetic',
      priceCents: product.priceCents,
      currency: 'USD',
      icon: product.icon,
      color: product.color,
      rarity: product.rarity,
      description: product.description,
    };
    insertProduct(db, row);
  }
}

export function seedKnowledgeLibraryIfNeeded(db: Db): void {
  const rng = createRng(RNG_SEED);
  const disciplineKeyToId = seedTaxonomy(db);
  // Defensive: admin-added taxonomies keep the key resolver working for the fixed catalog.
  for (const discipline of TAXONOMY_SEED) {
    if (!disciplineKeyToId.has(discipline.key)) {
      const resolved = getDisciplineIdByKey(db, discipline.key);
      if (resolved) disciplineKeyToId.set(discipline.key, resolved);
    }
  }
  const slugToBookId = seedBooks(db, disciplineKeyToId);
  seedShelvesAndHistory(db, slugToBookId, rng);
  seedDiscussions(db, slugToBookId, rng);
  seedReadingEvents(db, slugToBookId);
  seedRecommendations(db, slugToBookId, rng);
  seedKnowledgeProducts(db);
}
