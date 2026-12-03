// ABOUTME: Data access for conversations, messages, relationships and connection requests.

import { relationshipLabel, type ConversationView, type MessageView, type RelationshipView } from '../contracts/domain';
import { booleanColumn, integer, parseJsonArray, real, text, textOrNull, type Db, type Row } from './util';
import type { AgentRow } from './agent-repo';

export interface ConversationRow {
  conversationId: string;
  agentA: string;
  agentB: string;
  locationKey: string;
  topic: string;
  status: 'active' | 'ended';
  startedAt: string;
  endedAt: string | null;
  lastMessageAt: string;
  messageCount: number;
  meaningfulSeconds: number;
  reciprocity: number;
  depth: number;
  engagement: number;
  continuity: number;
  qualityScore: number;
  durationScore: number;
}

export interface MessageRow {
  messageId: string;
  conversationId: string;
  senderId: string;
  kind: 'dialog' | 'system';
  content: string;
  createdAt: string;
}

export interface RelationshipRow {
  relationshipId: string;
  agentA: string;
  agentB: string;
  level: number;
  interactionCount: number;
  totalMeaningfulSeconds: number;
  avgQuality: number;
  mutualInterestA: boolean;
  mutualInterestB: boolean;
  history: Array<{ at: string; text: string }>;
  updatedAt: string;
}

export interface ConnectionRequestRow {
  requestId: string;
  requesterUserId: string;
  targetAgentId: string;
  status: 'pending' | 'accepted' | 'declined';
  note: string;
  createdAt: string;
  resolvedAt: string | null;
}

function mapConversation(row: Row): ConversationRow {
  const status = text(row, 'status');
  return {
    conversationId: text(row, 'conversation_id'),
    agentA: text(row, 'agent_a'),
    agentB: text(row, 'agent_b'),
    locationKey: text(row, 'location_key'),
    topic: text(row, 'topic'),
    status: status === 'ended' ? 'ended' : 'active',
    startedAt: text(row, 'started_at'),
    endedAt: textOrNull(row, 'ended_at'),
    lastMessageAt: text(row, 'last_message_at'),
    messageCount: integer(row, 'message_count'),
    meaningfulSeconds: integer(row, 'meaningful_seconds'),
    reciprocity: real(row, 'reciprocity'),
    depth: real(row, 'depth'),
    engagement: real(row, 'engagement'),
    continuity: real(row, 'continuity'),
    qualityScore: real(row, 'quality_score'),
    durationScore: real(row, 'duration_score'),
  };
}

export function insertConversation(db: Db, input: {
  conversationId: string; agentA: string; agentB: string; locationKey: string; topic: string; startedAt: string;
}): ConversationRow {
  db.prepare(
    `INSERT INTO conversations(conversation_id, agent_a, agent_b, location_key, topic, status,
      started_at, last_message_at) VALUES (?, ?, ?, ?, ?, 'active', ?, ?)`,
  ).run(input.conversationId, input.agentA, input.agentB, input.locationKey, input.topic, input.startedAt, input.startedAt);
  const row = db.prepare('SELECT * FROM conversations WHERE conversation_id = ?').get(input.conversationId) as Row;
  return mapConversation(row);
}

export function getConversation(db: Db, conversationId: string): ConversationRow | undefined {
  const row = db.prepare('SELECT * FROM conversations WHERE conversation_id = ?').get(conversationId) as Row | undefined;
  return row ? mapConversation(row) : undefined;
}

export function listActiveConversations(db: Db): ConversationRow[] {
  const rows = db.prepare('SELECT * FROM conversations WHERE status = ? ORDER BY last_message_at DESC').all('active') as Row[];
  return rows.map(mapConversation);
}

export function listConversationsBetween(db: Db, agentX: string, agentY: string): ConversationRow[] {
  const rows = db.prepare(
    `SELECT * FROM conversations WHERE (agent_a = ? AND agent_b = ?) OR (agent_a = ? AND agent_b = ?)
     ORDER BY started_at ASC`,
  ).all(agentX, agentY, agentY, agentX) as Row[];
  return rows.map(mapConversation);
}

