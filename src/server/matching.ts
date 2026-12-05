// ABOUTME: Five-dimension Dynamic Knowledge Graph compatibility engine.
// Overall score = Reading Fingerprint + Knowledge Structure + Cognitive/Discussion
// patterns + Conversation Quality + Shared Interests, with configurable outer
// weights. Every library-backed dimension consumes authentic engagement only:
// the snapshot input type has no purchase, entitlement or VIP field, passive
// library events weigh zero, and knowledge matching can be switched off per user.

import type { DynamicWeights } from '../contracts/domain';
import { FAVORITE_BOOKS_TOPIC, formatMinutes, relationshipLabel } from '../contracts/domain';
import type { KnowledgeMatchBlock } from '../contracts/library';
import {
  scoreDynamicCompatibility,
  type AgentGraphSnapshot,
  type DynamicCompatibilityReport,
} from '../contracts/knowledge-graph';
import type { AgentRow } from './agent-repo';
import { getRelationship, latestConnectionStatus, listConversationsBetween } from './social-repo';
import { durationScore } from './conversation-engine';
import { getAgentGraphSnapshot } from './knowledge-graph-repo';
import { LOCAL_USER_ID } from './agent-repo';
import { nowIso, type Db } from './util';

const ACTIVITY_BY_INTEREST: Record<string, string> = {
  coffee: 'Try a weekend coffee tasting at a local café',
  cooking: 'Book a hands-on cooking class for two',
  food: 'Explore a neighborhood food market together',
  literature: 'Attend a book reading or poetry night',
  writing: 'Visit a quiet library and swap favorite passages',
  philosophy: 'Join a philosophy café discussion evening',
  science: 'Spend an afternoon at a science museum',
  history: 'Wander a local history museum or heritage walk',
  art: 'Browse a gallery opening and compare impressions',
  design: 'Visit a design market or independent studio tour',
  movies: 'Catch an indie film screening and review it afterward',
  music: 'Go to a small live music night',
  photography: 'Take a photo walk through an old quarter',
  travel: 'Plan a one-day trip to a nearby town',
  hiking: 'Join a gentle group hike with a picnic stop',
  nature: 'Spend a morning in a botanical garden',
  fitness: 'Try a partner-friendly outdoor workout class',
  volunteering: 'Sign up for a community volunteering morning',
  gaming: 'Pick a board-game café night',
  technology: 'Visit a tech exhibit or maker fair',
};

const DEFAULT_ACTIVITY = 'Take an unhurried walk and find a favorite local spot together';
const BOOKSTORE_ACTIVITY = 'Browse the Inkwell Bookstore discipline sections together and compare notes';
const READING_CLUB_ACTIVITY = 'Attend an interdisciplinary reading club and discuss one shared chapter';

export interface MatchEngineOptions {
  weights: DynamicWeights;
  detailed: boolean;
  /** False when the user revoked data permission or switched knowledge matching off. */
  knowledgeMatchingEnabled: boolean;
}

export interface MatchListResult {
  weights: DynamicWeights;
  detailed: boolean;
  knowledgeMatchingEnabled: boolean;
  reports: MatchReportLike[];
}

/** Structural subset of domain.MatchReport that this engine populates. */
export interface MatchReportLike {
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
  favoriteBooksTalks: number;
  relationshipLevel: number;
  relationshipLabel: string;
  mutualInterest: boolean;
  reasons: string[];
  suggestedActivities: string[];
  lastInteractionAt: string | null;
  connectionStatus: 'none' | 'pending' | 'accepted' | 'declined';
  dynamic?: DynamicCompatibilityReport;
  knowledge?: KnowledgeMatchBlock;
}

