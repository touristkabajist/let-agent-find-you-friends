// ABOUTME: Server composition: database, providers, simulation engine, seed and HTTP routes.

import { createWorkbenchServer } from '../../sdk/runtime.mjs';
import { registerAppRoute } from './app-route';
import { registerAgentRoutes } from './agent-routes';
import { registerCityRoutes } from './city-routes';
import { registerSocialRoutes } from './social-routes';
import { registerCommerceRoutes } from './commerce-routes';
import { registerLlmRoutes } from './llm-routes';
import { registerMbtiRoutes } from './mbti-routes';
import { MbtiWeeklyScheduler } from './mbti-scheduler';
import { SimulationEngine } from './simulation';
import { seedIfNeeded } from './seed';
import { seedKnowledgeLibraryIfNeeded } from './library-seed';
import { registerLibraryRoutes } from './library-routes';
import { createBookstoreTickHook } from './library-tick';
import { getSetting } from './agent-repo';
import {
  DEFAULT_START_INTERVAL_MINUTES,
  SETTING_LLM_MODEL,
  SETTING_LLM_START_INTERVAL_MINUTES,
} from '../contracts/llm';
import {
  ConfigurableConversationProvider,
  DEFAULT_WORKBENCH_MODEL,
  LlmConversationProvider,
  SETTING_LLM_ENABLED,
} from './llm-provider';

const app = await createWorkbenchServer(import.meta.url);

// Live dialogue prefers the Host LLM capability and degrades to the template engine.
// The model id is settings-backed (validated against the Host catalog on write) and
// resolved per call, so a model switch takes effect without a restart.
const llmProvider = new LlmConversationProvider(
  app.host,
  () => getSetting<string | null>(app.database, SETTING_LLM_MODEL, null),
);
const conversationProvider = new ConfigurableConversationProvider(
  {
    getSetting: <T,>(key: string, fallback: T): T => getSetting(app.database, key, fallback),
  },
  llmProvider,
);

const engine = new SimulationEngine(app.database, conversationProvider);
engine.bindStartInterval(() => getSetting<number>(
  app.database,
  SETTING_LLM_START_INTERVAL_MINUTES,
  DEFAULT_START_INTERVAL_MINUTES,
));

// Weekly MBTI assessment: every Monday 00:00 (UTC+8), idempotent via a settings marker.
const mbtiScheduler = new MbtiWeeklyScheduler(app.database);
await seedIfNeeded(app.database, engine);
// Knowledge Library seeding is independent of the city seed so existing databases
// receive the taxonomy, book assets, bookshelves and knowledge products on upgrade.
seedKnowledgeLibraryIfNeeded(app.database);

registerAppRoute(app);
registerAgentRoutes(app, engine);
registerCityRoutes(app, engine);
registerSocialRoutes(app);
registerCommerceRoutes(app);
registerLlmRoutes(app, conversationProvider, app.host);
registerMbtiRoutes(app, mbtiScheduler);
registerLibraryRoutes(app);
// Bookstore visits accumulate reading-history events through the simulation tick.
engine.bindLibraryHook(createBookstoreTickHook(app.database));

// Surface the active model and start-rate window for operational visibility.
const llmEnabled = getSetting<boolean>(app.database, SETTING_LLM_ENABLED, true);
const activeModel = getSetting<string | null>(app.database, SETTING_LLM_MODEL, null) ?? DEFAULT_WORKBENCH_MODEL;
const startInterval = getSetting<number>(app.database, SETTING_LLM_START_INTERVAL_MINUTES, DEFAULT_START_INTERVAL_MINUTES);
process.stdout.write(
  `agent-networking listening; conversation engine: llm=${llmEnabled ? 'on' : 'off'} model=${activeModel} startInterval=${startInterval}min\n`,
);

engine.start();
mbtiScheduler.start();
// Startup catch-up: performs the weekly run immediately if the current Monday
// boundary was missed while the workbench was offline (no-op when already done).
try {
  const catchUp = mbtiScheduler.runDue();
  process.stdout.write(`mbti-weekly: ran=${catchUp.ran} boundary=${catchUp.boundary} agents=${catchUp.agents.length}\n`);
} catch (error) {
  process.stdout.write(`mbti-weekly-catchup-failed: ${error instanceof Error ? error.message : String(error)}\n`);
}
const listener = await app.listen();
process.stdout.write(`agent-networking listening on ${listener.url}\n`);
