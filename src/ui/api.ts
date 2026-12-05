// ABOUTME: Typed API client. The page only ever talks to its own workbench server via page.fetch.

import { pageConnection } from './connection';
import type {
  AgentView, BusinessView, CheckoutSession, CityState, ConnectionRequestView,
  ConversationView, DynamicWeights, EntitlementView, FeedItemView, ImportAnalysis, LocationMeta,
  MatchReport, MemoryView, ProductView, RelationshipView, UserProfileView,
} from '../contracts/domain';
import type {
  BookDiscussionView, BookRecommendationView, BookView, BookshelfEntryView, DisciplineView,
  KnowledgeProfileView, ReadingEventView, ReadingHistoryView,
} from '../contracts/library';

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const page = await pageConnection;
  const response = await page.fetch(path, {
    ...init,
    headers: init?.body ? { 'content-type': 'application/json' } : init?.headers,
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = isRecord(payload) && isRecord(payload.error) && typeof payload.error.message === 'string'
      ? payload.error.message
      : `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return payload as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body ?? {}) }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(body ?? {}) }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body ?? {}) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export interface MeResponse {
  user: UserProfileView;
  agent: AgentView | null;
}

export interface CityStateResponse extends CityState {}

export interface LocationsResponse {
  locations: LocationMeta[];
}

export interface LocationDetailResponse {
  location: LocationMeta;
  agents: AgentView[];
  conversations: ConversationView[];
}

export interface FeedResponse {
  feed: FeedItemView[];
}

export interface MatchesResponse {
  weights: DynamicWeights;
  detailed: boolean;
  knowledgeMatchingEnabled: boolean;
  reports: MatchReport[];
}

export interface ConversationsResponse {
  agent: { agentId: string; name: string; avatarEmoji: string; color: string };
  conversations: ConversationView[];
}

export interface RelationshipsResponse {
  relationships: RelationshipView[];
}

export interface MemoriesResponse {
  memories: MemoryView[];
}

export interface ProductsResponse {
  products: ProductView[];
}

export interface BusinessesResponse {
  businesses: BusinessView[];
}

export interface EntitlementsResponse {
  entitlements: EntitlementView[];
}

export interface OrdersResponse {
  orders: Array<{
    orderId: string; productId: string | null; kind: string; amountCents: number;
    currency: string; provider: string; status: string; createdAt: string; updatedAt: string;
  }>;
}

export interface ConnectionsResponse {
  requests: ConnectionRequestView[];
}

export interface LlmModelOption {
  id: string;
  kinds: string[];
  source: string;
}

export interface LlmModelsResponse {
  models: LlmModelOption[];
  defaultModel: string | null;
}

export interface LlmStatus {
  enabled: boolean;
  available: boolean;
  model: string | null;
  startIntervalMinutes: number;
  minIntervalMinutes: number;
  lastServedBy: 'llm' | 'mock';
  lastError: string | null;
}

export interface LlmTestResult {
  ok: boolean;
  text?: string;
  model?: string;
  error?: string;
}

export interface MbtiDimensionScore {
  dimension: 'EI' | 'SN' | 'TF' | 'JP';
  pole: string;
  score: number;
  percent: number;
}

export interface MbtiResult {
  type: string;
  dimensions: MbtiDimensionScore[];
  completedAt: string;
}

export interface MbtiResponse {
  answers: number[] | null;
  result: MbtiResult | null;
  questionCount: number;
}

export interface MbtiHistoryEntry {
  historyId: string;
  agentId: string;
  source: 'scheduled' | 'quiz' | 'custom';
  typeCode: string;
  result: MbtiResult;
  scheduledFor: string | null;
  createdAt: string;
}

export interface MbtiHistoryResponse {
  history: MbtiHistoryEntry[];
}

export interface WeeklyRunSummary {
  ran: boolean;
  boundary: string;
  agents: string[];
}

export interface TaxonomyResponse {
  taxonomy: DisciplineView[];
}

export interface BooksResponse {
  books: BookView[];
}

export interface BookDetailResponse {
  book: BookView;
}

export interface BookshelfResponse {
  agent: { agentId: string; name: string; avatarEmoji: string; color: string };
  entries: BookshelfEntryView[];
  profile: KnowledgeProfileView;
}

export interface ReadingHistoryResponse {
  history: ReadingHistoryView[];
}

export interface ReadingEventsResponse {
  events: ReadingEventView[];
}

export interface DiscussionsResponse {
  discussions: BookDiscussionView[];
}

export interface RecommendationsResponse {
  recommendations: BookRecommendationView[];
}

export type { CheckoutSession, ImportAnalysis };