function suggestedActivities(sharedInterests: string[], dynamic: DynamicCompatibilityReport | undefined): string[] {
  const suggestions: string[] = [];
  for (const interest of sharedInterests) {
    const activity = ACTIVITY_BY_INTEREST[interest];
    if (activity && !suggestions.includes(activity)) suggestions.push(activity);
  }
  if (dynamic && dynamic.knowledgeDimensionsActive) {
    if (dynamic.bridgeConcepts.length > 0 || dynamic.complementaryDisciplineIds.length > 0) {
      suggestions.push(READING_CLUB_ACTIVITY);
    }
    if (dynamic.sharedDisciplineIds.length > 0 || dynamic.sharedActiveBookIds.length > 0) {
      suggestions.push(BOOKSTORE_ACTIVITY);
    }
  }
  if (suggestions.length < 2) suggestions.push(DEFAULT_ACTIVITY);
  return suggestions.slice(0, 4);
}

function pluralize(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural;
}

function knowledgeReasons(report: DynamicCompatibilityReport): string[] {
  const reasons: string[] = [];
  if (!report.knowledgeDimensionsActive) {
    reasons.push('Knowledge-based matching is switched off; ranking uses conversation and lifestyle evidence only.');
    return reasons;
  }
  const sharedDisciplines = report.sharedDisciplineIds.length;
  if (sharedDisciplines > 0) {
    reasons.push(
      `Reading fingerprints overlap across ${sharedDisciplines} ${pluralize(sharedDisciplines, 'academic discipline', 'academic disciplines')}`,
    );
  }
  const bridges = report.bridgeConcepts.length;
  if (bridges > 0) {
    reasons.push(
      `Complementary knowledge backgrounds bridged by ${bridges} shared ${pluralize(bridges, 'concept', 'concepts')}`,
    );
  }
  const discussionCount = report.evidence.discussionCount;
  if (discussionCount > 0) {
    reasons.push(
      `Book discussions show curiosity and openness across ${discussionCount} ${pluralize(discussionCount, 'cross-disciplinary exchange', 'cross-disciplinary exchanges')}`,
    );
  }
  reasons.push(`Intellectual fit: ${report.matchType}`);
  return reasons;
}

