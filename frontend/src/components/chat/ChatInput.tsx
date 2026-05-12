import { useEffect, useRef, useState } from "react";
import { FileUp, Loader2, Send, Square } from "lucide-react";
import { GithubProjectButton } from "@/components/github/GithubProjectButton";
import { t } from "@/i18n";

type ChatInputProps = {
  projectId?: string;
  projectName?: string;
  onSend: (message: string) => void;
  onUploadFiles?: (files: File[]) => Promise<void>;
  onStop?: () => void;
  isRunning?: boolean;
  disabled?: boolean;
};

export function ChatInput({
  projectId,
  projectName,
  onSend,
  onUploadFiles,
  onStop,
  isRunning,
  disabled,
}: ChatInputProps) {
  const [value, setValue] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [value]);

  function submit() {
    const message = value.trim();
    if (!message || disabled || isRunning) return;
    setValue("");
    onSend(message);
  }

  async function uploadFiles(fileList: FileList | null) {
    const files = Array.from(fileList ?? []);
    if (!files.length || !onUploadFiles || disabled || isRunning || uploading) return;
    setUploading(true);
    setUploadError(null);
    try {
      await onUploadFiles(files);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : t("chat_upload_failed"));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const canUpload = Boolean(onUploadFiles) && !disabled && !isRunning && !uploading;

  return (
    <div className="bg-surface0 px-4 py-4">
      <div className="rounded-[26px] bg-control px-4 py-3 shadow-lg shadow-black/20">
        <div className="flex items-end gap-2">
          <label
            title={t("files_add_title")}
            aria-disabled={!canUpload}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border bg-surface1 text-secondary transition ${
              canUpload ? "cursor-pointer hover:border-accent hover:text-text" : "cursor-not-allowed opacity-40"
            }`}
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              accept="image/*,.pdf,.svg,.txt,.md,.csv,.json,.doc,.docx,.xls,.xlsx"
              disabled={!canUpload}
              onChange={(event) => void uploadFiles(event.currentTarget.files)}
            />
          </label>
          {projectId && (
            <div className="shrink-0 self-center">
              <GithubProjectButton
                projectId={projectId}
                projectName={projectName || projectId}
                variant="compact"
              />
            </div>
          )}
          <textarea
            ref={ref}
            rows={1}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            className="min-h-[36px] max-h-[200px] flex-1 resize-none border-0 bg-transparent text-sm leading-6 text-text outline-none placeholder:text-muted"
            placeholder={t("chat_input_placeholder")}
          />
          {isRunning ? (
            <button
              type="button"
              onClick={onStop}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-danger/40 bg-danger/10 text-danger transition hover:border-danger hover:bg-danger/15"
              title={t("chat_stop")}
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              disabled={disabled || !value.trim()}
              onClick={submit}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-text text-bg transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <Send className="h-4 w-4" />
            </button>
          )}
        </div>
        {uploadError && <div className="mt-2 text-[11px] leading-4 text-danger">{uploadError}</div>}
      </div>
    </div>
  );
}
