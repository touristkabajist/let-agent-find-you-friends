// ABOUTME: MBTI-style assessment routes. Answers are validated against the
// cross-end question bank, scored by the pure contracts/mbti.ts function and
// persisted as workbench settings (single local user, no extra table needed).
// Every assessment additionally appends an immutable mbti_history row, and the
// weekly scheduler exposes a manual trigger for the same idempotent scheduled run.

import type { WorkbenchServer } from '../../sdk/runtime.mjs';
import {
  MBTI_QUESTIONS,
  SETTING_MBTI_ANSWERS,
  SETTING_MBTI_RESULT,
  buildCustomMbti,
  scoreMbti,
  type MbtiResult,
  type MbtiSource,
} from '../contracts/mbti.ts';
import {
  getSetting,
  getUserAgent,
  insertMbtiHistory,
  listMbtiHistory,
  listUserAgents,
  setSetting,
} from './agent-repo.ts';
import { guardMbtiAnswers, guardMbtiPercents } from '../contracts/guards.ts';
import { createId, nowIso, type Db } from './util.ts';
import { badRequest, register, requireUser } from './route-helpers.ts';
import type { MbtiWeeklyScheduler, WeeklyRunSummary } from './mbti-scheduler.ts';

export interface MbtiResponse {
  answers: number[] | null;
  result: MbtiResult | null;
  questionCount: number;
}

export interface MbtiHistoryEntry {
  historyId: string;
  agentId: string;
  source: MbtiSource;
  typeCode: string;
  result: MbtiResult;
  scheduledFor: string | null;
  createdAt: string;
}

function appendHistory(
  database: Db,
  source: MbtiSource,
  result: MbtiResult,
  scheduledFor: string | null,
): void {
  // History covers user-owned twins; NPC residents never take assessments.
  for (const agent of listUserAgents(database)) {
    insertMbtiHistory(database, {
      historyId: createId('mbti'),
      agentId: agent.agentId,
      source,
      typeCode: result.type,
      result,
      scheduledFor,
      createdAt: nowIso(),
    });
  }
}

export function registerMbtiRoutes(
  app: WorkbenchServer,
  scheduler: MbtiWeeklyScheduler,
): void {
  register(app, 'GET', '/api/mbti', ({ database }) => {
    requireUser(database);
    const response: MbtiResponse = {
      answers: getSetting<number[] | null>(database, SETTING_MBTI_ANSWERS, null),
      result: getSetting<MbtiResult | null>(database, SETTING_MBTI_RESULT, null),
      questionCount: MBTI_QUESTIONS.length,
    };
    return response;
  });

  register(app, 'GET', '/api/mbti/history', ({ database }) => {
    requireUser(database);
    const userAgentIds = new Set(listUserAgents(database).map((agent) => agent.agentId));
    const history: MbtiHistoryEntry[] = listMbtiHistory(database, null, 100)
      .filter((entry) => userAgentIds.has(entry.agentId));
    return { history };
  });

  register(app, 'POST', '/api/mbti/answers', ({ database, body }) => {
    requireUser(database);
    const answers = guardMbtiAnswers(body);
    if (!answers) {
      throw badRequest(`Body must be { "answers": number[] } with exactly ${MBTI_QUESTIONS.length} integers from -3 to 3.`);
    }
    const result = scoreMbti(answers, nowIso());
    setSetting(database, SETTING_MBTI_ANSWERS, answers);
    setSetting(database, SETTING_MBTI_RESULT, result);
    appendHistory(database, 'quiz', result, null);
    return { answers, result, questionCount: MBTI_QUESTIONS.length };
  });

  register(app, 'PUT', '/api/mbti/custom', ({ database, body }) => {
    requireUser(database);
    const percents = guardMbtiPercents(body);
    if (!percents) {
      throw badRequest('Body must be { "percents": number[] } with exactly four integers from 0 to 100.');
    }
    const result = buildCustomMbti(percents, nowIso());
    // Manual configuration replaces any quiz answers; the result alone is authoritative.
    setSetting(database, SETTING_MBTI_ANSWERS, null);
    setSetting(database, SETTING_MBTI_RESULT, result);
    appendHistory(database, 'custom', result, null);
    return { answers: null, result, questionCount: MBTI_QUESTIONS.length };
  });

  register(app, 'POST', '/api/mbti/run-weekly', ({ database }) => {
    requireUser(database);
    // Idempotent within the current week: the scheduler marker makes repeat calls no-ops.
    const summary: WeeklyRunSummary = scheduler.runDue();
    const history = listMbtiHistory(database, getUserAgent(database)?.agentId ?? null, 5);
    return { summary, recent: history };
  });
}
