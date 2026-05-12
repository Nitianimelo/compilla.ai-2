import fs from "node:fs/promises"
import path from "node:path"
import AdmZip from "adm-zip"

const GITHUB_API = "https://api.github.com"

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  ".next",
  ".vite",
  ".turbo",
  ".cache",
  ".vercel",
  ".idea",
  ".vscode",
  "build",
  "out",
])

const IGNORED_FILES = new Set([".DS_Store", "Thumbs.db"])

const MAX_FILE_SIZE = 50 * 1024 * 1024

function ghHeaders(token: string): Record<string, string> {
  return {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "Compilla.ai",
    Authorization: `Bearer ${token}`,
  }
}

async function ghFetch(token: string, endpoint: string, init: RequestInit = {}): Promise<Response> {
  const url = endpoint.startsWith("http") ? endpoint : `${GITHUB_API}${endpoint}`
  const headers = { ...ghHeaders(token), ...((init.headers as Record<string, string>) ?? {}) }
  return fetch(url, { ...init, headers })
}

async function ghJson<T>(token: string, endpoint: string, init: RequestInit = {}): Promise<T> {
  const response = await ghFetch(token, endpoint, init)
  if (!response.ok) {
    const text = await response.text().catch(() => "")
    throw new Error(
      `GitHub ${init.method || "GET"} ${endpoint} failed (HTTP ${response.status}): ${text.slice(0, 240)}`,
    )
  }
  return (await response.json()) as T
}

export type GithubRepoInfo = {
  full_name: string
  default_branch: string
  private: boolean
  description: string | null
  owner: { login: string }
  name: string
}

export async function getRepoInfo(token: string, owner: string, repo: string): Promise<GithubRepoInfo> {
  return ghJson<GithubRepoInfo>(token, `/repos/${owner}/${repo}`)
}

export async function listRepoBranches(
  token: string,
  owner: string,
  repo: string,
): Promise<Array<{ name: string; commit_sha: string }>> {
  const data = await ghJson<Array<{ name: string; commit: { sha: string } }>>(
    token,
    `/repos/${owner}/${repo}/branches?per_page=100`,
  )
  return data.map((item) => ({ name: item.name, commit_sha: item.commit.sha }))
}

export async function getBranchHead(
  token: string,
  owner: string,
  repo: string,
  branch: string,
): Promise<{ sha: string } | null> {
  const response = await ghFetch(
    token,
    `/repos/${owner}/${repo}/git/refs/heads/${encodeURIComponent(branch)}`,
  )
  if (response.status === 404) return null
  if (!response.ok) {
    const text = await response.text().catch(() => "")
    throw new Error(`GitHub branch lookup failed (HTTP ${response.status}): ${text.slice(0, 240)}`)
  }
  const data = (await response.json()) as { object: { sha: string } }
  return { sha: data.object.sha }
}

export async function createBranchFrom(
  token: string,
  owner: string,
  repo: string,
  branch: string,
  fromSha: string,
): Promise<void> {
  await ghJson(token, `/repos/${owner}/${repo}/git/refs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: fromSha }),
  })
}

async function createBlob(
  token: string,
  owner: string,
  repo: string,
  content: Buffer,
): Promise<string> {
  const data = await ghJson<{ sha: string }>(token, `/repos/${owner}/${repo}/git/blobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: content.toString("base64"),
      encoding: "base64",
    }),
  })
  return data.sha
}

type TreeItem = { path: string; mode: "100644"; type: "blob"; sha: string }

async function createTree(
  token: string,
  owner: string,
  repo: string,
  items: TreeItem[],
): Promise<string> {
  const data = await ghJson<{ sha: string }>(token, `/repos/${owner}/${repo}/git/trees`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tree: items }),
  })
  return data.sha
}

async function createCommit(
  token: string,
  owner: string,
  repo: string,
  treeSha: string,
  parents: string[],
  message: string,
): Promise<string> {
  const data = await ghJson<{ sha: string }>(token, `/repos/${owner}/${repo}/git/commits`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tree: treeSha, parents, message }),
  })
  return data.sha
}

