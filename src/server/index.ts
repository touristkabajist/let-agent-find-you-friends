// ABOUTME: Server composition: database, providers, simulation engine, seed and HTTP routes.

import { createWorkbenchServer } from '../../sdk/runtime.mjs';
import { registerAppRoute } from './app-route';
import { registerAgentRoutes } from './agent-routes';
import { registerCityRoutes } from './city-routes';
import { registerSocialRoutes } from './social-routes';
import { registerCommerceRoutes } from './commerce-routes';
import { registerLlmRoutes } from './llm-routes';
import { SimulationEngine } from './simulation';
import { seedIfNeeded } from './seed';
import { getSetting } from './agent-repo';
import {
  ConfigurableConversationProvider,
  DEFAULT_WORKBENCH_MODEL,
  LlmConversationProvider,
  SETTING_LLM_ENABLED,
} from './llm-provider';

const app = await createWorkbenchServer(import.meta.url);

// Live dialogue prefers the Host LLM capability and degrades to the template engine.
const llmProvider = new LlmConversationProvider(app.host);
const conversationProvider = new ConfigurableConversationProvider(
  {
    getSetting: <T,>(key: string, fallback: T): T => getSetting(app.database, key, fallback),
  },
  llmProvider,
);

const engine = new SimulationEngine(app.database, conversationProvider);
await seedIfNeeded(app.database, engine);

registerAppRoute(app);
registerAgentRoutes(app, engine);
registerCityRoutes(app, engine);
registerSocialRoutes(app);
registerCommerceRoutes(app);
registerLlmRoutes(app, conversationProvider);

// Surface the hard-pinned model for operational visibility.
const llmEnabled = getSetting<boolean>(app.database, SETTING_LLM_ENABLED, true);
process.stdout.write(
  `agent-networking listening; conversation engine: llm=${llmEnabled ? 'on' : 'off'} model=${DEFAULT_WORKBENCH_MODEL}\n`,
);

engine.start();
const listener = await app.listen();
process.stdout.write(`agent-networking listening on ${listener.url}\n`);