export function buildMatchReports(
  db: Db,
  userAgent: AgentRow,
  allAgents: AgentRow[],
  options: MatchEngineOptions,
): MatchListResult {
  const now = nowIso();
  // Build each DKG snapshot once and reuse it across every pair comparison.
  const snapshots = new Map<string, AgentGraphSnapshot>();
  const snapshotFor = (agent: AgentRow): AgentGraphSnapshot => {
    const cached = snapshots.get(agent.agentId);
    if (cached) return cached;
    const snapshot = getAgentGraphSnapshot(db, agent.agentId, now, agent.interests);
    snapshots.set(agent.agentId, snapshot);
    return snapshot;
  };
  const userSnapshot = snapshotFor(userAgent);

  const reports: MatchReportLike[] = [];
  for (const candidate of allAgents) {
    if (candidate.agentId === userAgent.agentId) continue;
    const conversations = listConversationsBetween(db, userAgent.agentId, candidate.agentId);
    const ended = conversations.filter((conversation) => conversation.status === 'ended');
    const totalSeconds = ended.reduce((sum, conversation) => sum + conversation.meaningfulSeconds, 0);
    const weightedQualityTotal = ended.reduce(
      (sum, conversation) => sum + conversation.qualityScore * Math.max(1, conversation.messageCount),
      0,
    );
    const weightTotal = ended.reduce((sum, conversation) => sum + Math.max(1, conversation.messageCount), 0);
    const qualityScore = weightTotal > 0 ? weightedQualityTotal / weightTotal : 0;
    const duration = durationScore(totalSeconds);
    const distinctTopicCount = new Set(
      conversations.map((conversation) => conversation.topic).filter((topic) => topic.length > 0),
    ).size;

    const candidateSnapshot = snapshotFor(candidate);
    const dynamic = scoreDynamicCompatibility(userSnapshot, candidateSnapshot, {
      durationScore: duration,
      qualityScore,
      conversationCount: conversations.length,
      distinctTopicCount,
    }, {
      knowledgeMatchingEnabled: options.knowledgeMatchingEnabled,
      weights: options.weights,
    });
    const compatibilityScore = dynamic.overallScore;

    const sharedInterests = userAgent.interests.filter((interest) => candidate.interests.includes(interest));
    const topicCounts = new Map<string, number>();
    for (const conversation of conversations) {
      if (!conversation.topic) continue;
      topicCounts.set(conversation.topic, (topicCounts.get(conversation.topic) ?? 0) + 1);
    }
    const engagingTopics = [...topicCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([topic]) => topic);
    // Player-initiated bookstore talks (聊我喜欢的书) stay explicit matchmaking evidence.
    const favoriteBooksTalks = conversations
      .filter((conversation) => conversation.topic === FAVORITE_BOOKS_TOPIC).length;

    const relationship = getRelationship(db, userAgent.agentId, candidate.agentId);
    const relationshipLevel = relationship?.level ?? 0;
    const mutualInterest = relationship
      ? (relationship.agentA === userAgent.agentId ? relationship.mutualInterestA : relationship.mutualInterestB)
        && (relationship.agentB === userAgent.agentId ? relationship.mutualInterestB : relationship.mutualInterestA)
      : false;
    const lastInteractionAt = conversations.length > 0
      ? conversations.map((conversation) => conversation.lastMessageAt).sort().at(-1) ?? null
      : null;
    const connectionStatus = latestConnectionStatus(db, LOCAL_USER_ID, candidate.agentId);

    const reasons: string[] = [];
    if (ended.length > 0) {
      reasons.push(`${ended.length} meaningful conversation${ended.length === 1 ? '' : 's'} totaling ${formatMinutes(totalSeconds)} of engaged exchange`);
    }
    if (sharedInterests.length > 0) reasons.push(`Shared interests: ${sharedInterests.join(', ')}`);
    if (mutualInterest) reasons.push('Both Virtual Me avatars signaled mutual interest in continuing to meet');
    if (qualityScore > 0) reasons.push(`Conversation quality score ${Math.round(qualityScore * 100)}/100 across depth, reciprocity and continuity`);
    if (relationshipLevel > 0) reasons.push(`Relationship developed to “${relationshipLabel(relationshipLevel)}” through repeated contact`);
    if (engagingTopics.length > 0) reasons.push(`Most engaging topics: ${engagingTopics.join(', ')}`);
    if (favoriteBooksTalks > 0) {
      reasons.push(`Favorite-books chats at the bookstore: ${favoriteBooksTalks} conversation${favoriteBooksTalks === 1 ? '' : 's'} about books you love`);
    }
    if (options.detailed) reasons.push(...knowledgeReasons(dynamic));
    if (reasons.length === 0) reasons.push('No conversations yet — the matching report will fill in as your Virtual Me explores the city');

    reports.push({
      agentId: candidate.agentId,
      name: candidate.name,
      avatarEmoji: candidate.avatarEmoji,
      color: candidate.color,
      archetype: candidate.archetype,
      bio: candidate.bio,
      compatibilityScore,
      durationScore: options.detailed ? Math.round(duration * 100) : 0,
      qualityScore: options.detailed ? Math.round(qualityScore * 100) : 0,
      meaningfulSeconds: totalSeconds,
      conversationCount: conversations.length,
      sharedInterests,
      engagingTopics,
      favoriteBooksTalks,
      relationshipLevel,
      relationshipLabel: relationshipLabel(relationshipLevel),
      mutualInterest,
      reasons: options.detailed ? reasons : [],
      suggestedActivities: options.detailed ? suggestedActivities(sharedInterests, options.detailed ? dynamic : undefined) : [],
      lastInteractionAt,
      connectionStatus,
      dynamic: options.detailed ? dynamic : undefined,
    });
  }
  reports.sort((a, b) => b.compatibilityScore - a.compatibilityScore || b.meaningfulSeconds - a.meaningfulSeconds);
  return {
    weights: options.weights,
    detailed: options.detailed,
    knowledgeMatchingEnabled: options.knowledgeMatchingEnabled,
    reports,
  };
}
