// ABOUTME: LLM conversation engine status, mode toggle and connectivity self-test.

import type { WorkbenchServer } from '../../sdk/runtime.mjs';
import { isBoolean, isRecord } from '../contracts/guards';
import { getSetting, setSetting } from './agent-repo';
import {
  SETTING_LLM_ENABLED,
  ConfigurableConversationProvider,
  type LlmTestResult,
} from './llm-provider';
import { badRequest, register, requireUser } from './route-helpers';

export interface LlmStatusResponse {
  enabled: boolean;
  available: boolean;
  model: string | null;
  lastServedBy: 'llm' | 'mock';
  lastError: string | null;
}

export function registerLlmRoutes(app: WorkbenchServer, provider: ConfigurableConversationProvider): void {
  register(app, 'GET', '/api/llm/status', ({ database }) => {
    requireUser(database);
    const status = provider.status();
    const response: LlmStatusResponse = {
      enabled: getSetting<boolean>(database, SETTING_LLM_ENABLED, status.enabled),
      available: status.available,
      model: status.model,
      lastServedBy: status.lastServedBy,
      lastError: status.lastError,
    };
    return response;
  });

  register(app, 'POST', '/api/llm/mode', ({ database, body }) => {
    requireUser(database);
    if (!isRecord(body) || !isBoolean(body.enabled)) throw badRequest('Body must be { "enabled": boolean }.');
    setSetting(database, SETTING_LLM_ENABLED, body.enabled);
    return { enabled: body.enabled };
  });

  register(app, 'POST', '/api/llm/test', async (): Promise<LlmTestResult> => {
    return provider.testGeneration();
  });
}
