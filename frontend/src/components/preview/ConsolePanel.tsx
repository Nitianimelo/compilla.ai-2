import { useEffect, useRef, useState } from "react";
import { AlertCircle, ChevronDown, Terminal as TerminalIcon, Trash2 } from "lucide-react";
import { t } from "@/i18n";

export type ConsoleEntry = {
  id: number;
  level: "log" | "info" | "warn" | "error" | "debug";
  message: string;
  time: number;
};

export function useConsoleEntries() {
  const [entries, setEntries] = useState<ConsoleEntry[]>([]);
  const counterRef = useRef(0);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      const data = event.data;
      if (!data || data.source !== "compilla-preview") return;
      const message = Array.isArray(data.args)
        ? data.args.map(safeStringify).join(" ")
        : safeStringify(data.args);
      const entry: ConsoleEntry = {
        id: ++counterRef.current,
        level: data.level || "log",
        message,
        time: Date.now(),
      };
      setEntries((prev) => [...prev.slice(-199), entry]);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  function clear() {
    setEntries([]);
  }

  return { entries, clear };
}

type ConsolePanelProps = {
  entries: ConsoleEntry[];
  onClear: () => void;
};

export function ConsolePanel({ entries, onClear }: ConsolePanelProps) {
  const errorCount = entries.filter((entry) => entry.level === "error").length;
  const [open, setOpen] = useState(false);
  const lastErrorIdRef = useRef(0);

  useEffect(() => {
    if (errorCount === 0) return;
    const lastError = entries.filter((entry) => entry.level === "error").pop();
    if (lastError && lastError.id !== lastErrorIdRef.current) {
      lastErrorIdRef.current = lastError.id;
      setOpen(true);
    }
  }, [entries, errorCount]);

  return (
    <div className="border-t border-border/60 bg-surface0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-4 py-2 text-left text-[11px] font-medium text-secondary transition hover:text-text"
      >
        {errorCount > 0 ? (
          <AlertCircle className="h-3.5 w-3.5 text-danger" />
        ) : (
          <TerminalIcon className="h-3.5 w-3.5 text-muted" />
        )}
        <span className="flex-1">
          {t("preview_console_title")}
          {entries.length > 0 && (
            <span className="ml-2 text-muted">
              ({entries.length}
              {errorCount > 0 && <span className="text-danger"> · {errorCount} err</span>})
            </span>
          )}
        </span>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onClear();
            }}
            title={t("preview_console_clear")}
            className="grid h-5 w-5 place-items-center rounded text-muted hover:bg-surface2 hover:text-text"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        )}
        <ChevronDown className={`h-3.5 w-3.5 text-muted transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="max-h-[180px] overflow-y-auto border-t border-border/40 px-3 py-2 font-mono text-[11px] leading-5">
          {entries.length === 0 ? (
            <div className="text-muted">{t("preview_console_empty")}</div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.id}
                className={
                  entry.level === "error"
                    ? "text-danger"
                    : entry.level === "warn"
                    ? "text-warning"
                    : entry.level === "debug"
                    ? "text-muted"
                    : "text-secondary"
                }
              >
                <span className="mr-2 text-muted">{formatTime(entry.time)}</span>
                <span className="whitespace-pre-wrap break-all">{entry.message}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function safeStringify(value: unknown): string {
  if (value === null || value === undefined) return String(value);
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function formatTime(time: number): string {
  const d = new Date(time);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function pad(value: number): string {
  return value.toString().padStart(2, "0");
}
