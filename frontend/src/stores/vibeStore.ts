import { create } from "zustand";
import type { GithubConnectionPublic, GithubProjectLink } from "@/services/githubApi";

export type Project = {
  id: string;
  name: string;
  template: string;
  updated_at?: string;
  github?: GithubProjectLink;
};
export type FileNode = { path: string; type: string; size: number };

export type ToolState = "pending" | "running" | "completed" | "error";

export type AgentPart =
  | { id: string; kind: "text"; text: string }
  | { id: string; kind: "reasoning"; text: string }
  | {
      id: string;
      kind: "tool";
      tool: string;
      state: ToolState;
      title?: string;
      input?: Record<string, unknown>;
      output?: string;
      error?: string;
      startedAt?: number;
      endedAt?: number;
    }
  | { id: string; kind: "step-start" }
  | {
      id: string;
      kind: "step-finish";
      tokens?: { input: number; output: number; reasoning: number };
      cost?: number;
    }
  | { id: string; kind: "patch"; files: string[] }
  | { id: string; kind: "agent"; name: string }
  | { id: string; kind: "subtask"; description: string };

export type AgentRun = {
  id: string;
  userMessage: string;
  parts: AgentPart[];
  status: "running" | "done" | "error";
  error?: string;
  filesChanged: string[];
  startedAt: number;
  endedAt?: number;
};

type VibeState = {
  activeProjectId: string | null;
  activeConversationId: string | null;
  projects: Project[];
  fileTree: FileNode[];
  previewUrl: string | null;
  previewReloadKey: number;
  openFile: { path: string; content: string; dirty: boolean } | null;
  runs: Record<string, AgentRun[]>;
  isStreaming: boolean;
  githubConnection: GithubConnectionPublic | null;
  projectGithubLinks: Record<string, GithubProjectLink | null>;
  setGithubConnection: (connection: GithubConnectionPublic | null) => void;
  setProjectGithubLink: (projectId: string, link: GithubProjectLink | null) => void;
  setActiveProject: (projectId: string | null) => void;
  setActiveConversation: (conversationId: string | null) => void;
  setProjects: (projects: Project[]) => void;
  setFileTree: (fileTree: FileNode[]) => void;
  setPreviewUrl: (previewUrl: string | null) => void;
  bumpPreviewReload: () => void;
  setOpenFile: (file: { path: string; content: string; dirty: boolean } | null) => void;
  startRun: (conversationId: string, userMessage: string) => string;
  upsertPart: (conversationId: string, runId: string, part: AgentPart) => void;
  appendPartDelta: (conversationId: string, runId: string, partId: string, field: string, delta: string) => void;
  removePart: (conversationId: string, runId: string, partId: string) => void;
  addFileChanged: (conversationId: string, runId: string, path: string) => void;
  finishRun: (conversationId: string, runId: string, status: "done" | "error", error?: string) => void;
  setStreaming: (value: boolean) => void;
};

function updateRun(
  state: VibeState,
  conversationId: string,
  runId: string,
  updater: (run: AgentRun) => AgentRun,
): VibeState["runs"] {
  const list = state.runs[conversationId] ?? [];
  return {
    ...state.runs,
    [conversationId]: list.map((run) => (run.id === runId ? updater(run) : run)),
  };
}

export const useVibeStore = create<VibeState>((set) => ({
  activeProjectId: null,
  activeConversationId: null,
  projects: [],
  fileTree: [],
  previewUrl: null,
  previewReloadKey: 0,
  openFile: null,
  runs: {},
  isStreaming: false,
  githubConnection: null,
  projectGithubLinks: {},
  setGithubConnection: (connection) => set({ githubConnection: connection }),
  setProjectGithubLink: (projectId, link) =>
    set((state) => ({
      projectGithubLinks: { ...state.projectGithubLinks, [projectId]: link },
    })),
  setActiveProject: (projectId) => set({ activeProjectId: projectId }),
  setActiveConversation: (conversationId) => set({ activeConversationId: conversationId }),
  setProjects: (projects) => set({ projects }),
  setFileTree: (fileTree) => set({ fileTree }),
  setPreviewUrl: (previewUrl) => set({ previewUrl }),
  bumpPreviewReload: () => set((state) => ({ previewReloadKey: state.previewReloadKey + 1 })),
  setOpenFile: (file) => set({ openFile: file }),
  startRun: (conversationId, userMessage) => {
    const id = crypto.randomUUID();
    set((state) => ({
      runs: {
        ...state.runs,
        [conversationId]: [
          ...(state.runs[conversationId] ?? []),
          {
            id,
            userMessage,
            parts: [],
            status: "running",
            filesChanged: [],
            startedAt: Date.now(),
          },
        ],
      },
    }));
    return id;
  },
  upsertPart: (conversationId, runId, part) =>
    set((state) => ({
      runs: updateRun(state, conversationId, runId, (run) => {
        const idx = run.parts.findIndex((existing) => existing.id === part.id);
        if (idx === -1) return { ...run, parts: [...run.parts, part] };
        const existing = run.parts[idx];
        const next = run.parts.slice();
        // Preserve already-streamed text/reasoning if the upsert overwrites with empty.
        if ((part.kind === "text" || part.kind === "reasoning") && existing.kind === part.kind && existing.text && !part.text) {
          next[idx] = { ...part, text: existing.text } as AgentPart;
        } else {
          next[idx] = part;
        }
        return { ...run, parts: next };
      }),
    })),
  appendPartDelta: (conversationId, runId, partId, field, delta) =>
    set((state) => ({
      runs: updateRun(state, conversationId, runId, (run) => {
        const idx = run.parts.findIndex((existing) => existing.id === partId);
        if (idx === -1) {
          // Part hasn't been seen yet — create a placeholder text part so streaming text shows up.
          const placeholder: AgentPart =
            field === "reasoning"
              ? { id: partId, kind: "reasoning", text: delta }
              : { id: partId, kind: "text", text: delta };
          return { ...run, parts: [...run.parts, placeholder] };
        }
        const existing = run.parts[idx];
        if ((existing.kind === "text" || existing.kind === "reasoning") && (field === "text" || field === "reasoning")) {
          const next = run.parts.slice();
          next[idx] = { ...existing, text: (existing.text || "") + delta } as AgentPart;
          return { ...run, parts: next };
        }
        return run;
      }),
    })),
  removePart: (conversationId, runId, partId) =>
    set((state) => ({
      runs: updateRun(state, conversationId, runId, (run) => ({
        ...run,
        parts: run.parts.filter((part) => part.id !== partId),
      })),
    })),
  addFileChanged: (conversationId, runId, path) =>
    set((state) => ({
      runs: updateRun(state, conversationId, runId, (run) =>
        run.filesChanged.includes(path) ? run : { ...run, filesChanged: [...run.filesChanged, path] },
      ),
    })),
  finishRun: (conversationId, runId, status, error) =>
    set((state) => ({
      runs: updateRun(state, conversationId, runId, (run) => ({
        ...run,
        status,
        error,
        endedAt: Date.now(),
      })),
    })),
  setStreaming: (value) => set({ isStreaming: value }),
}));
