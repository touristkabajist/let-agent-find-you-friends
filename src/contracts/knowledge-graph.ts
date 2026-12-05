// ABOUTME: Dynamic Knowledge Graph (DKG) and the five-dimension compatibility scorer.
// Pure module: no Node or Host SDK imports, directly loadable by node:test.
// Anti-gaming is structural: the snapshot input type carries no purchase, entitlement,
// VIP or price field, passive library events (browsed/opened/added) weigh zero, and
// ownership alone (to_read shelf entries) never enters a score.

import type { ReadingDifficulty, ReadingEventType } from './library';

// ---------------------------------------------------------------------------
// Configurable constants (empirically tunable; documented in ENGINEERING.md)
// ---------------------------------------------------------------------------

/** Default outer weights from the matchmaking upgrade spec (sum = 1). */
export interface DynamicWeights {
  readingWeight: number;
  knowledgeStructureWeight: number;
  cognitiveWeight: number;
  conversationWeight: number;
  sharedInterestsWeight: number;
}

export const DEFAULT_DYNAMIC_WEIGHTS: DynamicWeights = {
  readingWeight: 0.25,
  knowledgeStructureWeight: 0.2,
  cognitiveWeight: 0.2,
  conversationWeight: 0.25,
  sharedInterestsWeight: 0.1,
};

/** Recency half-life in days: an authentic event loses half its weight every 30 days. */
export const RECENCY_HALF_LIFE_DAYS = 30;
/** Events inside this window count as "recent" for the emerging-interest signal. */
export const RECENT_WINDOW_DAYS = 30;
/** Engagement older than this is treated as the stable long-term profile. */
export const LONG_TERM_WINDOW_DAYS = 60;
/** Long-term baseline vs recent tilt when blending the reading fingerprint. */
export const LONG_TERM_BLEND = 0.7;
export const RECENT_BLEND = 0.3;
/** Current active shelf state (reading/finished) contributes this base engagement. */
export const ACTIVE_SHELF_BASE_WEIGHT = 0.25;
/** Deduped authentic events counted per book, so repeated actions cannot farm depth. */
export const MAX_EVENTS_PER_BOOK = 4;
/** Disciplines expected from the eight-faculty taxonomy, used to normalize breadth. */
export const EXPECTED_DISCIPLINE_COUNT = 8;

/**
 * Event engagement weights. Passive metadata interactions weigh zero by construction:
 * opening pages or owning a book never produces reading-depth signal. Only genuine
 * reading progression and intellectual exchange move the knowledge profile.
 */
export const EVENT_ENGAGEMENT_WEIGHT: Record<ReadingEventType, number> = {
  browsed: 0,
  opened: 0,
  added: 0,
  started: 0.7,
  finished: 1,
  discussed: 1,
  recommended: 0.4,
};

export const AUTHENTIC_EVENT_TYPES: ReadingEventType[] = (
  Object.entries(EVENT_ENGAGEMENT_WEIGHT) as Array<[ReadingEventType, number]>
).filter(([, weight]) => weight > 0).map(([type]) => type);

const DIFFICULTY_FACTOR: Record<ReadingDifficulty, number> = {
  introductory: 0.9,
  intermediate: 1,
  advanced: 1.1,
};

// ---------------------------------------------------------------------------
// Snapshot input types (the anti-gaming boundary: no commerce fields exist here)
// ---------------------------------------------------------------------------

export interface GraphReadingEvent {
  bookId: string | null;
  eventType: ReadingEventType;
  occurredAt: string;
}

export interface GraphBookEvidence {
  bookId: string;
  disciplineIds: string[];
  /** Keyword nodes of the DKG (book concepts), shared books connect agents. */
  concepts: string[];
  difficulty: ReadingDifficulty;
  /** True for reading/finished shelf entries; to_read ownership is excluded by the repo. */
  active: boolean;
  /** Authentic, already-deduped reading events for this book. */
  events: GraphReadingEvent[];
}

export interface GraphDiscussionEvidence {
  curiosity: number; // 0..1
  engagement: number; // 0..1
  depth: number; // 0..1
  crossDisciplinary: boolean;
  mutualWillingness: boolean;
  participantCount: number;
}

