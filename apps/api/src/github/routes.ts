import express from "express"
import fs from "node:fs/promises"
import path from "node:path"
import { getCurrentUserId } from "../auth.js"
import {
  createInstallationToken,
  exchangeCodeForUserToken,
  fetchAuthenticatedUser,
  fetchInstallationDetails,
  fetchInstallationRepos,
  getGithubConfig,
  isGithubConfigured,
  type GithubAccount,
  type GithubRepo,
  type GithubUser,
} from "./app.js"
import { encrypt } from "./crypto.js"
import {
  deleteGithubConnection,
  getGithubConnection,
  publicView,
  saveGithubConnection,
} from "./storage.js"
import { consumeState, createState } from "./state.js"
import {
  createPullRequest as ghCreatePullRequest,
  getBranchHead,
  getRepoInfo,
  importRepoZip,
  parseFullName,
  pushProjectToRepo,
  suggestBranchName,
} from "./git.js"
import {
  clearProjectGithubLink,
  createProjectRecord,
  getProject,
  setProjectGithubLink,
  updateConversation,
  updateProjectGithubLink,
} from "../storage.js"
import { uploadsDirName } from "../paths.js"
import { opencode } from "../opencode.js"

export const githubRouter = express.Router()

function asyncRoute(
  handler: (request: express.Request, response: express.Response) => Promise<void>,
) {
  return (request: express.Request, response: express.Response, next: express.NextFunction) => {
    handler(request, response).catch(next)
  }
}

githubRouter.get(
  "/api/github/status",
  asyncRoute(async (request, response) => {
    const userId = getCurrentUserId(request)
    const config = getGithubConfig()
    const connection = await getGithubConnection(userId)
    response.json({
      configured: isGithubConfigured(),
      app_slug: config.appSlug ?? null,
      connection: connection ? publicView(connection) : null,
    })
  }),
)

githubRouter.get(
  "/api/github/connect",
  asyncRoute(async (request, response) => {
    const userId = getCurrentUserId(request)
    const { appSlug } = getGithubConfig()
    if (!isGithubConfigured() || !appSlug) {
      response.status(400).json({
        error:
          "GitHub App is not configured. Set GITHUB_APP_* env vars and restart the server. " +
          "See docs/GITHUB_SETUP.md.",
      })
      return
    }
    const state = createState(userId)
    const url = `https://github.com/apps/${encodeURIComponent(appSlug)}/installations/new?state=${encodeURIComponent(state)}`
    response.json({ url })
  }),
)

