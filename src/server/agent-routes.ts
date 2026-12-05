// ABOUTME: Onboarding, digital twin lifecycle, privacy controls and memory management.

import type { WorkbenchServer } from '../../sdk/runtime.mjs';
import type { AgentView, ImportAnalysis, MemoryView, UserProfileView } from '../contracts/domain';
import {
  guardAgentCreate, guardAgentPatch, guardImportAnalyze, isBoolean, isRecord,
} from '../contracts/guards';
import {
  LOCAL_USER_ID, clearMemories, clearImportedData, getAgent, getSetting, getUserAgent, insertAgent,
  listMemories, markImportedAt, patchAgent, setAgentPaused, setSetting, toAgentView, updateUserBooleans,
} from './agent-repo';
import { analyzeChatHistory } from './import-analysis';
import { resolveVipStatus } from './payments';
import { createId, nowIso } from './util';
import { badRequest, conflict, notFound, register, requireUser, requireUserAgent } from './route-helpers';
import type { SimulationEngine } from './simulation';

export function registerAgentRoutes(app: WorkbenchServer, engine: SimulationEngine): void {
  register(app, 'GET', '/api/me', ({ database }) => {
    const user = requireUser(database);
    const vip = resolveVipStatus(database, user);
    const profile: UserProfileView = {
      userId: user.userId,
      displayName: user.displayName,
      vipTier: vip.tier,
      vipExpiresAt: vip.expiresAt,
      paused: user.paused,
      autonomousEnabled: user.autonomousEnabled,
      dataPermission: user.dataPermission,
      knowledgeMatchingEnabled: getSetting<boolean>(database, 'knowledge_matching_enabled', true),
      importedAt: user.importedAt,
      importedDeleted: user.importedDeleted,
      createdAt: user.createdAt,
    };
    const agentRow = getUserAgent(database);
    const agent: AgentView | null = agentRow ? toAgentView(agentRow, null) : null;
    return { user: profile, agent };
  });

  register(app, 'POST', '/api/agents/import/analyze', ({ database, body }) => {
    requireUser(database);
    const input = guardImportAnalyze(body);
    if (!input) throw badRequest('Provide a file name and at least 20 characters of exported chat text.');
    const analysis: ImportAnalysis = analyzeChatHistory(input.fileName, input.content);
    return analysis;
  });

  register(app, 'POST', '/api/agents', async ({ database, body }) => {
    const user = requireUser(database);
    const existing = getUserAgent(database);
    if (existing) throw conflict('Your Virtual Me already exists. Edit it instead of creating another.');
    const input = guardAgentCreate(body);
    if (!input) throw badRequest('Invalid Virtual Me profile. Check name, archetype, style and interests.');
    const agentId = createId('agent');
    insertAgent(database, {
      agentId,
      userId: LOCAL_USER_ID,
      name: input.name,
      archetype: input.archetype,
      communicationStyle: input.communicationStyle,
      relationshipPref: input.relationshipPref,
      interests: input.interests,
      traits: input.traits,
      boundaries: input.boundaries,
      bio: input.bio,
      avatarEmoji: input.avatarEmoji,
      color: input.color,
      locationKey: null,
      posX: 50,
      posY: 48,
      createdAt: nowIso(),
    });
    if (isRecord(body) && isBoolean(body.imported) && body.imported) markImportedAt(database, nowIso());
    const created = getAgent(database, agentId);
    if (!created) throw notFound('Your new Virtual Me could not be loaded after creation.');
    await engine.welcomeBackfill(created);
    return { agent: toAgentView(created, 'Settling into the city') };
  });

  register(app, 'PATCH', '/api/agents/:id', ({ database, params, body }) => {
    const owner = requireUserAgent(database);
    if (params.id !== owner.agentId) throw notFound('Only your own Virtual Me can be edited here.');
    const patch = guardAgentPatch(body);
    if (!patch) throw badRequest('Invalid customization payload.');
    patchAgent(database, owner.agentId, patch);
    const updated = getAgent(database, owner.agentId);
    if (!updated) throw notFound('The updated Virtual Me could not be loaded.');
    return { agent: toAgentView(updated, null) };
  });

  register(app, 'POST', '/api/agents/:id/pause', ({ database, params, body }) => {
    const owner = requireUserAgent(database);
    if (params.id !== owner.agentId) throw notFound('Only your own Virtual Me can be paused here.');
    if (!isRecord(body) || !isBoolean(body.paused)) throw badRequest('Body must be { "paused": boolean }.');
    setAgentPaused(database, owner.agentId, body.paused);
    return { paused: body.paused };
  });

  register(app, 'POST', '/api/me/autonomous', ({ database, body }) => {
    requireUser(database);
    if (!isRecord(body) || !isBoolean(body.enabled)) throw badRequest('Body must be { "enabled": boolean }.');
    updateUserBooleans(database, { autonomousEnabled: body.enabled });
    return { autonomousEnabled: body.enabled };
  });

  register(app, 'POST', '/api/me/data-permission', ({ database, body }) => {
    const user = requireUser(database);
    if (!isRecord(body) || !isBoolean(body.enabled)) throw badRequest('Body must be { "enabled": boolean }.');
    updateUserBooleans(database, { dataPermission: body.enabled });
    if (!body.enabled) {
      // Revoking permission removes derived memories and import metadata immediately.
      const twin = getUserAgent(database);
      if (twin) clearMemories(database, twin.agentId);
      clearImportedData(database);
    }
    return { dataPermission: body.enabled };
  });

  register(app, 'POST', '/api/me/knowledge-matching', ({ database, body }) => {
    requireUser(database);
    if (!isRecord(body) || !isBoolean(body.enabled)) throw badRequest('Body must be { "enabled": boolean }.');
    setSetting(database, 'knowledge_matching_enabled', body.enabled);
    return { knowledgeMatchingEnabled: body.enabled };
  });

  register(app, 'DELETE', '/api/me/imported-data', ({ database }) => {
    requireUser(database);
    clearImportedData(database);
    const twin = getUserAgent(database);
    if (twin) clearMemories(database, twin.agentId);
    return { deleted: true };
  });

  register(app, 'GET', '/api/agents/:id/memories', ({ database, params }) => {
    const owner = requireUserAgent(database);
    if (params.id !== owner.agentId) throw notFound('Memory access is limited to your own Virtual Me.');
    const memories: MemoryView[] = listMemories(database, owner.agentId);
    return { memories };
  });

  register(app, 'DELETE', '/api/agents/:id/memories', ({ database, params }) => {
    const owner = requireUserAgent(database);
    if (params.id !== owner.agentId) throw notFound('Memory access is limited to your own Virtual Me.');
    clearMemories(database, owner.agentId);
    return { cleared: true };
  });
}
