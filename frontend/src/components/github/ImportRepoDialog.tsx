import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Modal } from "./Modal";
import { RepoPicker } from "./RepoPicker";
import { importGithubRepo, type GithubRepo } from "@/services/githubApi";

type Props = {
  open: boolean;
  onClose: () => void;
  onImported: (result: { projectId: string; conversationId: string }) => void;
  initialRepos?: GithubRepo[];
};

export function ImportRepoDialog({ open, onClose, onImported, initialRepos }: Props) {
  const [selected, setSelected] = useState<GithubRepo | null>(null);
  const [branch, setBranch] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const result = await importGithubRepo({
        repo: selected.full_name,
        branch: branch.trim() || undefined,
        name: name.trim() || undefined,
      });
      onImported({ projectId: result.project.id, conversationId: result.conversation.id });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to import.");
    } finally {
      setBusy(false);
    }
  }

  function handleClose() {
    if (busy) return;
    setSelected(null);
    setBranch("");
    setName("");
    setError(null);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Import from GitHub"
      description="Pick a repo to clone into a new Compilla project."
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
            Import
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
            if (!name) setName(repo.full_name.split("/")[1] || repo.full_name);
          }}
          initialRepos={initialRepos}
        />

        {selected && (
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-tertiary">Project name</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-border bg-surface2 px-3 text-sm text-text outline-none focus:border-accent"
                placeholder={selected.full_name.split("/")[1]}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-tertiary">Branch</span>
              <input
                value={branch}
                onChange={(event) => setBranch(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-md border border-border bg-surface2 px-3 text-sm font-mono text-text outline-none focus:border-accent"
                placeholder={selected.default_branch}
              />
            </label>
          </div>
        )}

        {error && (
          <div className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</div>
        )}
      </div>
    </Modal>
  );
}
