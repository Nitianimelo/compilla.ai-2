import { randomUUID } from "node:crypto"

type StateEntry = { userId: string; createdAt: number }

const STATE_TTL_MS = 5 * 60 * 1000
const states = new Map<string, StateEntry>()

function pruneExpired(now: number) {
  const cutoff = now - STATE_TTL_MS
  for (const [key, entry] of states) {
    if (entry.createdAt < cutoff) states.delete(key)
  }
}

/** Mints a fresh CSPRNG state value bound to the given user. */
export function createState(userId: string): string {
  const value = randomUUID()
  const now = Date.now()
  pruneExpired(now)
  states.set(value, { userId, createdAt: now })
  return value
}

/** Validates and consumes a state value (one-shot). Returns the bound user or null. */
export function consumeState(value: string): StateEntry | null {
  const entry = states.get(value)
  if (!entry) return null
  states.delete(value)
  if (Date.now() - entry.createdAt > STATE_TTL_MS) return null
  return entry
}
