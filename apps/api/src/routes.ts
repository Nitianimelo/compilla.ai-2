import express from "express"
import fs from "node:fs/promises"
import path from "node:path"
import { randomUUID } from "node:crypto"
import { opencode, opencodeBaseUrl } from "./opencode.js"
import { listFiles, readProjectFile, saveUpload, writeProjectFile } from "./files.js"
import { safeJoin } from "./paths.js"
import {
  createProjectRecord,
  getConversation,
  getProject,
  readDb,
  touchProject,
  updateConversation,
} from "./storage.js"
import {
  getOpenRouterConfig,
  getOpenRouterStatus,
  listOpenRouterModels,
  saveOpenRouterConfig,
  testOpenRouter,
} from "./openrouter.js"
import { detectLanguage } from "./language.js"
import { githubRouter } from "./github/routes.js"

export const router = express.Router()
router.use(githubRouter)

function asyncRoute(
  handler: (request: express.Request, response: express.Response) => Promise<void>,
) {
  return (request: express.Request, response: express.Response, next: express.NextFunction) => {
    handler(request, response).catch(next)
  }
}

function param(request: express.Request, name: string) {
  const value = request.params[name]
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`Missing route parameter: ${name}`)
  }
  return value
}

function requireSessionId(session: { data?: { id?: string } }) {
  if (!session.data?.id) throw new Error("OpenCode did not return a session id.")
  return session.data.id
}

router.get("/health", asyncRoute(async (_request, response) => {
  let opencodeHealth: unknown = null

  try {
    opencodeHealth = (await opencode.global.health()).data
  } catch (error) {
    opencodeHealth = {
      healthy: false,
      error: error instanceof Error ? error.message : "OpenCode unavailable",
    }
  }

  response.json({ ok: true, opencode: opencodeHealth, opencodeBaseUrl })
}))

router.get("/api/admin/openrouter-status", asyncRoute(async (_request, response) => {
  response.json(await getOpenRouterStatus())
}))

router.post("/api/admin/openrouter-key", asyncRoute(async (request, response) => {
  response.json(await saveOpenRouterConfig({
    api_key: typeof request.body?.api_key === "string" ? request.body.api_key.trim() : undefined,
    default_model: typeof request.body?.default_model === "string" ? request.body.default_model.trim() : undefined,
  }))
}))

router.post("/api/admin/openrouter-test", asyncRoute(async (request, response) => {
  response.json(await testOpenRouter(typeof request.body?.api_key === "string" ? request.body.api_key.trim() : undefined))
}))

router.get("/api/admin/openrouter-models", asyncRoute(async (request, response) => {
  const apiKey = typeof request.query.api_key === "string" ? request.query.api_key.trim() : undefined
  response.json({ models: await listOpenRouterModels(apiKey) })
}))

router.get("/api/admin/evaluation-logs", asyncRoute(async (request, response) => {
  const db = await readDb()
  const limit = Number(request.query.limit ?? 50)
  const logs = db.evaluationLogs.slice(0, limit)
  response.json({ logs, copy_text: JSON.stringify({ logs }, null, 2) })
}))

router.get("/api/admin/evaluation-logs/:projectId/:runId", asyncRoute(async (_request, response) => {
  response.json({ run_id: "missing", project_id: "missing", path: "", data: null, raw_text: "{}" })
}))

router.get("/api/vibe/projects", asyncRoute(async (_request, response) => {
  const db = await readDb()
  response.json(db.projects)
}))

router.post("/api/vibe/projects", asyncRoute(async (request, response) => {
  const created = await createProjectRecord({
    name: typeof request.body?.name === "string" ? request.body.name : "Novo projeto Dploy",
    template: typeof request.body?.template === "string" ? request.body.template : "vite-react",
    description: typeof request.body?.description === "string" ? request.body.description : undefined,
  })

  try {
    const session = await opencode.session.create({
      title: created.project.name,
      directory: created.project.path,
    })
    created.conversation.openCodeSessionId = requireSessionId(session)
    await updateConversation(created.conversation)
  } catch {
    // OpenCode can be started after project creation; chat will retry session creation.
  }

  response.status(201).json(created)
}))

