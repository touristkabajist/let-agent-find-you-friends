// ABOUTME: Weekly MBTI assessment scheduler. Every Monday 00:00 (UTC+8) each
// user-owned digital twin receives an automated assessment. Answers are
// generated deterministically from a per-agent, per-week seed so the same week
// always reproduces the same test, while different weeks vary naturally. The
// last scheduled boundary is persisted in settings, making runs idempotent and
// giving restart catch-up for free without duplicate history rows.

import {
  MBTI_QUESTIONS,
  MBTI_SCALE_VALUES,
  SETTING_MBTI_LAST_SCHEDULED_FOR,
  scoreMbti,
  weekBoundaryUtcMs,
} from '../contracts/mbti.ts';
import {
  getSetting,
  insertMbtiHistory,
  listUserAgents,
  setSetting,
} from './agent-repo.ts';
import { createId, createRng, nowIso, type Db } from './util.ts';

/** How often the scheduler wakes up to check whether the weekly boundary passed. */
export const SCHEDULER_CHECK_INTERVAL_MS = 60_000;

/** FNV-1a style stable string hash so the seed never depends on object identity. */
export function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Deterministic Likert answers for one agent-week. The same (agentId, boundary)
 * pair always produces the same 16 answers; a new week boundary reseeds the RNG.
 */
export function generateScheduledAnswers(agentId: string, boundaryMs: number): number[] {
  const rng = createRng(hashSeed(`${agentId}:${boundaryMs}`));
  return MBTI_QUESTIONS.map(
    () => MBTI_SCALE_VALUES[Math.floor(rng() * MBTI_SCALE_VALUES.length)],
  );
}

export interface WeeklyRunSummary {
  ran: boolean;
  boundary: string;
  agents: string[];
}

export class MbtiWeeklyScheduler {
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly db: Db;
  private readonly clock: () => number;

  constructor(db: Db, clock: () => number = Date.now) {
    this.db = db;
    this.clock = clock;
  }

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      try {
        this.runDue();
      } catch (error) {
        process.stdout.write(`mbti-weekly-scheduler-failed: ${error instanceof Error ? error.message : String(error)}\n`);
      }
    }, SCHEDULER_CHECK_INTERVAL_MS);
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
   * Run the weekly assessment if the current Monday 00:00 (UTC+8) boundary has
   * not been scheduled yet. Idempotent: a second call within the same week is a
   * no-op, which also makes startup catch-up safe after downtime.
   */
  runDue(): WeeklyRunSummary {
    const now = this.clock();
    const boundaryMs = weekBoundaryUtcMs(now);
    const boundaryIso = new Date(boundaryMs).toISOString();
    const last = getSetting<string | null>(this.db, SETTING_MBTI_LAST_SCHEDULED_FOR, null);
    if (last !== null && !Number.isNaN(new Date(last).getTime()) && new Date(last).getTime() >= boundaryMs) {
      return { ran: false, boundary: boundaryIso, agents: [] };
    }

    const tested: string[] = [];
    for (const agent of listUserAgents(this.db)) {
      const answers = generateScheduledAnswers(agent.agentId, boundaryMs);
      const result = scoreMbti(answers, nowIso());
      insertMbtiHistory(this.db, {
        historyId: createId('mbti'),
        agentId: agent.agentId,
        source: 'scheduled',
        typeCode: result.type,
        result,
        scheduledFor: boundaryIso,
        createdAt: nowIso(),
      });
      tested.push(agent.agentId);
    }
    // Mark the week even when no twin exists yet, so the next check does not
    // busy-loop; a newly onboarded twin joins the following week's run.
    setSetting(this.db, SETTING_MBTI_LAST_SCHEDULED_FOR, boundaryIso);
    return { ran: true, boundary: boundaryIso, agents: tested };
  }
}
