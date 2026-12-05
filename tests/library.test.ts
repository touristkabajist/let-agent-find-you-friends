// ABOUTME: Pure Knowledge Library business rules: input guards, the separate
// intellectual-compatibility scorer, seed catalog integrity and bilingual parity.
// No database access — catalog data is a pure module and scoring is a pure function.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  guardBookImport, guardBookUpsert, guardDiscussionInput, guardDisciplineInput,
  guardReadingEventInput, guardRecommendationInput, guardRecommendationResolution,
  guardShelfAdd, guardShelfPatch, isValidIsbn,
} from '../src/contracts/guards.ts';
import {
  READING_DIFFICULTIES, VERIFICATION_STATUSES, scoreKnowledgeCompatibility, wordCount,
  type AgentKnowledgeSnapshot,
} from '../src/contracts/library.ts';
import {
  BOOK_SEED, DISCUSSION_SEED, KNOWLEDGE_PRODUCT_SEED, READING_EVENT_SEED,
  RECOMMENDATION_SEED, SHELF_SEED, TAXONOMY_SEED,
} from '../src/server/library-catalog.ts';
import { PRODUCT_COPY, zhDictionary } from '../src/ui/i18n-content.data.ts';

const validBookBody = {
  title: 'A Test Book',
  titleZh: '一本测试书',
  edition: null,
  language: 'en',
  publicationDate: '2020',
  isbn: null,
  summary: 'This is a sufficiently long English summary that comfortably exceeds the minimum length expected of a fifty-word book abstract for validation purposes in the test suite.',
  summaryZh: '这是一段足够长的中文摘要，用于测试馆藏管理表单的校验逻辑，确保双语字段都能被正确接受与存储。',
  description: null,
  readingDifficulty: 'intermediate',
  coverColor: '#5b8c7a',
  keywords: ['testing', 'validation'],
  sourceReference: null,
  authors: ['Test Author'],
  publishers: ['Test Press'],
  taxonomy: [{ disciplineId: 'disc_nat_sci', subdisciplineId: null }],
};

test('book upsert guard accepts a complete bilingual record and rejects broken input', () => {
  assert.equal(guardBookUpsert(null), null);
  assert.equal(guardBookUpsert({ ...validBookBody, title: '  ' }), null);
  assert.equal(guardBookUpsert({ ...validBookBody, summary: '' }), null);
  assert.equal(guardBookUpsert({ ...validBookBody, summaryZh: '' }), null);
  assert.equal(guardBookUpsert({ ...validBookBody, authors: [] }), null);
  assert.equal(guardBookUpsert({ ...validBookBody, readingDifficulty: 'genius' }), null);
  assert.equal(guardBookUpsert({ ...validBookBody, taxonomy: [] }), null);
  const parsed = guardBookUpsert(validBookBody);
  assert.ok(parsed);
  assert.equal(parsed?.title, 'A Test Book');
  assert.equal(parsed?.isbn, null);
  // invalid colors fall back to the safe default
  const fallback = guardBookUpsert({ ...validBookBody, coverColor: 'red' });
  assert.equal(fallback?.coverColor, '#5b8c7a');
});

test('ISBN guard accepts ISBN-10/13 with hyphens, rejects fabricated malformed values', () => {
  assert.equal(isValidIsbn('978-0-13-235088-4'), true);
  assert.equal(isValidIsbn('0132350882'), true);
  assert.equal(isValidIsbn('12345'), false);
  assert.equal(isValidIsbn('978013235088X'), false);
  // malformed non-null ISBN is rejected so the API never stores invented identifiers
  assert.equal(guardBookUpsert({ ...validBookBody, isbn: 'not-an-isbn' }), null);
  // null remains a valid "unavailable, pending verification" value
  assert.equal(guardBookUpsert(validBookBody)?.isbn, null);
});

