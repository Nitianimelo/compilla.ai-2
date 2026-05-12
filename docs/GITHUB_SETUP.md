# GitHub Setup

Compilla uses a **GitHub App** for the integration. This gives you per-repo
permissions, browser-only OAuth, and short-lived installation tokens for
push/PR. There's no PAT, no mobile flow — you authorize repos in the browser.

This guide is the one-time setup. After you finish, the **Connect GitHub**
button in Settings (and the GitHub button in the chat) just works.

---

## 1. Create the GitHub App

Open https://github.com/settings/apps/new and fill the form:

- **GitHub App name** — anything, e.g. `Compilla Local` (must be globally unique)
- **Homepage URL** — `http://localhost:5173`
- **Callback URL** — `http://localhost:8000/api/github/callback`
- **Request user authorization (OAuth) during installation** — ✅ **enable**
- **Webhook → Active** — uncheck (we don't use webhooks yet)
- **Permissions → Repository permissions:**
  - **Contents** — Read & write
  - **Metadata** — Read-only (auto-selected)
  - **Pull requests** — Read & write
- **Where can this GitHub App be installed?** — *Only on this account*

Click **Create GitHub App**.

## 2. Generate a private key

On the App's settings page, scroll to **Private keys** → **Generate a private key**.
A `.pem` file downloads. Move it somewhere safe, e.g.:

```
C:\Users\User\Documents\compilla.ai back 2\apps\api\.secrets\compilla-app.pem
```

The path doesn't matter; just remember it for step 4.

## 3. Note your IDs (top of the App's settings page)

- **App ID** — numeric, e.g. `123456`
- **Public link** — `https://github.com/apps/<your-app-slug>` → copy `<your-app-slug>`
- **Client ID** — under "Client secrets"
- **Client secret** — click *Generate a new client secret* and copy the value
  (only shown once — paste straight into the env file in the next step)

## 4. Fill `apps/api/.env`

Copy `apps/api/.env.example` to `apps/api/.env` and set:

```ini
APP_BASE_URL=http://localhost:8000
COMPILLA_SECRET=<32-byte hex secret — see below>

GITHUB_APP_ID=123456
GITHUB_APP_SLUG=your-app-slug
GITHUB_APP_CLIENT_ID=Iv1.xxxxxxxxxxxx
GITHUB_APP_CLIENT_SECRET=<paste from step 3>
GITHUB_APP_PRIVATE_KEY_PATH=C:/Users/User/Documents/compilla.ai back 2/apps/api/.secrets/compilla-app.pem
```

Generate `COMPILLA_SECRET` (used to encrypt OAuth tokens at rest with AES-256-GCM):

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the output as the value of `COMPILLA_SECRET`.

> **Path on Windows:** forward slashes work in `.env` and avoid escaping issues.
> If you use the inline `GITHUB_APP_PRIVATE_KEY` instead, replace real
> newlines with `\n` (the API converts them back).

## 5. Restart the API

```powershell
npm.cmd run dev:api
```

You should see `API listening on http://localhost:8000`. The status endpoint
should now report the App as configured:

```powershell
curl http://localhost:8000/api/github/status
# {"configured":true,"app_slug":"your-app-slug","connection":null}
```

## 6. Install the App on your repos

Open Compilla → Settings, scroll to **GitHub**, click **Connect**.

A popup opens to GitHub asking you to install the app:

- Pick the account/org
- Pick **All repositories** *or* **Only select repositories**
- Click *Install & Authorize*

The popup auto-closes. Settings now shows your account, avatar, and the number
of repos accessible.

## 7. Try it

- **Home → projects view** → *Import from GitHub* → pick a repo → it clones
  into a new Compilla project.
- **Inside any project**, the GitHub icon (chat header or chat input) opens a
  menu: link to a repo, push current files, open a PR, or unlink.

---

## What goes where

| Action                         | Token used            | Permission needed       |
|-------------------------------|-----------------------|-------------------------|
| List repos                     | Installation token    | Metadata (R)            |
| Import (download `.zip`)       | Installation token    | Contents (R)            |
| Push (Trees API → blobs/commit)| Installation token    | Contents (R/W)          |
| Open PR                        | Installation token    | Pull requests (R/W)     |
| Identify the connecting user   | OAuth user token      | (default OAuth)         |

Tokens are stored encrypted in `.data/db.json` (`AES-256-GCM` with
`COMPILLA_SECRET`). Installation tokens are short-lived (minted on demand), so
the only persisted token is the OAuth user token.

## Troubleshooting

**Popup says "GitHub App is not configured"**
Re-check `apps/api/.env`: all five `GITHUB_APP_*` values plus the private key
path must be set. Restart the API after editing.

**Popup blocked**
Allow popups for `localhost:5173`, then click Connect again.

**"Push" fails with `Default branch X not found`**
The repo has no commits. Add at least one commit on GitHub first (or push from
elsewhere), then retry.

**"Push replaces the tree" — what does that mean?**
Push uses the GitHub Trees API and creates a commit whose tree contains
**only** the current workspace files (after applying the same ignore rules:
`node_modules/`, `.git/`, `dist/`, `.next/`, `.vite/`, `.cache/`, `build/`,
`out/`, `.vercel/`, `.idea/`, `.vscode/`, `.DS_Store`, `Thumbs.db`).
Files removed from the workspace will also be removed from the branch on push.
If you want to keep some files outside Compilla's workspace, push to a
dedicated branch and merge through a PR.

**The popup closes but the front says "Connection cancelled"**
You closed it before authorizing, or GitHub redirected somewhere unexpected.
Double-check the **Callback URL** is exactly `http://localhost:8000/api/github/callback`.

**Importing a huge repo is slow**
We download the GitHub ZIP archive (`/zipball/{ref}`) and extract in-memory.
Repos over a few hundred MB are not recommended; consider a smaller branch.
