// ABOUTME: HTTP boundary for the Knowledge Library: browsing, personal bookshelves,
// reading clubs/discussions, recommendations and the local admin console. Every body
// passes a runtime guard; bibliographic writes never fabricate ISBNs.

import type { WorkbenchServer } from '../../sdk/runtime.mjs';
import {
  isVerificationStatus,
  type BookDiscussionView, type BookView, type DisciplineView, type KnowledgeProfileView,
  type ReadingEventView, type ReadingEventType, type ReadingHistoryView, type ReadingStatus,
  type RecommendationStatus, type VerificationStatus,
} from '../contracts/library';
import {
  guardBookImport, guardBookUpsert, guardDiscussionInput, guardDisciplineInput,
  guardReadingEventInput, guardRecommendationInput, guardRecommendationResolution,
  guardShelfAdd, guardShelfPatch, isBoolean, isRecord,
} from '../contracts/guards';
import { getAgent, listAgents } from './agent-repo';
import {
  addToBookshelf, buildKnowledgeProfile, getBook, getCollectionEntry, getRecommendation,
  insertBook, insertBookDiscussion, insertDiscipline, insertReadingEvent, insertReadingHistory,
  insertRecommendation, insertSubdiscipline, listBookDiscussions, listBooks, listBookshelf,
  listReadingEvents, listReadingHistory, listRecommendations, listTaxonomy, removeFromBookshelf,
  setBookFeatured, setBookVerification, setRecommendationStatus, updateBook,
  updateBookshelfEntry, type NewBookRecord,
} from './library-repo';
import { createId, nowIso, type Db } from './util';
import { badRequest, conflict, notFound, register, requireUser, requireUserAgent } from './route-helpers';

function agentNameMap(database: Db): Map<string, { name: string; avatarEmoji: string; color: string }> {
  return new Map(listAgents(database).map((agent) => [
    agent.agentId,
    { name: agent.name, avatarEmoji: agent.avatarEmoji, color: agent.color },
  ]));
}

function requireOwnedAgent(database: Db, agentId: string): ReturnType<typeof requireUserAgent> {
  const twin = requireUserAgent(database);
  if (agentId !== twin.agentId) throw badRequest('Only your own Virtual Me bookshelf is writable.');
  return twin;
}

function disciplineKeyOf(database: Db, disciplineId: string): string {
  const discipline = listTaxonomy(database).find((item) => item.disciplineId === disciplineId);
  return discipline?.key ?? 'generalist';
}

