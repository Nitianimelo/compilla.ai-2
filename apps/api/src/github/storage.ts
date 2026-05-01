import { readDb, writeDb } from "../storage.js"
import { decrypt } from "./crypto.js"
import type { GithubAccount, GithubRepo } from "./app.js"

export type GithubConnection = {
  user_id: string
  installation_id: number
  account: GithubAccount
  encrypted_user_token: string
  repos: GithubRepo[]
  connected_at: string
  updated_at: string
}

export type GithubConnectionPublic = Omit<GithubConnection, "encrypted_user_token">

export async function getGithubConnection(userId: string): Promise<GithubConnection | null> {
  const db = await readDb()
  return db.github_connections.find((c) => c.user_id === userId) ?? null
}

export async function saveGithubConnection(connection: GithubConnection): Promise<void> {
  const db = await readDb()
  const index = db.github_connections.findIndex((c) => c.user_id === connection.user_id)
  if (index >= 0) {
    db.github_connections[index] = connection
  } else {
    db.github_connections.push(connection)
  }
  await writeDb(db)
}

export async function deleteGithubConnection(userId: string): Promise<void> {
  const db = await readDb()
  db.github_connections = db.github_connections.filter((c) => c.user_id !== userId)
  await writeDb(db)
}

export function publicView(connection: GithubConnection): GithubConnectionPublic {
  const { encrypted_user_token: _ignored, ...rest } = connection
  return rest
}

/** Decrypts and returns the stored user OAuth token, or null if not connected. */
export async function getGithubUserToken(userId: string): Promise<string | null> {
  const connection = await getGithubConnection(userId)
  if (!connection?.encrypted_user_token) return null
  return decrypt(connection.encrypted_user_token)
}