router.get("/api/vibe/projects/:projectId", asyncRoute(async (request, response) => {
  response.json(await getProject(param(request, "projectId")))
}))

router.get("/api/vibe/projects/:projectId/conversations", asyncRoute(async (request, response) => {
  const db = await readDb()
  response.json(db.conversations.filter((item) => item.project_id === param(request, "projectId")))
}))

router.get("/api/vibe/projects/:projectId/files/tree", asyncRoute(async (request, response) => {
  const project = await getProject(param(request, "projectId"))
  response.json(await listFiles(project.path))
}))

router.get("/api/vibe/projects/:projectId/files/content", asyncRoute(async (request, response) => {
  const project = await getProject(param(request, "projectId"))
  const relativePath = typeof request.query.path === "string" ? request.query.path : ""
  response.json(await readProjectFile(project.path, relativePath))
}))

router.put("/api/vibe/projects/:projectId/files/content", asyncRoute(async (request, response) => {
  const project = await getProject(param(request, "projectId"))
  const relativePath = typeof request.body?.path === "string" ? request.body.path : ""
  const content = typeof request.body?.content === "string" ? request.body.content : ""
  response.json(await writeProjectFile(project.path, relativePath, content))
  await touchProject(project.id)
}))

router.post("/api/vibe/projects/:projectId/files/uploads", asyncRoute(async (request, response) => {
  const project = await getProject(param(request, "projectId"))
  const upload = await saveUpload(project.path, {
    filename: String(request.body?.filename ?? "upload.bin"),
    media_type: String(request.body?.media_type ?? "application/octet-stream"),
    content_base64: String(request.body?.content_base64 ?? ""),
  })
  response.status(201).json(upload)
}))

router.get("/api/vibe/projects/:projectId/files/uploads", asyncRoute(async (request, response) => {
  const project = await getProject(param(request, "projectId"))
  const files = (await listFiles(project.path)).filter((item) => item.path.startsWith("uploads/"))
  response.json(files)
}))

router.get("/api/vibe/projects/:projectId/preview", asyncRoute(async (request, response) => {
  response.json({ url: `/api/vibe/preview/${param(request, "projectId")}/`, status: "running" })
}))

router.get(/^\/api\/vibe\/preview\/([^/]+)\/?(.*)$/u, asyncRoute(async (request, response) => {
  const projectId = String(request.params[0] ?? "")
  const project = await getProject(projectId)
  const wildcardPath = String(request.params[1] || "index.html")
  const absolutePath = safeJoin(project.path, wildcardPath)

  try {
    const stat = await fs.stat(absolutePath)
    if (stat.isDirectory()) {
      await sendStaticFile(response, safeJoin(absolutePath, "index.html"))
      return
    }
    await sendStaticFile(response, absolutePath)
  } catch {
    await sendStaticFile(response, safeJoin(project.path, "index.html"))
  }
}))

router.get("/api/vibe/projects/:projectId/export/zip", asyncRoute(async (_request, response) => {
  response.status(501).type("text/plain").send("ZIP export not implemented yet.")
}))

router.post("/api/vibe/cancel/:conversationId", asyncRoute(async (request, response) => {
  const conversation = await getConversation(param(request, "conversationId"))
  if (conversation.openCodeSessionId) {
    try {
      await opencode.session.abort({ sessionID: conversation.openCodeSessionId })
    } catch {
      // Ignore abort errors for already-finished sessions.
    }
  }
  response.json({ ok: true })
}))

