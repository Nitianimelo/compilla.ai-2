export type GithubAccount = {
  id: number;
  login: string;
  type: "User" | "Organization";
  avatar_url: string;
};

export type GithubRepo = {
  id: number;
  full_name: string;
  private: boolean;
  default_branch: string;
};

export type GithubConnectionPublic = {
  user_id: string;
  installation_id: number;
  account: GithubAccount;
  repos: GithubRepo[];
  connected_at: string;
  updated_at: string;
};

export type GithubStatus = {
  configured: boolean;
  app_slug: string | null;
  connection: GithubConnectionPublic | null;
};

export type GithubProjectLink = {
  installation_id: number;
  owner: string;
  repo: string;
  full_name: string;
  default_branch: string;
  branch: string;
  last_pushed_sha?: string;
  last_pushed_at?: string;
  linked_at: string;
};

export type PushResult = {
  commit_sha: string;
  branch_created: boolean;
  files_count: number;
  html_url: string;
};

async function jsonOrThrow<T>(response: Response): Promise<T> {
  if (response.ok) return (await response.json()) as T;
  let detail = "";
  try {
    const data = await response.json();
    detail = typeof data?.error === "string" ? data.error : JSON.stringify(data);
  } catch {
    detail = await response.text().catch(() => "");
  }
  throw new Error(detail || `Request failed (${response.status})`);
}

export async function fetchGithubStatus(): Promise<GithubStatus> {
  const response = await fetch("/api/github/status");
  return jsonOrThrow<GithubStatus>(response);
}

export async function disconnectGithub(): Promise<void> {
  const response = await fetch("/api/github/disconnect", { method: "POST" });
  await jsonOrThrow<{ ok: true }>(response);
}

export async function fetchGithubRepos(): Promise<{
  repos: GithubRepo[];
  installation_id: number;
  account: GithubAccount;
}> {
  const response = await fetch("/api/github/repos");
  return jsonOrThrow(response);
}

export async function importGithubRepo(payload: {
  repo: string;
  branch?: string;
  name?: string;
}): Promise<{
  project: { id: string; name: string; template: string; path: string; github?: GithubProjectLink };
  conversation: { id: string };
  files_count: number;
}> {
  const response = await fetch("/api/github/import", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return jsonOrThrow(response);
}

export async function linkProjectRepo(
  projectId: string,
  payload: { repo: string; branch?: string },
): Promise<{ link: GithubProjectLink }> {
  const response = await fetch(`/api/github/projects/${encodeURIComponent(projectId)}/link`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return jsonOrThrow(response);
}

export async function unlinkProjectRepo(projectId: string): Promise<void> {
  const response = await fetch(`/api/github/projects/${encodeURIComponent(projectId)}/unlink`, {
    method: "POST",
  });
  await jsonOrThrow<{ ok: true }>(response);
}

export async function pushProject(
  projectId: string,
  payload: { message?: string; branch?: string } = {},
): Promise<PushResult> {
  const response = await fetch(`/api/github/projects/${encodeURIComponent(projectId)}/push`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return jsonOrThrow(response);
}

export async function createPullRequest(
  projectId: string,
  payload: { title: string; body?: string; base?: string; head?: string },
): Promise<{ html_url: string; number: number }> {
  const response = await fetch(
    `/api/github/projects/${encodeURIComponent(projectId)}/pull-request`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
  return jsonOrThrow(response);
}

export async function fetchProjectGithubStatus(projectId: string): Promise<{
  link: GithubProjectLink | null;
}> {
  const response = await fetch(`/api/github/projects/${encodeURIComponent(projectId)}/status`);
  return jsonOrThrow(response);
}

export async function suggestBranchName(seed: string): Promise<{ branch: string }> {
  const response = await fetch(`/api/github/suggest-branch?seed=${encodeURIComponent(seed)}`);
  return jsonOrThrow(response);
}

/**
 * Opens a popup to the GitHub App installation/OAuth flow.
 * Resolves with the new status when the popup posts a success message,
 * or rejects on failure / popup blocked / user closes the window.
 */
export async function connectGithub(): Promise<GithubStatus> {
  const start = await fetch("/api/github/connect");
  const data = await jsonOrThrow<{ url: string }>(start);

  const popup = window.open(data.url, "compilla-github-connect", "width=900,height=720");
  if (!popup) {
    throw new Error("Popup blocked. Allow popups for this site and try again.");
  }

  return new Promise<GithubStatus>((resolve, reject) => {
    let settled = false;

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      window.removeEventListener("message", onMessage);
      clearInterval(closedTimer);
      fn();
    };

    const onMessage = (event: MessageEvent) => {
      const payload = event.data as
        | { source?: string; ok?: boolean; error?: string }
        | undefined;
      if (!payload || payload.source !== "compilla-github-callback") return;
      if (payload.ok) {
        finish(() => {
          fetchGithubStatus().then(resolve).catch(reject);
        });
      } else {
        finish(() => reject(new Error(payload.error || "GitHub connection failed.")));
      }
    };

    const closedTimer = window.setInterval(() => {
      if (popup.closed) {
        finish(() => reject(new Error("Connection cancelled.")));
      }
    }, 600);

    window.addEventListener("message", onMessage);
  });
}
