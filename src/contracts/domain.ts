// ABOUTME: Cross-end domain model for Agent-Networking. No Node or Host SDK imports here.

import type { KnowledgeMatchBlock } from './library';
import type { DynamicCompatibilityReport, DynamicWeights } from './knowledge-graph';

export type LocationKey = 'cafe' | 'bookstore' | 'cinema' | 'hospital';

/**
 * Player-initiated bookstore topic. When the user's own Virtual Me takes part in a
 * bookstore conversation, the simulation pins this topic instead of drawing randomly.
 * Chinese display label lives in ui/i18n-content.data.ts (TOPIC_ZH): 聊我喜欢的书.
 */
export const FAVORITE_BOOKS_TOPIC = 'favorite books';

export interface LocationMeta {
  key: LocationKey;
  name: string;
  tagline: string;
  description: string;
  atmosphere: string;
  color: string;
  accent: string;
  anchor: { x: number; y: number };
  topics: string[];
  purpose: string;
}

export const LOCATIONS: LocationMeta[] = [
  {
    key: 'cafe',
    name: 'Sunny Side Café',
    tagline: 'Casual chats over warm coffee',
    description:
      'You are what you eat. A cozy coffee shop where residents meet new people, talk about daily life and hobbies, and invite each other for coffee.',
    atmosphere: 'Warm, relaxed, friendly',
    color: '#e8b48a',
    accent: '#b56b43',
    anchor: { x: 23, y: 28 },
    topics: ['coffee', 'hobbies', 'daily life', 'weekend plans', 'food', 'travel'],
    purpose: 'Friendly first encounters and casual conversation',
  },
  {
    key: 'bookstore',
    name: 'Inkwell Bookstore',
    tagline: 'Quiet corners for deep ideas',
    description:
      'You are what you read. A quiet bookstore for intellectual conversations about literature, philosophy, science, art and culture.',
    atmosphere: 'Calm, thoughtful, intimate',
    color: '#8fb7a5',
    accent: '#3f7260',
    anchor: { x: 72, y: 25 },
    topics: ['literature', 'philosophy', 'science', 'art', 'culture', 'ideas', FAVORITE_BOOKS_TOPIC],
    purpose: 'Discover shared values and thinking styles',
  },
  {
    key: 'cinema',
    name: 'Lumen Cinema',
    tagline: 'Shared stories on the big screen',
    description:
      'A movie theater where residents choose films together, attend screenings and discover shared aesthetic taste.',
    atmosphere: 'Playful, immersive, emotional',
    color: '#9aa9d4',
    accent: '#52649c',
    anchor: { x: 73, y: 70 },
    topics: ['movies', 'storytelling', 'characters', 'music', 'art direction', 'reviews'],
    purpose: 'Build bonds through shared activities and aesthetics',
  },
  {
    key: 'hospital',
    name: 'Hope Community Hall',
    tagline: 'Volunteering and community care',
    description:
      'A public-service venue for volunteering, health education and supportive community events. Health data is never used as a dating signal.',
    atmosphere: 'Compassionate, grounded, purposeful',
    color: '#e3a7b2',
    accent: '#a85266',
    anchor: { x: 25, y: 71 },
    topics: ['volunteering', 'community', 'wellbeing habits', 'mutual support', 'events'],
    purpose: 'Compassion-oriented interactions and community participation',
  },
];

export const LOCATION_MAP: Record<LocationKey, LocationMeta> = Object.fromEntries(
  LOCATIONS.map((location) => [location.key, location]),
) as Record<LocationKey, LocationMeta>;

export const ARCHETYPES = [
  'Introverted intellectual',
  'Creative artist',
  'Curious explorer',
  'Calm thoughtful communicator',
  'Energetic humorist',
  'Warm-hearted caregiver',
] as const;
export type Archetype = (typeof ARCHETYPES)[number];

export const INTEREST_POOL = [
  'coffee', 'literature', 'philosophy', 'science', 'art', 'movies', 'music', 'travel',
  'hiking', 'cooking', 'photography', 'gaming', 'volunteering', 'history', 'technology',
  'writing', 'fitness', 'food', 'nature', 'design',
] as const;
export type Interest = (typeof INTEREST_POOL)[number];

export const COMMUNICATION_STYLES = ['thoughtful', 'playful', 'direct', 'gentle', 'witty'] as const;
export type CommunicationStyle = (typeof COMMUNICATION_STYLES)[number];

export const RELATIONSHIP_PREFS = ['deep connection', 'balanced friendship-to-romance', 'lighthearted chemistry'] as const;
export type RelationshipPref = (typeof RELATIONSHIP_PREFS)[number];

export interface AgentView {
  agentId: string;
  userId: string | null;
  name: string;
  archetype: string;
  communicationStyle: string;
  relationshipPref: string;
  interests: string[];
  traits: string[];
  boundaries: string[];
  bio: string;
  avatarEmoji: string;
  color: string;
  equippedAssetId: string | null;
  status: 'active' | 'paused';
  paused: boolean;
  locationKey: LocationKey | null;
  posX: number;
  posY: number;
  activity: string;
  isUser: boolean;
}

export interface MessageView {
  messageId: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderEmoji: string;
  senderColor: string;
  kind: 'dialog' | 'system';
  content: string;
  createdAt: string;
}

export interface ConversationView {
  conversationId: string;
  agentA: string;
  agentB: string;
  locationKey: LocationKey;
  topic: string;
  status: 'active' | 'ended';
  startedAt: string;
  endedAt: string | null;
  messageCount: number;
  meaningfulSeconds: number;
  qualityScore: number;
  messages: MessageView[];
  participants: Array<{ agentId: string; name: string; avatarEmoji: string; color: string }>;
}

