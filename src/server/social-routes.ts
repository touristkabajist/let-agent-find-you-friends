// ABOUTME: Matchmaking reports, conversation history, relationships and human connection decisions.

import type { WorkbenchServer } from '../../sdk/runtime.mjs';
import type {
  ConnectionRequestView, ConversationView, DynamicWeights, MessageView, RelationshipView,
} from '../contracts/domain';
import { DEFAULT_DYNAMIC_WEIGHTS } from '../contracts/knowledge-graph';
import { guardConnectionRequest, guardDynamicWeights, guardId, isBoolean, isRecord } from '../contracts/guards';
import { getAgent, getLocalUser, getSetting, listAgents, setSetting } from './agent-repo';
import {
  createConnectionRequest, getConnectionRequest, getConversation, listConnectionRequests,
  listConversationsBetween, listMessages, listRelationshipsFor, resolveConnectionRequest,
  toConversationView, toRelationshipView,
} from './social-repo';
import { buildMatchReports } from './matching';
import { buildKnowledgeBlock } from './knowledge-match';
import { resolveVipStatus } from './payments';
import { createId, nowIso } from './util';
import { badRequest, notFound, register, requireUser, requireUserAgent } from './route-helpers';

const SETTING_DYNAMIC_WEIGHTS = 'dynamic_compatibility_weights';
const SETTING_KNOWLEDGE_MATCHING = 'knowledge_matching_enabled';

export function registerSocialRoutes(app: WorkbenchServer): void {
  register(app, 'GET', '/api/matches', ({ database }) => {
    const user = requireUser(database);
    const twin = requireUserAgent(database);
    const weights = getSetting<DynamicWeights>(database, SETTING_DYNAMIC_WEIGHTS, DEFAULT_DYNAMIC_WEIGHTS);
    // Knowledge dimensions require both the per-user switch and the global data
    // permission; revoking either one degrades the engine to conversation + lifestyle.
    const knowledgeSwitch = getSetting<boolean>(database, SETTING_KNOWLEDGE_MATCHING, true);
    const localUser = getLocalUser(database);
    const knowledgeMatchingEnabled = knowledgeSwitch && (localUser?.dataPermission ?? true);
    const vip = resolveVipStatus(database, user);
    const all = listAgents(database);
    const result = buildMatchReports(database, twin, all, {
      weights,
      detailed: vip.tier !== 'free',
      knowledgeMatchingEnabled,
    });
    if (result.detailed) {
      // Collection-level library evidence for the report modal; the integrated
      // compatibilityScore above is computed by the DKG engine from authentic signals.
      for (const report of result.reports) {
        report.knowledge = buildKnowledgeBlock(database, twin.agentId, report.agentId);
      }
    }
    return result;
  });

  register(app, 'GET', '/api/agents/:id/conversations', ({ database, params }) => {
    const twin = requireUserAgent(database);
    const targetId = guardId(params.id);
    if (!targetId) throw badRequest('Invalid agent id.');
    const target = getAgent(database, targetId);
    if (!target) throw notFound('That resident does not exist.');
    const rows = listAgents(database);
    const byId = new Map(rows.map((row) => [row.agentId, row]));
    const conversations: ConversationView[] = listConversationsBetween(database, twin.agentId, targetId)
      .map((conversation) => toConversationView(
        conversation,
        listMessages(database, conversation.conversationId),
        byId,
      ));
    return { agent: { agentId: target.agentId, name: target.name, avatarEmoji: target.avatarEmoji, color: target.color }, conversations };
  });

  register(app, 'GET', '/api/conversations/:id/messages', ({ database, params }) => {
    const conversationId = guardId(params.id);
    if (!conversationId) throw badRequest('Invalid conversation id.');
    const conversation = getConversation(database, conversationId);
    if (!conversation) throw notFound('Conversation not found.');
    const byId = new Map(listAgents(database).map((row) => [row.agentId, row]));
    const messages: MessageView[] = listMessages(database, conversationId).map((message) => {
      const agent = byId.get(message.senderId);
      return {
        messageId: message.messageId,
        conversationId: message.conversationId,
        senderId: message.senderId,
        senderName: agent?.name ?? 'System',
        senderEmoji: agent?.avatarEmoji ?? '🤖',
        senderColor: agent?.color ?? '#7a8a99',
        kind: message.kind,
        content: message.content,
        createdAt: message.createdAt,
      };
    });
    return { conversationId, messages };
  });

  register(app, 'GET', '/api/relationships', ({ database }) => {
    const twin = requireUserAgent(database);
    const views: RelationshipView[] = listRelationshipsFor(database, twin.agentId).map(toRelationshipView);
    return { relationships: views };
  });

  register(app, 'POST', '/api/connections', ({ database, body }) => {
    const user = requireUser(database);
    requireUserAgent(database);
    const input = guardConnectionRequest(body);
    if (!input) throw badRequest('Provide a target agent id and an optional note.');
    const target = getAgent(database, input.targetAgentId);
    if (!target) throw notFound('That resident does not exist.');
    const requestId = createId('req');
    createConnectionRequest(database, {
      requestId,
      requesterUserId: user.userId,
      targetAgentId: input.targetAgentId,
      note: input.note,
      createdAt: nowIso(),
    });
    return toRequestView(database, requestId);
  });

  register(app, 'GET', '/api/connections', ({ database }) => {
    const user = requireUser(database);
    return { requests: listConnectionRequests(database, user.userId).map((row) => decorateRequest(database, row)) };
  });

  register(app, 'POST', '/api/connections/:id/simulate-response', ({ database, params, body }) => {
    requireUser(database);
    const requestId = guardId(params.id);
    if (!requestId) throw badRequest('Invalid request id.');
    if (!isRecord(body) || !isBoolean(body.accept)) throw badRequest('Body must be { "accept": boolean }.');
    const existing = getConnectionRequest(database, requestId);
    if (!existing) throw notFound('Connection request not found.');
    if (existing.status !== 'pending') throw badRequest('This request has already been resolved.');
    resolveConnectionRequest(database, requestId, body.accept ? 'accepted' : 'declined', nowIso());
    return toRequestView(database, requestId);
  });

  register(app, 'GET', '/api/settings/weights', ({ database }) => {
    return { weights: getSetting<DynamicWeights>(database, SETTING_DYNAMIC_WEIGHTS, DEFAULT_DYNAMIC_WEIGHTS) };
  });

  register(app, 'PUT', '/api/settings/weights', ({ database, body }) => {
    const weights = guardDynamicWeights(body);
    if (!weights) throw badRequest('Weights must be five numbers in [0,1] that sum to 1.');
    setSetting(database, SETTING_DYNAMIC_WEIGHTS, weights);
    return { weights };
  });
}

function decorateRequest(
  database: Parameters<typeof getConnectionRequest>[0],
  row: NonNullable<ReturnType<typeof getConnectionRequest>>,
): ConnectionRequestView {
  const target = getAgent(database, row.targetAgentId);
  return {
    requestId: row.requestId,
    targetAgentId: row.targetAgentId,
    targetName: target?.name ?? 'Unknown resident',
    targetEmoji: target?.avatarEmoji ?? '🙂',
    status: row.status,
    note: row.note,
    createdAt: row.createdAt,
    resolvedAt: row.resolvedAt,
  };
}

function toRequestView(database: Parameters<typeof getConnectionRequest>[0], requestId: string): ConnectionRequestView {
  const row = getConnectionRequest(database, requestId);
  if (!row) throw notFound('Connection request could not be loaded.');
  return decorateRequest(database, row);
}