test('bookshelf, discussion, discipline, event and recommendation guards validate their payloads', () => {
  assert.equal(guardShelfAdd(null), null);
  assert.equal(guardShelfAdd({ bookId: 'b1', readingStatus: 'reading' })?.readingStatus, 'reading');
  assert.equal(guardShelfAdd({ bookId: 'b1', readingStatus: 'skimming' }), null);
  assert.deepEqual(guardShelfPatch({ personalNote: 'note' }), { personalNote: 'note' });
  assert.equal(guardShelfPatch({}), null);

  assert.equal(guardDiscussionInput({ bookId: 'b1', topic: 'time', participantIds: ['a', 'b'] })?.topic, 'time');
  assert.equal(guardDiscussionInput({ bookId: 'b1', topic: 'time', participantIds: ['a'] }), null);
  assert.equal(guardDiscussionInput({ bookId: 'b1', topic: 'time', participantIds: ['a', 'a'] }), null);

  assert.equal(guardDisciplineInput({ kind: 'discipline', nameEn: 'Robotics', nameZh: '机器人学', icon: '🤖', color: '#6f86c9' })?.kind, 'discipline');
  assert.equal(guardDisciplineInput({ kind: 'subdiscipline', nameEn: 'Robotics', nameZh: '机器人学' }), null);
  assert.equal(
    guardDisciplineInput({ kind: 'subdiscipline', parentId: 'disc_engineering', nameEn: 'Robotics', nameZh: '机器人学' })?.parentId,
    'disc_engineering',
  );

  const future = new Date(Date.now() + 7 * 86_400_000).toISOString();
  assert.ok(guardReadingEventInput({
    titleEn: 'Club', titleZh: '读书会', descriptionEn: 'd', descriptionZh: '描述', scheduledAt: future,
  }));
  assert.equal(guardReadingEventInput({ titleEn: 'Club', scheduledAt: 'not-a-date' }), null);

  assert.ok(guardRecommendationInput({ toAgent: 'agent_npc_1', bookId: 'b1', message: 'read this' }));
  assert.equal(guardRecommendationInput({ toAgent: '', bookId: 'b1' }), null);
  assert.deepEqual(guardRecommendationResolution({ status: 'accepted' }), { status: 'accepted' });
  assert.equal(guardRecommendationResolution({ status: 'maybe' }), null);

  assert.equal(guardBookImport({ records: [] }), null);
  assert.equal(guardBookImport({ records: [validBookBody] })?.length, 1);
});

function snapshot(overrides: Partial<AgentKnowledgeSnapshot>): AgentKnowledgeSnapshot {
  return {
    agentId: 'a',
    disciplineIds: [],
    shelfBookIds: [],
    activeBookIds: [],
    discussionCount: 0,
    avgCuriosity: 0,
    avgEngagement: 0,
    avgDepth: 0,
    crossDisciplinaryDiscussions: 0,
    ...overrides,
  };
}

test('knowledge compatibility is zero for empty shelves and stays a bounded authentic-signal indicator', () => {
  const empty = scoreKnowledgeCompatibility(snapshot({}), snapshot({ agentId: 'b' }));
  assert.equal(empty.knowledgeScore, 0);
  assert.equal(empty.authenticEngagementOnly, true);
  for (let i = 0; i < 20; i += 1) {
    const result = scoreKnowledgeCompatibility(
      snapshot({ disciplineIds: ['nat_sci'], shelfBookIds: ['b1'], activeBookIds: ['b1'], avgCuriosity: 0.9, avgDepth: 0.8 }),
      snapshot({ agentId: 'b', disciplineIds: ['humanities'], shelfBookIds: ['b2'], activeBookIds: ['b2'], avgEngagement: 0.7 }),
    );
    assert.ok(result.knowledgeScore >= 0 && result.knowledgeScore <= 100);
  }
});

test('shared reading ground raises the shared-interest component', () => {
  const a = snapshot({
    disciplineIds: ['nat_sci', 'engineering'], shelfBookIds: ['b1', 'b2'], activeBookIds: ['b1', 'b2'],
  });
  const identical = scoreKnowledgeCompatibility(a, snapshot({
    agentId: 'b', disciplineIds: ['nat_sci', 'engineering'], shelfBookIds: ['b1', 'b2'], activeBookIds: ['b1', 'b2'],
  }));
  assert.deepEqual(identical.sharedDisciplineIds.sort(), ['engineering', 'nat_sci']);
  assert.deepEqual(identical.sharedBookIds, ['b1', 'b2']);
  assert.equal(identical.complementaryDisciplineIds.length, 0);
  assert.ok(identical.knowledgeScore > 0);
});