/** Per-agent evidence snapshot assembled by the server repository layer. */
export interface AgentGraphSnapshot {
  agentId: string;
  /** Evaluation clock (ISO). Injected so recency math stays deterministic in tests. */
  now: string;
  /** Active books only; the module re-filters defensively. */
  books: GraphBookEvidence[];
  /** All shelf entries including to_read: observability only, never a scoring input. */
  shelfSize: number;
  /** Passive events counted for transparency, excluded from every score. */
  passiveEventCount: number;
  authenticEventCount: number;
  discussions: GraphDiscussionEvidence[];
  acceptedRecommendations: number;
  /** Lifestyle interests (INTEREST_POOL) feeding the shared-interests dimension. */
  interests: string[];
}

/** Pair-level social conversation evidence (dimension four). */
export interface PairConversationEvidence {
  durationScore: number; // 0..1, meaningful time only (idle time never counted upstream)
  qualityScore: number; // 0..1, observable reciprocity/depth/engagement/continuity
  conversationCount: number;
  distinctTopicCount: number;
}

export interface ScorerOptions {
  /** False when the user disabled knowledge-based matching or revoked data permission. */
  knowledgeMatchingEnabled: boolean;
  /** Configured outer weights; validated by guardDynamicWeights before reaching here. */
  weights: DynamicWeights;
}

// ---------------------------------------------------------------------------
// Output types
// ---------------------------------------------------------------------------

export interface ReadingFingerprintView {
  /** Normalized discipline engagement, sorted descending, weights sum to 1. */
  disciplineWeights: Array<{ disciplineId: string; weight: number }>;
  breadth: number; // 0..1
  depth: number; // 0..1
  curiosity: number; // 0..1
  totalEngagement: number;
  emergingDisciplineIds: string[];
  longTermDisciplineIds: string[];
}

export type MatchKind = 'similarity' | 'complementarity' | 'balanced';

export interface DynamicComponentScore {
  /** 0..100 normalized component score; zero when the component has no evidence. */
  score: number;
  /** Configured outer weight before evidence gating. */
  configuredWeight: number;
  /** Effective weight after evidence-gated renormalization. */
  activeWeight: number;
  hasEvidence: boolean;
}

export interface DynamicCompatibilityReport {
  overallScore: number; // 0..100
  knowledgeDimensionsActive: boolean;
  components: {
    reading: DynamicComponentScore;
    knowledgeStructure: DynamicComponentScore;
    cognitive: DynamicComponentScore;
    conversation: DynamicComponentScore;
    sharedInterests: DynamicComponentScore;
  };
  configuredWeights: DynamicWeights;
  activeWeights: DynamicWeights;
  matchType: MatchKind;
  similarityScore: number; // 0..100
  complementarityScore: number; // 0..100
  readingFingerprintA: ReadingFingerprintView;
  readingFingerprintB: ReadingFingerprintView;
  sharedDisciplineIds: string[];
  complementaryDisciplineIds: string[];
  sharedConcepts: string[];
  /** Shared concepts that bridge two different disciplinary backgrounds. */
  bridgeConcepts: string[];
  sharedActiveBookIds: string[];
  evidence: {
    authenticEventsA: number;
    authenticEventsB: number;
    passiveEventsExcludedA: number;
    passiveEventsExcludedB: number;
    discussionCount: number;
    conversationCount: number;
    acceptedRecommendations: number;
  };
}

// ---------------------------------------------------------------------------
// Small math helpers
// ---------------------------------------------------------------------------

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

