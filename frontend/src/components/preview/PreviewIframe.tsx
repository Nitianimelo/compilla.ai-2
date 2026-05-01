import { useEffect, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useVibeStore } from "@/stores/vibeStore";
import { t } from "@/i18n";

export type PreviewViewport = "desktop" | "tablet" | "mobile";

type PreviewIframeProps = {
  projectId: string;
  viewport: PreviewViewport;
};

const viewportClass: Record<PreviewViewport, string> = {
  desktop: "h-full w-full",
  tablet: "h-[860px] max-h-full w-[768px] max-w-full",
  mobile: "h-[820px] max-h-full w-[390px] max-w-full",
};

export function PreviewIframe({ projectId, viewport }: PreviewIframeProps) {
  const previewUrl = useVibeStore((s) => s.previewUrl);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoading(true);
    setFailed(false);
    const timer = setTimeout(() => setLoading(false), 8000);
    return () => clearTimeout(timer);
  }, [projectId, previewUrl, viewport]);

  return (
    <div className="relative flex min-h-0 items-center justify-center bg-[#111] p-3">
      {/* Loading overlay */}
      {loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#111]">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-accent" />
            <span className="text-xs text-muted">{t("preview_loading")}</span>
          </div>
        </div>
      )}

      {failed && (
        <div className="absolute inset-6 z-20 grid place-items-center rounded-2xl border border-danger/25 bg-danger/10 p-6 text-center">
          <div>
            <AlertTriangle className="mx-auto h-6 w-6 text-danger" />
            <div className="mt-3 text-sm font-semibold text-text">{t("preview_failed_title")}</div>
            <div className="mt-1 max-w-sm text-xs text-secondary">{t("preview_failed_hint")}</div>
          </div>
        </div>
      )}

      <iframe
        title="Preview"
        className={[
          "rounded-2xl bg-white shadow-2xl shadow-black/35 transition-[height,width] duration-200",
          viewportClass[viewport],
          loading ? "opacity-0" : "opacity-100",
        ].join(" ")}
        src={previewUrl || `/api/vibe/preview/${projectId}/`}
        sandbox="allow-scripts allow-forms allow-popups allow-modals allow-same-origin"
        onLoad={() => setLoading(false)}
        onError={() => {
          setFailed(true);
          setLoading(false);
        }}
      />
    </div>
  );
}