test('complementary but non-overlapping knowledge still scores through breadth and openness', () => {
  const scientist = snapshot({
    agentId: 'a', disciplineIds: ['nat_sci'], shelfBookIds: ['b1'], activeBookIds: ['b1'],
    discussionCount: 1, avgCuriosity: 0.9, avgEngagement: 0.8, avgDepth: 0.7, crossDisciplinaryDiscussions: 1,
  });
  const philosopher = snapshot({
    agentId: 'b', disciplineIds: ['humanities'], shelfBookIds: ['b2'], activeBookIds: ['b2'],
    discussionCount: 1, avgCuriosity: 0.85, avgEngagement: 0.75, avgDepth: 0.6, crossDisciplinaryDiscussions: 1,
  });
  const result = scoreKnowledgeCompatibility(scientist, philosopher);
  assert.deepEqual(result.sharedDisciplineIds, []);
  assert.deepEqual(result.complementaryDisciplineIds.sort(), ['humanities', 'nat_sci']);
  assert.ok(result.opennessScore > 0);
  assert.ok(result.intellectualCuriosity > 0);
  assert.ok(result.knowledgeScore > 0);
});

test('seed taxonomy has eight bilingual disciplines with unique keys', () => {
  assert.equal(TAXONOMY_SEED.length, 8);
  const disciplineKeys = TAXONOMY_SEED.map((d) => d.key);
  assert.equal(new Set(disciplineKeys).size, disciplineKeys.length);
  const allSubs = TAXONOMY_SEED.flatMap((d) => d.subdisciplines.map((s) => s.key));
  assert.equal(new Set(allSubs).size, allSubs.length);
  assert.ok(allSubs.length >= 40);
  for (const discipline of TAXONOMY_SEED) {
    assert.ok(discipline.nameEn.length > 0 && discipline.nameZh.length > 0);
    assert.ok(discipline.subdisciplines.length >= 5);
  }
});

test('seed books are real, complete, bilingual and never carry fabricated ISBNs', () => {
  const slugs = new Set<string>();
  const titles = new Set<string>();
  const disciplineKeys = new Set(TAXONOMY_SEED.map((d) => d.key));
  const subKeys = new Set(TAXONOMY_SEED.flatMap((d) => d.subdisciplines.map((s) => s.key)));

  for (const book of BOOK_SEED) {
    assert.ok(!slugs.has(book.slug), `duplicate slug ${book.slug}`);
    slugs.add(book.slug);
    assert.ok(!titles.has(book.title), `duplicate title ${book.title}`);
    titles.add(book.title);
    assert.ok(book.authors.length > 0, `${book.slug} needs an author`);
    assert.ok(book.publishers.length > 0, `${book.slug} needs a publisher`);
    assert.match(book.publicationDate, /^\d{4}(-\d{2})?$/);
    assert.equal(book.isbn, null, `${book.slug} must not seed an unverified ISBN`);
    const words = wordCount(book.summary);
    assert.ok(words >= 30 && words <= 80, `${book.slug} summary word count ${words} outside 30..80`);
    assert.ok(book.summaryZh.length >= 20, `${book.slug} needs a Chinese summary`);
    assert.ok(book.taxonomy.length >= 1);
    for (const ref of book.taxonomy) {
      assert.ok(disciplineKeys.has(ref.discipline), `${book.slug} unknown discipline ${ref.discipline}`);
      if (ref.subdiscipline) assert.ok(subKeys.has(ref.subdiscipline), `${book.slug} unknown subdiscipline ${ref.subdiscipline}`);
    }
  }
  assert.ok(BOOK_SEED.length >= 20);
  assert.ok(BOOK_SEED.some((b) => b.slug === 'strang_linear_algebra'));
  assert.ok(BOOK_SEED.some((b) => b.slug === 'hawking_brief_history'));
  // The bundled cover is only declared for the Strang textbook demo asset.
  assert.equal(BOOK_SEED.filter((b) => b.coverImagePath).length, 1);
  assert.ok(BOOK_SEED.filter((b) => b.featured).length >= 3);
});

