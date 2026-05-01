import { MonacoLazy } from "@/components/editor/MonacoLazy";
import { fetchFileTree, saveFileContent } from "@/services/vibeApi";
import { useVibeStore } from "@/stores/vibeStore";
import { t } from "@/i18n";

export function FileEditorDrawer() {
  const projectId = useVibeStore((state) => state.activeProjectId);
  const openFile = useVibeStore((state) => state.openFile);
  const setOpenFile = useVibeStore((state) => state.setOpenFile);
  const setFileTree = useVibeStore((state) => state.setFileTree);

  if (!openFile || !projectId) return null;

  async function save() {
    if (!openFile || !projectId) return;
    await saveFileContent(projectId, openFile.path, openFile.content);
    setOpenFile({ ...openFile, dirty: false });
    setFileTree(await fetchFileTree(projectId));
  }

  return (
    <aside className="fixed bottom-4 right-4 top-20 z-20 w-[620px] rounded-2xl border border-border bg-surface1 shadow-2xl">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <div className="text-sm font-semibold">{openFile.path}</div>
          <div className="text-xs text-secondary">{openFile.dirty ? t("editor_dirty") : t("editor_clean")}</div>
        </div>
        <div className="flex gap-2">
          <button onClick={save} className="rounded-md bg-accent px-3 py-1 text-sm text-white">{t("editor_save")}</button>
          <button onClick={() => setOpenFile(null)} className="rounded-md border border-border px-3 py-1 text-sm text-secondary">{t("editor_close")}</button>
        </div>
      </div>
      <div className="h-[calc(100%-57px)]">
        <MonacoLazy value={openFile.content} onChange={(content) => setOpenFile({ ...openFile, content, dirty: true })} />
      </div>
    </aside>
  );
}