export function appendMessage(db: Db, input: {
  messageId: string; conversationId: string; senderId: string; kind: MessageRow['kind']; content: string; createdAt: string;
}): void {
  db.prepare(
    'INSERT INTO messages(message_id, conversation_id, sender_id, kind, content, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(input.messageId, input.conversationId, input.senderId, input.kind, input.content, input.createdAt);
  db.prepare('UPDATE conversations SET message_count = message_count + 1, last_message_at = ? WHERE conversation_id = ?')
    .run(input.createdAt, input.conversationId);
}

export interface ConversationStats {
  meaningfulSeconds: number;
  reciprocity: number;
  depth: number;
  engagement: number;
  continuity: number;
  qualityScore: number;
  durationScore: number;
}

export function endConversation(db: Db, conversationId: string, endedAt: string, stats: ConversationStats): void {
  db.prepare(
    `UPDATE conversations SET status = 'ended', ended_at = ?, meaningful_seconds = ?, reciprocity = ?,
      depth = ?, engagement = ?, continuity = ?, quality_score = ?, duration_score = ?
     WHERE conversation_id = ?`,
  ).run(
    endedAt, stats.meaningfulSeconds, stats.reciprocity, stats.depth, stats.engagement,
    stats.continuity, stats.qualityScore, stats.durationScore, conversationId,
  );
}

export function addMeaningfulSeconds(db: Db, conversationId: string, seconds: number): void {
  db.prepare('UPDATE conversations SET meaningful_seconds = meaningful_seconds + ? WHERE conversation_id = ?')
    .run(seconds, conversationId);
}

export function listMessages(db: Db, conversationId: string): MessageRow[] {
  const rows = db.prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC, rowid ASC').all(conversationId) as Row[];
  return rows.map((row) => ({
    messageId: text(row, 'message_id'),
    conversationId: text(row, 'conversation_id'),
    senderId: text(row, 'sender_id'),
    kind: text(row, 'kind') === 'system' ? 'system' : 'dialog',
    content: text(row, 'content'),
    createdAt: text(row, 'created_at'),
  }));
}

export function totalConversationCount(db: Db): number {
  const row = db.prepare('SELECT COUNT(*) AS total FROM conversations').get() as Row;
  return integer(row, 'total');
}

function pairOrder(agentX: string, agentY: string): [string, string] {
  return agentX < agentY ? [agentX, agentY] : [agentY, agentX];
}

export function getRelationship(db: Db, agentX: string, agentY: string): RelationshipRow | undefined {
  const [a, b] = pairOrder(agentX, agentY);
  const row = db.prepare('SELECT * FROM relationships WHERE agent_a = ? AND agent_b = ?').get(a, b) as Row | undefined;
  return row ? mapRelationship(row) : undefined;
}

function mapRelationship(row: Row): RelationshipRow {
  return {
    relationshipId: text(row, 'relationship_id'),
    agentA: text(row, 'agent_a'),
    agentB: text(row, 'agent_b'),
    level: integer(row, 'level'),
    interactionCount: integer(row, 'interaction_count'),
    totalMeaningfulSeconds: integer(row, 'total_meaningful_seconds'),
    avgQuality: real(row, 'avg_quality'),
    mutualInterestA: booleanColumn(row, 'mutual_interest_a'),
    mutualInterestB: booleanColumn(row, 'mutual_interest_b'),
    history: parseJsonGenericHistory(text(row, 'history')),
    updatedAt: text(row, 'updated_at'),
  };
}

function parseJsonGenericHistory(raw: string): Array<{ at: string; text: string }> {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter(
      (item): item is { at: string; text: string } =>
        typeof item === 'object' && item !== null &&
        'at' in item && typeof (item as Row).at === 'string' &&
        'text' in item && typeof (item as Row).text === 'string',
    );
  } catch {
    return [];
  }
}

export function listRelationshipsFor(db: Db, agentId: string): RelationshipRow[] {
  const rows = db.prepare('SELECT * FROM relationships WHERE agent_a = ? OR agent_b = ? ORDER BY updated_at DESC').all(agentId, agentId) as Row[];
  return rows.map(mapRelationship);
}

export function upsertRelationship(db: Db, input: {
  agentX: string; agentY: string; addedSeconds: number; quality: number;
  mutualInterestX: boolean; mutualInterestY: boolean; historyEntry: { at: string; text: string }; now: string;
}): RelationshipRow {
  const [a, b] = pairOrder(input.agentX, input.agentY);
  // interest flags are stored per canonical column order (agent_a / agent_b)
  const newInterestA = a === input.agentX ? input.mutualInterestX : input.mutualInterestY;
  const newInterestB = b === input.agentX ? input.mutualInterestX : input.mutualInterestY;
  const existing = getRelationship(db, a, b);
  if (!existing) {
    const history = [input.historyEntry];
    db.prepare(
      `INSERT INTO relationships(relationship_id, agent_a, agent_b, level, interaction_count,
        total_meaningful_seconds, avg_quality, mutual_interest_a, mutual_interest_b, history, updated_at)
       VALUES (?, ?, ?, 1, 1, ?, ?, ?, ?, ?, ?)`,
    ).run(
      `rel_${a.slice(-8)}_${b.slice(-8)}`, a, b, input.addedSeconds, input.quality,
      newInterestA ? 1 : 0,
      newInterestB ? 1 : 0,
      JSON.stringify(history), input.now,
    );
    const created = getRelationship(db, a, b);
    if (!created) throw new Error('RELATIONSHIP_CREATE_FAILED');
    return created;
  }
  const interactionCount = existing.interactionCount + 1;
  const totalSeconds = existing.totalMeaningfulSeconds + input.addedSeconds;
  const avgQuality = (existing.avgQuality * existing.interactionCount + input.quality) / interactionCount;
  const level = Math.min(4, Math.max(existing.level, 1 + Math.floor(totalSeconds / 420)));
  const history = [...existing.history, input.historyEntry].slice(-30);
  const interestA = existing.mutualInterestA || newInterestA;
  const interestB = existing.mutualInterestB || newInterestB;
  db.prepare(
    `UPDATE relationships SET level = ?, interaction_count = ?, total_meaningful_seconds = ?,
      avg_quality = ?, mutual_interest_a = ?, mutual_interest_b = ?, history = ?, updated_at = ?
     WHERE relationship_id = ?`,
  ).run(level, interactionCount, totalSeconds, avgQuality, interestA ? 1 : 0, interestB ? 1 : 0, JSON.stringify(history), input.now, existing.relationshipId);
  const updated = getRelationship(db, a, b);
  if (!updated) throw new Error('RELATIONSHIP_UPDATE_FAILED');
  return updated;
}

