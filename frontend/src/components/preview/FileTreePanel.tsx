import { fetchFileContent } from "@/services/vibeApi";
import { useVibeStore } from "@/stores/vibeStore";

export function FileTreePanel() {
  const projectId = useVibeStore((state) => state.activeProjectId);
  const files = useVibeStore((state) => state.fileTree);
  const setOpenFile = useVibeStore((state) => state.setOpenFile);

  async function openFile(path: string) {
    if (!projectId) return;
    const file = await fetchFileContent(projectId, path);
    setOpenFile({ path, content: file.content, dirty: false });
  }

  return (
    <div className="border-r border-border p-4">
      <div className="mb-3 text-sm font-semibold">Files</div>
      <div className="space-y-2 text-xs text-secondary">
        {files.map((file) => (
          <button key={file.path} onClick={() => openFile(file.path)} className="block w-full rounded-md border border-border bg-surface1 px-3 py-2 text-left font-mono hover:border-accent/50">
            {file.path}
          </button>
        ))}
      </div>
    </div>
  );
}
