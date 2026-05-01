import fs from "node:fs/promises"
import path from "node:path"
import { safeJoin, toPosixPath, uploadsDirName } from "./paths.js"

const ignored = new Set(["node_modules", ".git", "dist", ".next", ".vite"])
const textExtensions = new Set([
  ".css",
  ".html",
  ".js",
  ".json",
  ".jsx",
  ".md",
  ".mjs",
  ".ts",
  ".tsx",
  ".txt",
  ".yml",
  ".yaml",
])

export async function listFiles(projectPath: string) {
  const results: Array<{ path: string; type: string; size: number }> = []

  async function walk(relativeDir = "") {
    const dir = safeJoin(projectPath, relativeDir)
    const entries = await fs.readdir(dir, { withFileTypes: true })

    for (const entry of entries) {
      if (ignored.has(entry.name)) continue
      const relativePath = toPosixPath(path.posix.join(toPosixPath(relativeDir), entry.name))
      const absolutePath = safeJoin(projectPath, relativePath)
      const stat = await fs.stat(absolutePath)

      if (entry.isDirectory()) {
        await walk(relativePath)
        continue
      }

      results.push({
        path: relativePath,
        type: "file",
        size: stat.size,
      })
    }
  }

  await walk()
  return results.sort((a, b) => a.path.localeCompare(b.path))
}

export async function readProjectFile(projectPath: string, relativePath: string) {
  const absolutePath = safeJoin(projectPath, relativePath)
  const extension = path.extname(absolutePath).toLowerCase()

  if (!textExtensions.has(extension)) {
    return {
      binary: true,
      content: "",
      url: null,
    }
  }

  return {
    binary: false,
    content: await fs.readFile(absolutePath, "utf8"),
  }
}

export async function writeProjectFile(projectPath: string, relativePath: string, content: string) {
  const absolutePath = safeJoin(projectPath, relativePath)
  await fs.mkdir(path.dirname(absolutePath), { recursive: true })
  await fs.writeFile(absolutePath, content)
  return { ok: true }
}

export async function saveUpload(projectPath: string, input: {
  filename: string
  media_type: string
  content_base64: string
}) {
  const filename = path.basename(input.filename)
  const relativePath = `${uploadsDirName}/${filename}`
  const absolutePath = safeJoin(projectPath, relativePath)
  await fs.mkdir(path.dirname(absolutePath), { recursive: true })
  await fs.writeFile(absolutePath, Buffer.from(input.content_base64, "base64"))

  return {
    path: relativePath,
    filename,
    media_type: input.media_type,
  }
}