test('bookshelf, discussion, event and recommendation seeds reference existing books and residents', () => {
  const slugs = new Set(BOOK_SEED.map((b) => b.slug));
  for (const shelf of SHELF_SEED) {
    assert.match(shelf.agentId, /^agent_npc_\d+$/);
    for (const entry of shelf.books) assert.ok(slugs.has(entry.slug));
  }
  for (const discussion of DISCUSSION_SEED) {
    assert.ok(slugs.has(discussion.bookSlug));
    assert.equal(discussion.participants.length, 2);
    assert.ok(discussion.curiosity <= 1 && discussion.depth <= 1);
  }
  for (const event of READING_EVENT_SEED) {
    assert.ok(event.bookSlug === null || slugs.has(event.bookSlug));
  }
  for (const recommendation of RECOMMENDATION_SEED) {
    assert.ok(slugs.has(recommendation.bookSlug));
    assert.notEqual(recommendation.fromAgent, recommendation.toAgent);
  }
});

test('knowledge marketplace products are cosmetic and fully bilingual', () => {
  assert.equal(KNOWLEDGE_PRODUCT_SEED.length, 8);
  for (const product of KNOWLEDGE_PRODUCT_SEED) {
    const copy = PRODUCT_COPY[product.productId];
    assert.ok(copy, `missing product copy for ${product.productId}`);
    assert.ok(copy.en.name && copy.zh.name && copy.en.description && copy.zh.description);
    assert.ok(!copy.zh.description.includes('VIP'));
  }
});

test('workbench.preview.json library mocks match the live response contracts', () => {
  const preview = JSON.parse(readFileSync(join(process.cwd(), 'workbench.preview.json'), 'utf8')) as {
    readyTestId: string;
    responses: Array<{ method: string; path: string; body: unknown }>;
  };
  assert.equal(preview.readyTestId, 'workbench-preview-ready');
  const byPath = new Map(preview.responses.map((response) => [response.path, response.body]));

  const taxonomy = (byPath.get('/api/library/taxonomy') as { taxonomy: DisciplineViewShape[] }).taxonomy;
  assert.ok(taxonomy.length >= 1);
  for (const discipline of taxonomy) {
    assert.ok(discipline.disciplineId && discipline.nameEn && discipline.nameZh && discipline.icon);
    assert.ok(Array.isArray(discipline.subdisciplines) && discipline.subdisciplines.length >= 1);
    for (const sub of discipline.subdisciplines) {
      assert.ok(sub.subdisciplineId && sub.disciplineId === discipline.disciplineId && sub.nameEn && sub.nameZh);
    }
  }

  const books = (byPath.get('/api/library/books') as { books: BookViewShape[] }).books;
  assert.equal(books.length, 1);
  const book = books[0];
  assert.ok(book.bookId && book.title && book.summary && book.summaryZh);
  assert.ok((READING_DIFFICULTIES as readonly string[]).includes(book.readingDifficulty));
  assert.ok((VERIFICATION_STATUSES as readonly string[]).includes(book.verificationStatus));
  assert.ok(book.isbn === null, 'preview must model the unavailable-isbn rule');
  assert.ok(Array.isArray(book.authors) && book.authors.length > 0);
  assert.ok(book.taxonomy.every((ref) => typeof ref.disciplineId === 'string'));

  const shelf = byPath.get('/api/agents/agent_preview/bookshelf') as {
    entries: unknown[];
    profile: { totalBooks: number; breadth: number; disciplines: unknown[]; topKeywords: unknown[] };
  };
  assert.ok(Array.isArray(shelf.entries));
  assert.equal(shelf.profile.totalBooks, 0);
  assert.equal(shelf.profile.breadth, 0);
});

test('Chinese library dictionary covers the key user-facing strings without Latin VIP wording', () => {
  // Full key parity is enforced at compile time because zhDictionary is typed as Dictionary.
  const library = zhDictionary.library;
  for (const key of ['heroTitle', 'tabBrowse', 'tabShelf', 'tabClubs', 'tabAdmin', 'adminHint', 'knowledgeIndependent']) {
    assert.ok(typeof library[key] === 'string' && library[key].length > 0, `missing zh library.${key}`);
  }
  assert.ok(!JSON.stringify(library).includes('VIP'));
  assert.ok(!JSON.stringify(zhDictionary.maps.perspective).includes('VIP'));
});
