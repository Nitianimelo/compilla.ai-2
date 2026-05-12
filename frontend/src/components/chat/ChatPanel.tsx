import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  CircleDot,
  Eye,
  FilePlus2,
  FolderOpen,
  FolderSearch,
  Globe,
  Hammer,
  ListTodo,
  Pencil,
  Search,
  Sparkles,
  Square,
  SquareCheck,
  Terminal,
  Trash2,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { ChatInput } from "@/components/chat/ChatInput";
import { GithubProjectButton } from "@/components/github/GithubProjectButton";
import { cancelChat, streamChat } from "@/services/vibeSSE";
import { fetchFileTree, fetchProject, uploadProjectFile } from "@/services/vibeApi";
import { useVibeStore, type AgentPart, type AgentRun, type ToolState } from "@/stores/vibeStore";
import { format, t } from "@/i18n";

type ChatPanelProps = {
  projectId: string;
  conversationId: string;
  initialMessage?: string;
};

const EMPTY_RUNS: AgentRun[] = [];
// Parts that belong inside the workflow timeline (everything except final text).
const WORKFLOW_KINDS = new Set<AgentPart["kind"]>([
  "reasoning",
  "tool",
  "subtask",
  "agent",
  "step-start",
  "step-finish",
  "patch",
]);

