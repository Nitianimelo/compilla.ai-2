import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Modal } from "./Modal";
import { RepoPicker } from "./RepoPicker";
import { linkProjectRepo, type GithubProjectLink, type GithubRepo } from "@/services/githubApi";

type Props = {
  open: boolean;
  projectId: string;
  onClose: () => void;
  onLinked: (link: GithubProjectLink) => void;
};

export function LinkRepoDialog({ open, projectId, onClose, onLinked }: Props) {
  const [selected, setSelected] = useState<GithubRepo | null>(null);
  const [branch, setBranch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const result = await linkProjectRepo(projectId, {
        repo: selected.full_name,
        branch: branch.trim() || undefined,
      });
      onLinked(result.link);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to link.");
    } finally {
      setBusy(false);
    }
  }

  function handleClose() {
    if (busy) return;
    setSelected(null);
    setBranch("");
    setError(null);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Link this project to a GitHub repo"
      description="Pushes will go to the selected repo and branch. The current default branch is used as the base for pull requests."
      width={580}
      footer={
        <>
          <button
            type="button"
            onClick={handleClose}
            disabled={busy}
            className="inline-flex h-9 items-center rounded-md border border-border bg-surface2 px-4 text-sm text-secondary hover:text-text disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void onSubmit()}
            disabled={!selected || busy}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accentHover disabled:opacity-50"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Link repo
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <RepoPicker
          selectedFullName={selected?.full_name ?? null}
          onSelect={(repo) => {
            setSelected(repo);
            setBranch(repo.default_branch);
          }}
        />

        {selected && (
          <label className="block">
            <span className="text-xs font-medium text-tertiary">Branch to push to</span>
            <input
              value={branch}
              onChange={(event) => setBranch(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-md border border-border bg-surface2 px-3 text-sm font-mono text-text outline-none focus:border-accent"
              placeholder={selected.default_branch}
            />
            <p className="mt-1.5 text-[11px] leading-4 text-tertiary">
              If the branch doesn't exist, it will be created from <code className="rounded bg-surface2 px-1">{selected.default_branch}</code> on the first push.
            </p>
          </label>
        )}

        {error && (
          <div className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</div>
        )}
      </div>
    </Modal>
  );
}