async function updateBranchRef(
  token: string,
  owner: string,
  repo: string,
  branch: string,
  sha: string,
): Promise<void> {
  await ghJson(token, `/repos/${owner}/${repo}/git/refs/heads/${encodeURIComponent(branch)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sha, force: false }),
  })
}

function shouldSkip(relativePath: string): boolean {
  const segments = relativePath.split("/")
  for (const segment of segments) {
    if (IGNORED_DIRS.has(segment)) return true
    if (IGNORED_FILES.has(segment)) return true
  }
  return false
}

async function walkProjectFiles(
  projectPath: string,
): Promise<Array<{ rel: string; abs: string; size: number }>> {
  const results: Array<{ rel: string; abs: string; size: number }> = []

  async function walk(relativeDir: string): Promise<void> {
    const dir = relativeDir ? path.join(projectPath, relativeDir) : projectPath
    const entries = await fs.readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
      const rel = relativeDir ? `${relativeDir}/${entry.name}` : entry.name
      if (shouldSkip(rel)) continue
      const abs = path.join(projectPath, rel)
      if (entry.isDirectory()) {
        await walk(rel)
      } else if (entry.isFile()) {
        const stat = await fs.stat(abs)
        if (stat.size > MAX_FILE_SIZE) continue
        results.push({ rel: rel.replace(/\\/g, "/"), abs, size: stat.size })
      }
    }
  }

  await walk("")
  return results
}

export type PushResult = {
  commit_sha: string
  branch_created: boolean
  files_count: number
  html_url: string
}

export async function pushProjectToRepo(opts: {
  token: string
  owner: string
  repo: string
  branch: string
  defaultBranch: string
  projectPath: string
  message: string
}): Promise<PushResult> {
  const { token, owner, repo, branch, defaultBranch, projectPath, message } = opts

  let baseRef = await getBranchHead(token, owner, repo, branch)
  let branchCreated = false
  if (!baseRef) {
    const fallback = await getBranchHead(token, owner, repo, defaultBranch)
    if (!fallback) {
      throw new Error(
        `Default branch "${defaultBranch}" not found. Create at least one commit on the repo first.`,
      )
    }
    await createBranchFrom(token, owner, repo, branch, fallback.sha)
    baseRef = fallback
    branchCreated = true
  }

  const files = await walkProjectFiles(projectPath)
  if (files.length === 0) throw new Error("Project has no files to push.")

  const treeItems: TreeItem[] = []
  for (const file of files) {
    const content = await fs.readFile(file.abs)
    const sha = await createBlob(token, owner, repo, content)
    treeItems.push({ path: file.rel, mode: "100644", type: "blob", sha })
  }

  const newTreeSha = await createTree(token, owner, repo, treeItems)
  const newCommitSha = await createCommit(token, owner, repo, newTreeSha, [baseRef.sha], message)
  await updateBranchRef(token, owner, repo, branch, newCommitSha)

  return {
    commit_sha: newCommitSha,
    branch_created: branchCreated,
    files_count: files.length,
    html_url: `https://github.com/${owner}/${repo}/commit/${newCommitSha}`,
  }
}

export async function createPullRequest(opts: {
  token: string
  owner: string
  repo: string
  title: string
  body?: string
  base: string
  head: string
}): Promise<{ html_url: string; number: number }> {
  const data = await ghJson<{ html_url: string; number: number }>(
    opts.token,
    `/repos/${opts.owner}/${opts.repo}/pulls`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: opts.title,
        body: opts.body ?? "",
        base: opts.base,
        head: opts.head,
      }),
    },
  )
  return { html_url: data.html_url, number: data.number }
}

export async function importRepoZip(opts: {
  token: string
  owner: string
  repo: string
  ref: string
  destDir: string
}): Promise<{ files_count: number }> {
  const { token, owner, repo, ref, destDir } = opts
  const response = await ghFetch(
    token,
    `/repos/${owner}/${repo}/zipball/${encodeURIComponent(ref)}`,
    { redirect: "follow" },
  )
  if (!response.ok) {
    const text = await response.text().catch(() => "")
    throw new Error(`Failed to download repo archive (HTTP ${response.status}): ${text.slice(0, 240)}`)
  }

  const buffer = Buffer.from(await response.arrayBuffer())
  const zip = new AdmZip(buffer)
  const entries = zip.getEntries()

  await fs.mkdir(destDir, { recursive: true })

  let prefix = ""
  for (const entry of entries) {
    const slashIndex = entry.entryName.indexOf("/")
    if (slashIndex > 0) {
      prefix = entry.entryName.slice(0, slashIndex + 1)
      break
    }
  }

  const resolvedDest = path.resolve(destDir)
  let count = 0

  for (const entry of entries) {
    if (entry.isDirectory) continue
    const rel = entry.entryName.startsWith(prefix)
      ? entry.entryName.slice(prefix.length)
      : entry.entryName
    if (!rel || rel.endsWith("/")) continue
    if (shouldSkip(rel)) continue

    const targetPath = path.resolve(destDir, rel)
    if (targetPath !== resolvedDest && !targetPath.startsWith(resolvedDest + path.sep)) continue

    await fs.mkdir(path.dirname(targetPath), { recursive: true })
    await fs.writeFile(targetPath, entry.getData())
    count++
  }

  return { files_count: count }
}

export function parseFullName(fullName: string): { owner: string; repo: string } {
  const slash = fullName.indexOf("/")
  if (slash <= 0 || slash === fullName.length - 1) {
    throw new Error(`Invalid repository identifier: ${fullName}`)
  }
  return { owner: fullName.slice(0, slash), repo: fullName.slice(slash + 1) }
}

export function suggestBranchName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32)
  const ts = Math.floor(Date.now() / 1000)
  return `compilla/${slug || "update"}-${ts}`
}
