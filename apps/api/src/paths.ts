import path from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const rootDir = path.resolve(__dirname, "../../..")
export const dataDir = path.join(rootDir, ".data")
export const workspaceRoot = path.join(rootDir, ".workspaces")
export const uploadsDirName = "uploads"

export function toPosixPath(value: string) {
  return value.replace(/\\/g, "/").replace(/^\/+/, "")
}

export function safeJoin(base: string, relativePath = "") {
  const normalized = toPosixPath(relativePath)
  const resolved = path.resolve(base, normalized)
  const baseResolved = path.resolve(base)

  if (resolved !== baseResolved && !resolved.startsWith(baseResolved + path.sep)) {
    throw new Error("Path escapes workspace.")
  }

  return resolved
}
