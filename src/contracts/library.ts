// ABOUTME: Cross-end Knowledge Library contract: taxonomy/book/bookshelf DTOs and the
// pure knowledge-compatibility scoring function. No Node or Host SDK imports here.
// The five-dimension DKG engine (knowledge-graph.ts) consumes authentic engagement
// signals assembled from these records; purchases, entitlements and passive events
// have no field in either scorer's input type.

export const READING_STATUSES = ['to_read', 'reading', 'finished'] as const;
export type ReadingStatus = (typeof READING_STATUSES)[number];

export const READING_DIFFICULTIES = ['introductory', 'intermediate', 'advanced'] as const;
export type ReadingDifficulty = (typeof READING_DIFFICULTIES)[number];

export const VERIFICATION_STATUSES = ['pending', 'verified'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const READING_EVENT_TYPES = [
  'browsed', 'opened', 'added', 'started', 'finished', 'recommended', 'discussed',
] as const;
export type ReadingEventType = (typeof READING_EVENT_TYPES)[number];

export const READING_EVENT_STATUSES = ['upcoming', 'ongoing', 'past'] as const;
export type ReadingEventStatus = (typeof READING_EVENT_STATUSES)[number];

export const RECOMMENDATION_STATUSES = ['suggested', 'accepted', 'declined'] as const;
export type RecommendationStatus = (typeof RECOMMENDATION_STATUSES)[number];

export function isReadingStatus(value: unknown): value is ReadingStatus {
  return typeof value === 'string' && (READING_STATUSES as readonly string[]).includes(value);
}

export function isReadingDifficulty(value: unknown): value is ReadingDifficulty {
  return typeof value === 'string' && (READING_DIFFICULTIES as readonly string[]).includes(value);
}

export function isVerificationStatus(value: unknown): value is VerificationStatus {
  return typeof value === 'string' && (VERIFICATION_STATUSES as readonly string[]).includes(value);
}

export function isReadingEventType(value: unknown): value is ReadingEventType {
  return typeof value === 'string' && (READING_EVENT_TYPES as readonly string[]).includes(value);
}

export interface SubdisciplineView {
  subdisciplineId: string;
  disciplineId: string;
  key: string;
  nameEn: string;
  nameZh: string;
  sortOrder: number;
  bookCount: number;
}

export interface DisciplineView {
  disciplineId: string;
  key: string;
  nameEn: string;
  nameZh: string;
  icon: string;
  color: string;
  sortOrder: number;
  bookCount: number;
  subdisciplines: SubdisciplineView[];
}

export interface BookTaxonomyRef {
  disciplineId: string;
  subdisciplineId: string | null;
}

export interface BookView {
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
  readingDifficulty: ReadingDifficulty;
  coverColor: string;
  coverImagePath: string | null;
  keywords: string[];
  sourceReference: string | null;
  verificationStatus: VerificationStatus;
  featured: boolean;
  authors: string[];
  publishers: string[];
  taxonomy: BookTaxonomyRef[];
  createdAt: string;
  updatedAt: string;
}

export interface BookshelfEntryView {
  collectionId: string;
  agentId: string;
  bookId: string;
  readingStatus: ReadingStatus;
  personalNote: string | null;
  addedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  book: BookView;
}

export interface DisciplineInterest {
  disciplineId: string;
  bookCount: number;
}

export interface KnowledgeProfileView {
  agentId: string;
  totalBooks: number;
  toReadCount: number;
  readingCount: number;
  finishedCount: number;
  breadth: number;
  depthScore: number;
  curiosityScore: number;
  disciplines: DisciplineInterest[];
  topKeywords: string[];
}

export interface ReadingHistoryView {
  historyId: string;
  agentId: string;
  bookId: string | null;
  eventType: ReadingEventType;
  meta: Record<string, unknown>;
  occurredAt: string;
  bookTitle: string | null;
  bookTitleZh: string | null;
}

export interface ReadingEventView {
  eventId: string;
  titleEn: string;
  titleZh: string;
  bookId: string | null;
  descriptionEn: string;
  descriptionZh: string;
  scheduledAt: string;
  status: ReadingEventStatus;
  createdAt: string;
  book: BookView | null;
}

export interface DiscussionParticipantView {
  agentId: string;
  agentName: string;
  avatarEmoji: string;
  color: string;
  perspective: string;
}

export interface BookDiscussionView {
  discussionId: string;
  readingEventId: string | null;
  bookId: string;
  topic: string;
  startedAt: string;
  endedAt: string | null;
  curiosityScore: number;
  engagementScore: number;
  depthScore: number;
  continueWillingA: boolean;
  continueWillingB: boolean;
  participants: DiscussionParticipantView[];
  book: BookView | null;
}

export interface BookRecommendationView {
  recommendationId: string;
  fromAgent: string;
  toAgent: string;
  bookId: string;
  message: string;
  status: RecommendationStatus;
  createdAt: string;
  book: BookView | null;
  fromAgentName: string;
  toAgentName: string;
}

/** Per-agent evidence snapshot used by the pure knowledge compatibility scorer. */
export interface AgentKnowledgeSnapshot {
  agentId: string;
  disciplineIds: string[];
  shelfBookIds: string[];
  activeBookIds: string[];
  discussionCount: number;
  avgCuriosity: number;
  avgEngagement: number;
  avgDepth: number;
  crossDisciplinaryDiscussions: number;
}

export interface KnowledgeMatchBlock {
  knowledgeScore: number;
  shelfSizeA: number;
  shelfSizeB: number;
  sharedDisciplineIds: string[];
  complementaryDisciplineIds: string[];
  sharedBookIds: string[];
  discussionCount: number;
  intellectualCuriosity: number;
  discussionDepth: number;
  opennessScore: number;
  breadthScore: number;
  /**
   * Always true: the block is built from authentic engagement only (active reading,
   * discussions, curiosity/depth signals). Shelf ownership, purchases and VIP
   * entitlements are not part of the input type and therefore can never affect it.
   */
  authenticEngagementOnly: true;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

/**
 * Library-level intellectual evidence block. It rewards both shared reading ground
 * AND complementary knowledge breadth, so agents with different academic backgrounds
 * can still score well through constructive cross-disciplinary engagement. Purchases,
 * asset ownership and passive metadata events are not part of the input type and
 * therefore can never influence the result. The five-dimension DKG engine consumes
 * the same authentic signals when computing the integrated compatibility report.
 */
export function scoreKnowledgeCompatibility(
  a: AgentKnowledgeSnapshot,
  b: AgentKnowledgeSnapshot,
): KnowledgeMatchBlock {
  const disciplinesA = new Set(a.disciplineIds);
  const disciplinesB = new Set(b.disciplineIds);
  const sharedDisciplineIds = unique(a.disciplineIds.filter((id) => disciplinesB.has(id)));
  const unionDisciplineIds = unique([...a.disciplineIds, ...b.disciplineIds]);
  const complementaryDisciplineIds = unionDisciplineIds.filter((id) => !sharedDisciplineIds.includes(id));

  const activeA = new Set(a.activeBookIds);
  const activeB = new Set(b.activeBookIds);
  const sharedBookIds = unique(a.activeBookIds.filter((id) => activeB.has(id))).filter((id) => activeA.has(id));

  const jaccard = unionDisciplineIds.length === 0
    ? 0
    : sharedDisciplineIds.length / unionDisciplineIds.length;
  const sharedBookSignal = clamp01(sharedBookIds.length / 3);
  const sharedInterest = clamp01(jaccard * 0.7 + sharedBookSignal * 0.3);

  const complementary = unionDisciplineIds.length === 0
    ? 0
    : complementaryDisciplineIds.length / unionDisciplineIds.length;
  const breadthScore = clamp01(unionDisciplineIds.length / 8);

  const intellectualCuriosity = clamp01((a.avgCuriosity + b.avgCuriosity) / 2);
  const discussionDepth = clamp01((a.avgDepth + b.avgDepth) / 2);
  const engagement = clamp01((a.avgEngagement + b.avgEngagement) / 2);
  const discussionCount = a.discussionCount + b.discussionCount;
  const crossDisc = clamp01((a.crossDisciplinaryDiscussions + b.crossDisciplinaryDiscussions) / 2);
  const opennessScore = clamp01(engagement * 0.5 + crossDisc * 0.5);

  const bothEmpty = a.shelfBookIds.length === 0 && b.shelfBookIds.length === 0;
  const knowledgeScore = bothEmpty ? 0 : Math.round(
    100 * clamp01(
      sharedInterest * 0.25
        + complementary * 0.2
        + breadthScore * 0.1
        + intellectualCuriosity * 0.2
        + discussionDepth * 0.2
        + opennessScore * 0.05,
    ),
  );

  return {
    knowledgeScore,
    shelfSizeA: a.shelfBookIds.length,
    shelfSizeB: b.shelfBookIds.length,
    sharedDisciplineIds,
    complementaryDisciplineIds,
    sharedBookIds,
    discussionCount,
    intellectualCuriosity: Math.round(intellectualCuriosity * 100) / 100,
    discussionDepth: Math.round(discussionDepth * 100) / 100,
    opennessScore: Math.round(opennessScore * 100) / 100,
    breadthScore: Math.round(breadthScore * 100) / 100,
    authenticEngagementOnly: true,
  };
}

export function wordCount(text: string): number {
  const trimmed = text.trim();
  return trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
}
