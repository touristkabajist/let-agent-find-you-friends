// ABOUTME: Romantic compatibility engine. Duration rewards meaningful time only;
// quality comes from observable conversation features. Weights are configurable server-side.

import type { CompatibilityWeights, MatchReport } from '../contracts/domain';
import { FAVORITE_BOOKS_TOPIC, formatMinutes, relationshipLabel } from '../contracts/domain';
import type { AgentRow } from './agent-repo';
import { getRelationship, latestConnectionStatus, listConversationsBetween } from './social-repo';
import { durationScore } from './conversation-engine';
import { LOCAL_USER_ID } from './agent-repo';
import { type Db } from './util';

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

function suggestedActivities(sharedInterests: string[]): string[] {
  const suggestions: string[] = [];
  for (const interest of sharedInterests) {
    const activity = ACTIVITY_BY_INTEREST[interest];
    if (activity && !suggestions.includes(activity)) suggestions.push(activity);
  }
  if (suggestions.length < 2) suggestions.push(DEFAULT_ACTIVITY);
  return suggestions.slice(0, 4);
}

export interface MatchListResult {
  weights: CompatibilityWeights;
  detailed: boolean;
  reports: MatchReport[];
}

export function buildMatchReports(
  db: Db,
  userAgent: AgentRow,
  allAgents: AgentRow[],
  weights: CompatibilityWeights,
  detailed: boolean,
): MatchListResult {
  const reports: MatchReport[] = [];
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
    const compatibility = weights.durationWeight * duration + weights.qualityWeight * qualityScore;
    const compatibilityScore = Math.round(compatibility * 100);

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
    // Player-initiated bookstore talks (聊我喜欢的书) are surfaced as explicit
    // matchmaking evidence. The weighted compatibility formula itself is unchanged:
    // conversation evidence only, never bookshelf ownership or purchases.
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
    if (reasons.length === 0) reasons.push('No conversations yet — the matching report will fill in as your Virtual Me explores the city');

    reports.push({
      agentId: candidate.agentId,
      name: candidate.name,
      avatarEmoji: candidate.avatarEmoji,
      color: candidate.color,
      archetype: candidate.archetype,
      bio: candidate.bio,
      compatibilityScore,
      durationScore: detailed ? Math.round(duration * 100) : 0,
      qualityScore: detailed ? Math.round(qualityScore * 100) : 0,
      meaningfulSeconds: totalSeconds,
      conversationCount: conversations.length,
      sharedInterests,
      engagingTopics,
      favoriteBooksTalks,
      relationshipLevel,
      relationshipLabel: relationshipLabel(relationshipLevel),
      mutualInterest,
      reasons: detailed ? reasons : [],
      suggestedActivities: detailed ? suggestedActivities(sharedInterests) : [],
      lastInteractionAt,
      connectionStatus,
    });
  }
  reports.sort((a, b) => b.compatibilityScore - a.compatibilityScore || b.meaningfulSeconds - a.meaningfulSeconds);
  return { weights, detailed, reports };
}
