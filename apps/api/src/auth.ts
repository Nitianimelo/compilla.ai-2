import type { Request } from "express"

const MONO_USER_ID = "local"

/**
 * Returns the current user identifier for the request.
 *
 * Mono-user mode (today): always returns "local".
 * SaaS mode (future): read from session cookie / JWT here. Every code path
 * that scopes data per user already calls this — the swap is one function.
 */
export function getCurrentUserId(_request: Request): string {
  return process.env.COMPILLA_USER_ID?.trim() || MONO_USER_ID
}