export function registerLibraryRoutes(app: WorkbenchServer): void {
  // -------------------------------------------------------------------------
  // Browsing: taxonomy tree, filtered book grid and book detail pages
  // -------------------------------------------------------------------------

  register(app, 'GET', '/api/library/taxonomy', ({ database }) => {
    requireUser(database);
    const taxonomy: DisciplineView[] = listTaxonomy(database);
    return { taxonomy };
  });

  register(app, 'GET', '/api/library/books', ({ database, url }) => {
    requireUser(database);
    const params = url.searchParams;
    const disciplineId = params.get('discipline');
    const subdisciplineId = params.get('subdiscipline');
    const difficulty = params.get('difficulty');
    const q = params.get('q');
    const featuredOnly = params.get('featured') === '1';
    const books: BookView[] = listBooks(database, {
      disciplineId,
      subdisciplineId,
      difficulty,
      q,
      featuredOnly,
    });
    return { books };
  });

  register(app, 'GET', '/api/library/books/:id', ({ database, params }) => {
    requireUser(database);
    const book = getBook(database, params.id);
    if (!book) throw notFound('Book not found in the Knowledge Library.');
    return { book };
  });

  // -------------------------------------------------------------------------
  // Personal Bookshelf and knowledge profile (public read, owner-only writes)
  // -------------------------------------------------------------------------

  register(app, 'GET', '/api/agents/:id/bookshelf', ({ database, params }) => {
    requireUser(database);
    const agent = getAgent(database, params.id);
    if (!agent) throw notFound('That resident does not exist.');
    const entries = listBookshelf(database, agent.agentId);
    const profile: KnowledgeProfileView = buildKnowledgeProfile(database, agent.agentId);
    return { agent: { agentId: agent.agentId, name: agent.name, avatarEmoji: agent.avatarEmoji, color: agent.color }, entries, profile };
  });

  register(app, 'GET', '/api/agents/:id/knowledge-profile', ({ database, params }) => {
    requireUser(database);
    const agent = getAgent(database, params.id);
    if (!agent) throw notFound('That resident does not exist.');
    return { profile: buildKnowledgeProfile(database, agent.agentId) };
  });

  register(app, 'GET', '/api/agents/:id/reading-history', ({ database, params }) => {
    requireUser(database);
    const agent = getAgent(database, params.id);
    if (!agent) throw notFound('That resident does not exist.');
    const history: ReadingHistoryView[] = listReadingHistory(database, agent.agentId);
    return { history };
  });

  register(app, 'POST', '/api/agents/:id/bookshelf', ({ database, params, body }) => {
    const twin = requireOwnedAgent(database, params.id);
    const input = guardShelfAdd(body);
    if (!input) throw badRequest('Body must be { "bookId": string, "readingStatus": "to_read" | "reading" | "finished" }.');
    const book = getBook(database, input.bookId);
    if (!book) throw notFound('Book not found in the Knowledge Library.');
    if (getCollectionEntry(database, twin.agentId, input.bookId)) {
      throw conflict('This book is already on the bookshelf.');
    }
    const now = nowIso();
    addToBookshelf(database, {
      collectionId: createId('klcoll'),
      agentId: twin.agentId,
      bookId: input.bookId,
      status: input.readingStatus,
      now,
    });
    insertReadingHistory(database, {
      historyId: createId('klhist'), agentId: twin.agentId, bookId: input.bookId,
      eventType: 'added', meta: { source: 'user' }, occurredAt: now,
    });
    if (input.readingStatus === 'reading' || input.readingStatus === 'finished') {
      insertReadingHistory(database, {
        historyId: createId('klhist'), agentId: twin.agentId, bookId: input.bookId,
        eventType: 'started', meta: { source: 'user' }, occurredAt: now,
      });
    }
    if (input.readingStatus === 'finished') {
      insertReadingHistory(database, {
        historyId: createId('klhist'), agentId: twin.agentId, bookId: input.bookId,
        eventType: 'finished', meta: { source: 'user' }, occurredAt: now,
      });
    }
    return { entries: listBookshelf(database, twin.agentId), profile: buildKnowledgeProfile(database, twin.agentId) };
  });

  register(app, 'PATCH', '/api/agents/:id/bookshelf/:bookId', ({ database, params, body }) => {
    const twin = requireOwnedAgent(database, params.id);
    const book = getBook(database, params.bookId);
    if (!book) throw notFound('Book not found in the Knowledge Library.');
    if (!getCollectionEntry(database, twin.agentId, params.bookId)) throw notFound('This book is not on the bookshelf.');
    const patch = guardShelfPatch(body);
    if (!patch) throw badRequest('Provide a readingStatus and/or personalNote.');
    const now = nowIso();
    const previous = getCollectionEntry(database, twin.agentId, params.bookId);
    const previousStatus = previous ? String(previous.reading_status) : null;
    updateBookshelfEntry(database, twin.agentId, params.bookId, {
      status: patch.readingStatus,
      personalNote: patch.personalNote,
      now,
    });
    if (patch.readingStatus && patch.readingStatus !== previousStatus) {
      const eventType: ReadingEventType | null = patch.readingStatus === 'to_read'
        ? null
        : patch.readingStatus === 'reading' ? 'started' : 'finished';
      if (eventType) {
        insertReadingHistory(database, {
          historyId: createId('klhist'), agentId: twin.agentId, bookId: params.bookId,
          eventType, meta: { source: 'user' }, occurredAt: now,
        });
      }
    }
    return { entries: listBookshelf(database, twin.agentId), profile: buildKnowledgeProfile(database, twin.agentId) };
  });

  register(app, 'DELETE', '/api/agents/:id/bookshelf/:bookId', ({ database, params }) => {
    const twin = requireOwnedAgent(database, params.id);
    removeFromBookshelf(database, twin.agentId, params.bookId);
    return { removed: true, profile: buildKnowledgeProfile(database, twin.agentId) };
  });

  // -------------------------------------------------------------------------
  // Reading clubs, events and book-based intellectual discussions
  // -------------------------------------------------------------------------

  register(app, 'GET', '/api/library/events', ({ database }) => {
    requireUser(database);
    const events: ReadingEventView[] = listReadingEvents(database);
    return { events };
  });

  register(app, 'POST', '/api/library/events', ({ database, body }) => {
    requireUserAgent(database);
    const input = guardReadingEventInput(body);
    if (!input) throw badRequest('Provide bilingual titles/descriptions and a valid scheduledAt date.');
    if (input.bookId && !getBook(database, input.bookId)) throw badRequest('The linked book does not exist.');
    const eventId = createId('klevent');
    insertReadingEvent(database, {
      eventId,
      titleEn: input.titleEn,
      titleZh: input.titleZh,
      bookId: input.bookId,
      descriptionEn: input.descriptionEn,
      descriptionZh: input.descriptionZh,
      scheduledAt: input.scheduledAt,
      status: input.status,
      createdAt: nowIso(),
    });
    return { eventId };
  });

  register(app, 'GET', '/api/library/discussions', ({ database }) => {
    requireUser(database);
    const discussions: BookDiscussionView[] = listBookDiscussions(database, agentNameMap(database));
    return { discussions };
  });

  register(app, 'POST', '/api/library/discussions', ({ database, body }) => {
    const twin = requireUserAgent(database);
    const input = guardDiscussionInput(body);
    if (!input) throw badRequest('Provide a bookId, topic and exactly two distinct participant ids.');
    const book = getBook(database, input.bookId);
    if (!book) throw notFound('Book not found in the Knowledge Library.');
    if (!input.participantIds.includes(twin.agentId)) {
      throw badRequest('Your Virtual Me must be one of the discussion participants.');
    }
    for (const participantId of input.participantIds) {
      if (!getAgent(database, participantId)) throw badRequest(`Unknown participant: ${participantId}`);
    }
    const now = nowIso();
    const discussionId = createId('kldisc');
    insertBookDiscussion(database, {
      discussionId,
      readingEventId: input.readingEventId,
      bookId: input.bookId,
      topic: input.topic,
      startedAt: now,
      endedAt: now,
      curiosity: 0.8,
      engagement: 0.78,
      depth: 0.72,
      continueWillingA: true,
      continueWillingB: true,
      participants: input.participantIds.map((agentId) => ({
        agentId,
        perspective: disciplineKeyOf(database, buildKnowledgeProfile(database, agentId).disciplines[0]?.disciplineId ?? ''),
      })),
    });
    for (const participantId of input.participantIds) {
      insertReadingHistory(database, {
        historyId: createId('klhist'), agentId: participantId, bookId: input.bookId,
        eventType: 'discussed', meta: { topic: input.topic }, occurredAt: now,
      });
    }
    return { discussionId, discussions: listBookDiscussions(database, agentNameMap(database)) };
  });

  // -------------------------------------------------------------------------
  // Book recommendations between agents
  // -------------------------------------------------------------------------

  register(app, 'GET', '/api/library/recommendations', ({ database }) => {
    const twin = requireUserAgent(database);
    return { recommendations: listRecommendations(database, twin.agentId, agentNameMap(database)) };
  });

  register(app, 'POST', '/api/library/recommendations', ({ database, body }) => {
    const twin = requireUserAgent(database);
    const input = guardRecommendationInput(body);
    if (!input) throw badRequest('Provide a target agent id and a bookId.');
    if (input.toAgent === twin.agentId) throw badRequest('You cannot recommend a book to your own Virtual Me.');
    if (!getAgent(database, input.toAgent)) throw notFound('That resident does not exist.');
    const book = getBook(database, input.bookId);
    if (!book) throw notFound('Book not found in the Knowledge Library.');
    const now = nowIso();
    const recommendationId = createId('klrec');
    insertRecommendation(database, {
      recommendationId,
      fromAgent: twin.agentId,
      toAgent: input.toAgent,
      bookId: input.bookId,
      message: input.message,
      status: 'suggested',
      createdAt: now,
    });
    insertReadingHistory(database, {
      historyId: createId('klhist'), agentId: twin.agentId, bookId: input.bookId,
      eventType: 'recommended', meta: { toAgent: input.toAgent }, occurredAt: now,
    });
    return { recommendationId };
  });

  register(app, 'POST', '/api/library/recommendations/:id/respond', ({ database, params, body }) => {
    const twin = requireUserAgent(database);
    const resolution = guardRecommendationResolution(body);
    if (!resolution) throw badRequest('Body must be { "status": "accepted" | "declined" }.');
    const existing = getRecommendation(database, params.id);
    if (!existing) throw notFound('Recommendation not found.');
    if (String(existing.to_agent) !== twin.agentId) throw badRequest('Only the addressed Virtual Me can respond.');
    const status: RecommendationStatus = resolution.status;
    setRecommendationStatus(database, params.id, status);
    if (status === 'accepted') {
      const bookId = String(existing.book_id);
      if (!getCollectionEntry(database, twin.agentId, bookId)) {
        const now = nowIso();
        addToBookshelf(database, {
          collectionId: createId('klcoll'), agentId: twin.agentId, bookId, status: 'to_read', now,
        });
        insertReadingHistory(database, {
          historyId: createId('klhist'), agentId: twin.agentId, bookId,
          eventType: 'added', meta: { source: 'recommendation' }, occurredAt: now,
        });
      }
    }
    return { status, recommendations: listRecommendations(database, twin.agentId, agentNameMap(database)) };
  });

  // -------------------------------------------------------------------------
  // Local admin console: book records, verification, features, taxonomy, import
  // -------------------------------------------------------------------------

  function resolveTaxonomyIds(database: Db, input: BookView['taxonomy']): BookView['taxonomy'] {
    const validIds = new Set(listTaxonomy(database).flatMap((discipline) => [
      discipline.disciplineId,
      ...discipline.subdisciplines.map((sub) => sub.subdisciplineId),
    ]));
    for (const ref of input) {
      if (!validIds.has(ref.disciplineId)) throw badRequest(`Unknown discipline id: ${ref.disciplineId}`);
      if (ref.subdisciplineId && !validIds.has(ref.subdisciplineId)) {
        throw badRequest(`Unknown subdiscipline id: ${ref.subdisciplineId}`);
      }
    }
    return input;
  }

  register(app, 'POST', '/api/library/admin/books', ({ database, body }) => {
    requireUserAgent(database);
    const input = guardBookUpsert(body);
    if (!input) throw badRequest('Invalid book record. Title, authors, bilingual summaries, difficulty and at least one taxonomy entry are required.');
    const now = nowIso();
    const record: NewBookRecord = {
      bookId: createId('book'),
      title: input.title,
      titleZh: input.titleZh,
      edition: input.edition,
      language: input.language,
      publicationDate: input.publicationDate,
      isbn: input.isbn, // guarded format; NULL stays NULL and renders as unavailable
      summary: input.summary,
      summaryZh: input.summaryZh,
      description: input.description,
      readingDifficulty: input.readingDifficulty,
      coverColor: input.coverColor,
      coverImagePath: null,
      keywords: input.keywords,
      sourceReference: input.sourceReference,
      verificationStatus: 'pending',
      featured: false,
      authors: input.authors,
      publishers: input.publishers,
      taxonomy: resolveTaxonomyIds(database, input.taxonomy),
      createdAt: now,
      updatedAt: now,
    };
    insertBook(database, record);
    return { book: getBook(database, record.bookId) };
  });

  register(app, 'PUT', '/api/library/admin/books/:id', ({ database, params, body }) => {
    requireUserAgent(database);
    if (!getBook(database, params.id)) throw notFound('Book not found.');
    const input = guardBookUpsert(body);
    if (!input) throw badRequest('Invalid book record.');
    const updated = updateBook(database, params.id, { ...input, taxonomy: resolveTaxonomyIds(database, input.taxonomy) }, nowIso());
    return { book: updated };
  });

  register(app, 'POST', '/api/library/admin/books/:id/verify', ({ database, params, body }) => {
    requireUserAgent(database);
    if (!getBook(database, params.id)) throw notFound('Book not found.');
    if (!isRecord(body) || !isVerificationStatus(body.status)) {
      throw badRequest('Body must be { "status": "pending" | "verified" }.');
    }
    const status: VerificationStatus = body.status as VerificationStatus;
    setBookVerification(database, params.id, status, nowIso());
    return { book: getBook(database, params.id) };
  });

  register(app, 'POST', '/api/library/admin/books/:id/feature', ({ database, params, body }) => {
    requireUserAgent(database);
    if (!getBook(database, params.id)) throw notFound('Book not found.');
    if (!isRecord(body) || !isBoolean(body.featured)) throw badRequest('Body must be { "featured": boolean }.');
    setBookFeatured(database, params.id, body.featured, nowIso());
    return { book: getBook(database, params.id) };
  });

  register(app, 'POST', '/api/library/admin/disciplines', ({ database, body }) => {
    requireUserAgent(database);
    const input = guardDisciplineInput(body);
    if (!input) throw badRequest('Provide kind, bilingual names and, for subdisciplines, a parentId.');
    const key = input.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60);
    if (!key) throw badRequest('The English name must contain latin letters or digits.');
    if (input.kind === 'discipline') {
      const disciplineId = `disc_${key}`;
      if (listTaxonomy(database).some((item) => item.disciplineId === disciplineId)) {
        throw conflict('A discipline with this key already exists.');
      }
      const maxOrder = Math.max(-1, ...listTaxonomy(database).map((item) => item.sortOrder));
      insertDiscipline(database, {
        disciplineId, key, nameEn: input.nameEn, nameZh: input.nameZh,
        icon: input.icon, color: input.color, sortOrder: maxOrder + 1,
      });
    } else {
      const parent = listTaxonomy(database).find((item) => item.disciplineId === input.parentId);
      if (!parent) throw badRequest('Parent discipline not found.');
      const subdisciplineId = `sub_${key}`;
      if (parent.subdisciplines.some((item) => item.subdisciplineId === subdisciplineId)) {
        throw conflict('A subdiscipline with this key already exists.');
      }
      insertSubdiscipline(database, {
        subdisciplineId, disciplineId: parent.disciplineId, key,
        nameEn: input.nameEn, nameZh: input.nameZh,
        sortOrder: parent.subdisciplines.length,
      });
    }
    return { taxonomy: listTaxonomy(database) };
  });

  register(app, 'POST', '/api/library/admin/import', ({ database, body }) => {
    requireUserAgent(database);
    const records = guardBookImport(body);
    if (!records) throw badRequest('Provide a "records" array with 1 to 50 book objects.');
    const now = nowIso();
    let imported = 0;
    const failures: Array<{ index: number; reason: string }> = [];
    records.forEach((record, index) => {
      const input = guardBookUpsert(record);
      if (!input) {
        failures.push({ index, reason: 'failed validation (required fields, difficulty or taxonomy invalid)' });
        return;
      }
      try {
        const bookId = createId('book');
        insertBook(database, {
          bookId,
          title: input.title,
          titleZh: input.titleZh,
          edition: input.edition,
          language: input.language,
          publicationDate: input.publicationDate,
          isbn: input.isbn,
          summary: input.summary,
          summaryZh: input.summaryZh,
          description: input.description,
          readingDifficulty: input.readingDifficulty,
          coverColor: input.coverColor,
          coverImagePath: null,
          keywords: input.keywords,
          sourceReference: input.sourceReference,
          verificationStatus: 'pending',
          featured: false,
          authors: input.authors,
          publishers: input.publishers,
          taxonomy: resolveTaxonomyIds(database, input.taxonomy),
          createdAt: now,
          updatedAt: now,
        });
        imported += 1;
      } catch (error) {
        failures.push({ index, reason: error instanceof Error ? error.message : 'insert failed' });
      }
    });
    return { imported, failures };
  });
}
