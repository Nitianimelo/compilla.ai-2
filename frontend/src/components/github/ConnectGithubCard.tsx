import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Loader2, LogOut, RefreshCw } from "lucide-react";
import {
  connectGithub,
  disconnectGithub,
  fetchGithubStatus,
  type GithubStatus,
} from "@/services/githubApi";
import { useVibeStore } from "@/stores/vibeStore";
import { GithubIcon } from "./GithubIcon";

type Props = {
  compact?: boolean;
};

export function ConnectGithubCard({ compact = false }: Props) {
  const setGithubConnection = useVibeStore((state) => state.setGithubConnection);
  const [status, setStatus] = useState<GithubStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<"connect" | "disconnect" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const next = await fetchGithubStatus();
      setStatus(next);
      setGithubConnection(next.connection);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load GitHub status.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onConnect() {
    setBusy("connect");
    setError(null);
    try {
      const next = await connectGithub();
      setStatus(next);
      setGithubConnection(next.connection);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect.");
    } finally {
      setBusy(null);
    }
  }

  async function onDisconnect() {
    if (!confirm("Disconnect GitHub from Compilla? Linked projects will keep their metadata but won't be able to push until you reconnect.")) {
      return;
    }
    setBusy("disconnect");
    try {
      await disconnectGithub();
      const next = await fetchGithubStatus();
      setStatus(next);
      setGithubConnection(next.connection);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to disconnect.");
    } finally {
      setBusy(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 rounded-md border border-border bg-surface1 px-4 py-4 text-sm text-secondary">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading GitHub status...
      </div>
    );
  }

  if (!status?.configured) {
    return (
      <div className="rounded-md border border-warning/40 bg-warning/10 px-4 py-4 text-sm text-text">
        <div className="flex items-center gap-2 font-medium">
          <GithubIcon className="h-4 w-4 text-warning" />
          GitHub App not configured
        </div>
        <p className="mt-2 text-xs leading-5 text-secondary">
          Add the <code className="rounded bg-surface2 px-1 py-0.5 text-[11px]">GITHUB_APP_*</code> environment variables to{" "}
          <code className="rounded bg-surface2 px-1 py-0.5 text-[11px]">apps/api/.env</code> and restart the API.
          See <code className="rounded bg-surface2 px-1 py-0.5 text-[11px]">docs/GITHUB_SETUP.md</code> for the full guide.
        </p>
      </div>
    );
  }

  const connection = status.connection;

  if (!connection) {
    return (
      <div className={compact ? "rounded-md border border-border bg-surface1 p-4" : "rounded-md border border-border bg-surface1 p-5"}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-md bg-surface2 text-text">
              <GithubIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-text">Connect GitHub</div>
              <div className="mt-0.5 text-xs text-tertiary">
                Import repos, push commits, and open pull requests from Compilla.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onConnect}
            disabled={busy === "connect"}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accentHover disabled:opacity-50"
          >
            {busy === "connect" ? <Loader2 className="h-4 w-4 animate-spin" /> : <GithubIcon className="h-4 w-4" />}
            Connect
          </button>
        </div>
        {error && <div className="mt-3 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</div>}
      </div>
    );
  }

  return (
    <div className={compact ? "rounded-md border border-border bg-surface1 p-4" : "rounded-md border border-border bg-surface1 p-5"}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src={connection.account.avatar_url}
            alt=""
            className="h-10 w-10 rounded-md border border-border object-cover"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-semibold text-text">
              <CheckCircle2 className="h-4 w-4 text-success" />
              <span className="truncate">{connection.account.login}</span>
              <span className="rounded-full border border-border bg-surface2 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-tertiary">
                {connection.account.type}
              </span>
            </div>
            <div className="mt-0.5 text-xs text-tertiary">
              {connection.repos.length} repo{connection.repos.length === 1 ? "" : "s"} accessible •
              installation #{connection.installation_id}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-surface2 text-secondary hover:text-text"
            title="Refresh"
            aria-label="Refresh"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          {status.app_slug && (
            <a
              href={`https://github.com/apps/${status.app_slug}/installations/new`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-surface2 px-3 text-xs text-secondary hover:text-text"
              title="Manage installation"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Manage repos
            </a>
          )}
          <button
            type="button"
            onClick={onDisconnect}
            disabled={busy === "disconnect"}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-surface2 px-3 text-xs text-secondary hover:text-text disabled:opacity-50"
          >
            {busy === "disconnect" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />}
            Disconnect
          </button>
        </div>
      </div>
      {error && <div className="mt-3 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</div>}
    </div>
  );
}