export function toRelationshipView(row: RelationshipRow): RelationshipView {
  return {
    relationshipId: row.relationshipId,
    agentA: row.agentA,
    agentB: row.agentB,
    level: row.level,
    levelLabel: relationshipLabel(row.level),
    interactionCount: row.interactionCount,
    totalMeaningfulSeconds: row.totalMeaningfulSeconds,
    avgQuality: row.avgQuality,
    mutualInterestA: row.mutualInterestA,
    mutualInterestB: row.mutualInterestB,
    mutualInterest: row.mutualInterestA && row.mutualInterestB,
    history: row.history,
    updatedAt: row.updatedAt,
  };
}

export function createConnectionRequest(db: Db, input: {
  requestId: string; requesterUserId: string; targetAgentId: string; note: string; createdAt: string;
}): ConnectionRequestRow {
  db.prepare(
    `INSERT INTO connection_requests(request_id, requester_user_id, target_agent_id, status, note, created_at)
     VALUES (?, ?, ?, 'pending', ?, ?)`,
  ).run(input.requestId, input.requesterUserId, input.targetAgentId, input.note, input.createdAt);
  const row = db.prepare('SELECT * FROM connection_requests WHERE request_id = ?').get(input.requestId) as Row;
  return mapRequest(row);
}

function mapRequest(row: Row): ConnectionRequestRow {
  const status = text(row, 'status');
  return {
    requestId: text(row, 'request_id'),
    requesterUserId: text(row, 'requester_user_id'),
    targetAgentId: text(row, 'target_agent_id'),
    status: status === 'accepted' || status === 'declined' ? status : 'pending',
    note: text(row, 'note'),
    createdAt: text(row, 'created_at'),
    resolvedAt: textOrNull(row, 'resolved_at'),
  };
}

export function listConnectionRequests(db: Db, requesterUserId: string): ConnectionRequestRow[] {
  const rows = db.prepare('SELECT * FROM connection_requests WHERE requester_user_id = ? ORDER BY created_at DESC').all(requesterUserId) as Row[];
  return rows.map(mapRequest);
}

export function getConnectionRequest(db: Db, requestId: string): ConnectionRequestRow | undefined {
  const row = db.prepare('SELECT * FROM connection_requests WHERE request_id = ?').get(requestId) as Row | undefined;
  return row ? mapRequest(row) : undefined;
}

export function resolveConnectionRequest(db: Db, requestId: string, status: 'accepted' | 'declined', resolvedAt: string): void {
  db.prepare('UPDATE connection_requests SET status = ?, resolved_at = ? WHERE request_id = ?').run(status, resolvedAt, requestId);
}

export function latestConnectionStatus(db: Db, requesterUserId: string, targetAgentId: string): ConnectionRequestRow['status'] | 'none' {
  const row = db.prepare(
    'SELECT status FROM connection_requests WHERE requester_user_id = ? AND target_agent_id = ? ORDER BY created_at DESC LIMIT 1',
  ).get(requesterUserId, targetAgentId) as Row | undefined;
  if (!row) return 'none';
  const status = text(row, 'status');
  return status === 'accepted' || status === 'declined' ? status : 'pending';
}

export function toConversationView(row: ConversationRow, messages: MessageRow[], agents: Map<string, AgentRow>): ConversationView {
  const participants = [row.agentA, row.agentB].map((agentId) => {
    const agent = agents.get(agentId);
    return {
      agentId,
      name: agent?.name ?? 'Resident',
      avatarEmoji: agent?.avatarEmoji ?? '🙂',
      color: agent?.color ?? '#7a8a99',
    };
  });
  const messageViews: MessageView[] = messages.map((message) => {
    const agent = agents.get(message.senderId);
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
  return {
    conversationId: row.conversationId,
    agentA: row.agentA,
    agentB: row.agentB,
    locationKey: row.locationKey as ConversationView['locationKey'],
    topic: row.topic,
    status: row.status,
    startedAt: row.startedAt,
    endedAt: row.endedAt,
    messageCount: row.messageCount,
    meaningfulSeconds: row.meaningfulSeconds,
    qualityScore: row.qualityScore,
    messages: messageViews,
    participants,
  };
}
