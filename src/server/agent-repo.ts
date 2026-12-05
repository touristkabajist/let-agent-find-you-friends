// ABOUTME: Data access for users, digital twin agents, memories, feed and settings.

import type { AgentView, FeedItemView, MemoryView, UserProfileView } from '../contracts/domain.ts';
import type { MbtiResult, MbtiSource } from '../contracts/mbti.ts';
import {
  booleanColumn, integer, parseJsonArray, parseJsonGeneric, parseJsonRecord, real, text, textOrNull, type Db, type Row,
} from './util.ts';

export const LOCAL_USER_ID = 'u_local';

export interface UserRow {
  userId: string;
  displayName: string;
  vipTier: 'free' | 'lifetime' | 'monthly';
  createdAt: string;
  paused: boolean;
  autonomousEnabled: boolean;
  dataPermission: boolean;
  importedAt: string | null;
  importedDeleted: boolean;
}

export interface AgentRow {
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
  locationKey: string | null;
  posX: number;
  posY: number;
  createdAt: string;
}

export function getLocalUser(db: Db): UserRow | undefined {
  const row = db.prepare('SELECT * FROM users WHERE user_id = ?').get(LOCAL_USER_ID) as Row | undefined;
  return row ? mapUser(row) : undefined;
}

function mapUser(row: Row): UserRow {
  const tier = text(row, 'vip_tier');
  return {
    userId: text(row, 'user_id'),
    displayName: text(row, 'display_name'),
    vipTier: tier === 'lifetime' || tier === 'monthly' ? tier : 'free',
    createdAt: text(row, 'created_at'),
    paused: booleanColumn(row, 'paused'),
    autonomousEnabled: booleanColumn(row, 'autonomous_enabled'),
    dataPermission: booleanColumn(row, 'data_permission'),
    importedAt: textOrNull(row, 'imported_at'),
    importedDeleted: booleanColumn(row, 'imported_deleted'),
  };
}

export function toUserProfileView(
  row: UserRow,
  vipExpiresAt: string | null,
  knowledgeMatchingEnabled: boolean,
): UserProfileView {
  return { ...row, vipExpiresAt: vipExpiresAt, knowledgeMatchingEnabled };
}

