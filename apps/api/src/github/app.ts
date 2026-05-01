import fs from "node:fs"
import jwt from "jsonwebtoken"

export type GithubAccount = {
  id: number
  login: string
  type: "User" | "Organization"
  avatar_url: string
}

export type GithubRepo = {
  id: number
  full_name: string
  private: boolean
  default_branch: string
}

export type GithubUser = {
  id: number
  login: string
  avatar_url: string
  name?: string
}

export type GithubConfig = {
  appId?: string
  appSlug?: string
  clientId?: string
  clientSecret?: string
  privateKey?: string
  baseUrl: string
}

let cachedConfig: GithubConfig | null = null

function readEnv(key: string): string | undefined {
  const value = process.env[key]?.trim()
  return value && value.length > 0 ? value : undefined
}

function loadPrivateKey(): string | undefined {
  const inline = readEnv("GITHUB_APP_PRIVATE_KEY")
  if (inline) return inline.replace(/\\n/g, "\n")
  const path = readEnv("GITHUB_APP_PRIVATE_KEY_PATH")
  if (!path) return undefined
  try {
    return fs.readFileSync(path, "utf8")
  } catch {
    return undefined
  }
}

export function getGithubConfig(): GithubConfig {
  if (cachedConfig) return cachedConfig
  cachedConfig = {
    appId: readEnv("GITHUB_APP_ID"),
    appSlug: readEnv("GITHUB_APP_SLUG"),
    clientId: readEnv("GITHUB_APP_CLIENT_ID"),
    clientSecret: readEnv("GITHUB_APP_CLIENT_SECRET"),
    privateKey: loadPrivateKey(),
    baseUrl: readEnv("APP_BASE_URL") || "http://localhost:8000",
  }
  return cachedConfig
}

export function isGithubConfigured(): boolean {
  const c = getGithubConfig()
  return Boolean(c.appId && c.appSlug && c.clientId && c.clientSecret && c.privateKey)
}

/** Signs a short-lived (10min) JWT proving we are the GitHub App. */
export function createAppJwt(): string {
  const { appId, privateKey } = getGithubConfig()
  if (!appId || !privateKey) throw new Error("GitHub App credentials are not configured.")
  const now = Math.floor(Date.now() / 1000)
  return jwt.sign(
    { iat: now - 60, exp: now + 9 * 60, iss: appId },
    privateKey,
    { algorithm: "RS256" },
  )
}

async function githubFetch(url: string, init: RequestInit & { auth: string }): Promise<Response> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "Compilla.ai",
      Authorization: init.auth,
      ...(init.headers ?? {}),
    },
  })
  return response
}

/** Exchanges an OAuth code for a user access token. */
export async function exchangeCodeForUserToken(code: string): Promise<string> {
  const { clientId, clientSecret } = getGithubConfig()
  if (!clientId || !clientSecret) throw new Error("GitHub OAuth client is not configured.")
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "User-Agent": "Compilla.ai",
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
    }),
  })
  if (!response.ok) {
    throw new Error(`GitHub OAuth exchange failed (HTTP ${response.status}).`)
  }
  const data = (await response.json()) as {
    access_token?: string
    error?: string
    error_description?: string
  }
  if (data.error) {
    throw new Error(`GitHub OAuth error: ${data.error_description || data.error}`)
  }
  if (!data.access_token) {
    throw new Error("GitHub OAuth response did not include an access_token.")
  }
  return data.access_token
}

export async function fetchAuthenticatedUser(userToken: string): Promise<GithubUser> {
  const response = await githubFetch("https://api.github.com/user", {
    auth: `Bearer ${userToken}`,
  })
  if (!response.ok) throw new Error(`GitHub /user failed (HTTP ${response.status}).`)
  return (await response.json()) as GithubUser
}

export async function fetchInstallationDetails(
  installationId: number,
): Promise<{ id: number; account: GithubAccount }> {
  const response = await githubFetch(
    `https://api.github.com/app/installations/${installationId}`,
    { auth: `Bearer ${createAppJwt()}` },
  )
  if (!response.ok) {
    throw new Error(`GitHub installation lookup failed (HTTP ${response.status}).`)
  }
  return (await response.json()) as { id: number; account: GithubAccount }
}

export async function createInstallationToken(
  installationId: number,
): Promise<{ token: string; expires_at: string }> {
  const response = await githubFetch(
    `https://api.github.com/app/installations/${installationId}/access_tokens`,
    { method: "POST", auth: `Bearer ${createAppJwt()}` },
  )
  if (!response.ok) {
    throw new Error(`GitHub installation token failed (HTTP ${response.status}).`)
  }
  return (await response.json()) as { token: string; expires_at: string }
}

export async function fetchInstallationRepos(installationToken: string): Promise<GithubRepo[]> {
  const response = await githubFetch(
    "https://api.github.com/installation/repositories?per_page=100",
    { auth: `Bearer ${installationToken}` },
  )
  if (!response.ok) throw new Error(`GitHub repos fetch failed (HTTP ${response.status}).`)
  const data = (await response.json()) as {
    repositories: Array<{ id: number; full_name: string; private: boolean; default_branch: string }>
  }
  return data.repositories.map((r) => ({
    id: r.id,
    full_name: r.full_name,
    private: r.private,
    default_branch: r.default_branch,
  }))
}
