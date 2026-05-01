import { useEffect, useState } from "react";
import {
  Download, Monitor, RefreshCw, Smartphone, Tablet,
  ExternalLink, FolderTree, Eye, Loader2, FileUp,
} from "lucide-react";
import { PreviewIframe, type PreviewViewport } from "@/components/preview/PreviewIframe";
import { ConsolePanel, useConsoleEntries } from "@/components/preview/ConsolePanel";
import { fetchFileContent, fetchFileTree, uploadProjectFile } from "@/services/vibeApi";
import { useVibeStore } from "@/stores/vibeStore";
import { t } from "@/i18n";

type PreviewPanelProps = {
  projectId: string;
};

type Tab = "preview" | "files";

const viewports: Array<{ id: PreviewViewport; label: string; icon: typeof Monitor }> = [
  { id: "desktop", label: "Desktop", icon: Monitor },
  { id: "tablet", label: "Tablet", icon: Tablet },
  { id: "mobile", label: "Mobile", icon: Smartphone },
];

export function PreviewPanel({ projectId }: PreviewPanelProps) {
  const [viewport, setViewport] = useState<PreviewViewport>("desktop");
  const [tab, setTab] = useState<Tab>("preview");
  const [manualReload, setManualReload] = useState(0);
  const [isReloading, setIsReloading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const previewUrl = useVibeStore((s) => s.previewUrl);
  const autoReloadKey = useVibeStore((s) => s.previewReloadKey);
  const setPreviewUrl = useVibeStore((s) => s.setPreviewUrl);
  const setFileTree = useVibeStore((s) => s.setFileTree);
  const files = useVibeStore((s) => s.fileTree);
  const setOpenFile = useVibeStore((s) => s.setOpenFile);
  const reloadKey = manualReload + autoReloadKey;
  const { entries: consoleEntries, clear: clearConsole } = useConsoleEntries();

  useEffect(() => {
    let active = true;
    setPreviewUrl(`/api/vibe/preview/${projectId}/`);
    fetchFileTree(projectId)
      .then((tree) => {
        if (active) setFileTree(tree);
      })
      .catch(() => {
        if (active) setFileTree([]);
      });
    return () => {
      active = false;
    };
  }, [projectId, setFileTree, setPreviewUrl]);

  // Flash reload indicator on auto-reload
  useEffect(() => {
    if (autoReloadKey === 0) return;
    setIsReloading(true);
    const t = setTimeout(() => setIsReloading(false), 1500);
    return () => clearTimeout(t);
  }, [autoReloadKey]);

  const url = previewUrl || `/api/vibe/preview/${projectId}/`;

  function handleReload() {
    setManualReload((v) => v + 1);
    setIsReloading(true);
    setTimeout(() => setIsReloading(false), 1500);
  }

  async function openFile(path: string) {
    const file = await fetchFileContent(projectId, path);
    if (file.binary) {
      window.open(file.url || `/api/vibe/preview/${projectId}/${path}`, "_blank", "noreferrer");
      return;
    }
    setOpenFile({ path, content: file.content, dirty: false });
  }

  async function uploadFiles(fileList: FileList | null) {
    const selected = Array.from(fileList ?? []);
    if (selected.length === 0 || uploading) return;
    setUploading(true);
    try {
      for (const file of selected) {
        await uploadProjectFile(projectId, file);
      }
      setFileTree(await fetchFileTree(projectId));
      setTab("files");
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className={[
      "grid h-full min-h-0 bg-bg",
      tab === "preview" ? "grid-rows-[48px_minmax(0,1fr)_auto]" : "grid-rows-[48px_minmax(0,1fr)]",
    ].join(" ")}>
      {/* Header */}
      <header className="flex items-center justify-between px-4">
        {/* Tabs */}
        <div className="flex items-center gap-1">
          <TabButton active={tab === "preview"} onClick={() => setTab("preview")}>
            <Eye className="h-3.5 w-3.5" />
            {t("preview_tab")}
          </TabButton>
          <TabButton active={tab === "files"} onClick={() => setTab("files")}>
            <FolderTree className="h-3.5 w-3.5" />
            {t("files_tab")}
            {files.length > 0 && (
              <span className="ml-1 rounded-full bg-surface3 px-1.5 text-[10px] tabular-nums">{files.length}</span>
            )}
          </TabButton>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          {tab === "files" && (
            <label
              title={t("files_add_title")}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-surface1 px-3 text-xs font-medium text-secondary transition hover:text-text"
            >
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
              {t("files_add")}
              <input
                type="file"
                multiple
                className="hidden"
                accept=".pdf,image/*,.svg,.txt,.md,.csv,.json,.log,.doc,.docx"
                onChange={(event) => {
                  uploadFiles(event.currentTarget.files);
                  event.currentTarget.value = "";
                }}
              />
            </label>
          )}
          {tab === "preview" && (
            <>
              {/* Reload indicator */}
              {isReloading && (
                <div className="flex items-center gap-1 text-[11px] text-accent font-medium mr-2">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {t("preview_updating")}
                </div>
              )}

              {/* Viewport switcher */}
              <div className="flex rounded-lg bg-surface1 p-0.5">
                {viewports.map((item) => {
                  const Icon = item.icon;
                  const active = viewport === item.id;
                  return (
                    <button
                      key={item.id}
                      title={item.label}
                      className={[
                        "grid h-7 w-7 place-items-center rounded-md text-secondary transition hover:text-text",
                        active ? "bg-surface3 text-text" : "",
                      ].join(" ")}
                      onClick={() => setViewport(item.id)}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  );
                })}
              </div>

              <button
                title={t("preview_refresh")}
                className="grid h-8 w-8 place-items-center rounded-lg bg-surface1 text-secondary hover:text-text transition"
                onClick={handleReload}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isReloading ? "animate-spin" : ""}`} />
              </button>
              <a
                title={t("preview_open_new_tab")}
                className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-white hover:bg-accentHover transition"
                href={url}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </>
          )}
          <a
            title={t("preview_download")}
            className="grid h-8 w-8 place-items-center rounded-lg bg-surface1 text-secondary hover:text-text transition"
            href={`/api/vibe/projects/${projectId}/export/zip`}
          >
            <Download className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      {/* Content */}
      {tab === "preview" ? (
        <>
          <PreviewIframe key={`${url}-${reloadKey}`} projectId={projectId} viewport={viewport} />
          <ConsolePanel entries={consoleEntries} onClear={clearConsole} />
        </>
      ) : (
        <FileTreeTab files={files} onOpen={openFile} uploading={uploading} onUpload={uploadFiles} />
      )}
    </section>
  );
}

/* ================================================================ */

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={[
        "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition",
        active ? "bg-surface2 text-text" : "text-muted hover:text-secondary hover:bg-surface1",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function FileTreeTab({
  files,
  onOpen,
  uploading,
  onUpload,
}: {
  files: { path: string; type: string; size: number }[];
  onOpen: (path: string) => void;
  uploading: boolean;
  onUpload: (files: FileList | null) => void;
}) {
  if (files.length === 0) {
    return (
      <div className="grid h-full place-items-center px-6 text-center">
        <label className="group flex max-w-sm cursor-pointer flex-col items-center rounded-md border border-dashed border-border bg-surface1/50 px-6 py-8 transition hover:border-accent/60 hover:bg-surface1">
          <div className="grid h-10 w-10 place-items-center rounded-md bg-surface2 text-accent">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
          </div>
          <div className="mt-3 text-sm font-medium text-text">{t("files_add_empty_title")}</div>
          <div className="mt-1 text-xs leading-5 text-muted">{t("files_add_empty_hint")}</div>
          <input
            type="file"
            multiple
            className="hidden"
            accept=".pdf,image/*,.svg,.txt,.md,.csv,.json,.log,.doc,.docx"
            onChange={(event) => {
              onUpload(event.currentTarget.files);
              event.currentTarget.value = "";
            }}
          />
        </label>
      </div>
    );
  }

  // Group by directory
  const dirs = new Map<string, typeof files>();
  for (const f of files) {
    const parts = f.path.split("/");
    const dir = parts.length > 1 ? parts.slice(0, -1).join("/") : ".";
    if (!dirs.has(dir)) dirs.set(dir, []);
    dirs.get(dir)!.push(f);
  }

  return (
    <div className="overflow-y-auto p-4">
      <div className="space-y-4">
        {[...dirs.entries()].map(([dir, entries]) => (
          <div key={dir}>
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-muted uppercase tracking-wider">
              <FolderTree className="h-3 w-3" />
              {dir === "." ? t("files_root") : dir}
            </div>
            <div className="space-y-0.5">
              {entries.map((f) => {
                const name = f.path.split("/").pop()!;
                return (
                  <button
                    key={f.path}
                    onClick={() => onOpen(f.path)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-mono text-xs text-secondary hover:bg-surface2 hover:text-text transition"
                  >
                    <FileIcon name={name} />
                    <span className="flex-1 truncate">{name}</span>
                    <span className="text-[10px] text-muted tabular-nums">{formatSize(f.size)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FileIcon({ name }: { name: string }) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const colors: Record<string, string> = {
    html: "text-orange-400", css: "text-blue-400", js: "text-yellow-400",
    ts: "text-blue-500", tsx: "text-blue-500", json: "text-green-400",
    md: "text-gray-400", svg: "text-pink-400",
  };
  return (
    <div className={`text-[10px] font-bold uppercase w-5 text-center ${colors[ext] || "text-muted"}`}>
      {ext.slice(0, 3) || "?"}
    </div>
  );
}

function formatSize(bytes: number): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes}B`;
  return `${(bytes / 1024).toFixed(1)}KB`;
}
