// ABOUTME: Data access for the Knowledge Library: taxonomy, book assets, personal
// bookshelves, reading history, reading events, book discussions and recommendations.

import type {
  AgentKnowledgeSnapshot, BookDiscussionView, BookRecommendationView, BookView,
  BookshelfEntryView, DisciplineView, KnowledgeProfileView, ReadingEventStatus,
  ReadingEventType, ReadingEventView, ReadingHistoryView, ReadingStatus,
  RecommendationStatus, SubdisciplineView, VerificationStatus,
} from '../contracts/library';
import type { BookUpsertInput } from '../contracts/guards';
import {
  booleanColumn, integer, parseJsonArray, parseJsonRecord, real, text, textOrNull, type Db, type Row,
} from './util';

// ---------------------------------------------------------------------------
// Taxonomy
// ---------------------------------------------------------------------------

export function countDisciplines(db: Db): number {
  const row = db.prepare('SELECT COUNT(*) AS total FROM kl_disciplines').get() as Row;
  return integer(row, 'total');
}

export function countBooks(db: Db): number {
  const row = db.prepare('SELECT COUNT(*) AS total FROM kl_books').get() as Row;
  return integer(row, 'total');
}

export function insertDiscipline(db: Db, input: {
  disciplineId: string; key: string; nameEn: string; nameZh: string; icon: string; color: string; sortOrder: number;
}): void {
  db.prepare(
    `INSERT INTO kl_disciplines(discipline_id, key, name_en, name_zh, icon, color, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(input.disciplineId, input.key, input.nameEn, input.nameZh, input.icon, input.color, input.sortOrder);
}

export function insertSubdiscipline(db: Db, input: {
  subdisciplineId: string; disciplineId: string; key: string; nameEn: string; nameZh: string; sortOrder: number;
}): void {
  db.prepare(
    `INSERT INTO kl_subdisciplines(subdiscipline_id, discipline_id, key, name_en, name_zh, sort_order)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(input.subdisciplineId, input.disciplineId, input.key, input.nameEn, input.nameZh, input.sortOrder);
}

export function getDisciplineIdByKey(db: Db, key: string): string | null {
  const row = db.prepare('SELECT discipline_id FROM kl_disciplines WHERE key = ?').get(key) as Row | undefined;
  return row ? text(row, 'discipline_id') : null;
}

export function getSubdisciplineIdByKey(db: Db, disciplineId: string, key: string): string | null {
  const row = db.prepare(
    'SELECT subdiscipline_id FROM kl_subdisciplines WHERE discipline_id = ? AND key = ?',
  ).get(disciplineId, key) as Row | undefined;
  return row ? text(row, 'subdiscipline_id') : null;
}

function bookCountFor(db: Db, where: string, param: string | null): number {
  const sql = `
    SELECT COUNT(DISTINCT bt.book_id) AS total
    FROM kl_book_taxonomy bt
    WHERE bt.${where} = ?`;
  const row = (param === null
    ? db.prepare(sql).get()
    : db.prepare(sql).get(param)) as Row;
  return integer(row, 'total');
}

export function listTaxonomy(db: Db): DisciplineView[] {
  const disciplineRows = db.prepare('SELECT * FROM kl_disciplines ORDER BY sort_order ASC').all() as Row[];
  const subRows = db.prepare('SELECT * FROM kl_subdisciplines ORDER BY sort_order ASC').all() as Row[];
  return disciplineRows.map((dRow) => {
    const disciplineId = text(dRow, 'discipline_id');
    const subdisciplines: SubdisciplineView[] = subRows
      .filter((sRow) => text(sRow, 'discipline_id') === disciplineId)
      .map((sRow) => ({
        subdisciplineId: text(sRow, 'subdiscipline_id'),
        disciplineId,
        key: text(sRow, 'key'),
        nameEn: text(sRow, 'name_en'),
        nameZh: text(sRow, 'name_zh'),
        sortOrder: integer(sRow, 'sort_order'),
        bookCount: bookCountFor(db, 'subdiscipline_id', text(sRow, 'subdiscipline_id')),
      }));
    return {
      disciplineId,
      key: text(dRow, 'key'),
      nameEn: text(dRow, 'name_en'),
      nameZh: text(dRow, 'name_zh'),
      icon: text(dRow, 'icon'),
      color: text(dRow, 'color'),
      sortOrder: integer(dRow, 'sort_order'),
      bookCount: bookCountFor(db, 'discipline_id', disciplineId),
      subdisciplines,
    };
  });
}

// ---------------------------------------------------------------------------
// Authors and publishers (get-or-create so admin-added books reuse entities)
// ---------------------------------------------------------------------------

function slugifyName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60);
}

