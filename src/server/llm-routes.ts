// ABOUTME: LLM conversation engine status, mode toggle, model selection, start-rate
// configuration and connectivity self-test. Model ids are validated against the
// live Host catalog before being persisted; the frequency guard mirrors the
// contracts/llm.ts bounds (integer 1..1440 minutes per conversation start).

import type { HostClient } from '../../sdk/host.mjs';
import type { WorkbenchServer } from '../../sdk/runtime.mjs';
import {
  DEFAULT_START_INTERVAL_MINUTES,
  MAX_START_INTERVAL_MINUTES,
  MIN_START_INTERVAL_MINUTES,
  SETTING_LLM_MODEL,
  SETTING_LLM_START_INTERVAL_MINUTES,
} from '../contracts/llm';
import { getSetting, setSetting } from './agent-repo';
import { guardLlmModel, guardStartInterval, isRecord, isString } from '../contracts/guards';
import {
  SETTING_LLM_ENABLED,
  ConfigurableConversationProvider,
  type LlmTestResult,
} from './llm-provider';
import { badRequest, HttpStatusError, register, requireUser } from './route-helpers';

export interface LlmModelOption {
  id: string;
  kinds: string[];
  source: string;
}

export interface LlmStatusResponse {
  enabled: boolean;
  available: boolean;
  model: string | null;
  startIntervalMinutes: number;
  minIntervalMinutes: number;
  lastServedBy: 'llm' | 'mock';
  lastError: string | null;
}

export function registerLlmRoutes(
  app: WorkbenchServer,
  provider: ConfigurableConversationProvider,
  host: HostClient,
): void {
  register(app, 'GET', '/api/llm/status', ({ database }) => {
    requireUser(database);
    const status = provider.status();
    const response: LlmStatusResponse = {
      enabled: getSetting<boolean>(database, SETTING_LLM_ENABLED, status.enabled),
      available: status.available,
      model: status.model,
      startIntervalMinutes: getSetting<number>(
        database,
        SETTING_LLM_START_INTERVAL_MINUTES,
        DEFAULT_START_INTERVAL_MINUTES,
      ),
      minIntervalMinutes: MIN_START_INTERVAL_MINUTES,
      lastServedBy: status.lastServedBy,
      lastError: status.lastError,
    };
    return response;
  });

  register(app, 'POST', '/api/llm/mode', ({ database, body }) => {
    requireUser(database);
    if (!isRecord(body) || typeof body.enabled !== 'boolean') throw badRequest('Body must be { "enabled": boolean }.');
    setSetting(database, SETTING_LLM_ENABLED, body.enabled);
    return { enabled: body.enabled };
  });

  register(app, 'GET', '/api/llm/models', async ({ database }) => {
    requireUser(database);
    const catalog = await fetchTextCatalog(host);
    return { models: catalog, defaultModel: getSetting<string | null>(database, SETTING_LLM_MODEL, null) };
  });

  register(app, 'PUT', '/api/llm/model', async ({ database, body }) => {
    requireUser(database);
    const model = guardLlmModel(body);
    if (!model) throw badRequest('Body must be { "model": string } with a non-empty id (max 80 chars).');
    const catalog = await fetchTextCatalog(host);
    if (!catalog.some((option) => option.id === model)) {
      throw new HttpStatusError(422, 'LLM_MODEL_UNKNOWN', `Model "${model}" is not available in the Host text-model catalog.`);
    }
    setSetting(database, SETTING_LLM_MODEL, model);
    return { model };
  });

  register(app, 'PUT', '/api/llm/start-interval', ({ database, body }) => {
    requireUser(database);
    const minutes = guardStartInterval(body);
    if (minutes === null) {
      throw badRequest(`Body must be { "minutes": integer } between ${MIN_START_INTERVAL_MINUTES} and ${MAX_START_INTERVAL_MINUTES} minutes per start.`);
    }
    setSetting(database, SETTING_LLM_START_INTERVAL_MINUTES, minutes);
    return { minutes, minIntervalMinutes: MIN_START_INTERVAL_MINUTES };
  });

  register(app, 'POST', '/api/llm/test', async (): Promise<LlmTestResult> => {
    return provider.testGeneration();
  });
}

interface CatalogModelShape {
  id?: unknown;
  kinds?: unknown;
  source?: unknown;
}

async function fetchTextCatalog(host: HostClient): Promise<LlmModelOption[]> {
  let catalog: { models?: CatalogModelShape[] };
  try {
    catalog = (await host.llm.listModels({})) as { models?: CatalogModelShape[] };
  } catch {
    throw new HttpStatusError(503, 'LLM_CATALOG_UNAVAILABLE', 'The Host model catalog is currently unavailable. Retry in a moment.');
  }
  return (catalog.models ?? [])
    .filter((entry) => isString(entry.id) && Array.isArray(entry.kinds) && entry.kinds.includes('text'))
    .map((entry) => ({
      id: entry.id as string,
      kinds: (entry.kinds as unknown[]).filter(isString),
      source: isString(entry.source) ? entry.source : 'platform',
    }));
}
