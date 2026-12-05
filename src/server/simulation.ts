// ABOUTME: City simulation engine: movement scheduling, conversation pairing, relationship progression.
// Movement and scheduling live here; language generation stays behind ConversationProvider.

import { LOCATION_MAP, LOCATIONS, FAVORITE_BOOKS_TOPIC, relationshipLabel, type AgentView, type LocationKey } from '../contracts/domain';
import {
  addFeed, addMemory, listAgents, LOCAL_USER_ID, setAgentPosition, toAgentView,
  type AgentRow,
} from './agent-repo';
import {
  addMeaningfulSeconds, appendMessage, endConversation, getConversation, getRelationship,
  insertConversation, listActiveConversations, listMessages, upsertRelationship,
  type ConversationRow,
} from './social-repo';
import {
  chooseConversationTopic, durationScore, locationAffinity, mockConversationProvider, scoreDialog,
  type ConversationProvider, type DialogContext, type RecentMessage, type SpeakerProfile,
} from './conversation-engine';
import { recordFavoriteBooksChat } from './library-conversation-store';
import { ConversationStartGate } from './conversation-gate';
import { createId, createRng, isoDaysAgo, nowIso, pickOne, shuffle, type Db } from './util';
import {
  DEFAULT_START_INTERVAL_MINUTES,
  MAX_START_INTERVAL_MINUTES,
  MIN_START_INTERVAL_MINUTES,
} from '../contracts/llm';

const TICK_MS = 2200;
const SIM_SECONDS_PER_TICK = 30;
const MAX_MESSAGES = 12;
const MOVE_SPEED = 24;

interface SimState {
  agentId: string;
  x: number;
  y: number;
  locationKey: LocationKey | null;
  target: LocationKey | null;
  moving: boolean;
  conversationId: string | null;
  cooldownUntilTick: number;
  activity: string;
}

interface ConversationRuntime {
  used: Set<string>;
  turn: number;
}

export interface SimulationStatus {
  tick: number;
  running: boolean;
  activeConversationCount: number;
  agentCount: number;
}

function speaker(agent: AgentRow): SpeakerProfile {
  return {
    agentId: agent.agentId,
    name: agent.name,
    archetype: agent.archetype,
    communicationStyle: agent.communicationStyle,
    interests: agent.interests,
  };
}

function sharedInterests(a: AgentRow, b: AgentRow): string[] {
  return a.interests.filter((interest) => b.interests.includes(interest));
}

function scatterOffset(agentId: string): { dx: number; dy: number } {
  let hash = 0;
  for (let i = 0; i < agentId.length; i += 1) hash = (hash * 31 + agentId.charCodeAt(i)) >>> 0;
  const angle = (hash % 360) * (Math.PI / 180);
  return { dx: Math.cos(angle) * 3.4, dy: Math.sin(angle) * 3.4 };
}

export class SimulationEngine {
  private readonly db: Db;
  private readonly provider: ConversationProvider;
  private readonly rng: () => number;
  private readonly states = new Map<string, SimState>();
  private readonly runtimes = new Map<string, ConversationRuntime>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private tickCount = 0;
  private tickRunning = false;
  private readonly startGate = new ConversationStartGate();
  private libraryHook?: (visitors: AgentRow[]) => void;

