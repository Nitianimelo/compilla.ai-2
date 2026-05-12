import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Loader2 } from "lucide-react";
import { Modal } from "./Modal";
import {
  pushProject,
  suggestBranchName,
  type GithubProjectLink,
  type PushResult,
} from "@/services/githubApi";

type Props = {
  open: boolean;
  projectId: string;
  projectName: string;
  link: GithubProjectLink;
  onClose: () => void;
  onPushed: (result: PushResult, branch: string) => void;
};

export function PushDialog({ open, projectId, projectName, link, onClose, onPushed }: Props) {
  const [message, setMessage] = useState("");
  const [branch, setBranch] = useState(link.branch);
  const [newBranch, setNewBranch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PushResult | null>(null);

  useEffect(() => {
    if (open) {
      setMessage(`Update from Compilla — ${projectName}`);
      setBranch(link.branch);
      setNewBranch(false);
      setError(null);
      setResult(null);
    }
  }, [open, link.branch, projectName]);

  async function suggestNew() {
    try {
      const data = await suggestBranchName(projectName);
      setBranch(data.branch);
      setNewBranch(true);
    } catch {
      const ts = Math.floor(Date.now() / 1000);
      setBranch(`compilla/update-${ts}`);
      setNewBranch(true);
    }
  }

  async function onSubmit() {
    setBusy(true);
    setError(null);
    try {
      const data = await pushProject(projectId, {
        message: message.trim() || `compilla: update ${projectName}`,
        branch: branch.trim() || link.branch,
      });
      setResult(data);
      onPushed(data, branch.trim() || link.branch);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Push failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={busy ? () => undefined : onClose}
      title="Push to GitHub"
      description={`Replaces the contents of ${link.full_name}@${branch || link.branch} with the current project files.`}
      width={560}
      footer={
        result ? (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accentHover"
          >
            Close
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="inline-flex h-9 items-center rounded-md border border-border bg-surface2 px-4 text-sm text-secondary hover:text-text disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void onSubmit()}
              disabled={busy || !message.trim()}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accentHover disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Push
            </button>
          </>
        )
      }
    >
      {result ? (
        <div className="space-y-3 text-sm">
          <div className="flex items-center gap-2 rounded-md border border-success/40 bg-success/10 px-3 py-2 text-success">
            <CheckCircle2 className="h-4 w-4" />
            Pushed {result.files_count} files {result.branch_created ? `to new branch ${branch}` : `to ${branch || link.branch}`}.
          </div>
          <a
            href={result.html_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-xs text-accent hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View commit on GitHub
          </a>
        </div>
      ) : (
        <div className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-tertiary">Commit message</span>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={3}
              className="mt-1.5 w-full resize-none rounded-md border border-border bg-surface2 px-3 py-2 text-sm text-text outline-none focus:border-accent"
              placeholder="Describe what changed..."
            />
          </label>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-tertiary">Branch</span>
              <button
                type="button"
                onClick={() => void suggestNew()}
                className="text-[11px] text-accent hover:underline"
              >
                Suggest a new branch (for PR)
              </button>
            </div>
            <input
              value={branch}
              onChange={(event) => setBranch(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-md border border-border bg-surface2 px-3 text-sm font-mono text-text outline-none focus:border-accent"
              placeholder={link.branch}
            />
            {newBranch && (
              <p className="mt-1.5 text-[11px] text-tertiary">
                New branch — will be created from <code className="rounded bg-surface2 px-1">{link.default_branch}</code> on push.
              </p>
            )}
          </div>

          {error && (
            <div className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</div>
          )}

          <p className="rounded-md border border-warning/30 bg-warning/5 px-3 py-2 text-[11px] leading-5 text-warning">
            Push replaces the tree at the target branch with the current workspace contents. Files removed locally will be removed from the branch.
          </p>
        </div>
      )}
    </Modal>
  );
}