export function getOrCreateAuthor(db: Db, name: string): string {
  const existing = db.prepare('SELECT author_id FROM kl_authors WHERE name = ?').get(name) as Row | undefined;
  if (existing) return text(existing, 'author_id');
  const authorId = `aut_${slugifyName(name)}`;
  db.prepare('INSERT INTO kl_authors(author_id, name) VALUES (?, ?)').run(authorId, name);
  return authorId;
}

export function getOrCreatePublisher(db: Db, name: string): string {
  const existing = db.prepare('SELECT publisher_id FROM kl_publishers WHERE name = ?').get(name) as Row | undefined;
  if (existing) return text(existing, 'publisher_id');
  const publisherId = `pub_${slugifyName(name)}`;
  db.prepare('INSERT INTO kl_publishers(publisher_id, name) VALUES (?, ?)').run(publisherId, name);
  return publisherId;
}

// ---------------------------------------------------------------------------
// Books
// ---------------------------------------------------------------------------

export interface NewBookRecord {
  bookId: string;
  title: string;
  titleZh: string | null;
  edition: string | null;
  language: string;
  publicationDate: string | null;
  isbn: string | null;
  summary: string;
  summaryZh: string;
  description: string | null;
  readingDifficulty: BookView['readingDifficulty'];
  coverColor: string;
  coverImagePath: string | null;
  keywords: string[];
  sourceReference: string | null;
  verificationStatus: VerificationStatus;
  featured: boolean;
  authors: string[];
  publishers: string[];
  taxonomy: Array<{ disciplineId: string; subdisciplineId: string | null }>;
  createdAt: string;
  updatedAt: string;
}

function mapBook(row: Row): BookView {
  return {
    bookId: text(row, 'book_id'),
    title: text(row, 'title'),
    titleZh: textOrNull(row, 'title_zh'),
    edition: textOrNull(row, 'edition'),
    language: text(row, 'language'),
    publicationDate: textOrNull(row, 'publication_date'),
    isbn: textOrNull(row, 'isbn'),
    summary: text(row, 'summary'),
    summaryZh: text(row, 'summary_zh'),
    description: textOrNull(row, 'description'),
    readingDifficulty: text(row, 'reading_difficulty') as BookView['readingDifficulty'],
    coverColor: text(row, 'cover_color'),
    coverImagePath: textOrNull(row, 'cover_image_path'),
    keywords: parseJsonArray(text(row, 'keywords')),
    sourceReference: textOrNull(row, 'source_reference'),
    verificationStatus: text(row, 'verification_status') === 'verified' ? 'verified' : 'pending',
    featured: booleanColumn(row, 'featured'),
    authors: [],
    publishers: [],
    taxonomy: [],
    createdAt: text(row, 'created_at'),
    updatedAt: text(row, 'updated_at'),
  };
}

function hydrateBook(db: Db, row: Row): BookView {
  const book = mapBook(row);
  const authorRows = db.prepare(
    `SELECT a.name FROM kl_book_authors ba JOIN kl_authors a ON a.author_id = ba.author_id
     WHERE ba.book_id = ? ORDER BY ba.author_order ASC`,
  ).all(book.bookId) as Row[];
  book.authors = authorRows.map((entry) => text(entry, 'name'));
  const publisherRows = db.prepare(
    `SELECT p.name FROM kl_book_publishers bp JOIN kl_publishers p ON p.publisher_id = bp.publisher_id
     WHERE bp.book_id = ? ORDER BY p.name ASC`,
  ).all(book.bookId) as Row[];
  book.publishers = publisherRows.map((entry) => text(entry, 'name'));
  const taxonomyRows = db.prepare(
    'SELECT discipline_id, subdiscipline_id FROM kl_book_taxonomy WHERE book_id = ?',
  ).all(book.bookId) as Row[];
  book.taxonomy = taxonomyRows.map((entry) => ({
    disciplineId: text(entry, 'discipline_id'),
    subdisciplineId: textOrNull(entry, 'subdiscipline_id'),
  }));
  return book;
}

