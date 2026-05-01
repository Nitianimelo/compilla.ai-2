import express from "express"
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
