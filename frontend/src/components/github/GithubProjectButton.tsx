import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  GitBranch,
  GitPullRequest,
  Link2,
  Link2Off,
  Loader2,
  UploadCloud,
} from "lucide-react";
import {
  connectGithub,
  fetchGithubStatus,
  fetchProjectGithubStatus,
  unlinkProjectRepo,
  type GithubProjectLink,
  type GithubStatus,
} from "@/services/githubApi";
import { useVibeStore } from "@/stores/vibeStore";
import { GithubIcon } from "./GithubIcon";
import { LinkRepoDialog } from "./LinkRepoDialog";
import { PushDialog } from "./PushDialog";
import { PullRequestDialog } from "./PullRequestDialog";

type Variant = "header" | "compact";

type Props = {
  projectId: string;
  projectName: string;
  variant?: Variant;
};

export function GithubProjectButton({ projectId, projectName, variant = "header" }: Props) {
  const githubConnection = useVibeStore((state) => state.githubConnection);
  const setGithubConnection = useVibeStore((state) => state.setGithubConnection);
  const projectGithubLinks = useVibeStore((state) => state.projectGithubLinks);
  const setProjectGithubLink = useVibeStore((state) => state.setProjectGithubLink);

  const [open, setOpen] = useState(false);
  const [statusLoaded, setStatusLoaded] = useState(false);
  const [appConfigured, setAppConfigured] = useState<boolean | null>(null);
  const [busy, setBusy] = useState<"connect" | "unlink" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [showLink, setShowLink] = useState(false);
  const [showPush, setShowPush] = useState(false);
  const [showPR, setShowPR] = useState(false);

  const link = projectGithubLinks[projectId] ?? null;

  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [status, projectStatus] = await Promise.all([
          githubConnection ? Promise.resolve<GithubStatus>({ configured: true, app_slug: null, connection: githubConnection }) : fetchGithubStatus(),
          fetchProjectGithubStatus(projectId),
        ]);
        if (!active) return;
        setAppConfigured(status.configured);
        if (!githubConnection) setGithubConnection(status.connection);
        setProjectGithubLink(projectId, projectStatus.link);
        setStatusLoaded(true);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load GitHub status.");
        setStatusLoaded(true);
      }
    }
    void load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  useEffect(() => {
    if (!open) return;
    function onClick(event: MouseEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  async function handleConnect() {
    setBusy("connect");
    setError(null);
    try {
      const next = await connectGithub();
      setAppConfigured(next.configured);
      setGithubConnection(next.connection);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect.");
    } finally {
      setBusy(null);
    }
  }

  async function handleUnlink() {
    if (!confirm("Unlink this project from GitHub? Workspace files will stay; only the link metadata is removed.")) return;
    setBusy("unlink");
    try {
      await unlinkProjectRepo(projectId);
      setProjectGithubLink(projectId, null);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to unlink.");
    } finally {
      setBusy(null);
    }
  }

  const isConnected = Boolean(githubConnection);
  const isLinked = Boolean(link);

  const buttonClasses =
    variant === "compact"
      ? "grid h-9 w-9 place-items-center rounded-full border border-border bg-surface1 text-secondary transition hover:border-accent hover:text-text"
      : "inline-flex h-8 items-center gap-2 rounded-md border border-border bg-surface2 px-2.5 text-xs text-secondary hover:text-text";

  const buttonLabel = (() => {
    if (!statusLoaded) return null;
    if (variant === "compact") return null;
    if (!appConfigured) return "GitHub";
    if (!isConnected) return "Connect";
    if (isLinked) return link!.full_name.split("/")[1];
    return "GitHub";
  })();

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={buttonClasses}
        title={isLinked ? `Linked to ${link!.full_name}` : "GitHub"}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {isLinked ? <CheckCircle2 className="h-3.5 w-3.5 text-success" /> : <GithubIcon className="h-3.5 w-3.5" />}
        {buttonLabel && <span className="truncate max-w-[140px]">{buttonLabel}</span>}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 w-72 overflow-hidden rounded-md border border-border bg-surface1 shadow-2xl"
        >
          {!appConfigured ? (
            <div className="p-4 text-xs leading-5 text-secondary">
              <div className="mb-1 font-medium text-text">GitHub App not configured</div>
              Configure <code className="rounded bg-surface2 px-1 py-0.5 text-[11px]">GITHUB_APP_*</code> in{" "}
              <code className="rounded bg-surface2 px-1 py-0.5 text-[11px]">apps/api/.env</code> and restart the API.
            </div>
          ) : !isConnected ? (
            <div className="p-3">
              <div className="mb-2 px-1 text-xs text-tertiary">
                Connect GitHub to push, open PRs, and import repos from this project.
              </div>
              <button
                type="button"
                onClick={() => void handleConnect()}
                disabled={busy === "connect"}
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-accent px-3 text-sm font-medium text-white hover:bg-accentHover disabled:opacity-50"
              >
                {busy === "connect" ? <Loader2 className="h-4 w-4 animate-spin" /> : <GithubIcon className="h-4 w-4" />}
                Connect GitHub
              </button>
              {error && <div className="mt-2 rounded-md border border-danger/40 bg-danger/10 px-2 py-1.5 text-[11px] text-danger">{error}</div>}
            </div>
          ) : !isLinked ? (
            <>
              <div className="border-b border-border px-3 py-2 text-xs text-tertiary">
                Connected as <span className="text-text">{githubConnection!.account.login}</span>
              </div>
              <MenuItem
                icon={<Link2 className="h-4 w-4" />}
                label="Link to a GitHub repo"
                description="Pick a repo to push this project to."
                onClick={() => {
                  setOpen(false);
                  setShowLink(true);
                }}
              />
            </>
          ) : (
            <>
              <div className="border-b border-border px-3 py-2 text-xs">
                <div className="text-tertiary">Linked to</div>
                <a
                  href={`https://github.com/${link!.full_name}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-0.5 inline-flex items-center gap-1.5 truncate font-mono text-[12px] text-text hover:underline"
                >
                  {link!.full_name}
                  <ExternalLink className="h-3 w-3 text-secondary" />
                </a>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-tertiary">
                  <GitBranch className="h-3 w-3" />
                  {link!.branch}
                </div>
              </div>
              <MenuItem
                icon={<UploadCloud className="h-4 w-4" />}
                label="Push to GitHub"
                description={link!.last_pushed_at ? `Last push ${formatRelative(link!.last_pushed_at)}` : "Send current files to the branch."}
                onClick={() => {
                  setOpen(false);
                  setShowPush(true);
                }}
              />
              <MenuItem
                icon={<GitPullRequest className="h-4 w-4" />}
                label="Open pull request"
                description={`From ${link!.branch} into ${link!.default_branch}.`}
                onClick={() => {
                  setOpen(false);
                  setShowPR(true);
                }}
              />
              <MenuItem
                icon={busy === "unlink" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2Off className="h-4 w-4" />}
                label="Unlink repo"
                description="Remove the GitHub link from this project."
                onClick={() => void handleUnlink()}
                danger
              />
            </>
          )}
        </div>
      )}

      <LinkRepoDialog
        open={showLink}
        projectId={projectId}
        onClose={() => setShowLink(false)}
        onLinked={(newLink) => {
          setProjectGithubLink(projectId, newLink);
          setShowLink(false);
        }}
      />
      {link && (
        <PushDialog
          open={showPush}
          projectId={projectId}
          projectName={projectName}
          link={link}
          onClose={() => setShowPush(false)}
          onPushed={(_result, branch) => {
            setProjectGithubLink(projectId, { ...link, branch, last_pushed_at: new Date().toISOString() });
          }}
        />
      )}
      {link && (
        <PullRequestDialog
          open={showPR}
          projectId={projectId}
          projectName={projectName}
          link={link}
          onClose={() => setShowPR(false)}
        />
      )}
    </div>
  );
}

function MenuItem({
  icon,
  label,
  description,
  onClick,
  danger,
}: {
  icon: React.ReactNode;
  label: string;
  description?: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-start gap-3 px-3 py-2.5 text-left transition hover:bg-surface2 ${
        danger ? "text-danger" : "text-text"
      }`}
      role="menuitem"
    >
      <div className={`mt-0.5 ${danger ? "text-danger" : "text-secondary"}`}>{icon}</div>
      <div className="min-w-0">
        <div className="text-sm font-medium">{label}</div>
        {description && <div className="mt-0.5 text-[11px] leading-4 text-tertiary">{description}</div>}
      </div>
    </button>
  );
}

function formatRelative(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return iso;
  const diffSeconds = Math.round((Date.now() - then) / 1000);
  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  const minutes = Math.round(diffSeconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}