function insertBookRow(db: Db, record: NewBookRecord): void {
  db.prepare(
    `INSERT INTO kl_books(book_id, title, title_zh, edition, language, publication_date, isbn,
      summary, summary_zh, description, reading_difficulty, cover_color, cover_image_path,
      keywords, source_reference, verification_status, featured, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    record.bookId, record.title, record.titleZh, record.edition, record.language,
    record.publicationDate, record.isbn, record.summary, record.summaryZh, record.description,
    record.readingDifficulty, record.coverColor, record.coverImagePath,
    JSON.stringify(record.keywords), record.sourceReference, record.verificationStatus,
    record.featured ? 1 : 0, record.createdAt, record.updatedAt,
  );
  record.authors.forEach((name, index) => {
    const authorId = getOrCreateAuthor(db, name);
    db.prepare('INSERT OR IGNORE INTO kl_book_authors(book_id, author_id, author_order) VALUES (?, ?, ?)')
      .run(record.bookId, authorId, index);
  });
  for (const name of record.publishers) {
    const publisherId = getOrCreatePublisher(db, name);
    db.prepare('INSERT OR IGNORE INTO kl_book_publishers(book_id, publisher_id) VALUES (?, ?)')
      .run(record.bookId, publisherId);
  }
  for (const ref of record.taxonomy) {
    db.prepare(
      'INSERT OR IGNORE INTO kl_book_taxonomy(book_id, discipline_id, subdiscipline_id) VALUES (?, ?, ?)',
    ).run(record.bookId, ref.disciplineId, ref.subdisciplineId);
  }
}

export function insertBook(db: Db, record: NewBookRecord): void {
  insertBookRow(db, record);
}

export function getBook(db: Db, bookId: string): BookView | undefined {
  const row = db.prepare('SELECT * FROM kl_books WHERE book_id = ?').get(bookId) as Row | undefined;
  return row ? hydrateBook(db, row) : undefined;
}

export interface BookQuery {
  disciplineId?: string | null;
  subdisciplineId?: string | null;
  difficulty?: string | null;
  q?: string | null;
  featuredOnly?: boolean;
}

export function listBooks(db: Db, query: BookQuery = {}): BookView[] {
  const where: string[] = [];
  const params: string[] = [];
  if (query.disciplineId) {
    where.push('b.book_id IN (SELECT book_id FROM kl_book_taxonomy WHERE discipline_id = ?)');
    params.push(query.disciplineId);
  }
  if (query.subdisciplineId) {
    where.push('b.book_id IN (SELECT book_id FROM kl_book_taxonomy WHERE subdiscipline_id = ?)');
    params.push(query.subdisciplineId);
  }
  if (query.difficulty) {
    where.push('b.reading_difficulty = ?');
    params.push(query.difficulty);
  }
  if (query.featuredOnly) where.push('b.featured = 1');
  if (query.q && query.q.trim().length > 0) {
    const like = `%${query.q.trim().slice(0, 80)}%`;
    where.push(
      `(b.title LIKE ? OR b.title_zh LIKE ? OR b.book_id IN (
         SELECT ba.book_id FROM kl_book_authors ba JOIN kl_authors a ON a.author_id = ba.author_id
         WHERE a.name LIKE ?))`,
    );
    params.push(like, like, like);
  }
  const sql = `SELECT b.* FROM kl_books b ${where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY b.featured DESC, b.title ASC`;
  const rows = db.prepare(sql).all(...params) as Row[];
  return rows.map((row) => hydrateBook(db, row));
}

export function listFeaturedBooks(db: Db, limit = 6): BookView[] {
  const rows = db.prepare('SELECT * FROM kl_books WHERE featured = 1 ORDER BY title ASC LIMIT ?').all(limit) as Row[];
  return rows.map((row) => hydrateBook(db, row));
}

export function updateBook(db: Db, bookId: string, input: BookUpsertInput, now: string): BookView | undefined {
  const existing = getBook(db, bookId);
  if (!existing) return undefined;
  // Admin edits keep the existing authorized cover path; cover uploads use the static asset flow.
  db.prepare(
    `UPDATE kl_books SET title = ?, title_zh = ?, edition = ?, language = ?, publication_date = ?,
      isbn = ?, summary = ?, summary_zh = ?, description = ?, reading_difficulty = ?, cover_color = ?,
      keywords = ?, source_reference = ?, updated_at = ?
     WHERE book_id = ?`,
  ).run(
    input.title, input.titleZh, input.edition, input.language, input.publicationDate,
    input.isbn, input.summary, input.summaryZh, input.description, input.readingDifficulty,
    input.coverColor, JSON.stringify(input.keywords),
    input.sourceReference, now, bookId,
  );
  db.prepare('DELETE FROM kl_book_authors WHERE book_id = ?').run(bookId);
  db.prepare('DELETE FROM kl_book_publishers WHERE book_id = ?').run(bookId);
  db.prepare('DELETE FROM kl_book_taxonomy WHERE book_id = ?').run(bookId);
  input.authors.forEach((name, index) => {
    db.prepare('INSERT INTO kl_book_authors(book_id, author_id, author_order) VALUES (?, ?, ?)')
      .run(bookId, getOrCreateAuthor(db, name), index);
  });
  for (const name of input.publishers) {
    db.prepare('INSERT OR IGNORE INTO kl_book_publishers(book_id, publisher_id) VALUES (?, ?)')
      .run(bookId, getOrCreatePublisher(db, name));
  }
  for (const ref of input.taxonomy) {
    db.prepare('INSERT INTO kl_book_taxonomy(book_id, discipline_id, subdiscipline_id) VALUES (?, ?, ?)')
      .run(bookId, ref.disciplineId, ref.subdisciplineId);
  }
  return getBook(db, bookId);
}

export function setBookVerification(db: Db, bookId: string, status: VerificationStatus, now: string): void {
  db.prepare('UPDATE kl_books SET verification_status = ?, updated_at = ? WHERE book_id = ?').run(status, now, bookId);
}

export function setBookFeatured(db: Db, bookId: string, featured: boolean, now: string): void {
  db.prepare('UPDATE kl_books SET featured = ?, updated_at = ? WHERE book_id = ?').run(featured ? 1 : 0, now, bookId);
}

// ---------------------------------------------------------------------------
// Personal bookshelf and reading history
// ---------------------------------------------------------------------------

export function getCollectionEntry(db: Db, agentId: string, bookId: string): Row | undefined {
  return db.prepare('SELECT * FROM kl_agent_collections WHERE agent_id = ? AND book_id = ?')
    .get(agentId, bookId) as Row | undefined;
}

export function addToBookshelf(db: Db, input: {
  collectionId: string; agentId: string; bookId: string; status: ReadingStatus; now: string;
}): void {
  const startedAt = input.status === 'to_read' ? null : input.now;
  const finishedAt = input.status === 'finished' ? input.now : null;
  db.prepare(
    `INSERT INTO kl_agent_collections(collection_id, agent_id, book_id, reading_status, personal_note,
      added_at, started_at, finished_at) VALUES (?, ?, ?, ?, NULL, ?, ?, ?)`,
  ).run(input.collectionId, input.agentId, input.bookId, input.status, input.now, startedAt, finishedAt);
}

export function updateBookshelfEntry(db: Db, agentId: string, bookId: string, patch: {
  status?: ReadingStatus; personalNote?: string | null; now: string;
}): void {
  const current = getCollectionEntry(db, agentId, bookId);
  if (!current) return;
  const nextStatus = patch.status ?? text(current, 'reading_status') as ReadingStatus;
  const startedAt = textOrNull(current, 'started_at') ?? (nextStatus === 'to_read' ? null : patch.now);
  const finishedAt = nextStatus === 'finished'
    ? (textOrNull(current, 'finished_at') ?? patch.now)
    : null;
  const note = ('personalNote' in patch ? patch.personalNote : textOrNull(current, 'personal_note')) ?? null;
  db.prepare(
    `UPDATE kl_agent_collections SET reading_status = ?, personal_note = ?, started_at = ?, finished_at = ?
     WHERE agent_id = ? AND book_id = ?`,
  ).run(nextStatus, note, startedAt, finishedAt, agentId, bookId);
}

export function removeFromBookshelf(db: Db, agentId: string, bookId: string): void {
  db.prepare('DELETE FROM kl_agent_collections WHERE agent_id = ? AND book_id = ?').run(agentId, bookId);
}

export function listBookshelf(db: Db, agentId: string): BookshelfEntryView[] {
  const rows = db.prepare(
    'SELECT * FROM kl_agent_collections WHERE agent_id = ? ORDER BY added_at DESC',
  ).all(agentId) as Row[];
  return rows.map((row) => {
    const bookId = text(row, 'book_id');
    const book = getBook(db, bookId);
    return {
      collectionId: text(row, 'collection_id'),
      agentId: text(row, 'agent_id'),
      bookId,
      readingStatus: text(row, 'reading_status') as ReadingStatus,
      personalNote: textOrNull(row, 'personal_note'),
      addedAt: text(row, 'added_at'),
      startedAt: textOrNull(row, 'started_at'),
      finishedAt: textOrNull(row, 'finished_at'),
      book: book as BookView,
    };
  }).filter((entry) => entry.book !== undefined);
}

export function insertReadingHistory(db: Db, input: {
  historyId: string; agentId: string; bookId: string | null; eventType: ReadingEventType;
  meta: Record<string, unknown>; occurredAt: string;
}): void {
  db.prepare(
    'INSERT INTO kl_reading_history(history_id, agent_id, book_id, event_type, meta, occurred_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(input.historyId, input.agentId, input.bookId, input.eventType, JSON.stringify(input.meta), input.occurredAt);
}

export function listReadingHistory(db: Db, agentId: string, limit = 40): ReadingHistoryView[] {
  const rows = db.prepare(
    `SELECT h.*, b.title AS book_title, b.title_zh AS book_title_zh
     FROM kl_reading_history h LEFT JOIN kl_books b ON b.book_id = h.book_id
     WHERE h.agent_id = ? ORDER BY h.occurred_at DESC LIMIT ?`,
  ).all(agentId, Math.max(1, Math.min(100, limit))) as Row[];
  return rows.map((row) => ({
    historyId: text(row, 'history_id'),
    agentId: text(row, 'agent_id'),
    bookId: textOrNull(row, 'book_id'),
    eventType: text(row, 'event_type') as ReadingEventType,
    meta: parseJsonRecord(text(row, 'meta')),
    occurredAt: text(row, 'occurred_at'),
    bookTitle: textOrNull(row, 'book_title'),
    bookTitleZh: textOrNull(row, 'book_title_zh'),
  }));
}

// ---------------------------------------------------------------------------
// Reading events and book discussions
// ---------------------------------------------------------------------------

export function insertReadingEvent(db: Db, input: {
  eventId: string; titleEn: string; titleZh: string; bookId: string | null;
  descriptionEn: string; descriptionZh: string; scheduledAt: string;
  status: ReadingEventStatus; createdAt: string;
}): void {
  db.prepare(
    `INSERT INTO kl_reading_events(event_id, title_en, title_zh, book_id, description_en, description_zh,
      scheduled_at, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    input.eventId, input.titleEn, input.titleZh, input.bookId, input.descriptionEn,
    input.descriptionZh, input.scheduledAt, input.status, input.createdAt,
  );
}

export function listReadingEvents(db: Db): ReadingEventView[] {
  const rows = db.prepare('SELECT * FROM kl_reading_events ORDER BY scheduled_at ASC').all() as Row[];
  return rows.map((row) => {
    const bookId = textOrNull(row, 'book_id');
    return {
      eventId: text(row, 'event_id'),
      titleEn: text(row, 'title_en'),
      titleZh: text(row, 'title_zh'),
      bookId,
      descriptionEn: text(row, 'description_en'),
      descriptionZh: text(row, 'description_zh'),
      scheduledAt: text(row, 'scheduled_at'),
      status: text(row, 'status') as ReadingEventStatus,
      createdAt: text(row, 'created_at'),
      book: bookId ? getBook(db, bookId) ?? null : null,
    };
  });
}

export interface NewDiscussion {
  discussionId: string;
  readingEventId: string | null;
  bookId: string;
  topic: string;
  startedAt: string;
  endedAt: string | null;
  curiosity: number;
  engagement: number;
  depth: number;
  continueWillingA: boolean;
  continueWillingB: boolean;
  participants: Array<{ agentId: string; perspective: string }>;
}

export function insertBookDiscussion(db: Db, input: NewDiscussion): void {
  db.prepare(
    `INSERT INTO kl_book_discussions(discussion_id, reading_event_id, book_id, topic, started_at, ended_at,
      curiosity_score, engagement_score, depth_score, continue_willing_a, continue_willing_b)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    input.discussionId, input.readingEventId, input.bookId, input.topic, input.startedAt, input.endedAt,
    input.curiosity, input.engagement, input.depth,
    input.continueWillingA ? 1 : 0, input.continueWillingB ? 1 : 0,
  );
  for (const participant of input.participants) {
    db.prepare('INSERT OR IGNORE INTO kl_discussion_participants(discussion_id, agent_id, perspective) VALUES (?, ?, ?)')
      .run(input.discussionId, participant.agentId, participant.perspective);
  }
}

export function listBookDiscussions(db: Db, agentNames: Map<string, { name: string; avatarEmoji: string; color: string }>): BookDiscussionView[] {
  const rows = db.prepare('SELECT * FROM kl_book_discussions ORDER BY started_at DESC').all() as Row[];
  return rows.map((row) => {
    const discussionId = text(row, 'discussion_id');
    const participantRows = db.prepare(
      'SELECT * FROM kl_discussion_participants WHERE discussion_id = ?',
    ).all(discussionId) as Row[];
    const participants = participantRows.map((pRow) => {
      const agentId = text(pRow, 'agent_id');
      const identity = agentNames.get(agentId);
      return {
        agentId,
        agentName: identity?.name ?? 'Resident',
        avatarEmoji: identity?.avatarEmoji ?? '🙂',
        color: identity?.color ?? '#7a8a99',
        perspective: text(pRow, 'perspective'),
      };
    });
    const bookId = text(row, 'book_id');
    return {
      discussionId,
      readingEventId: textOrNull(row, 'reading_event_id'),
      bookId,
      topic: text(row, 'topic'),
      startedAt: text(row, 'started_at'),
      endedAt: textOrNull(row, 'ended_at'),
      curiosityScore: real(row, 'curiosity_score'),
      engagementScore: real(row, 'engagement_score'),
      depthScore: real(row, 'depth_score'),
      continueWillingA: booleanColumn(row, 'continue_willing_a'),
      continueWillingB: booleanColumn(row, 'continue_willing_b'),
      participants,
      book: getBook(db, bookId) ?? null,
    };
  });
}

// ---------------------------------------------------------------------------
// Recommendations
// ---------------------------------------------------------------------------

export function insertRecommendation(db: Db, input: {
  recommendationId: string; fromAgent: string; toAgent: string; bookId: string;
  message: string; status: RecommendationStatus; createdAt: string;
}): void {
  db.prepare(
    `INSERT INTO kl_book_recommendations(recommendation_id, from_agent, to_agent, book_id, message, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(input.recommendationId, input.fromAgent, input.toAgent, input.bookId, input.message, input.status, input.createdAt);
}

export function setRecommendationStatus(db: Db, recommendationId: string, status: RecommendationStatus): void {
  db.prepare('UPDATE kl_book_recommendations SET status = ? WHERE recommendation_id = ?').run(status, recommendationId);
}

export function getRecommendation(db: Db, recommendationId: string): Row | undefined {
  return db.prepare('SELECT * FROM kl_book_recommendations WHERE recommendation_id = ?').get(recommendationId) as Row | undefined;
}

export function listRecommendations(db: Db, agentId: string, agentNames: Map<string, { name: string }>): BookRecommendationView[] {
  const rows = db.prepare(
    'SELECT * FROM kl_book_recommendations WHERE from_agent = ? OR to_agent = ? ORDER BY created_at DESC',
  ).all(agentId, agentId) as Row[];
  return rows.map((row) => {
    const bookId = text(row, 'book_id');
    const fromAgent = text(row, 'from_agent');
    const toAgent = text(row, 'to_agent');
    return {
      recommendationId: text(row, 'recommendation_id'),
      fromAgent,
      toAgent,
      bookId,
      message: text(row, 'message'),
      status: text(row, 'status') as RecommendationStatus,
      createdAt: text(row, 'created_at'),
      book: getBook(db, bookId) ?? null,
      fromAgentName: agentNames.get(fromAgent)?.name ?? 'Resident',
      toAgentName: agentNames.get(toAgent)?.name ?? 'Resident',
    };
  });
}

// ---------------------------------------------------------------------------
// Knowledge profile and matchmaking snapshot
// ---------------------------------------------------------------------------

export function buildKnowledgeProfile(db: Db, agentId: string): KnowledgeProfileView {
  const entries = db.prepare(
    'SELECT * FROM kl_agent_collections WHERE agent_id = ?',
  ).all(agentId) as Row[];
  const totalBooks = entries.length;
  const toReadCount = entries.filter((row) => text(row, 'reading_status') === 'to_read').length;
  const readingCount = entries.filter((row) => text(row, 'reading_status') === 'reading').length;
  const finishedCount = entries.filter((row) => text(row, 'reading_status') === 'finished').length;

  const disciplineRows = db.prepare(
    `SELECT bt.discipline_id AS discipline_id, COUNT(DISTINCT c.book_id) AS book_count
     FROM kl_agent_collections c
     JOIN kl_book_taxonomy bt ON bt.book_id = c.book_id
     WHERE c.agent_id = ?
     GROUP BY bt.discipline_id ORDER BY book_count DESC, bt.discipline_id ASC`,
  ).all(agentId) as Row[];
  const disciplines = disciplineRows.map((row) => ({
    disciplineId: text(row, 'discipline_id'),
    bookCount: integer(row, 'book_count'),
  }));

  const keywordFrequency = new Map<string, number>();
  for (const entry of entries) {
    const book = getBook(db, text(entry, 'book_id'));
    for (const keyword of book?.keywords ?? []) {
      keywordFrequency.set(keyword, (keywordFrequency.get(keyword) ?? 0) + 1);
    }
  }
  const topKeywords = [...keywordFrequency.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([keyword]) => keyword);

  const discussionRows = db.prepare(
    `SELECT d.* FROM kl_book_discussions d
     JOIN kl_discussion_participants p ON p.discussion_id = d.discussion_id
     WHERE p.agent_id = ?`,
  ).all(agentId) as Row[];
  const curiosityScore = discussionRows.length === 0
    ? 0
    : discussionRows.reduce((sum, row) => sum + real(row, 'curiosity_score'), 0) / discussionRows.length;
  const depthScore = totalBooks === 0 ? 0 : finishedCount / totalBooks;

  return {
    agentId,
    totalBooks,
    toReadCount,
    readingCount,
    finishedCount,
    breadth: disciplines.length,
    depthScore: Math.round(depthScore * 100) / 100,
    curiosityScore: Math.round(curiosityScore * 100) / 100,
    disciplines,
    topKeywords,
  };
}

/** Evidence snapshot for the separate intellectual-compatibility scorer. */
export function getKnowledgeSnapshot(db: Db, agentId: string): AgentKnowledgeSnapshot {
  const entries = db.prepare(
    'SELECT book_id, reading_status FROM kl_agent_collections WHERE agent_id = ?',
  ).all(agentId) as Row[];
  const shelfBookIds = entries.map((row) => text(row, 'book_id'));
  const activeBookIds = entries
    .filter((row) => {
      const status = text(row, 'reading_status');
      return status === 'reading' || status === 'finished';
    })
    .map((row) => text(row, 'book_id'));

  const disciplineRows = db.prepare(
    `SELECT DISTINCT bt.discipline_id AS discipline_id
     FROM kl_agent_collections c JOIN kl_book_taxonomy bt ON bt.book_id = c.book_id
     WHERE c.agent_id = ?`,
  ).all(agentId) as Row[];
  const disciplineIds = disciplineRows.map((row) => text(row, 'discipline_id'));

  const discussionRows = db.prepare(
    `SELECT d.discussion_id, d.curiosity_score, d.engagement_score, d.depth_score
     FROM kl_book_discussions d
     JOIN kl_discussion_participants p ON p.discussion_id = d.discussion_id
     WHERE p.agent_id = ?`,
  ).all(agentId) as Row[];
  const discussionCount = discussionRows.length;
  const avg = (column: string): number => discussionCount === 0
    ? 0
    : discussionRows.reduce((sum, row) => sum + real(row, column), 0) / discussionCount;

  let crossDisciplinaryDiscussions = 0;
  for (const row of discussionRows) {
    const discussionId = text(row, 'discussion_id');
    const perspectiveRows = db.prepare(
      'SELECT DISTINCT perspective FROM kl_discussion_participants WHERE discussion_id = ?',
    ).all(discussionId) as Row[];
    if (new Set(perspectiveRows.map((entry) => text(entry, 'perspective'))).size > 1) {
      crossDisciplinaryDiscussions += 1;
    }
  }

  return {
    agentId,
    disciplineIds,
    shelfBookIds,
    activeBookIds,
    discussionCount,
    avgCuriosity: Math.round(avg('curiosity_score') * 100) / 100,
    avgEngagement: Math.round(avg('engagement_score') * 100) / 100,
    avgDepth: Math.round(avg('depth_score') * 100) / 100,
    crossDisciplinaryDiscussions,
  };
}