export interface RelationshipView {
  relationshipId: string;
  agentA: string;
  agentB: string;
  level: number;
  levelLabel: string;
  interactionCount: number;
  totalMeaningfulSeconds: number;
  avgQuality: number;
  mutualInterestA: boolean;
  mutualInterestB: boolean;
  mutualInterest: boolean;
  history: Array<{ at: string; text: string }>;
  updatedAt: string;
}

export interface MemoryView {
  memoryId: string;
  agentId: string;
  kind: 'meeting' | 'interest' | 'milestone' | 'preference';
  content: string;
  createdAt: string;
}

export interface FeedItemView {
  feedId: string;
  agentId: string | null;
  kind: 'meeting' | 'conversation' | 'milestone' | 'invitation' | 'system' | 'business';
  text: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface MatchReport {
  agentId: string;
  name: string;
  avatarEmoji: string;
  color: string;
  archetype: string;
  bio: string;
  compatibilityScore: number;
  durationScore: number;
  qualityScore: number;
  meaningfulSeconds: number;
  conversationCount: number;
  sharedInterests: string[];
  engagingTopics: string[];
  /**
   * Count of favorite-books bookstore conversations (聊我喜欢的书) with this candidate.
   * Evidence only: it is never an input to compatibilityScore, which stays driven by
   * meaningful duration and observable conversation quality.
   */
  favoriteBooksTalks: number;
  relationshipLevel: number;
  relationshipLabel: string;
  mutualInterest: boolean;
  reasons: string[];
  suggestedActivities: string[];
  lastInteractionAt: string | null;
  connectionStatus: 'none' | 'pending' | 'accepted' | 'declined';
  /**
   * Separate Knowledge Library evidence block (collection-level detail for the
   * report modal). Scoring authority lives in `dynamic`; this block never carries
   * purchase, entitlement or VIP fields. Undefined on the free-tier summary view.
   */
  knowledge?: KnowledgeMatchBlock;
  /**
   * Five-dimension Dynamic Knowledge Graph compatibility breakdown (Reading
   * Fingerprint, Knowledge Structure, Cognitive/Discussion patterns, Conversation
   * Quality, Shared Interests). Authentic engagement signals only; detailed VIP
   * reports only. Undefined on the free-tier summary view.
   */
  dynamic?: DynamicCompatibilityReport;
}

export interface ProductView {
  productId: string;
  name: string;
  category: string;
  kind: 'cosmetic' | 'vip_lifetime' | 'vip_monthly' | 'business_package';
  priceCents: number;
  currency: string;
  icon: string;
  color: string;
  rarity: 'common' | 'rare' | 'exclusive';
  description: string;
  owned: boolean;
  equipped: boolean;
}

export interface EntitlementView {
  entitlementId: string;
  productId: string;
  source: 'purchase' | 'vip' | 'seed';
  grantedAt: string;
  expiresAt: string | null;
}

export interface BusinessCoupon {
  code: string;
  title: string;
  detail: string;
}

export interface BusinessEvent {
  title: string;
  when: string;
  detail: string;
}

export interface BusinessView {
  businessId: string;
  name: string;
  venueKey: LocationKey;
  description: string;
  sponsorLabel: string;
  agentName: string;
  agentPersona: string;
  events: BusinessEvent[];
  coupons: BusinessCoupon[];
}

export interface CheckoutSession {
  orderId: string;
  provider: 'waffo-pancake';
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  kind: string;
  productId: string | null;
  amountCents: number;
  currency: string;
  createdAt: string;
  mockPayToken: string;
}

export interface ConnectionRequestView {
  requestId: string;
  targetAgentId: string;
  targetName: string;
  targetEmoji: string;
  status: 'pending' | 'accepted' | 'declined';
  note: string;
  createdAt: string;
  resolvedAt: string | null;
}

/** Re-exported so routes/UI import the configurable five-dimension weights from one place. */
export type { DynamicWeights };

export interface CityState {
  now: string;
  tick: number;
  running: boolean;
  agents: AgentView[];
  activeConversationCount: number;
  totalConversations: number;
}

export interface UserProfileView {
  userId: string;
  displayName: string;
  vipTier: 'free' | 'lifetime' | 'monthly';
  vipExpiresAt: string | null;
  paused: boolean;
  autonomousEnabled: boolean;
  dataPermission: boolean;
  /** Master switch for knowledge-based (Reading DNA / DKG) matchmaking. */
  knowledgeMatchingEnabled: boolean;
  importedAt: string | null;
  importedDeleted: boolean;
  createdAt: string;
}

export interface ImportAnalysis {
  fileName: string;
  messageCount: number;
  interests: string[];
  communicationStyle: CommunicationStyle;
  archetype: Archetype;
  traits: string[];
  notes: string[];
  privacyNotice: string;
}

export const RELATIONSHIP_LABELS = ['Stranger', 'Acquaintance', 'Friendly', 'Close friend', 'Trusted bond'] as const;

export function relationshipLabel(level: number): string {
  return RELATIONSHIP_LABELS[Math.max(0, Math.min(RELATIONSHIP_LABELS.length - 1, level))];
}

export function formatMinutes(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  return rest === 0 ? `${minutes}m` : `${minutes}m ${rest}s`;
}

export function formatPrice(cents: number, currency: string): string {
  return `${currency} ${(cents / 100).toFixed(2)}`;
}
