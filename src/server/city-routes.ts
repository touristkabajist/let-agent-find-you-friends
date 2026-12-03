// ABOUTME: Virtual city state, building detail, activity feed and simulation control.

import type { WorkbenchServer } from '../../sdk/runtime.mjs';
import { LOCATION_MAP, LOCATIONS, type CityState, type LocationKey } from '../contracts/domain';
import { isLocationKey } from '../contracts/guards';
import { listAgents, listFeed, type AgentRow } from './agent-repo';
import {
  listActiveConversations, listMessages, toConversationView, totalConversationCount,
} from './social-repo';
import { notFound, register } from './route-helpers';
import type { SimulationEngine } from './simulation';

export function registerCityRoutes(app: WorkbenchServer, engine: SimulationEngine): void {
  register(app, 'GET', '/api/locations', () => ({ locations: LOCATIONS }));

  register(app, 'GET', '/api/city/state', ({ database }) => {
    const snapshot = engine.cityState();
    const status = engine.status();
    const state: CityState = {
      now: new Date().toISOString(),
      tick: status.tick,
      running: status.running,
      agents: snapshot.agents,
      activeConversationCount: snapshot.activeConversationCount,
      totalConversations: totalConversationCount(database),
    };
    return state;
  });

  register(app, 'GET', '/api/locations/:key', ({ database, params }) => {
    if (!isLocationKey(params.key)) throw notFound('Unknown building. The city has four permanent venues.');
    const key: LocationKey = params.key;
    const location = LOCATION_MAP[key];
    const snapshot = engine.cityState();
    const agents = snapshot.agents.filter((agent) => agent.locationKey === key);
    const rows = listAgents(database);
    const agentMap = new Map<string, AgentRow>(rows.map((row) => [row.agentId, row]));
    const conversations = listActiveConversations(database)
      .filter((conversation) => conversation.locationKey === key)
      .map((conversation) => toConversationView(
        conversation,
        listMessages(database, conversation.conversationId),
        agentMap,
      ));
    return { location, agents, conversations };
  });

  register(app, 'GET', '/api/feed', ({ database, url }) => {
    const rawLimit = Number(url.searchParams.get('limit') ?? '30');
    const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(100, Math.floor(rawLimit))) : 30;
    return { feed: listFeed(database, limit) };
  });

  register(app, 'GET', '/api/sim/status', () => ({ simulation: engine.status() }));

  register(app, 'POST', '/api/sim/tick', async ({ database }) => {
    await engine.runTick();
    return {
      simulation: engine.status(),
      totalConversations: totalConversationCount(database),
    };
  });
}
