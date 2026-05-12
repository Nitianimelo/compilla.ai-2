import { useEffect, useMemo, useState } from "react";
import { Loader2, Lock, RefreshCw, Search } from "lucide-react";
import { fetchGithubRepos, type GithubRepo } from "@/services/githubApi";

type RepoPickerProps = {
  selectedFullName: string | null;
  onSelect: (repo: GithubRepo) => void;
  initialRepos?: GithubRepo[];
};

export function RepoPicker({ selectedFullName, onSelect, initialRepos = [] }: RepoPickerProps) {
  const [repos, setRepos] = useState<GithubRepo[]>(initialRepos);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(initialRepos.length === 0);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchGithubRepos();
      setRepos(data.repos);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load repos.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialRepos.length === 0) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return repos;
    return repos.filter((r) => r.full_name.toLowerCase().includes(term));
  }, [repos, query]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search repos..."
            className="h-10 w-full rounded-md border border-border bg-surface2 pl-9 pr-3 text-sm text-text outline-none placeholder:text-secondary focus:border-accent"
          />
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface2 text-secondary hover:text-text disabled:opacity-50"
          aria-label="Refresh"
          title="Refresh"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </button>
      </div>

      {error && (
        <div className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</div>
      )}

      <div className="max-h-72 overflow-y-auto rounded-md border border-border bg-bg/50">
        {filtered.length === 0 ? (
          <div className="grid min-h-[8rem] place-items-center px-4 text-center text-sm text-secondary">
            {loading ? "Loading..." : repos.length === 0 ? "No repos available. Install the GitHub App on a repo first." : "No matches."}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filtered.map((repo) => {
              const selected = repo.full_name === selectedFullName;
              return (
                <button
                  key={repo.id}
                  type="button"
                  onClick={() => onSelect(repo)}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition ${
                    selected ? "bg-accent/15" : "hover:bg-surface2"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 truncate text-sm font-medium text-text">
                      {repo.private && <Lock className="h-3 w-3 text-secondary" />}
                      <span className="truncate">{repo.full_name}</span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-tertiary">
                      default: {repo.default_branch}
                    </div>
                  </div>
                  {selected && <span className="text-xs font-medium text-accent">Selected</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