  constructor(db: Db, provider: ConversationProvider) {
    this.db = db;
    this.provider = provider;
    this.rng = createRng(20261202);
    this.reconcile();
  }

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      void this.runTickSafe();
    }, TICK_MS);
  }

  private async runTickSafe(): Promise<void> {
    try {
      await this.runTick();
    } catch (error) {
      process.stdout.write(`simulation-tick-failed: ${error instanceof Error ? error.message : String(error)}\n`);
    }
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  get running(): boolean {
    return this.timer !== null;
  }

  /**
   * Bind the conversation-start gate to a live minutes-per-start source (settings-backed).
   * The gate converts minutes to milliseconds on every read, so setting changes apply
   * on the next tick without restarting the engine. Out-of-range or non-finite values
   * are clamped to the contract bounds (default when unreadable) so legacy stored values
   * from older bounds can never break pairing.
   */
  bindStartInterval(minutesSource: () => number): void {
    this.startGate.setIntervalSource(() => {
      const raw = minutesSource();
      const minutes = Number.isFinite(raw)
        ? Math.min(MAX_START_INTERVAL_MINUTES, Math.max(MIN_START_INTERVAL_MINUTES, raw))
        : DEFAULT_START_INTERVAL_MINUTES;
      return minutes * 60_000;
    });
  }

  /** Optional Knowledge Library hook: receives residents currently inside the bookstore. */
  bindLibraryHook(hook: (visitors: AgentRow[]) => void): void {
    this.libraryHook = hook;
  }

  status(): SimulationStatus {
    return {
      tick: this.tickCount,
      running: this.running,
      activeConversationCount: listActiveConversations(this.db).length,
      agentCount: this.states.size,
    };
  }

  /** Reconcile in-memory states with persisted agents (handles newly onboarded twins). */
  private reconcile(): void {
    const rows = listAgents(this.db);
    const seen = new Set<string>();
    for (const row of rows) {
      seen.add(row.agentId);
      if (!this.states.has(row.agentId)) {
        this.states.set(row.agentId, {
          agentId: row.agentId,
          x: row.posX,
          y: row.posY,
          locationKey: (row.locationKey as LocationKey | null) ?? null,
          target: null,
          moving: false,
          conversationId: null,
          cooldownUntilTick: 0,
          activity: 'Exploring the city',
        });
      }
    }
    for (const id of this.states.keys()) {
      if (!seen.has(id)) this.states.delete(id);
    }
  }

  /** Manual tick endpoint for demos and tests. Skips overlapping ticks. */
  async runTick(): Promise<void> {
    if (this.tickRunning) return;
    this.tickRunning = true;
    try {
      this.tickCount += 1;
      this.reconcile();
      const rows = listAgents(this.db);
      const byId = new Map(rows.map((row) => [row.agentId, row]));
      this.moveAgents(rows);
      this.scheduleDestinations(rows);
      await this.pairConversations(rows);
      await this.advanceConversations(byId);
      this.persistPositions();
      this.runLibraryHook(rows);
    } finally {
      this.tickRunning = false;
    }
  }

  /** Feed bookstore visitors to the Knowledge Library hook; failures never break the tick. */
  private runLibraryHook(rows: AgentRow[]): void {
    if (!this.libraryHook) return;
    try {
      const visitors = rows.filter((row) => {
        if (row.paused) return false;
        const state = this.states.get(row.agentId);
        return state && !state.moving && state.locationKey === 'bookstore';
      });
      if (visitors.length > 0) this.libraryHook(visitors);
    } catch (error) {
      process.stdout.write(`simulation-library-hook-failed: ${error instanceof Error ? error.message : String(error)}\n`);
    }
  }

  private moveAgents(rows: AgentRow[]): void {
    for (const row of rows) {
      const state = this.states.get(row.agentId);
      if (!state || !state.moving || !state.target || row.paused) continue;
      const anchor = LOCATION_MAP[state.target].anchor;
      const offset = scatterOffset(row.agentId);
      const destinationX = anchor.x + offset.dx;
      const destinationY = anchor.y + offset.dy;
      const dx = destinationX - state.x;
      const dy = destinationY - state.y;
      const distance = Math.hypot(dx, dy);
      // Arrive whenever one step can cover the remaining distance. The old
      // MOVE_SPEED * 0.4 arrival radius let a 24-unit step overshoot the target and
      // bounce forever, so some twins never reached their venue.
      if (distance <= MOVE_SPEED || distance < 1.5) {
        state.x = destinationX;
        state.y = destinationY;
        state.moving = false;
        state.locationKey = state.target;
        state.target = null;
        state.activity = `Exploring ${LOCATION_MAP[state.locationKey].name}`;
      } else {
        state.x += (dx / distance) * MOVE_SPEED;
        state.y += (dy / distance) * MOVE_SPEED;
        state.activity = `Walking to ${LOCATION_MAP[state.target].name}`;
      }
    }
  }

  private scheduleDestinations(rows: AgentRow[]): void {
    for (const row of rows) {
      const state = this.states.get(row.agentId);
      if (!state || row.paused || state.moving || state.conversationId) continue;
      if (state.cooldownUntilTick > this.tickCount) {
        state.activity = state.locationKey ? `Taking a breath at ${LOCATION_MAP[state.locationKey].name}` : 'Wandering the city';
        continue;
      }
      if (this.rng() > 0.42) continue;
      const options = LOCATIONS.filter((location) => location.key !== state.locationKey);
      const weights = options.map((location) => locationAffinity(speaker(row), location.key));
      const total = weights.reduce((sum, weight) => sum + weight, 0);
      let roll = this.rng() * total;
      let chosen = options[0].key;
      for (let i = 0; i < options.length; i += 1) {
        roll -= weights[i];
        if (roll <= 0) {
          chosen = options[i].key;
          break;
        }
      }
      state.target = chosen;
      state.moving = true;
      state.locationKey = null;
      state.activity = `Walking to ${LOCATION_MAP[chosen].name}`;
    }
  }

  private async pairConversations(rows: AgentRow[]): Promise<void> {
    const active = listActiveConversations(this.db);
    const busy = new Set<string>();
    for (const conversation of active) {
      busy.add(conversation.agentA);
      busy.add(conversation.agentB);
      const stateA = this.states.get(conversation.agentA);
      const stateB = this.states.get(conversation.agentB);
      if (stateA) stateA.conversationId = conversation.conversationId;
      if (stateB) stateB.conversationId = conversation.conversationId;
      if (!this.runtimes.has(conversation.conversationId)) {
        this.runtimes.set(conversation.conversationId, { used: new Set(), turn: conversation.messageCount });
      }
    }
    const groups = new Map<LocationKey, AgentRow[]>();
    for (const row of rows) {
      const state = this.states.get(row.agentId);
      if (!state || row.paused || state.moving || !state.locationKey || busy.has(row.agentId)) continue;
      const group = groups.get(state.locationKey) ?? [];
      group.push(row);
      groups.set(state.locationKey, group);
    }
    for (const [locationKey, group] of groups) {
      const candidates = shuffle(this.rng, group);
      const locationLimit = 2;
      let started = 0;
      while (candidates.length >= 2 && started < locationLimit) {
        // LLM-backed providers may start at most one new conversation per minute, city-wide.
        if (this.provider.isLlmEnabled?.() && !this.startGate.canStart()) break;
        const a = candidates.shift();
        const b = candidates.shift();
        if (!a || !b) break;
        await this.startConversation(a, b, locationKey, nowIso());
        this.startGate.markStarted();
        started += 1;
      }
    }
  }

  private dialogContext(
    agent: AgentRow,
    other: AgentRow,
    location: LocationKey,
    runtime: ConversationRuntime,
    turn: number,
    recentMessages: RecentMessage[],
    topic?: string,
  ): DialogContext {
    return {
      speaker: speaker(agent),
      other: speaker(other),
      location,
      sharedInterests: sharedInterests(agent, other),
      used: runtime.used,
      rng: this.rng,
      turn,
      recentMessages,
      topic,
    };
  }

  private async startConversation(a: AgentRow, b: AgentRow, locationKey: LocationKey, startedAt: string): Promise<void> {
    const conversationId = createId('conv');
    // Player-initiated favorite-books rule: a first meeting in the bookstore is 100%
    // pinned to 聊我喜欢的书; later player-involving bookstore talks trigger it randomly.
    // NPC-only pairings and other venues keep the regular venue-topic draw.
    const involvesUserAgent = a.userId === LOCAL_USER_ID || b.userId === LOCAL_USER_ID;
    const firstMeeting = !getRelationship(this.db, a.agentId, b.agentId);
    const topic = chooseConversationTopic({
      location: locationKey,
      involvesUserAgent,
      firstMeeting,
      rng: this.rng,
      venueTopics: LOCATION_MAP[locationKey].topics,
    });
    insertConversation(this.db, { conversationId, agentA: a.agentId, agentB: b.agentId, locationKey, topic, startedAt });
    const runtime: ConversationRuntime = { used: new Set(), turn: 0 };
    this.runtimes.set(conversationId, runtime);
    const opener = await this.provider.opener(this.dialogContext(a, b, locationKey, runtime, 0, [], topic));
    appendMessage(this.db, { messageId: createId('msg'), conversationId, senderId: a.agentId, kind: 'dialog', content: opener, createdAt: startedAt });
    runtime.turn = 1;
    const replyAt = new Date(new Date(startedAt).getTime() + SIM_SECONDS_PER_TICK * 1000).toISOString();
    const reply = await this.provider.reply(
      this.dialogContext(b, a, locationKey, runtime, 1, [{ senderName: a.name, content: opener }], topic),
      opener,
    );
    appendMessage(this.db, { messageId: createId('msg'), conversationId, senderId: b.agentId, kind: 'dialog', content: reply, createdAt: replyAt });
    runtime.turn = 2;
    const stateA = this.states.get(a.agentId);
    const stateB = this.states.get(b.agentId);
    if (stateA) {
      stateA.conversationId = conversationId;
      stateA.activity = `Chatting at ${LOCATION_MAP[locationKey].name}`;
    }
    if (stateB) {
      stateB.conversationId = conversationId;
      stateB.activity = `Chatting at ${LOCATION_MAP[locationKey].name}`;
    }
    const locationName = LOCATION_MAP[locationKey].name;
    addFeed(this.db, {
      agentId: a.agentId,
      kind: 'meeting',
      text: `${a.name} and ${b.name} started a conversation at ${locationName}`,
      meta: { conversationId, locationKey, topic },
      createdAt: startedAt,
    });
    if (firstMeeting) {
      addMemory(this.db, a.agentId, 'meeting', `First meeting with ${b.name} at ${locationName} (topic: ${topic})`, startedAt);
      addMemory(this.db, b.agentId, 'meeting', `First meeting with ${a.name} at ${locationName} (topic: ${topic})`, startedAt);
    }
  }

  private async advanceConversations(byId: Map<string, AgentRow>): Promise<void> {
    const active = listActiveConversations(this.db);
    for (const conversation of active) {
      const a = byId.get(conversation.agentA);
      const b = byId.get(conversation.agentB);
      if (!a || !b) continue;
      if (a.paused || b.paused) {
        await this.finishConversation(conversation, a, b, 'ended early because a resident paused their Virtual Me');
        continue;
      }
      const runtime = this.runtimes.get(conversation.conversationId) ?? { used: new Set(), turn: conversation.messageCount };
      this.runtimes.set(conversation.conversationId, runtime);
      const lastMessages = listMessages(this.db, conversation.conversationId);
      const lastSender = lastMessages.length > 0 ? lastMessages[lastMessages.length - 1].senderId : a.agentId;
      const nextSpeaker = lastSender === a.agentId ? b : a;
      const nextListener = nextSpeaker.agentId === a.agentId ? a : b;
      const previousContent = lastMessages.length > 0 ? lastMessages[lastMessages.length - 1].content : '';
      const recentMessages: RecentMessage[] = lastMessages.slice(-6).map((message) => {
        const owner = byId.get(message.senderId);
        return { senderName: owner?.name ?? 'Resident', content: message.content };
      });
      const at = nowIso();
      const content = await this.provider.reply(
        this.dialogContext(nextSpeaker, nextListener, conversation.locationKey as LocationKey, runtime, runtime.turn, recentMessages, conversation.topic),
        previousContent,
      );
      appendMessage(this.db, {
        messageId: createId('msg'), conversationId: conversation.conversationId,
        senderId: nextSpeaker.agentId, kind: 'dialog', content, createdAt: at,
      });
      runtime.turn += 1;
      addMeaningfulSeconds(this.db, conversation.conversationId, SIM_SECONDS_PER_TICK);
      const refreshed = getConversation(this.db, conversation.conversationId);
      if (refreshed && refreshed.messageCount >= MAX_MESSAGES) {
        await this.finishConversation(refreshed, a, b);
      }
    }
  }

  private async finishConversation(conversation: ConversationRow, a: AgentRow, b: AgentRow, note?: string): Promise<void> {
    const endedAt = nowIso();
    const closingRuntime = this.runtimes.get(conversation.conversationId) ?? { used: new Set(), turn: conversation.messageCount };
    const recentMessages: RecentMessage[] = listMessages(this.db, conversation.conversationId).slice(-6).map((message) => ({
      senderName: message.senderId === a.agentId ? a.name : b.name,
      content: message.content,
    }));
    const closing = await this.provider.closing(
      this.dialogContext(a, b, conversation.locationKey as LocationKey, closingRuntime, conversation.messageCount, recentMessages, conversation.topic),
    );
    appendMessage(this.db, {
      messageId: createId('msg'), conversationId: conversation.conversationId,
      senderId: a.agentId, kind: 'dialog', content: closing, createdAt: endedAt,
    });
    const messages = listMessages(this.db, conversation.conversationId);
    const shared = sharedInterests(a, b);
    const quality = scoreDialog(messages, shared);
    const meaningfulSeconds = conversation.meaningfulSeconds;
    endConversation(this.db, conversation.conversationId, endedAt, {
      meaningfulSeconds,
      reciprocity: quality.reciprocity,
      depth: quality.depth,
      engagement: quality.engagement,
      continuity: quality.continuity,
      qualityScore: quality.quality,
      durationScore: durationScore(meaningfulSeconds),
    });
    this.runtimes.delete(conversation.conversationId);
    const interestChanceA = 0.32 + quality.quality * 0.48;
    const mutualInterestA = this.rng() < interestChanceA;
    const mutualInterestB = this.rng() < interestChanceA;
    const before = getRelationship(this.db, a.agentId, b.agentId);
    const locationName = LOCATION_MAP[conversation.locationKey as LocationKey].name;
    const historyText = note
      ? `${locationName}: ${note}`
      : `${locationName} talk about ${conversation.topic} (${meaningfulSeconds}s of meaningful exchange)`;
    const updated = upsertRelationship(this.db, {
      agentX: a.agentId,
      agentY: b.agentId,
      addedSeconds: meaningfulSeconds,
      quality: quality.quality,
      mutualInterestX: mutualInterestA,
      mutualInterestY: mutualInterestB,
      historyEntry: { at: endedAt, text: historyText },
      now: endedAt,
    });
    if (!before || before.level < updated.level) {
      addMemory(this.db, a.agentId, 'milestone', `Reached ${relationshipLabel(updated.level)} with ${b.name}`, endedAt);
      addMemory(this.db, b.agentId, 'milestone', `Reached ${relationshipLabel(updated.level)} with ${a.name}`, endedAt);
      addFeed(this.db, {
        agentId: a.agentId, kind: 'milestone',
        text: `${a.name} and ${b.name} reached ${relationshipLabel(updated.level)} after another meaningful talk`,
        meta: { relationshipId: updated.relationshipId, level: updated.level },
        createdAt: endedAt,
      });
    }
    if (shared.length > 0) {
      addMemory(this.db, a.agentId, 'interest', `Shares ${shared.join(', ')} with ${b.name}`, endedAt);
      addMemory(this.db, b.agentId, 'interest', `Shares ${shared.join(', ')} with ${a.name}`, endedAt);
    }
    const stateA = this.states.get(a.agentId);
    const stateB = this.states.get(b.agentId);
    if (stateA) {
      stateA.conversationId = null;
      stateA.cooldownUntilTick = this.tickCount + 2;
    }
    if (stateB) {
      stateB.conversationId = null;
      stateB.cooldownUntilTick = this.tickCount + 2;
    }
    // Favorite-books chats update both residents' Personal Bookshelves, append reading
    // history and create a cross-perspective book discussion. Library failures never
    // break the simulation tick, mirroring the defensive bookstore tick hook.
    if (conversation.topic === FAVORITE_BOOKS_TOPIC) {
      try {
        recordFavoriteBooksChat(this.db, {
          participantIds: [a.agentId, b.agentId],
          topic: conversation.topic,
          startedAt: conversation.startedAt,
          endedAt,
          quality: quality.quality,
          rng: this.rng,
        });
      } catch (error) {
        process.stdout.write(`simulation-favorite-books-failed: ${error instanceof Error ? error.message : String(error)}\n`);
      }
    }
  }

  private persistPositions(): void {
    const rows = listAgents(this.db);
    for (const row of rows) {
      const state = this.states.get(row.agentId);
      if (!state) continue;
      setAgentPosition(this.db, row.agentId, state.x, state.y, state.moving ? null : state.locationKey);
    }
  }

  /** Seed-time history so the city and matching dashboard are alive on first launch. */
  async backfillHistory(rows: AgentRow[], conversationCount: number): Promise<void> {
    const shuffled = shuffle(this.rng, rows.filter((row) => !row.paused));
    let created = 0;
    let guard = 0;
    while (created < conversationCount && guard < conversationCount * 6) {
      guard += 1;
      const a = pickOne(this.rng, shuffled);
      const b = pickOne(this.rng, shuffled);
      if (a.agentId === b.agentId) continue;
      const locationKey = pickOne(this.rng, LOCATIONS).key;
      const startedAt = isoDaysAgo(1 + Math.floor(this.rng() * 6), this.rng);
      const conversationId = createId('conv');
      const topic = pickOne(this.rng, LOCATION_MAP[locationKey].topics);
      insertConversation(this.db, { conversationId, agentA: a.agentId, agentB: b.agentId, locationKey, topic, startedAt });
      const runtime: ConversationRuntime = { used: new Set(), turn: 0 };
      let at = new Date(startedAt).getTime();
      let previous = '';
      let currentA = a;
      let currentB = b;
      const totalMessages = 6 + Math.floor(this.rng() * 5);
      for (let i = 0; i < totalMessages; i += 1) {
        const speakerAgent = i % 2 === 0 ? currentA : currentB;
        const listenerAgent = i % 2 === 0 ? currentB : currentA;
        const content = i === 0
          ? await mockConversationProvider.opener(this.dialogContext(speakerAgent, listenerAgent, locationKey, runtime, i, []))
          : await mockConversationProvider.reply(this.dialogContext(speakerAgent, listenerAgent, locationKey, runtime, i, []), previous);
        at += SIM_SECONDS_PER_TICK * 1000;
        const createdAt = new Date(at).toISOString();
        appendMessage(this.db, { messageId: createId('msg'), conversationId, senderId: speakerAgent.agentId, kind: 'dialog', content, createdAt });
        previous = content;
      }
      const meaningfulSeconds = (totalMessages - 1) * SIM_SECONDS_PER_TICK;
      for (let i = 0; i < totalMessages - 1; i += 1) addMeaningfulSeconds(this.db, conversationId, SIM_SECONDS_PER_TICK);
      const messages = listMessages(this.db, conversationId);
      const quality = scoreDialog(messages, sharedInterests(a, b));
      const endedAt = new Date(at).toISOString();
      endConversation(this.db, conversationId, endedAt, {
        meaningfulSeconds,
        reciprocity: quality.reciprocity,
        depth: quality.depth,
        engagement: quality.engagement,
        continuity: quality.continuity,
        qualityScore: quality.quality,
        durationScore: durationScore(meaningfulSeconds),
      });
      const interestA = this.rng() < 0.35 + quality.quality * 0.45;
      const interestB = this.rng() < 0.35 + quality.quality * 0.45;
      const before = getRelationship(this.db, a.agentId, b.agentId);
      const updated = upsertRelationship(this.db, {
        agentX: a.agentId, agentY: b.agentId, addedSeconds: meaningfulSeconds, quality: quality.quality,
        mutualInterestX: interestA, mutualInterestY: interestB,
        historyEntry: { at: endedAt, text: `${LOCATION_MAP[locationKey].name} talk about ${topic}` },
        now: endedAt,
      });
      if (!before) {
        addMemory(this.db, a.agentId, 'meeting', `First meeting with ${b.name} at ${LOCATION_MAP[locationKey].name}`, startedAt);
        addMemory(this.db, b.agentId, 'meeting', `First meeting with ${a.name} at ${LOCATION_MAP[locationKey].name}`, startedAt);
      }
      if (before && before.level < updated.level) {
        addMemory(this.db, a.agentId, 'milestone', `Reached ${relationshipLabel(updated.level)} with ${b.name}`, endedAt);
      }
      addFeed(this.db, {
        agentId: a.agentId, kind: 'conversation',
        text: `${a.name} and ${b.name} had a meaningful conversation at ${LOCATION_MAP[locationKey].name}`,
        meta: { conversationId, locationKey, topic },
        createdAt: endedAt,
      });
      created += 1;
    }
  }

  /** Instant history for a freshly onboarded twin so matchmaking has something to show. */
  async welcomeBackfill(newAgent: AgentRow): Promise<void> {
    const others = listAgents(this.db).filter((row) => row.agentId !== newAgent.agentId && !row.paused);
    const partners = shuffle(this.rng, others).slice(0, 3);
    for (const partner of partners) {
      const locationKey = pickOne(this.rng, LOCATIONS).key;
      const startedAt = isoDaysAgo(1 + Math.floor(this.rng() * 3), this.rng);
      const conversationId = createId('conv');
      const topic = pickOne(this.rng, LOCATION_MAP[locationKey].topics);
      insertConversation(this.db, { conversationId, agentA: newAgent.agentId, agentB: partner.agentId, locationKey, topic, startedAt });
      const runtime: ConversationRuntime = { used: new Set(), turn: 0 };
      let at = new Date(startedAt).getTime();
      let previous = '';
      const totalMessages = 8;
      for (let i = 0; i < totalMessages; i += 1) {
        const speakerAgent = i % 2 === 0 ? newAgent : partner;
        const listenerAgent = i % 2 === 0 ? partner : newAgent;
        const content = i === 0
          ? await mockConversationProvider.opener(this.dialogContext(speakerAgent, listenerAgent, locationKey, runtime, i, []))
          : await mockConversationProvider.reply(this.dialogContext(speakerAgent, listenerAgent, locationKey, runtime, i, []), previous);
        at += SIM_SECONDS_PER_TICK * 1000;
        appendMessage(this.db, { messageId: createId('msg'), conversationId, senderId: speakerAgent.agentId, kind: 'dialog', content, createdAt: new Date(at).toISOString() });
        previous = content;
      }
      const meaningfulSeconds = (totalMessages - 1) * SIM_SECONDS_PER_TICK;
      addMeaningfulSeconds(this.db, conversationId, meaningfulSeconds);
      const messages = listMessages(this.db, conversationId);
      const quality = scoreDialog(messages, sharedInterests(newAgent, partner));
      const endedAt = new Date(at).toISOString();
      endConversation(this.db, conversationId, endedAt, {
        meaningfulSeconds,
        reciprocity: quality.reciprocity,
        depth: quality.depth,
        engagement: quality.engagement,
        continuity: quality.continuity,
        qualityScore: quality.quality,
        durationScore: durationScore(meaningfulSeconds),
      });
      upsertRelationship(this.db, {
        agentX: newAgent.agentId, agentY: partner.agentId, addedSeconds: meaningfulSeconds, quality: quality.quality,
        mutualInterestX: this.rng() < 0.6, mutualInterestY: this.rng() < 0.5 + quality.quality * 0.3,
        historyEntry: { at: endedAt, text: `${LOCATION_MAP[locationKey].name} talk about ${topic}` },
        now: endedAt,
      });
      addMemory(this.db, newAgent.agentId, 'meeting', `First meeting with ${partner.name} at ${LOCATION_MAP[locationKey].name}`, startedAt);
      addFeed(this.db, {
        agentId: newAgent.agentId, kind: 'conversation',
        text: `Your Virtual Me ${newAgent.name} already met ${partner.name} at ${LOCATION_MAP[locationKey].name}`,
        meta: { conversationId, locationKey },
        createdAt: endedAt,
      });
    }
  }

  /** Snapshot for the city map. */
  cityState(): { agents: AgentView[]; activeConversationCount: number } {
    this.reconcile();
    const rows = listAgents(this.db);
    const agents = rows.map((row) => {
      const state = this.states.get(row.agentId);
      return toAgentView(row, state?.activity ?? null);
    }).map((view) => {
      const state = this.states.get(view.agentId);
      if (!state) return view;
      return { ...view, posX: state.x, posY: state.y, locationKey: state.moving ? null : state.locationKey, paused: view.paused };
    });
    return { agents, activeConversationCount: listActiveConversations(this.db).length };
  }
}