githubRouter.get(
  "/api/github/callback",
  asyncRoute(async (request, response) => {
    const code = typeof request.query.code === "string" ? request.query.code : null
    const state = typeof request.query.state === "string" ? request.query.state : null
    const installationIdRaw =
      typeof request.query.installation_id === "string" ? request.query.installation_id : null
    const installationId = installationIdRaw ? Number(installationIdRaw) : null
    const setupAction =
      typeof request.query.setup_action === "string" ? request.query.setup_action : null

    if (!state) {
      response.status(400).type("html").send(callbackHtml({ ok: false, error: "Missing state parameter." }))
      return
    }
    const stateEntry = consumeState(state)
    if (!stateEntry) {
      response.status(400).type("html").send(callbackHtml({ ok: false, error: "State expired or invalid. Please try connecting again." }))
      return
    }
    if (!installationId || Number.isNaN(installationId)) {
      response.status(400).type("html").send(callbackHtml({ ok: false, error: "Missing installation_id." }))
      return
    }

    let userToken: string | null = null
    let user: GithubUser | null = null

    if (code) {
      try {
        userToken = await exchangeCodeForUserToken(code)
        user = await fetchAuthenticatedUser(userToken)
      } catch (error) {
        const message = error instanceof Error ? error.message : "OAuth exchange failed."
        response.status(500).type("html").send(callbackHtml({ ok: false, error: message }))
        return
      }
    }

    let account: GithubAccount
    try {
      const installation = await fetchInstallationDetails(installationId)
      account = installation.account
    } catch (error) {
      const message = error instanceof Error ? error.message : "Installation lookup failed."
      response.status(500).type("html").send(callbackHtml({ ok: false, error: message }))
      return
    }

    let repos: GithubRepo[] = []
    try {
      const installationToken = await createInstallationToken(installationId)
      repos = await fetchInstallationRepos(installationToken.token)
    } catch (error) {
      console.warn("[github] Failed to list installation repos:", error)
    }

    const now = new Date().toISOString()
    try {
      await saveGithubConnection({
        user_id: stateEntry.userId,
        installation_id: installationId,
        account,
        encrypted_user_token: userToken ? encrypt(userToken) : "",
        repos,
        connected_at: now,
        updated_at: now,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to persist connection."
      response.status(500).type("html").send(callbackHtml({ ok: false, error: message }))
      return
    }

    const displayLogin = user?.login || account.login
    const displayAvatar = user?.avatar_url || account.avatar_url
    response.type("html").send(
      callbackHtml({
        ok: true,
        user: { login: displayLogin, avatar_url: displayAvatar },
        installation_id: installationId,
        setup_action: setupAction,
      }),
    )
  }),
)

githubRouter.post(
  "/api/github/disconnect",
  asyncRoute(async (request, response) => {
    const userId = getCurrentUserId(request)
    await deleteGithubConnection(userId)
    response.json({ ok: true })
  }),
)

type CallbackPayload =
  | { ok: true; user: { login: string; avatar_url: string }; installation_id: number; setup_action: string | null }
  | { ok: false; error: string }

function callbackHtml(payload: CallbackPayload): string {
  const json = JSON.stringify({ source: "compilla-github-callback", ...payload })
  const title = payload.ok ? "GitHub connected" : "Connection failed"
  const heading = payload.ok ? "GitHub connected" : "Connection failed"
  const subtitle = payload.ok
    ? `Signed in as <strong>${escapeHtml(payload.user.login)}</strong>. You can close this window.`
    : `<span style="color:#f87171">${escapeHtml(payload.error)}</span>`
  const closeMs = payload.ok ? 1000 : 4000
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  html,body{margin:0;padding:0;background:#0a0a0b;color:#f4f4f5;font-family:-apple-system,'Segoe UI',sans-serif}
  body{min-height:100vh;display:grid;place-items:center;padding:24px}
  .card{max-width:380px;width:100%;text-align:center;background:#111116;border:1px solid #1d1d22;border-radius:18px;padding:32px}
  .icon{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;margin:0 auto 14px;font-size:26px;font-weight:700;background:${payload.ok ? "#14532d" : "#3b0a0a"};color:#fff}
  h1{font-size:17px;font-weight:600;margin:0 0 6px}
  p{font-size:13px;color:#9ca3af;line-height:1.55;margin:0}
</style>
</head><body>
<div class="card">
  <div class="icon">${payload.ok ? "&#10003;" : "!"}</div>
  <h1>${escapeHtml(heading)}</h1>
  <p>${subtitle}</p>
</div>
<script>
  (function(){
    try {
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage(${json}, "*");
      }
    } catch (_) {}
    setTimeout(function(){ try { window.close(); } catch (_) {} }, ${closeMs});
  })();
</script>
</body></html>`
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case "&": return "&amp;"
      case "<": return "&lt;"
      case ">": return "&gt;"
      case "\"": return "&quot;"
      case "'": return "&#39;"
      default: return c
    }
  })
}

async function requireConnectionToken(
  request: express.Request,
): Promise<{ userId: string; installationId: number; token: string }> {
  const userId = getCurrentUserId(request)
  const connection = await getGithubConnection(userId)
  if (!connection) {
    const error = new Error("GitHub is not connected. Open Settings → GitHub to connect.") as Error & {
      status?: number
    }
    error.status = 400
    throw error
  }
  const installationToken = await createInstallationToken(connection.installation_id)
  return { userId, installationId: connection.installation_id, token: installationToken.token }
}

async function readJsonField(value: unknown, fallback = ""): Promise<string> {
  return typeof value === "string" ? value : fallback
}

async function emptyProjectWorkspace(projectPath: string): Promise<void> {
  const entries = await fs.readdir(projectPath, { withFileTypes: true })
  for (const entry of entries) {
    if (entry.name === uploadsDirName) continue
    await fs.rm(path.join(projectPath, entry.name), { recursive: true, force: true })
  }
}

githubRouter.get(
  "/api/github/repos",
  asyncRoute(async (request, response) => {
    const userId = getCurrentUserId(request)
    const connection = await getGithubConnection(userId)
    if (!connection) {
      response.status(400).json({ error: "GitHub is not connected." })
      return
    }
    const installationToken = await createInstallationToken(connection.installation_id)
    const repos = await fetchInstallationRepos(installationToken.token)
    const now = new Date().toISOString()
    await saveGithubConnection({ ...connection, repos, updated_at: now })
    response.json({ repos, installation_id: connection.installation_id, account: connection.account })
  }),
)

githubRouter.post(
  "/api/github/import",
  asyncRoute(async (request, response) => {
    const fullName = await readJsonField(request.body?.repo)
    if (!fullName) {
      response.status(400).json({ error: "Missing repo (expected 'owner/name')." })
      return
    }
    const projectName = (await readJsonField(request.body?.name)) || fullName.split("/")[1] || fullName
    const requestedBranch = await readJsonField(request.body?.branch)

    const { installationId, token } = await requireConnectionToken(request)
    const { owner, repo } = parseFullName(fullName)
    const repoInfo = await getRepoInfo(token, owner, repo)
    const branch = requestedBranch || repoInfo.default_branch

    const created = await createProjectRecord({
      name: projectName,
      template: "github",
      description: repoInfo.description ?? `Imported from ${repoInfo.full_name}`,
    })

    try {
      await emptyProjectWorkspace(created.project.path)
      const result = await importRepoZip({
        token,
        owner,
        repo,
        ref: branch,
        destDir: created.project.path,
      })

      const head = await getBranchHead(token, owner, repo, branch)
      const now = new Date().toISOString()
      await setProjectGithubLink(created.project.id, {
        installation_id: installationId,
        owner,
        repo,
        full_name: repoInfo.full_name,
        default_branch: repoInfo.default_branch,
        branch,
        last_pushed_sha: head?.sha,
        last_pushed_at: now,
        linked_at: now,
      })

      try {
        const session = await opencode.session.create({
          title: created.project.name,
          directory: created.project.path,
        })
        if (session.data?.id) {
          created.conversation.openCodeSessionId = session.data.id
          await updateConversation(created.conversation)
        }
      } catch {
        // OpenCode can be started after import; chat will retry session creation.
      }

      response.status(201).json({
        project: { ...created.project, github: { full_name: repoInfo.full_name, branch } },
        conversation: created.conversation,
        files_count: result.files_count,
      })
    } catch (error) {
      // Clean up on failure so user doesn't see a half-imported project
      await fs.rm(created.project.path, { recursive: true, force: true }).catch(() => {})
      throw error
    }
  }),
)

githubRouter.post(
  "/api/github/projects/:projectId/link",
  asyncRoute(async (request, response) => {
    const projectId = String(request.params.projectId || "")
    const fullName = await readJsonField(request.body?.repo)
    if (!fullName) {
      response.status(400).json({ error: "Missing repo (expected 'owner/name')." })
      return
    }
    const requestedBranch = await readJsonField(request.body?.branch)

    const { installationId, token } = await requireConnectionToken(request)
    await getProject(projectId)
    const { owner, repo } = parseFullName(fullName)
    const repoInfo = await getRepoInfo(token, owner, repo)
    const branch = requestedBranch || repoInfo.default_branch

    const head = await getBranchHead(token, owner, repo, branch)
    const now = new Date().toISOString()
    await setProjectGithubLink(projectId, {
      installation_id: installationId,
      owner,
      repo,
      full_name: repoInfo.full_name,
      default_branch: repoInfo.default_branch,
      branch,
      last_pushed_sha: head?.sha,
      linked_at: now,
    })
    const project = await getProject(projectId)
    response.json({ link: project.github })
  }),
)

githubRouter.post(
  "/api/github/projects/:projectId/unlink",
  asyncRoute(async (request, response) => {
    const projectId = String(request.params.projectId || "")
    await getProject(projectId)
    await clearProjectGithubLink(projectId)
    response.json({ ok: true })
  }),
)

githubRouter.post(
  "/api/github/projects/:projectId/push",
  asyncRoute(async (request, response) => {
    const projectId = String(request.params.projectId || "")
    const project = await getProject(projectId)
    if (!project.github) {
      response.status(400).json({ error: "Project is not linked to a GitHub repo." })
      return
    }
    const link = project.github
    const message = (await readJsonField(request.body?.message)) || `compilla: update ${project.name}`
    const branch = (await readJsonField(request.body?.branch)) || link.branch

    const installationToken = await createInstallationToken(link.installation_id)
    const result = await pushProjectToRepo({
      token: installationToken.token,
      owner: link.owner,
      repo: link.repo,
      branch,
      defaultBranch: link.default_branch,
      projectPath: project.path,
      message,
    })

    const now = new Date().toISOString()
    await updateProjectGithubLink(projectId, {
      branch,
      last_pushed_sha: result.commit_sha,
      last_pushed_at: now,
    })

    response.json(result)
  }),
)

githubRouter.post(
  "/api/github/projects/:projectId/pull-request",
  asyncRoute(async (request, response) => {
    const projectId = String(request.params.projectId || "")
    const project = await getProject(projectId)
    if (!project.github) {
      response.status(400).json({ error: "Project is not linked to a GitHub repo." })
      return
    }
    const link = project.github
    const title = (await readJsonField(request.body?.title)) || `Update from Compilla — ${project.name}`
    const body = await readJsonField(request.body?.body)
    const head = (await readJsonField(request.body?.head)) || link.branch
    const base = (await readJsonField(request.body?.base)) || link.default_branch

    if (head === base) {
      response.status(400).json({
        error: `Head branch (${head}) is the same as base. Push to a feature branch first.`,
      })
      return
    }

    const installationToken = await createInstallationToken(link.installation_id)
    const pr = await ghCreatePullRequest({
      token: installationToken.token,
      owner: link.owner,
      repo: link.repo,
      title,
      body,
      base,
      head,
    })
    response.json(pr)
  }),
)

githubRouter.get(
  "/api/github/projects/:projectId/status",
  asyncRoute(async (request, response) => {
    const projectId = String(request.params.projectId || "")
    const project = await getProject(projectId)
    response.json({ link: project.github ?? null })
  }),
)

githubRouter.get(
  "/api/github/suggest-branch",
  asyncRoute(async (request, response) => {
    const seed = typeof request.query.seed === "string" ? request.query.seed : "update"
    response.json({ branch: suggestBranchName(seed) })
  }),
)
