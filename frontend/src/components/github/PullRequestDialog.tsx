import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Loader2 } from "lucide-react";
import { Modal } from "./Modal";
import { createPullRequest, type GithubProjectLink } from "@/services/githubApi";

type Props = {
  open: boolean;
  projectId: string;
  projectName: string;
  link: GithubProjectLink;
  onClose: () => void;
};

export function PullRequestDialog({ open, projectId, projectName, link, onClose }: Props) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [head, setHead] = useState(link.branch);
  const [base, setBase] = useState(link.default_branch);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ html_url: string; number: number } | null>(null);

  useEffect(() => {
    if (open) {
      setTitle(`Update from Compilla — ${projectName}`);
      setBody("");
      setHead(link.branch);
      setBase(link.default_branch);
      setError(null);
      setResult(null);
    }
  }, [open, projectName, link.branch, link.default_branch]);

  async function onSubmit() {
    setBusy(true);
    setError(null);
    try {
      const data = await createPullRequest(projectId, {
        title: title.trim() || `Update from Compilla — ${projectName}`,
        body: body.trim() || undefined,
        head: head.trim() || link.branch,
        base: base.trim() || link.default_branch,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to open pull request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={busy ? () => undefined : onClose}
      title="Open pull request"
      description={`Open a PR on ${link.full_name}.`}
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
              disabled={busy || !title.trim() || head === base}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accentHover disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Open PR
            </button>
          </>
        )
      }
    >
      {result ? (
        <div className="space-y-3 text-sm">
          <div className="flex items-center gap-2 rounded-md border border-success/40 bg-success/10 px-3 py-2 text-success">
            <CheckCircle2 className="h-4 w-4" />
            PR #{result.number} opened.
          </div>
          <a
            href={result.html_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-xs text-accent hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open on GitHub
          </a>
        </div>
      ) : (
        <div className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-tertiary">Title</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-md border border-border bg-surface2 px-3 text-sm text-text outline-none focus:border-accent"
            />
          </label>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-tertiary">Head (from)</span>
              <input
                value={head}
                onChange={(event) => setHead(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-border bg-surface2 px-3 text-sm font-mono text-text outline-none focus:border-accent"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-tertiary">Base (into)</span>
              <input
                value={base}
                onChange={(event) => setBase(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-border bg-surface2 px-3 text-sm font-mono text-text outline-none focus:border-accent"
              />
            </label>
          </div>

          {head === base && (
            <div className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
              Head and base are the same. Push to a feature branch first (use the "Suggest a new branch" link in Push).
            </div>
          )}

          <label className="block">
            <span className="text-xs font-medium text-tertiary">Description (optional)</span>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={5}
              className="mt-1.5 w-full resize-none rounded-md border border-border bg-surface2 px-3 py-2 text-sm text-text outline-none focus:border-accent"
              placeholder="Markdown supported."
            />
          </label>

          {error && (
            <div className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</div>
          )}
        </div>
      )}
    </Modal>
  );
}