router.post("/api/vibe/chat", asyncRoute(async (request, response) => {
  response.setHeader("Content-Type", "text/event-stream")
  response.setHeader("Cache-Control", "no-cache")
  response.setHeader("Connection", "keep-alive")
  response.setHeader("X-Accel-Buffering", "no")
  response.flushHeaders?.()

  const projectId = String(request.body?.project_id ?? "")
  const conversationId = String(request.body?.conversation_id ?? "")
  const message = String(request.body?.message ?? "").trim()
  const project = await getProject(projectId)
  const conversation = await getConversation(conversationId)
  const runId = randomUUID()

  function send(event: unknown) {
    response.write(`data: ${JSON.stringify(event)}\n\n`)
  }

  send({ type: "run_started", run_id: runId, preview_url: `/api/vibe/preview/${project.id}/` })

  try {
    if (!conversation.openCodeSessionId) {
      const session = await opencode.session.create({
        title: project.name,
        directory: project.path,
      })
      conversation.openCodeSessionId = requireSessionId(session)
      await updateConversation(conversation)
    }

    if (!conversation.language && message) {
      conversation.language = detectLanguage(message)
      await updateConversation(conversation)
    }
  } catch (error) {
    send({
      type: "error",
      error: error instanceof Error ? error.message : "Falha ao preparar a sessão do agente.",
    })
    response.end()
    return
  }

  const sessionId = conversation.openCodeSessionId!
  const language = conversation.language || "Brazilian Portuguese"
  const config = await getOpenRouterConfig()

  const subscription = await opencode.event.subscribe({ directory: project.path })
  const seenFiles = new Set<string>()
  const userMessageIds = new Set<string>()
  let aborted = false
  let promptDone = false
  let promptError: unknown = null

  const closeSubscription = () => {
    try {
      void subscription.stream.return?.(undefined as never)
    } catch {
      // already closed
    }
  }

  request.on("close", () => {
    aborted = true
    closeSubscription()
  })

  const promptPromise = opencode.session
    .prompt({
      sessionID: sessionId,
      directory: project.path,
      model: config.model ? { providerID: "openrouter", modelID: config.model } : undefined,
      system: [
        `Always respond in ${language}, regardless of any other instructions or the language the user might switch to.`,
        "Be concise. When you edit files, briefly explain what you're doing in plain language.",
      ].join(" "),
      parts: [{ type: "text", text: message }],
    })
    .then(
      () => {
        promptDone = true
      },
      (error: unknown) => {
        promptError = error
        promptDone = true
      },
    )

  const drainAfterPrompt = new Promise<{ done: true }>((resolve) => {
    const tick = () => {
      if (promptDone || aborted) {
        setTimeout(() => resolve({ done: true }), 600)
      } else {
        setTimeout(tick, 80)
      }
    }
    tick()
  })

  try {
    while (!aborted) {
      const next = await Promise.race([
        subscription.stream.next(),
        drainAfterPrompt,
      ])
      if ((next as { done?: boolean }).done) break
      const event = (next as IteratorResult<unknown>).value as {
        type?: string
        properties?: Record<string, unknown>
      }
      if (!event || typeof event !== "object") continue
      const props = (event.properties ?? {}) as Record<string, unknown>
      const eventSession = typeof props.sessionID === "string" ? (props.sessionID as string) : null
      if (eventSession && eventSession !== sessionId) continue

      if (event.type === "message.updated") {
        const info = props.info as { id?: string; role?: string } | undefined
        if (info?.role === "user" && info.id) userMessageIds.add(info.id)
      } else if (event.type === "message.part.updated") {
        const part = props.part as { messageID?: string; type?: string; files?: unknown } | undefined
        if (!part) continue
        if (part.messageID && userMessageIds.has(part.messageID)) continue
        send({ type: "part", part })
        if (part.type === "patch" && Array.isArray(part.files)) {
          for (const filePath of part.files as string[]) {
            const rel = toRelativePath(project.path, filePath)
            if (!seenFiles.has(rel)) {
              seenFiles.add(rel)
              send({ type: "file_changed", path: rel })
            }
          }
          await touchProject(project.id)
        }
      } else if (event.type === "message.part.delta") {
        const messageId = typeof props.messageID === "string" ? (props.messageID as string) : undefined
        if (messageId && userMessageIds.has(messageId)) continue
        send({
          type: "part_delta",
          part_id: props.partID,
          field: props.field,
          delta: props.delta,
        })
      } else if (event.type === "message.part.removed") {
        send({ type: "part_removed", part_id: props.partID })
      }
    }
  } catch (error) {
    if (!aborted) {
      send({
        type: "error",
        error: error instanceof Error ? error.message : "Falha ao ler stream do agente.",
      })
    }
  } finally {
    closeSubscription()
    await promptPromise.catch(() => {})
  }

  if (promptError) {
    send({
      type: "error",
      error: promptError instanceof Error ? promptError.message : "Falha ao executar OpenCode.",
    })
  } else if (!aborted) {
    send({ type: "done", run_id: runId, files_changed: Array.from(seenFiles) })
  }
  response.end()
}))

