// ABOUTME: Shared route helpers: typed HTTP errors and a wrapper that maps them to responses.

import type { RouteContext, WorkbenchServer } from '../../sdk/runtime.mjs';
import { getLocalUser, getUserAgent, type AgentRow, type UserRow } from './agent-repo';
import { httpError } from './util';

export class HttpStatusError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'HttpStatusError';
  }
}

type Handler = (context: RouteContext) => unknown | Promise<unknown>;

/** Route wrapper: business handlers throw HttpStatusError; everything else stays a 500. */
export function wrap(handler: Handler): Handler {
  return async (context: RouteContext) => {
    try {
      return await handler(context);
    } catch (error) {
      if (error instanceof HttpStatusError) {
        return httpError(error.status, error.code, error.message);
      }
      throw error;
    }
  };
}

export function register(
  app: WorkbenchServer,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  handler: Handler,
): void {
  app.route(method, path, wrap(handler));
}

export function requireUser(db: RouteContext['database']): UserRow {
  const user = getLocalUser(db);
  if (!user) throw new HttpStatusError(409, 'USER_MISSING', 'Local profile is missing. Restart the app to re-seed.');
  return user;
}

export function requireUserAgent(db: RouteContext['database']): AgentRow {
  const agent = getUserAgent(db);
  if (!agent) throw new HttpStatusError(404, 'AGENT_MISSING', 'Create your digital twin before opening this screen.');
  return agent;
}

export function findUserAgent(db: RouteContext['database']): AgentRow | undefined {
  return getUserAgent(db);
}

export function badRequest(message: string): HttpStatusError {
  return new HttpStatusError(400, 'REQUEST_INVALID', message);
}

export function notFound(message: string): HttpStatusError {
  return new HttpStatusError(404, 'NOT_FOUND', message);
}

export function conflict(message: string): HttpStatusError {
  return new HttpStatusError(409, 'CONFLICT', message);
}
