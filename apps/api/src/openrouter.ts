import { opencode } from "./opencode.js"
import { readDb, writeDb } from "./storage.js"

const defaultModel = "anthropic/claude-sonnet-4.5"

export function maskKey(key?: string) {
  if (!key) return null
  if (key.length <= 12) return "sk-or-***"
  return `${key.slice(0, 8)}...${key.slice(-4)}`
}

export async function getOpenRouterConfig() {
  const db = await readDb()
  const key = db.config.openrouter_api_key || process.env.OPENROUTER_API_KEY
  const model = db.config.openrouter_default_model || process.env.OPENROUTER_DEFAULT_MODEL || defaultModel

  return { key, model, source: db.config.openrouter_api_key ? "runtime" : key ? "env" : null }
}

export async function getOpenRouterStatus(extra?: Partial<{
  ok: boolean
  error: string
  connection: "unknown" | "missing_key" | "auth_error" | "ok" | "error"
}>) {
  const config = await getOpenRouterConfig()

  return {
    configured: Boolean(config.key),
    source: config.source,
    masked_key: maskKey(config.key),
    default_model: config.model,
    connection: extra?.connection ?? (config.key ? "unknown" : "missing_key"),
    fallback_active: !config.key,
    ok: extra?.ok,
    error: extra?.error,
  }
}

export async function saveOpenRouterConfig(input: { api_key?: string; default_model?: string }) {
  const db = await readDb()
  db.config.openrouter_api_key = input.api_key || db.config.openrouter_api_key || process.env.OPENROUTER_API_KEY
  db.config.openrouter_default_model = input.default_model || db.config.openrouter_default_model || defaultModel
  await writeDb(db)

  if (db.config.openrouter_api_key) {
    try {
      await opencode.auth.set({
        providerID: "openrouter",
        auth: { type: "api", key: db.config.openrouter_api_key },
      })
    } catch {
      // The OpenCode server may not be running yet. The key remains stored for the API runtime.
    }
  }

  return getOpenRouterStatus({ ok: true, connection: db.config.openrouter_api_key ? "ok" : "missing_key" })
}

export async function testOpenRouter(apiKey?: string) {
  const config = await getOpenRouterConfig()
  const key = apiKey || config.key

  if (!key) {
    return getOpenRouterStatus({ ok: false, connection: "missing_key", error: "OPENROUTER_API_KEY ausente." })
  }

  try {
    const response = await fetch("https://openrouter.ai/api/v1/models", {
      headers: { Authorization: `Bearer ${key}` },
    })

    if (response.status === 401 || response.status === 403) {
      return getOpenRouterStatus({ ok: false, connection: "auth_error", error: "Chave rejeitada pelo OpenRouter." })
    }

    if (!response.ok) {
      return getOpenRouterStatus({ ok: false, connection: "error", error: `OpenRouter retornou ${response.status}.` })
    }

    return getOpenRouterStatus({ ok: true, connection: "ok" })
  } catch (error) {
    return getOpenRouterStatus({
      ok: false,
      connection: "error",
      error: error instanceof Error ? error.message : "Falha ao conectar no OpenRouter.",
    })
  }
}

export async function listOpenRouterModels(apiKey?: string) {
  const config = await getOpenRouterConfig()
  const key = apiKey || config.key
  const headers = key ? { Authorization: `Bearer ${key}` } : undefined
  const response = await fetch("https://openrouter.ai/api/v1/models", { headers })

  if (!response.ok) {
    throw new Error(`OpenRouter models failed with ${response.status}.`)
  }

  const data = (await response.json()) as {
    data?: Array<{
      id: string
      name?: string
      description?: string
      context_length?: number
      pricing?: { prompt?: string; completion?: string }
    }>
  }

  return (data.data ?? []).map((model) => ({
    id: model.id,
    name: model.name || model.id,
    description: model.description || null,
    context_length: model.context_length ?? null,
    price_input_per_million: Number(model.pricing?.prompt ?? 0) * 1_000_000,
    price_output_per_million: Number(model.pricing?.completion ?? 0) * 1_000_000,
  }))
}