export function ChatPanel({ projectId, conversationId, initialMessage }: ChatPanelProps) {
  const runs = useVibeStore((s) => s.runs[conversationId] ?? EMPTY_RUNS);
  const isStreaming = useVibeStore((s) => s.isStreaming);
  const startRun = useVibeStore((s) => s.startRun);
  const upsertPart = useVibeStore((s) => s.upsertPart);
  const appendPartDelta = useVibeStore((s) => s.appendPartDelta);
  const removePart = useVibeStore((s) => s.removePart);
  const addFileChanged = useVibeStore((s) => s.addFileChanged);
  const finishRun = useVibeStore((s) => s.finishRun);
  const setStreaming = useVibeStore((s) => s.setStreaming);
  const setFileTree = useVibeStore((s) => s.setFileTree);
  const setPreviewUrl = useVibeStore((s) => s.setPreviewUrl);
  const bumpPreviewReload = useVibeStore((s) => s.bumpPreviewReload);

  const bottomRef = useRef<HTMLDivElement>(null);
  const initialSentRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const [projectName, setProjectName] = useState<string>("");

  useEffect(() => {
    useVibeStore.getState().setActiveConversation(conversationId);
  }, [conversationId]);

  useEffect(() => {
    let active = true;
    fetchProject(projectId)
      .then((project) => {
        if (active) setProjectName(project.name || "Project");
      })
      .catch(() => {
        if (active) setProjectName("Project");
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  useEffect(() => {
    if (!initialMessage?.trim() || initialSentRef.current) return;
    initialSentRef.current = true;
    const id = setTimeout(() => send(initialMessage), 100);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [runs]);

  async function send(message: string) {
    const runId = startRun(conversationId, message);
    setStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;

    let lastFileChange = 0;

    await streamChat(
      { projectId, conversationId, message, signal: controller.signal },
      async (event) => {
        if (event.type === "run_started" && event.preview_url) {
          setPreviewUrl(event.preview_url);
          return;
        }
        if (event.type === "part" && event.part) {
          const part = mapPart(event.part);
          if (part) upsertPart(conversationId, runId, part);
          return;
        }
        if (event.type === "part_delta" && event.part_id && typeof event.delta === "string") {
          appendPartDelta(conversationId, runId, event.part_id, event.field || "text", event.delta);
          return;
        }
        if (event.type === "part_removed" && event.part_id) {
          removePart(conversationId, runId, event.part_id);
          return;
        }
        if (event.type === "file_changed" && event.path) {
          addFileChanged(conversationId, runId, event.path);
          if (Date.now() - lastFileChange > 800) {
            lastFileChange = Date.now();
            setFileTree(await fetchFileTree(projectId).catch(() => []));
            bumpPreviewReload();
          }
          return;
        }
        if (event.type === "done") {
          finishRun(conversationId, runId, "done");
          setStreaming(false);
          setFileTree(await fetchFileTree(projectId).catch(() => []));
          bumpPreviewReload();
          return;
        }
        if (event.type === "error") {
          finishRun(conversationId, runId, "error", event.error);
          setStreaming(false);
          return;
        }
      },
    ).catch((error) => {
      if (controller.signal.aborted || error?.name === "AbortError") {
        finishRun(conversationId, runId, "error", t("chat_cancelled"));
        setStreaming(false);
        return;
      }
      finishRun(conversationId, runId, "error", t("chat_stream_error"));
      setStreaming(false);
    }).finally(() => {
      if (abortRef.current === controller) abortRef.current = null;
    });
  }

  async function stopAgent() {
    if (!isStreaming) return;
    abortRef.current?.abort();
    setStreaming(false);
    try {
      await cancelChat(conversationId);
    } catch {
      // backend may already be gone; cancellation is best-effort
    }
  }

  async function uploadFiles(files: File[]) {
    try {
      for (const file of files) await uploadProjectFile(projectId, file);
      setFileTree(await fetchFileTree(projectId));
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : t("chat_upload_failed"));
    }
  }

  return (
    <section className="grid h-full min-h-0 grid-rows-[40px_minmax(0,1fr)_auto] bg-surface0">
      <header className="flex items-center gap-3 px-4">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[11px] font-medium text-muted">{projectName || "Chat"}</div>
        </div>
        <StatusBadge isStreaming={isStreaming} lastRun={runs[runs.length - 1]} />
        <GithubProjectButton projectId={projectId} projectName={projectName || projectId} variant="header" />
      </header>

      <div className="min-h-0 overflow-y-auto px-4 py-4 scroll-smooth">
        <div className="space-y-6">
          {runs.length === 0 && !isStreaming && <EmptyState />}
          {runs.map((run) => (
            <RunBlock key={run.id} run={run} isStreaming={isStreaming} />
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      <ChatInput
        projectId={projectId}
        projectName={projectName || projectId}
        onSend={send}
        onUploadFiles={uploadFiles}
        onStop={stopAgent}
        isRunning={isStreaming}
        disabled={false}
      />
    </section>
  );
}

/* ============================================================================ */

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
        <Sparkles className="h-6 w-6" />
      </div>
      <div className="text-sm font-medium text-text">{t("chat_empty_title")}</div>
      <div className="mt-1 max-w-[300px] text-xs leading-5 text-muted">{t("chat_empty_hint")}</div>
    </div>
  );
}

function UserBubble({ content }: { content: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[92%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-surface2 px-4 py-3 text-sm leading-6 text-white">
        {content}
      </div>
    </div>
  );
}

function StatusBadge({ isStreaming, lastRun }: { isStreaming: boolean; lastRun: AgentRun | undefined }) {
  if (isStreaming)
    return (
      <div className="flex items-center gap-1.5 text-xs font-medium text-accent">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
        {t("status_working")}
      </div>
    );
  if (!lastRun) return null;
  if (lastRun.status === "error")
    return (
      <div className="flex items-center gap-1.5 text-xs font-medium text-danger">
        <AlertCircle className="h-3 w-3" />
        {t("status_error")}
      </div>
    );
  if (lastRun.status === "done")
    return (
      <div className="flex items-center gap-1.5 text-xs font-medium text-success">
        <CheckCircle2 className="h-3 w-3" />
        {t("status_done")}
      </div>
    );
  return null;
}

/* ============================================================================ */

function RunBlock({ run, isStreaming }: { run: AgentRun; isStreaming: boolean }) {
  const isActive = isStreaming && run.status === "running";

  // Split parts into workflow steps (timeline) and final assistant text (markdown reply).
  const { workflowParts, textParts } = useMemo(() => {
    const wf: AgentPart[] = [];
    const txt: Extract<AgentPart, { kind: "text" }>[] = [];
    for (const part of run.parts) {
      if (part.kind === "text") txt.push(part);
      else if (WORKFLOW_KINDS.has(part.kind)) wf.push(part);
    }
    return { workflowParts: wf, textParts: txt };
  }, [run.parts]);

  const mergedText = textParts.map((p) => p.text).join("");

  return (
    <div className="space-y-3 animate-[fadeSlideIn_0.24s_ease-out]">
      <UserBubble content={run.userMessage} />
      {workflowParts.length === 0 && isActive && <ThinkingPlaceholder />}
      {workflowParts.length > 0 && (
        <Workflow parts={workflowParts} isActive={isActive} run={run} />
      )}
      {mergedText && <AssistantText text={mergedText} />}
      {run.status === "error" && run.error && (
        <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <div>{run.error}</div>
        </div>
      )}
      {run.status === "done" && <RunSummary run={run} />}
    </div>
  );
}

function ThinkingPlaceholder() {
  return (
    <div className="flex items-center gap-2 px-1 py-1 text-[11px] text-tertiary">
      <span className="flex items-center gap-1">
        <span className="h-1 w-1 animate-[thinkingDot_1.2s_infinite] rounded-full bg-accent" />
        <span className="h-1 w-1 animate-[thinkingDot_1.2s_0.15s_infinite] rounded-full bg-accent/80" />
        <span className="h-1 w-1 animate-[thinkingDot_1.2s_0.3s_infinite] rounded-full bg-accent/60" />
      </span>
      <span className="font-mono">{t("status_thinking")}</span>
    </div>
  );
}

/* ============================================================================ */
/* Workflow timeline                                                           */
/* ============================================================================ */

function Workflow({
  parts,
  isActive,
  run,
}: {
  parts: AgentPart[];
  isActive: boolean;
  run: AgentRun;
}) {
  // Auto-collapse the whole workflow shortly after the run finishes.
  const [collapsed, setCollapsed] = useState(false);
  const userToggledRef = useRef(false);

  useEffect(() => {
    if (isActive) {
      setCollapsed(false);
      userToggledRef.current = false;
      return;
    }
    if (userToggledRef.current) return;
    if (run.status === "error") return; // keep open on error
    const timer = setTimeout(() => setCollapsed(true), 700);
    return () => clearTimeout(timer);
  }, [isActive, run.status]);

  function toggle() {
    userToggledRef.current = true;
    setCollapsed((value) => !value);
  }

  // Build a deduped list of visible steps (skip empty step-start/step-finish without info)
  const steps = parts.filter((part) => {
    if (part.kind === "step-start") return false;
    if (part.kind === "step-finish" && !part.tokens && !part.cost) return false;
    if (part.kind === "reasoning" && !part.text.trim()) return false;
    return true;
  });

  const toolCount = steps.filter((p) => p.kind === "tool").length;
  const reasoningCount = steps.filter((p) => p.kind === "reasoning").length;

  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        className="flex w-full items-center gap-2 px-1 py-1 text-left text-[11px] font-medium text-tertiary transition hover:text-secondary"
      >
        {isActive ? (
          <span className="flex items-center gap-1">
            <span className="h-1 w-1 animate-[thinkingDot_1.2s_infinite] rounded-full bg-accent" />
            <span className="h-1 w-1 animate-[thinkingDot_1.2s_0.15s_infinite] rounded-full bg-accent/80" />
            <span className="h-1 w-1 animate-[thinkingDot_1.2s_0.3s_infinite] rounded-full bg-accent/60" />
          </span>
        ) : (
          <CheckCircle2 className="h-3 w-3 text-success/70" />
        )}
        <span className="flex-1 font-mono uppercase tracking-wider text-[10px]">
          {isActive ? t("status_working") : `${steps.length} steps`}
          {!isActive && reasoningCount > 0 && ` · ${reasoningCount} thinking`}
          {!isActive && toolCount > 0 && ` · ${toolCount} tools`}
        </span>
        <ChevronDown
          className={`h-3 w-3 text-muted transition-transform duration-300 ${collapsed ? "" : "rotate-180"}`}
        />
      </button>

      <div
        className={[
          "grid transition-[grid-template-rows,opacity] duration-500 ease-out",
          collapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
        ].join(" ")}
      >
        <div className="overflow-hidden">
          <div className="relative px-1 pb-2 pt-1">
            {/* vertical guide line */}
            <div className="absolute left-[8px] top-1 bottom-2 w-px bg-border/40" aria-hidden />
            <ol className="relative space-y-0">
              {steps.map((part, idx) => (
                <TimelineStep
                  key={part.id}
                  part={part}
                  isLast={idx === steps.length - 1}
                  isActive={isActive && idx === steps.length - 1}
                />
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

function TimelineStep({
  part,
  isLast,
  isActive,
}: {
  part: AgentPart;
  isLast: boolean;
  isActive: boolean;
}) {
  const [open, setOpen] = useState(false);

  const dot = stepDot(part, isActive);
  const label = stepLabel(part);
  const expandable = isExpandable(part);

  return (
    <li
      className={[
        "relative animate-[stepIn_0.22s_ease-out]",
        isLast ? "" : "pb-2",
      ].join(" ")}
    >
      <div className="flex items-start gap-2">
        <div className="relative z-10 mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center bg-surface0">
          {dot}
        </div>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => expandable && setOpen((v) => !v)}
            disabled={!expandable}
            className={[
              "group flex w-full items-center gap-1.5 text-left",
              expandable ? "cursor-pointer" : "cursor-default",
            ].join(" ")}
          >
            <span
              className={[
                "min-w-0 flex-1 truncate font-mono text-[11px] leading-5 transition",
                part.kind === "tool" && part.state === "error" ? "text-danger" : "text-tertiary",
                isActive ? "text-secondary" : "",
                expandable ? "group-hover:text-secondary" : "",
              ].join(" ")}
            >
              {label}
            </span>
            {expandable && (
              <ChevronRight
                className={`h-3 w-3 shrink-0 text-muted/60 transition-transform ${open ? "rotate-90" : ""}`}
              />
            )}
          </button>
          {open && expandable && (
            <div className="mt-1.5 animate-[stepIn_0.18s_ease-out]">
              <StepDetail part={part} />
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

function stepDot(part: AgentPart, isActive: boolean) {
  if (part.kind === "tool") {
    if (part.state === "error") return <AlertCircle className="h-3.5 w-3.5 text-danger" />;
    if (part.state === "running" || part.state === "pending")
      return <CircleDot className="h-3 w-3 animate-pulse text-accent" />;
    return <Circle className="h-2 w-2 fill-success/60 text-success/60" />;
  }
  if (part.kind === "reasoning") return <Brain className="h-3 w-3 text-accent/60" />;
  if (part.kind === "patch") return <Circle className="h-2 w-2 fill-success/60 text-success/60" />;
  if (part.kind === "agent" || part.kind === "subtask")
    return <Circle className="h-2 w-2 fill-accent/60 text-accent/60" />;
  if (part.kind === "step-finish")
    return <Circle className="h-1.5 w-1.5 fill-muted/40 text-muted/40" />;
  return isActive ? (
    <CircleDot className="h-3 w-3 animate-pulse text-accent" />
  ) : (
    <Circle className="h-2 w-2 fill-muted text-muted" />
  );
}

function stepLabel(part: AgentPart): string {
  if (part.kind === "tool") return getToolLabel(part);
  if (part.kind === "reasoning") {
    const preview = part.text.replace(/\s+/g, " ").trim().slice(0, 80);
    return preview ? `${t("status_thinking")} — ${preview}…` : t("status_thinking");
  }
  if (part.kind === "patch")
    return part.files.length === 1
      ? `↳ ${shortenPath(part.files[0])}`
      : `↳ ${part.files.length} files patched`;
  if (part.kind === "agent") return `▸ subagent: ${part.name}`;
  if (part.kind === "subtask") return `▸ subtask: ${part.description.slice(0, 80)}`;
  if (part.kind === "step-finish") {
    const t = part.tokens;
    const cost = part.cost ? ` · $${part.cost.toFixed(5)}` : "";
    return t ? `↳ ${t.input} in / ${t.output} out${t.reasoning ? ` / ${t.reasoning} thinking` : ""}${cost}` : `↳${cost}`;
  }
  return "";
}

function isExpandable(part: AgentPart): boolean {
  if (part.kind === "tool")
    return Boolean(part.output) || Boolean(part.error) || Boolean(part.input && Object.keys(part.input).length > 0);
  if (part.kind === "reasoning") return part.text.length > 80;
  return false;
}

function StepDetail({ part }: { part: AgentPart }) {
  if (part.kind === "tool") return <ToolOutput part={part} />;
  if (part.kind === "reasoning")
    return (
      <div className="max-h-[200px] overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-5 text-tertiary/80">
        {part.text}
      </div>
    );
  return null;
}

/* ============================================================================ */
/* Tool output renderer (todo-list, json, diff, plain text)                     */
/* ============================================================================ */

function ToolOutput({ part }: { part: Extract<AgentPart, { kind: "tool" }> }) {
  if (part.error) {
    return (
      <pre className="max-h-[200px] overflow-y-auto whitespace-pre-wrap rounded-md bg-danger/10 px-2.5 py-2 font-mono text-[11px] leading-5 text-danger">
        {part.error}
      </pre>
    );
  }

  const output = part.output ?? "";
  if (!output) {
    if (part.input && Object.keys(part.input).length > 0) {
      return <JsonView value={part.input} />;
    }
    return <div className="text-[11px] text-muted">no output</div>;
  }

  // Try parsing JSON
  const parsed = tryParseJson(output);
  if (parsed !== null) {
    if (isTodoList(parsed)) return <TodoListView items={parsed} />;
    return <JsonView value={parsed} />;
  }

  // Diff detection: many lines starting with + or -
  if (looksLikeDiff(output)) {
    return <DiffView text={output} />;
  }

  return (
    <pre className="max-h-[260px] overflow-y-auto whitespace-pre-wrap rounded-md bg-surface2/40 px-2.5 py-2 font-mono text-[11px] leading-5 text-tertiary/80">
      {output}
    </pre>
  );
}

type TodoItem = { content: string; status: string; priority?: string };

function TodoListView({ items }: { items: TodoItem[] }) {
  return (
    <ul className="space-y-1 rounded-md bg-surface2/40 px-2.5 py-2">
      {items.map((todo, idx) => {
        const done = todo.status === "completed" || todo.status === "done";
        const inProgress = todo.status === "in_progress" || todo.status === "in-progress" || todo.status === "running";
        const Icon = done ? SquareCheck : inProgress ? CircleDot : Square;
        const iconClass = done
          ? "text-success/70"
          : inProgress
          ? "text-accent animate-pulse"
          : "text-muted/70";
        return (
          <li key={idx} className="flex items-start gap-2 text-[11px] leading-5">
            <Icon className={`mt-0.5 h-3 w-3 shrink-0 ${iconClass}`} />
            <span
              className={[
                "min-w-0 flex-1",
                done ? "text-tertiary/60 line-through" : inProgress ? "text-secondary" : "text-tertiary",
              ].join(" ")}
            >
              {todo.content}
            </span>
            {todo.priority === "high" && (
              <span className="shrink-0 rounded bg-warning/15 px-1 text-[9px] font-semibold uppercase text-warning">
                !
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function JsonView({ value }: { value: unknown }) {
  const text = useMemo(() => {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }, [value]);

  return (
    <pre className="max-h-[260px] overflow-auto rounded-md bg-surface2/40 px-2.5 py-2 font-mono text-[11px] leading-5 text-tertiary/85">
      {text}
    </pre>
  );
}

function DiffView({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <pre className="max-h-[300px] overflow-auto rounded-md bg-surface2/40 px-2.5 py-2 font-mono text-[11px] leading-5">
      {lines.map((line, idx) => {
        const isAdd = line.startsWith("+") && !line.startsWith("+++");
        const isDel = line.startsWith("-") && !line.startsWith("---");
        const isHunk = line.startsWith("@@");
        const cls = isAdd
          ? "text-success/90"
          : isDel
          ? "text-danger/90"
          : isHunk
          ? "text-accent/70"
          : "text-tertiary/70";
        return (
          <div key={idx} className={cls}>
            {line || " "}
          </div>
        );
      })}
    </pre>
  );
}

/* ============================================================================ */
/* Final assistant reply                                                       */
/* ============================================================================ */

function AssistantText({ text }: { text: string }) {
  return (
    <div className="prose prose-invert prose-sm max-w-none px-1 py-1 text-sm leading-6 text-text">
      <ReactMarkdown
        components={{
          p: ({ children }) => <p className="my-2 first:mt-0 last:mb-0">{children}</p>,
          ul: ({ children }) => <ul className="my-2 list-disc pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="my-2 list-decimal pl-5">{children}</ol>,
          code: ({ children, className }) => {
            const inline = !className;
            return inline ? (
              <code className="rounded bg-surface2 px-1.5 py-0.5 font-mono text-[12px] text-accent">{children}</code>
            ) : (
              <code className={className}>{children}</code>
            );
          },
          pre: ({ children }) => (
            <pre className="my-2 overflow-x-auto rounded-lg bg-surface2 p-3 text-[12px] leading-5">{children}</pre>
          ),
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer" className="text-accent hover:underline">
              {children}
            </a>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

function RunSummary({ run }: { run: AgentRun }) {
  const seconds = run.endedAt ? Math.max(0, Math.round((run.endedAt - run.startedAt) / 100) / 10) : 0;
  const fileCount = run.filesChanged.length;
  const filesText = fileCount === 0
    ? null
    : fileCount === 1
    ? format(t("chat_files_changed"), { n: fileCount })
    : format(t("chat_files_changed_plural"), { n: fileCount });

  return (
    <div className="flex flex-wrap items-center gap-1.5 px-1 text-[10px] text-muted">
      <CheckCircle2 className="h-3 w-3 text-success/70" />
      <span>{format(t("chat_summary_done"), { seconds })}</span>
      {filesText && <span className="text-border">·</span>}
      {filesText && <span>{filesText}</span>}
      {run.filesChanged.slice(0, 4).map((file) => (
        <span key={file} className="font-mono text-tertiary">
          {shortenPath(file)}
        </span>
      ))}
      {run.filesChanged.length > 4 && <span>+{run.filesChanged.length - 4}</span>}
    </div>
  );
}

/* ============================================================================ */
/* Tool labels & icons                                                          */
/* ============================================================================ */

const TOOL_ICONS: Record<string, LucideIcon> = {
  read: Eye,
  read_file: Eye,
  view: Eye,
  write: FilePlus2,
  write_file: FilePlus2,
  create: FilePlus2,
  edit: Pencil,
  edit_file: Pencil,
  multiedit: Pencil,
  delete: Trash2,
  delete_file: Trash2,
  list: FolderOpen,
  list_files: FolderOpen,
  ls: FolderOpen,
  glob: FolderSearch,
  search: Search,
  grep: Search,
  search_code: Search,
  bash: Terminal,
  shell: Terminal,
  run_shell: Terminal,
  run_build: Hammer,
  run_tests: Hammer,
  run_linter: Hammer,
  webfetch: Globe,
  web_fetch: Globe,
  fetch: Globe,
  websearch: Globe,
  web_search: Globe,
  todowrite: ListTodo,
  todo_write: ListTodo,
  todo: ListTodo,
};

// Currently unused but kept for tools that prefer iconography over text-only steps.
void TOOL_ICONS;

function getToolLabel(part: Extract<AgentPart, { kind: "tool" }>): string {
  const tool = part.tool.toLowerCase();
  const input = part.input ?? {};
  const file = String(input.filePath ?? input.path ?? input.file ?? "");
  const fileShort = file ? shortenPath(file) : "";
  const command = String(input.command ?? "");
  const url = String(input.url ?? "");
  const query = String(input.query ?? input.pattern ?? "");
  const target = String(input.path ?? input.directory ?? input.dir ?? ".");
  const done = part.state === "completed";

  switch (tool) {
    case "read":
    case "read_file":
    case "view":
      return format(t(done ? "tool_read_done" : "tool_read"), { file: fileShort || "file" });
    case "write":
    case "write_file":
    case "create":
      return format(t(done ? "tool_write_done" : "tool_write"), { file: fileShort || "file" });
    case "edit":
    case "edit_file":
    case "multiedit":
      return format(t(done ? "tool_edit_done" : "tool_edit"), { file: fileShort || "file" });
    case "delete":
    case "delete_file":
      return format(t(done ? "tool_delete_done" : "tool_delete"), { file: fileShort || "file" });
    case "list":
    case "list_files":
    case "ls":
      return format(t(done ? "tool_list_done" : "tool_list"), { target: shortenPath(target) });
    case "glob":
      return part.title || t(done ? "tool_glob_done" : "tool_glob");
    case "grep":
    case "search_code":
      return part.title || t(done ? "tool_grep_done" : "tool_grep");
    case "search":
      return format(t(done ? "tool_search_done" : "tool_search"), { query: shorten(query, 40) });
    case "bash":
    case "shell":
    case "run_shell":
      return command ? `$ ${shorten(command, 60)}` : t(done ? "tool_bash_done" : "tool_bash");
    case "webfetch":
    case "web_fetch":
    case "fetch":
      return format(t(done ? "tool_webfetch_done" : "tool_webfetch"), { url: shortenUrl(url) });
    case "websearch":
    case "web_search":
      return format(t(done ? "tool_websearch_done" : "tool_websearch"), { query: shorten(query, 40) });
    case "todo":
    case "todowrite":
    case "todo_write":
      return done ? "Updated todo list" : "Updating todo list";
    default:
      return part.title || format(t(done ? "tool_unknown_done" : "tool_unknown"), { tool: part.tool });
  }
}

/* ============================================================================ */
/* Helpers                                                                     */
/* ============================================================================ */

function mapPart(raw: any): AgentPart | null {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.id ?? crypto.randomUUID());

  switch (raw.type) {
    case "text":
      if (raw.synthetic || raw.ignored) return null;
      return { id, kind: "text", text: String(raw.text ?? "") };
    case "reasoning":
      return { id, kind: "reasoning", text: String(raw.text ?? "") };
    case "tool": {
      const state = raw.state ?? {};
      const status: ToolState =
        state.status === "completed"
          ? "completed"
          : state.status === "error"
          ? "error"
          : state.status === "running"
          ? "running"
          : "pending";
      return {
        id,
        kind: "tool",
        tool: String(raw.tool ?? "tool"),
        state: status,
        title: typeof state.title === "string" ? state.title : undefined,
        input: typeof state.input === "object" ? state.input : undefined,
        output: typeof state.output === "string" ? state.output : undefined,
        error: typeof state.error === "string" ? state.error : undefined,
        startedAt: state.time?.start,
        endedAt: state.time?.end,
      };
    }
    case "step-start":
      return { id, kind: "step-start" };
    case "step-finish":
      return {
        id,
        kind: "step-finish",
        tokens: raw.tokens
          ? {
              input: Number(raw.tokens.input ?? 0),
              output: Number(raw.tokens.output ?? 0),
              reasoning: Number(raw.tokens.reasoning ?? 0),
            }
          : undefined,
        cost: typeof raw.cost === "number" ? raw.cost : undefined,
      };
    case "patch":
      return { id, kind: "patch", files: Array.isArray(raw.files) ? raw.files : [] };
    case "agent":
      return { id, kind: "agent", name: String(raw.name ?? "agent") };
    case "subtask":
      return { id, kind: "subtask", description: String(raw.description ?? raw.prompt ?? "") };
    default:
      return null;
  }
}

function tryParseJson(text: string): unknown | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  if (!/^[\[{]/.test(trimmed)) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    return null;
  }
}

function isTodoList(value: unknown): value is TodoItem[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  return value.every(
    (item) =>
      item &&
      typeof item === "object" &&
      typeof (item as TodoItem).content === "string" &&
      typeof (item as TodoItem).status === "string",
  );
}

function looksLikeDiff(text: string): boolean {
  const lines = text.split("\n");
  if (lines.length < 3) return false;
  let hits = 0;
  for (const line of lines) {
    if (
      line.startsWith("+++") ||
      line.startsWith("---") ||
      line.startsWith("@@") ||
      (line.startsWith("+") && line.length > 1) ||
      (line.startsWith("-") && line.length > 1 && !line.startsWith("--"))
    ) {
      hits++;
    }
  }
  return hits / lines.length > 0.3;
}

function shortenPath(file: string, maxParts = 3): string {
  if (!file) return "";
  const norm = file.replace(/\\/g, "/");
  const parts = norm.split("/").filter(Boolean);
  if (parts.length <= maxParts) return parts.join("/");
  return "…/" + parts.slice(-maxParts).join("/");
}

function shortenUrl(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname + (u.pathname && u.pathname !== "/" ? u.pathname : "");
  } catch {
    return shorten(url, 50);
  }
}

function shorten(value: string, max: number): string {
  if (!value) return "";
  if (value.length <= max) return value;
  return value.slice(0, max - 1) + "…";
}