function round100(value: number): number {
  return Math.round(clamp01(value) * 100);
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function mean(values: number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  for (const value of a) if (b.has(value)) intersection += 1;
  const unionSize = new Set([...a, ...b]).size;
  return unionSize === 0 ? 0 : intersection / unionSize;
}

function cosine(a: Map<string, number>, b: Map<string, number>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [key, value] of a) {
    normA += value * value;
    const other = b.get(key);
    if (other !== undefined) dot += value * other;
  }
  for (const value of b.values()) normB += value * value;
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function ageInDays(occurredAt: string, now: string): number {
  const then = Date.parse(occurredAt);
  const nowMs = Date.parse(now);
  if (!Number.isFinite(then) || !Number.isFinite(nowMs)) return 0;
  return Math.max(0, (nowMs - then) / 86_400_000);
}

/** Exponential recency decay: 1 now, 0.5 at one half-life, approaching zero for old evidence. */
export function recencyWeight(occurredAt: string, now: string): number {
  return 2 ** (-ageInDays(occurredAt, now) / RECENCY_HALF_LIFE_DAYS);
}

// ---------------------------------------------------------------------------
// Reading fingerprint (dimension A): normalized, time-aware interest signals
// ---------------------------------------------------------------------------

interface BookEngagement {
  book: GraphBookEvidence;
  engagement: number;
  recentEngagement: number;
  longTermEngagement: number;
}

function activeBooks(snapshot: AgentGraphSnapshot): GraphBookEvidence[] {
  return snapshot.books.filter((book) => book.active);
}

function engagementPerBook(snapshot: AgentGraphSnapshot): Map<string, BookEngagement> {
  const result = new Map<string, BookEngagement>();
  for (const book of activeBooks(snapshot)) {
    const seen = new Set<string>();
    const authentic = book.events
      .filter((event) => event.bookId === book.bookId && EVENT_ENGAGEMENT_WEIGHT[event.eventType] > 0)
      // Dedupe per (book, event type): repeating the same action never stacks signal.
      .filter((event) => {
        const key = `${event.bookId ?? ''}|${event.eventType}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, MAX_EVENTS_PER_BOOK);

    let eventEngagement = 0;
    let recentEngagement = 0;
    let longTermEngagement = 0;
    for (const event of authentic) {
      const weighted = EVENT_ENGAGEMENT_WEIGHT[event.eventType]
        * recencyWeight(event.occurredAt, snapshot.now)
        * DIFFICULTY_FACTOR[book.difficulty];
      eventEngagement += weighted;
      const age = ageInDays(event.occurredAt, snapshot.now);
      if (age <= RECENT_WINDOW_DAYS) recentEngagement += weighted;
      if (age > LONG_TERM_WINDOW_DAYS) longTermEngagement += weighted;
    }
    // Active shelf state is current truth; ownership (to_read) never reaches this branch.
    const engagement = ACTIVE_SHELF_BASE_WEIGHT + eventEngagement;
    result.set(book.bookId, { book, engagement, recentEngagement, longTermEngagement });
  }
  return result;
}

function normalizeVector(vector: Map<string, number>): Map<string, number> {
  const total = [...vector.values()].reduce((sum, value) => sum + value, 0);
  const normalized = new Map<string, number>();
  if (total <= 0) return normalized;
  for (const [key, value] of vector) normalized.set(key, value / total);
  return normalized;
}

export function buildReadingFingerprint(snapshot: AgentGraphSnapshot): ReadingFingerprintView {
  const perBook = engagementPerBook(snapshot);
  const recentVector = new Map<string, number>();
  const longTermVector = new Map<string, number>();
  const allDisciplineEngagement = new Map<string, number>();
  const conceptSet = new Set<string>();
  let finishedLikeEngagement = 0;
  let totalEngagement = 0;

  for (const entry of perBook.values()) {
    totalEngagement += entry.engagement;
    const disciplines = entry.book.disciplineIds.length > 0 ? entry.book.disciplineIds : ['unclassified'];
    for (const disciplineId of disciplines) {
      allDisciplineEngagement.set(
        disciplineId,
        (allDisciplineEngagement.get(disciplineId) ?? 0) + entry.engagement / disciplines.length,
      );
      recentVector.set(
        disciplineId,
        (recentVector.get(disciplineId) ?? 0) + entry.recentEngagement / disciplines.length,
      );
      longTermVector.set(
        disciplineId,
        (longTermVector.get(disciplineId) ?? 0) + entry.longTermEngagement / disciplines.length,
      );
    }
    for (const concept of entry.book.concepts) conceptSet.add(concept);
    for (const event of entry.book.events) {
      if (event.eventType === 'finished' || event.eventType === 'discussed') {
        finishedLikeEngagement += EVENT_ENGAGEMENT_WEIGHT[event.eventType] * recencyWeight(event.occurredAt, snapshot.now);
      }
    }
  }

  // Emerging disciplines have recent engagement but no long-term history at all.
  // They are excluded from the stable vector and can only enter through the 30%
  // recent component, so a single new book can never dominate the personality profile.
  const emergingDisciplineIds = unique([...recentVector.keys()])
    .filter((id) => (longTermVector.get(id) ?? 0) === 0 && (recentVector.get(id) ?? 0) > 0);
  const emergingSet = new Set(emergingDisciplineIds);
  const stableVector = new Map<string, number>();
  for (const [disciplineId, engagement] of allDisciplineEngagement) {
    if (!emergingSet.has(disciplineId)) stableVector.set(disciplineId, engagement);
  }

  const stableNorm = normalizeVector(stableVector);
  const recentNorm = normalizeVector(recentVector);
  const blended = new Map<string, number>();
  for (const key of unique([...stableNorm.keys(), ...recentNorm.keys()])) {
    blended.set(
      key,
      LONG_TERM_BLEND * (stableNorm.get(key) ?? 0) + RECENT_BLEND * (recentNorm.get(key) ?? 0),
    );
  }
  const blendedNorm = normalizeVector(blended);

  const longTermDisciplineIds = unique([...longTermVector.keys()]).filter((id) => (longTermVector.get(id) ?? 0) > 0);
  const disciplineCount = new Set([...allDisciplineEngagement.keys()]).size;

  const breadth = clamp01(disciplineCount / EXPECTED_DISCIPLINE_COUNT);
  const depth = totalEngagement === 0 ? 0 : clamp01(finishedLikeEngagement / totalEngagement);
  const crossDiscFraction = mean(snapshot.discussions.map((d) => (d.crossDisciplinary ? 1 : 0)));
  const conceptDiversity = clamp01(conceptSet.size / 20);
  const curiosity = clamp01(breadth * 0.5 + conceptDiversity * 0.3 + crossDiscFraction * 0.2);

  return {
    disciplineWeights: [...blendedNorm.entries()]
      .map(([disciplineId, weight]) => ({ disciplineId, weight: round3(weight) }))
      .sort((a, b) => b.weight - a.weight || a.disciplineId.localeCompare(b.disciplineId)),
    breadth: round3(breadth),
    depth: round3(depth),
    curiosity: round3(curiosity),
    totalEngagement: round3(totalEngagement),
    emergingDisciplineIds,
    longTermDisciplineIds,
  };
}

// ---------------------------------------------------------------------------
// Five component scorers (each returns a 0..1 normalized value plus evidence)
// ---------------------------------------------------------------------------

function fingerprintVector(fingerprint: ReadingFingerprintView): Map<string, number> {
  return new Map(fingerprint.disciplineWeights.map((entry) => [entry.disciplineId, entry.weight]));
}

function scoreReading(a: AgentGraphSnapshot, b: AgentGraphSnapshot): { value: number; hasEvidence: boolean; sharedActiveBookIds: string[] } {
  const booksA = activeBooks(a);
  const booksB = activeBooks(b);
  const hasEvidence = booksA.length > 0 && booksB.length > 0;
  if (!hasEvidence) return { value: 0, hasEvidence: false, sharedActiveBookIds: [] };

  const fpA = buildReadingFingerprint(a);
  const fpB = buildReadingFingerprint(b);
  const disciplineCosine = cosine(fingerprintVector(fpA), fingerprintVector(fpB));

  const idsA = new Set(booksA.map((book) => book.bookId));
  const sharedActiveBookIds = unique(booksB.map((book) => book.bookId).filter((id) => idsA.has(id)));
  const smallerShelf = Math.min(booksA.length, booksB.length);
  const bookOverlap = clamp01(sharedActiveBookIds.length / Math.max(1, smallerShelf));
  const depthAlignment = 1 - Math.abs(fpA.depth - fpB.depth);

  const value = clamp01(disciplineCosine * 0.75 + bookOverlap * 0.15 + depthAlignment * 0.1);
  return { value, hasEvidence: true, sharedActiveBookIds };
}

function scoreKnowledgeStructure(
  a: AgentGraphSnapshot,
  b: AgentGraphSnapshot,
): {
  value: number;
  hasEvidence: boolean;
  sharedConcepts: string[];
  bridgeConcepts: string[];
  sharedDisciplineIds: string[];
  complementaryDisciplineIds: string[];
} {
  const booksA = activeBooks(a);
  const booksB = activeBooks(b);
  const hasEvidence = booksA.length > 0 || booksB.length > 0;
  if (!hasEvidence) {
    return {
      value: 0, hasEvidence: false, sharedConcepts: [], bridgeConcepts: [],
      sharedDisciplineIds: [], complementaryDisciplineIds: [],
    };
  }

  const disciplinesA = new Set(booksA.flatMap((book) => book.disciplineIds));
  const disciplinesB = new Set(booksB.flatMap((book) => book.disciplineIds));
  const sharedDisciplineIds = unique([...disciplinesA].filter((id) => disciplinesB.has(id)));
  const complementaryDisciplineIds = unique([...disciplinesA, ...disciplinesB]
    .filter((id) => !sharedDisciplineIds.includes(id)));

  const conceptsA = new Set(booksA.flatMap((book) => book.concepts));
  const conceptsB = new Set(booksB.flatMap((book) => book.concepts));
  const sharedConcepts = unique([...conceptsA].filter((concept) => conceptsB.has(concept)));

  // A bridge concept is a shared intellectual question (keyword node) held by agents
  // whose academic backgrounds differ — the physics/philosophy "nature of time" case.
  const backgroundsDiffer = disciplinesA.size > 0 && disciplinesB.size > 0
    && (disciplinesA.size !== disciplinesB.size || [...disciplinesA].some((id) => !disciplinesB.has(id)));
  const bridgeConcepts = backgroundsDiffer ? sharedConcepts : [];
  const bridgeScore = clamp01(bridgeConcepts.length / 4);
  const conceptJaccard = jaccard(conceptsA, conceptsB);

  const unionDisciplines = new Set([...disciplinesA, ...disciplinesB]);
  const complementaryFraction = unionDisciplines.size === 0
    ? 0
    : complementaryDisciplineIds.length / unionDisciplines.size;
  const combinedBreadth = clamp01(unionDisciplines.size / EXPECTED_DISCIPLINE_COUNT);

  const value = clamp01(
    conceptJaccard * 0.45
      + bridgeScore * 0.15
      + complementaryFraction * 0.25
      + combinedBreadth * 0.15,
  );
  return {
    value, hasEvidence: true, sharedConcepts, bridgeConcepts,
    sharedDisciplineIds, complementaryDisciplineIds,
  };
}

function averageDiscussions(snapshot: AgentGraphSnapshot): {
  curiosity: number; engagement: number; depth: number; openness: number; willingness: number; count: number;
} {
  const discussions = snapshot.discussions;
  if (discussions.length === 0) {
    return { curiosity: 0, engagement: 0, depth: 0, openness: 0, willingness: 0, count: 0 };
  }
  return {
    curiosity: mean(discussions.map((d) => clamp01(d.curiosity))),
    engagement: mean(discussions.map((d) => clamp01(d.engagement))),
    depth: mean(discussions.map((d) => clamp01(d.depth))),
    openness: mean(discussions.map((d) => (d.crossDisciplinary ? 1 : 0))),
    willingness: mean(discussions.map((d) => (d.mutualWillingness && d.participantCount >= 2 ? 1 : 0))),
    count: discussions.length,
  };
}

function scoreCognitive(a: AgentGraphSnapshot, b: AgentGraphSnapshot): { value: number; hasEvidence: boolean; discussionCount: number } {
  const statsA = averageDiscussions(a);
  const statsB = averageDiscussions(b);
  const discussionCount = statsA.count + statsB.count;
  if (discussionCount === 0) return { value: 0, hasEvidence: false, discussionCount: 0 };
  const pair = (selector: (s: ReturnType<typeof averageDiscussions>) => number): number =>
    (selector(statsA) * statsA.count + selector(statsB) * statsB.count) / discussionCount;
  const curiosity = pair((s) => s.curiosity);
  const engagement = pair((s) => s.engagement);
  const depth = pair((s) => s.depth);
  const openness = pair((s) => s.openness);
  const willingness = pair((s) => s.willingness);
  // Behavioral tendencies only, never psychological diagnoses.
  const value = clamp01(
    curiosity * 0.25 + engagement * 0.25 + depth * 0.3 + openness * 0.15 + willingness * 0.05,
  );
  return { value, hasEvidence: true, discussionCount };
}

function scoreConversation(pair: PairConversationEvidence): { value: number; hasEvidence: boolean } {
  if (pair.conversationCount === 0) return { value: 0, hasEvidence: false };
  // Legacy observable-quality blend, now nested inside the 25% conversation dimension.
  const base = clamp01(pair.durationScore * 0.4 + pair.qualityScore * 0.6);
  // Repetition guard: farming the same topic repeatedly can at most discount 15%.
  const diversity = clamp01(pair.distinctTopicCount / Math.max(1, pair.conversationCount));
  return { value: clamp01(base * (0.85 + 0.15 * diversity)), hasEvidence: true };
}

function scoreSharedInterests(a: AgentGraphSnapshot, b: AgentGraphSnapshot): { value: number; hasEvidence: boolean } {
  const interestsA = new Set(a.interests);
  const interestsB = new Set(b.interests);
  if (interestsA.size === 0 || interestsB.size === 0) return { value: 0, hasEvidence: false };
  return { value: jaccard(interestsA, interestsB), hasEvidence: true };
}

// ---------------------------------------------------------------------------
// Similarity vs complementarity
// ---------------------------------------------------------------------------

function classifyMatch(
  similarityScore: number,
  complementarityScore: number,
  knowledgeActive: boolean,
): MatchKind {
  if (!knowledgeActive) return 'balanced';
  const difference = similarityScore - complementarityScore;
  if (Math.abs(difference) < 10) return 'balanced';
  return difference > 0 ? 'similarity' : 'complementarity';
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

const COMPONENT_KEYS = ['reading', 'knowledgeStructure', 'cognitive', 'conversation', 'sharedInterests'] as const;
type ComponentKey = (typeof COMPONENT_KEYS)[number];

/**
 * Computes the five-dimension Dynamic Knowledge Graph compatibility report.
 * Components without evidence contribute zero and their weight is redistributed
 * across evidence-backed components (evidence-gated renormalization), so cold-start
 * profiles degrade gracefully without inventing engagement. When knowledge matching
 * is disabled the three library-backed dimensions are switched off entirely and the
 * remaining conversation/lifestyle weights are renormalized.
 */
export function scoreDynamicCompatibility(
  a: AgentGraphSnapshot,
  b: AgentGraphSnapshot,
  pair: PairConversationEvidence,
  options: ScorerOptions,
): DynamicCompatibilityReport {
  const knowledgeActive = options.knowledgeMatchingEnabled;
  const fpA = buildReadingFingerprint(a);
  const fpB = buildReadingFingerprint(b);

  const reading = knowledgeActive ? scoreReading(a, b) : { value: 0, hasEvidence: false, sharedActiveBookIds: [] as string[] };
  const structure = knowledgeActive
    ? scoreKnowledgeStructure(a, b)
    : { value: 0, hasEvidence: false, sharedConcepts: [] as string[], bridgeConcepts: [] as string[], sharedDisciplineIds: [] as string[], complementaryDisciplineIds: [] as string[] };
  const cognitive = knowledgeActive ? scoreCognitive(a, b) : { value: 0, hasEvidence: false, discussionCount: 0 };
  const conversation = scoreConversation(pair);
  const interests = scoreSharedInterests(a, b);

  const configured: DynamicWeights = knowledgeActive
    ? options.weights
    : { ...options.weights, readingWeight: 0, knowledgeStructureWeight: 0, cognitiveWeight: 0 };

  const evidenceFlags: Record<ComponentKey, boolean> = {
    reading: reading.hasEvidence,
    knowledgeStructure: structure.hasEvidence,
    cognitive: cognitive.hasEvidence,
    conversation: conversation.hasEvidence,
    sharedInterests: interests.hasEvidence,
  };
  const rawValues: Record<ComponentKey, number> = {
    reading: reading.value,
    knowledgeStructure: structure.value,
    cognitive: cognitive.value,
    conversation: conversation.value,
    sharedInterests: interests.value,
  };
  const configuredMap: Record<ComponentKey, number> = {
    reading: configured.readingWeight,
    knowledgeStructure: configured.knowledgeStructureWeight,
    cognitive: configured.cognitiveWeight,
    conversation: configured.conversationWeight,
    sharedInterests: configured.sharedInterestsWeight,
  };

  // Evidence-gated renormalization: weight of evidence-less components is redistributed.
  const activeWeightTotal = COMPONENT_KEYS
    .filter((key) => evidenceFlags[key])
    .reduce((sum, key) => sum + configuredMap[key], 0);
  const activeMap: Record<ComponentKey, number> = {
    reading: 0, knowledgeStructure: 0, cognitive: 0, conversation: 0, sharedInterests: 0,
  };
  if (activeWeightTotal > 0) {
    for (const key of COMPONENT_KEYS) {
      if (evidenceFlags[key]) activeMap[key] = configuredMap[key] / activeWeightTotal;
    }
  }

  const overall = COMPONENT_KEYS.reduce((sum, key) => sum + activeMap[key] * rawValues[key], 0);

  // Similarity rewards overlapping ground; complementarity rewards different backgrounds
  // bridged by shared questions and cross-disciplinary openness.
  const disciplinesA = new Set(activeBooks(a).flatMap((book) => book.disciplineIds));
  const disciplinesB = new Set(activeBooks(b).flatMap((book) => book.disciplineIds));
  const conceptSetA = new Set(activeBooks(a).flatMap((book) => book.concepts));
  const conceptSetB = new Set(activeBooks(b).flatMap((book) => book.concepts));
  const interestSetA = new Set(a.interests);
  const interestSetB = new Set(b.interests);
  const disciplineCosine = cosine(fingerprintVector(fpA), fingerprintVector(fpB));
  const conceptJaccard = jaccard(conceptSetA, conceptSetB);
  const interestJaccard = jaccard(interestSetA, interestSetB);
  const similarityValue = knowledgeActive
    ? clamp01(disciplineCosine * 0.5 + conceptJaccard * 0.3 + interestJaccard * 0.2)
    : 0;

  const unionDisciplines = new Set([...disciplinesA, ...disciplinesB]);
  const complementaryFraction = unionDisciplines.size === 0
    ? 0
    : [...unionDisciplines].filter((id) => !(disciplinesA.has(id) && disciplinesB.has(id))).length / unionDisciplines.size;
  const bridgeRatio = clamp01(structure.bridgeConcepts.length / 4);
  const opennessPair = mean([
    averageDiscussions(a).openness,
    averageDiscussions(b).openness,
  ]);
  const complementarityValue = knowledgeActive
    ? clamp01(complementaryFraction * 0.45 + bridgeRatio * 0.3 + opennessPair * 0.25)
    : 0;

  const similarityScore = round100(similarityValue);
  const complementarityScore = round100(complementarityValue);

  const toComponent = (key: ComponentKey): DynamicComponentScore => ({
    score: round100(rawValues[key]),
    configuredWeight: round3(configuredMap[key]),
    activeWeight: round3(activeMap[key]),
    hasEvidence: evidenceFlags[key],
  });

  return {
    overallScore: round100(overall),
    knowledgeDimensionsActive: knowledgeActive,
    components: {
      reading: toComponent('reading'),
      knowledgeStructure: toComponent('knowledgeStructure'),
      cognitive: toComponent('cognitive'),
      conversation: toComponent('conversation'),
      sharedInterests: toComponent('sharedInterests'),
    },
    configuredWeights: {
      readingWeight: round3(options.weights.readingWeight),
      knowledgeStructureWeight: round3(options.weights.knowledgeStructureWeight),
      cognitiveWeight: round3(options.weights.cognitiveWeight),
      conversationWeight: round3(options.weights.conversationWeight),
      sharedInterestsWeight: round3(options.weights.sharedInterestsWeight),
    },
    activeWeights: {
      readingWeight: round3(activeMap.reading),
      knowledgeStructureWeight: round3(activeMap.knowledgeStructure),
      cognitiveWeight: round3(activeMap.cognitive),
      conversationWeight: round3(activeMap.conversation),
      sharedInterestsWeight: round3(activeMap.sharedInterests),
    },
    matchType: classifyMatch(similarityScore, complementarityScore, knowledgeActive),
    similarityScore,
    complementarityScore,
    readingFingerprintA: fpA,
    readingFingerprintB: fpB,
    sharedDisciplineIds: structure.sharedDisciplineIds,
    complementaryDisciplineIds: structure.complementaryDisciplineIds,
    sharedConcepts: structure.sharedConcepts,
    bridgeConcepts: structure.bridgeConcepts,
    sharedActiveBookIds: reading.sharedActiveBookIds,
    evidence: {
      authenticEventsA: a.authenticEventCount,
      authenticEventsB: b.authenticEventCount,
      passiveEventsExcludedA: a.passiveEventCount,
      passiveEventsExcludedB: b.passiveEventCount,
      discussionCount: cognitive.discussionCount,
      conversationCount: pair.conversationCount,
      acceptedRecommendations: a.acceptedRecommendations + b.acceptedRecommendations,
    },
  };
}