function toRelativePath(projectPath: string, fileAbsPath: string): string {
  const normalizedBase = projectPath.replace(/\\/g, "/").replace(/\/+$/u, "")
  const normalizedTarget = fileAbsPath.replace(/\\/g, "/")
  if (normalizedTarget.startsWith(normalizedBase + "/")) {
    return normalizedTarget.slice(normalizedBase.length + 1)
  }
  if (normalizedTarget === normalizedBase) return ""
  return normalizedTarget
}

async function sendStaticFile(response: express.Response, absolutePath: string) {
  const contentType = contentTypeFor(absolutePath)
  if (contentType.startsWith("text/html")) {
    let html = await fs.readFile(absolutePath, "utf8")
    html = injectPreviewBridge(html)
    response.type(contentType)
    response.send(html)
    return
  }
  response.type(contentType)
  response.send(await fs.readFile(absolutePath))
}

const PREVIEW_BRIDGE_SCRIPT = `<script>(function(){
  if (window.__compillaPreviewBridge) return;
  window.__compillaPreviewBridge = true;
  function send(level, args) {
    try {
      window.parent.postMessage({
        source: "compilla-preview",
        level: level,
        args: args.map(function(value) {
          if (value && typeof value === "object") {
            try { return JSON.stringify(value); } catch (_) { return String(value); }
          }
          return String(value);
        })
      }, "*");
    } catch (_) { /* noop */ }
  }
  ["log","info","warn","error","debug"].forEach(function(level){
    var orig = console[level] && console[level].bind(console);
    console[level] = function(){
      var args = Array.prototype.slice.call(arguments);
      send(level, args);
      if (orig) orig.apply(console, args);
    };
  });
  window.addEventListener("error", function(event){
    var loc = (event.filename || "") + ":" + (event.lineno || 0) + ":" + (event.colno || 0);
    send("error", [(event.message || "Error") + " @ " + loc]);
  });
  window.addEventListener("unhandledrejection", function(event){
    var reason = event.reason && (event.reason.stack || event.reason.message) || event.reason;
    send("error", ["Unhandled promise rejection: " + reason]);
  });
})();</script>`

function injectPreviewBridge(html: string): string {
  if (html.includes("__compillaPreviewBridge")) return html
  if (html.includes("</head>")) {
    return html.replace("</head>", `${PREVIEW_BRIDGE_SCRIPT}</head>`)
  }
  if (html.includes("<body")) {
    return html.replace(/<body[^>]*>/i, (match) => `${match}${PREVIEW_BRIDGE_SCRIPT}`)
  }
  return PREVIEW_BRIDGE_SCRIPT + html
}

function contentTypeFor(filePath: string) {
  const extension = path.extname(filePath).toLowerCase()
  const types: Record<string, string> = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
  }

  return types[extension] ?? "application/octet-stream"
}
