import fs from "node:fs/promises"
import path from "node:path"
import { randomUUID } from "node:crypto"
import { dataDir, safeJoin, uploadsDirName, workspaceRoot } from "./paths.js"
import { LANDING_TEMPLATES } from "./templates.js"
import type { GithubConnection } from "./github/storage.js"

export type GithubProjectLink = {
  installation_id: number
  owner: string
  repo: string
  full_name: string
  default_branch: string
  branch: string
  last_pushed_sha?: string
  last_pushed_at?: string
  linked_at: string
}

export type ProjectRecord = {
  id: string
  name: string
  template: string
  description?: string
  path: string
  updated_at: string
  created_at: string
  github?: GithubProjectLink
}

export type ConversationRecord = {
  id: string
  project_id: string
  openCodeSessionId?: string
  language?: string
  created_at: string
  updated_at: string
}

export type RuntimeConfig = {
  openrouter_api_key?: string
  openrouter_default_model: string
}

type Database = {
  projects: ProjectRecord[]
  conversations: ConversationRecord[]
  config: RuntimeConfig
  approvals: Array<{
    id: string
    project_id: string
    command: string
    reason: string
    status: string
    created_at: string
  }>
  evaluationLogs: unknown[]
  github_connections: GithubConnection[]
}

const dbPath = path.join(dataDir, "db.json")
const defaultModel = "anthropic/claude-sonnet-4.5"

const defaultDb: Database = {
  projects: [],
  conversations: [],
  config: {
    openrouter_default_model: process.env.OPENROUTER_DEFAULT_MODEL ?? defaultModel,
    openrouter_api_key: process.env.OPENROUTER_API_KEY,
  },
  approvals: [],
  evaluationLogs: [],
  github_connections: [],
}

export async function ensureStorage() {
  await fs.mkdir(dataDir, { recursive: true })
  await fs.mkdir(workspaceRoot, { recursive: true })

  try {
    await fs.access(dbPath)
  } catch {
    await writeDb(defaultDb)
  }
}

export async function readDb(): Promise<Database> {
  await ensureStorage()
  const raw = await fs.readFile(dbPath, "utf8")
  return { ...defaultDb, ...JSON.parse(raw) } as Database
}

export async function writeDb(db: Database) {
  await fs.mkdir(dataDir, { recursive: true })
  await fs.writeFile(dbPath, JSON.stringify(db, null, 2))
}

export async function createProjectRecord(input: {
  name: string
  template: string
  description?: string
}) {
  const db = await readDb()
  const now = new Date().toISOString()
  const id = randomUUID()
  const projectPath = path.join(workspaceRoot, id)
  const project: ProjectRecord = {
    id,
    name: input.name,
    template: input.template,
    description: input.description,
    path: projectPath,
    created_at: now,
    updated_at: now,
  }
  const conversation: ConversationRecord = {
    id: randomUUID(),
    project_id: id,
    created_at: now,
    updated_at: now,
  }

  await fs.mkdir(projectPath, { recursive: true })
  await fs.mkdir(path.join(projectPath, uploadsDirName), { recursive: true })
  await writeStarterFiles(projectPath, { name: input.name, template: input.template, description: input.description })

  db.projects.unshift(project)
  db.conversations.unshift(conversation)
  await writeDb(db)

  return { project, conversation }
}

export async function updateConversation(conversation: ConversationRecord) {
  const db = await readDb()
  db.conversations = db.conversations.map((item) => (item.id === conversation.id ? conversation : item))
  await writeDb(db)
}

export async function touchProject(projectId: string) {
  const db = await readDb()
  db.projects = db.projects.map((item) =>
    item.id === projectId ? { ...item, updated_at: new Date().toISOString() } : item,
  )
  await writeDb(db)
}

export async function getProject(projectId: string) {
  const db = await readDb()
  const project = db.projects.find((item) => item.id === projectId)
  if (!project) throw new Error("Project not found.")
  return project
}

export async function setProjectGithubLink(projectId: string, link: GithubProjectLink) {
  const db = await readDb()
  db.projects = db.projects.map((item) =>
    item.id === projectId ? { ...item, github: link, updated_at: new Date().toISOString() } : item,
  )
  await writeDb(db)
}

export async function clearProjectGithubLink(projectId: string) {
  const db = await readDb()
  db.projects = db.projects.map((item) => {
    if (item.id !== projectId) return item
    const { github: _ignored, ...rest } = item
    return { ...rest, updated_at: new Date().toISOString() }
  })
  await writeDb(db)
}

export async function updateProjectGithubLink(projectId: string, patch: Partial<GithubProjectLink>) {
  const db = await readDb()
  db.projects = db.projects.map((item) => {
    if (item.id !== projectId || !item.github) return item
    return {
      ...item,
      github: { ...item.github, ...patch },
      updated_at: new Date().toISOString(),
    }
  })
  await writeDb(db)
}

export async function getConversation(conversationId: string) {
  const db = await readDb()
  const conversation = db.conversations.find((item) => item.id === conversationId)
  if (!conversation) throw new Error("Conversation not found.")
  return conversation
}

async function writeStarterFiles(projectPath: string, input: { name: string; template: string; description?: string }) {
  const landingTemplate = LANDING_TEMPLATES[input.template]
  if (landingTemplate) {
    await fs.writeFile(safeJoin(projectPath, "index.html"), landingTemplate.html)
    await fs.writeFile(
      safeJoin(projectPath, "README.md"),
      `# ${landingTemplate.name}\n\nLanding page template criada com Compilla.ai.\n`,
    )
    return
  }

  const title = input.name || "Vibecoding Project"
  const description = input.description || "Projeto criado pela plataforma."

  await fs.writeFile(
    safeJoin(projectPath, "index.html"),
    `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <main>
      <p class="eyebrow">Compilla.ai Preview</p>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(description)}</p>
    </main>
  </body>
</html>
`,
  )
  await fs.writeFile(
    safeJoin(projectPath, "styles.css"),
    `:root {
  color: #f8efe1;
  background: #101014;
  font-family: ui-sans-serif, system-ui, sans-serif;
}

body {
  margin: 0;
}

main {
  min-height: 100vh;
  display: grid;
  align-content: center;
  gap: 18px;
  padding: 8vw;
  background:
    radial-gradient(circle at 20% 15%, rgba(245, 158, 11, 0.22), transparent 30%),
    linear-gradient(135deg, #101014, #1f1c17);
}

.eyebrow {
  color: #f59e0b;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  font-size: 12px;
  font-weight: 700;
}

h1 {
  max-width: 900px;
  margin: 0;
  font-size: clamp(44px, 9vw, 110px);
  line-height: 0.9;
  letter-spacing: -0.07em;
}

p {
  max-width: 720px;
  margin: 0;
  color: #cfc6b8;
  font-size: 20px;
  line-height: 1.6;
}
`,
  )
  await fs.writeFile(
    safeJoin(projectPath, "README.md"),
    `# ${title}

${description}

Este workspace foi criado para ser alterado pelo OpenCode.
`,
  )
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}