export function insertUser(db: Db, user: UserRow): void {
  db.prepare(
    `INSERT INTO users(user_id, display_name, vip_tier, created_at, paused, autonomous_enabled,
      data_permission, imported_at, imported_deleted)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    user.userId, user.displayName, user.vipTier, user.createdAt,
    user.paused ? 1 : 0, user.autonomousEnabled ? 1 : 0, user.dataPermission ? 1 : 0,
    user.importedAt, user.importedDeleted ? 1 : 0,
  );
}

const USER_BOOLEAN_COLUMNS: Record<string, string> = {
  paused: 'paused',
  autonomousEnabled: 'autonomous_enabled',
  dataPermission: 'data_permission',
  importedDeleted: 'imported_deleted',
};

export function updateUserBooleans(db: Db, patch: Partial<Pick<UserRow, 'paused' | 'autonomousEnabled' | 'dataPermission' | 'importedDeleted'>>): void {
  for (const [key, column] of Object.entries(USER_BOOLEAN_COLUMNS)) {
    if (key in patch) {
      db.prepare(`UPDATE users SET ${column} = ? WHERE user_id = ?`).run(patch[key as keyof typeof patch] ? 1 : 0, LOCAL_USER_ID);
    }
  }
}

export function markImportedAt(db: Db, importedAt: string): void {
  db.prepare('UPDATE users SET imported_at = ?, imported_deleted = 0 WHERE user_id = ?').run(importedAt, LOCAL_USER_ID);
}

export function clearImportedData(db: Db): void {
  db.prepare('UPDATE users SET imported_at = NULL, imported_deleted = 1 WHERE user_id = ?').run(LOCAL_USER_ID);
}

export function setVipTier(db: Db, tier: UserRow['vipTier']): void {
  db.prepare('UPDATE users SET vip_tier = ? WHERE user_id = ?').run(tier, LOCAL_USER_ID);
}

export function listAgents(db: Db): AgentRow[] {
  const rows = db.prepare('SELECT * FROM agents ORDER BY created_at ASC').all() as Row[];
  return rows.map(mapAgent);
}

export function getAgent(db: Db, agentId: string): AgentRow | undefined {
  const row = db.prepare('SELECT * FROM agents WHERE agent_id = ?').get(agentId) as Row | undefined;
  return row ? mapAgent(row) : undefined;
}

export function getUserAgent(db: Db): AgentRow | undefined {
  const row = db.prepare('SELECT * FROM agents WHERE user_id = ?').get(LOCAL_USER_ID) as Row | undefined;
  return row ? mapAgent(row) : undefined;
}

function mapAgent(row: Row): AgentRow {
  return {
    agentId: text(row, 'agent_id'),
    userId: textOrNull(row, 'user_id'),
    name: text(row, 'name'),
    archetype: text(row, 'archetype'),
    communicationStyle: text(row, 'communication_style'),
    relationshipPref: text(row, 'relationship_pref'),
    interests: parseJsonArray(text(row, 'interests')),
    traits: parseJsonArray(text(row, 'traits')),
    boundaries: parseJsonArray(text(row, 'boundaries')),
    bio: text(row, 'bio'),
    avatarEmoji: text(row, 'avatar_emoji'),
    color: text(row, 'color'),
    equippedAssetId: textOrNull(row, 'equipped_asset_id'),
    status: text(row, 'status') === 'paused' ? 'paused' : 'active',
    paused: booleanColumn(row, 'paused'),
    locationKey: textOrNull(row, 'location_key'),
    posX: real(row, 'pos_x'),
    posY: real(row, 'pos_y'),
    createdAt: text(row, 'created_at'),
  };
}

export interface NewAgent {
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
  locationKey: string | null;
  posX: number;
  posY: number;
  createdAt: string;
}

export function insertAgent(db: Db, agent: NewAgent): void {
  db.prepare(
    `INSERT INTO agents(agent_id, user_id, name, archetype, communication_style, relationship_pref,
      interests, traits, boundaries, bio, avatar_emoji, color, equipped_asset_id, status, paused,
      location_key, pos_x, pos_y, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'active', 0, ?, ?, ?, ?)`,
  ).run(
    agent.agentId, agent.userId, agent.name, agent.archetype, agent.communicationStyle,
    agent.relationshipPref, JSON.stringify(agent.interests), JSON.stringify(agent.traits),
    JSON.stringify(agent.boundaries), agent.bio, agent.avatarEmoji, agent.color,
    agent.locationKey, agent.posX, agent.posY, agent.createdAt,
  );
}

const AGENT_PATCH_COLUMNS: Record<string, string> = {
  name: 'name',
  bio: 'bio',
  avatarEmoji: 'avatar_emoji',
  color: 'color',
  equippedAssetId: 'equipped_asset_id',
};

export function patchAgent(db: Db, agentId: string, patch: {
  name?: string; bio?: string; avatarEmoji?: string; color?: string;
  interests?: string[]; traits?: string[]; boundaries?: string[]; equippedAssetId?: string | null;
}): void {
  for (const [key, column] of Object.entries(AGENT_PATCH_COLUMNS)) {
    if (key in patch) {
      const value = patch[key as 'name'];
      db.prepare(`UPDATE agents SET ${column} = ? WHERE agent_id = ?`).run(value ?? null, agentId);
    }
  }
  if (patch.interests) db.prepare('UPDATE agents SET interests = ? WHERE agent_id = ?').run(JSON.stringify(patch.interests), agentId);
  if (patch.traits) db.prepare('UPDATE agents SET traits = ? WHERE agent_id = ?').run(JSON.stringify(patch.traits), agentId);
  if (patch.boundaries) db.prepare('UPDATE agents SET boundaries = ? WHERE agent_id = ?').run(JSON.stringify(patch.boundaries), agentId);
}

export function setAgentPosition(db: Db, agentId: string, posX: number, posY: number, locationKey: string | null): void {
  db.prepare('UPDATE agents SET pos_x = ?, pos_y = ?, location_key = ? WHERE agent_id = ?').run(posX, posY, locationKey, agentId);
}

export function setAgentPaused(db: Db, agentId: string, paused: boolean): void {
  db.prepare('UPDATE agents SET paused = ?, status = ? WHERE agent_id = ?').run(paused ? 1 : 0, paused ? 'paused' : 'active', agentId);
}

export function toAgentView(row: AgentRow, activity: string | null): AgentView {
  return {
    agentId: row.agentId,
    userId: row.userId,
    name: row.name,
    archetype: row.archetype,
    communicationStyle: row.communicationStyle,
    relationshipPref: row.relationshipPref,
    interests: row.interests,
    traits: row.traits,
    boundaries: row.boundaries,
    bio: row.bio,
    avatarEmoji: row.avatarEmoji,
    color: row.color,
    equippedAssetId: row.equippedAssetId,
    status: row.status,
    paused: row.paused,
    locationKey: row.locationKey as AgentView['locationKey'],
    posX: row.posX,
    posY: row.posY,
    activity: activity ?? 'Exploring the city',
    isUser: row.userId === LOCAL_USER_ID,
  };
}

export function addMemory(db: Db, agentId: string, kind: MemoryView['kind'], content: string, createdAt: string): void {
  db.prepare('INSERT INTO agent_memories(memory_id, agent_id, kind, content, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(`mem_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`, agentId, kind, content.slice(0, 400), createdAt);
}

export function listMemories(db: Db, agentId: string): MemoryView[] {
  const rows = db.prepare('SELECT * FROM agent_memories WHERE agent_id = ? ORDER BY created_at DESC LIMIT 100').all(agentId) as Row[];
  return rows.map((row) => ({
    memoryId: text(row, 'memory_id'),
    agentId: text(row, 'agent_id'),
    kind: text(row, 'kind') as MemoryView['kind'],
    content: text(row, 'content'),
    createdAt: text(row, 'created_at'),
  }));
}

export function clearMemories(db: Db, agentId: string): void {
  db.prepare('DELETE FROM agent_memories WHERE agent_id = ?').run(agentId);
}

export function addFeed(db: Db, item: { agentId: string | null; kind: FeedItemView['kind']; text: string; meta?: Record<string, unknown>; createdAt: string }): void {
  db.prepare('INSERT INTO activity_feed(feed_id, agent_id, kind, text, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(`feed_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`, item.agentId, item.kind, item.text.slice(0, 400), JSON.stringify(item.meta ?? {}), item.createdAt);
}

export function listFeed(db: Db, limit: number): FeedItemView[] {
  const rows = db.prepare('SELECT * FROM activity_feed ORDER BY created_at DESC LIMIT ?').all(Math.min(limit, 100)) as Row[];
  return rows.map((row) => ({
    feedId: text(row, 'feed_id'),
    agentId: textOrNull(row, 'agent_id'),
    kind: text(row, 'kind') as FeedItemView['kind'],
    text: text(row, 'text'),
    meta: parseJsonRecord(text(row, 'meta')),
    createdAt: text(row, 'created_at'),
  }));
}

export function getSetting<T>(db: Db, key: string, fallback: T): T {
  const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key) as Row | undefined;
  if (!row) return fallback;
  return parseJsonGeneric<T>(text(row, 'value'), fallback);
}

export function setSetting(db: Db, key: string, value: unknown): void {
  db.prepare('INSERT INTO app_settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, JSON.stringify(value));
}

/** User-owned digital twins (seeded NPC residents have NULL user_id and are excluded). */
export function listUserAgents(db: Db): AgentRow[] {
  const rows = db.prepare('SELECT * FROM agents WHERE user_id IS NOT NULL ORDER BY created_at ASC').all() as Row[];
  return rows.map(mapAgent);
}

export interface MbtiHistoryRow {
  historyId: string;
  agentId: string;
  source: MbtiSource;
  typeCode: string;
  result: MbtiResult;
  scheduledFor: string | null;
  createdAt: string;
}

/** Append-only MBTI assessment record; history rows are never updated or deleted. */
export function insertMbtiHistory(
  db: Db,
  entry: {
    historyId: string;
    agentId: string;
    source: MbtiSource;
    typeCode: string;
    result: MbtiResult;
    scheduledFor: string | null;
    createdAt: string;
  },
): void {
  db.prepare(
    `INSERT INTO mbti_history(history_id, agent_id, source, type_code, result_json, scheduled_for, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    entry.historyId,
    entry.agentId,
    entry.source,
    entry.typeCode,
    JSON.stringify(entry.result),
    entry.scheduledFor,
    entry.createdAt,
  );
}

export function listMbtiHistory(db: Db, agentId: string | null, limit = 50): MbtiHistoryRow[] {
  const capped = Math.max(1, Math.min(200, Math.floor(limit)));
  const rows = agentId
    ? (db.prepare('SELECT * FROM mbti_history WHERE agent_id = ? ORDER BY created_at DESC, history_id DESC LIMIT ?').all(agentId, capped) as Row[])
    : (db.prepare('SELECT * FROM mbti_history ORDER BY created_at DESC, history_id DESC LIMIT ?').all(capped) as Row[]);
  return rows.map((row) => ({
    historyId: text(row, 'history_id'),
    agentId: text(row, 'agent_id'),
    source: text(row, 'source') as MbtiSource,
    typeCode: text(row, 'type_code'),
    result: parseJsonGeneric<MbtiResult>(text(row, 'result_json'), {
      type: text(row, 'type_code'),
      dimensions: [],
      completedAt: text(row, 'created_at'),
    }),
    scheduledFor: textOrNull(row, 'scheduled_for'),
    createdAt: text(row, 'created_at'),
  }));
}

export function countAgents(db: Db): number {
  const row = db.prepare('SELECT COUNT(*) AS total FROM agents').get() as Row;
  return integer(row, 'total');
}
