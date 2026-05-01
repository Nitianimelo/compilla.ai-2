import { useEffect } from "react";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { FileEditorDrawer } from "@/components/editor/FileEditorDrawer";
import { PreviewPanel } from "@/components/preview/PreviewPanel";
import { useVibeStore } from "@/stores/vibeStore";

type ProjectPageProps = {
  projectId: string;
  conversationId: string;
  onBack: () => void;
  initialMessage?: string;
};

export function ProjectPage({ projectId, conversationId, initialMessage }: ProjectPageProps) {
  useEffect(() => {
    useVibeStore.getState().setActiveProject(projectId);
    useVibeStore.getState().setActiveConversation(conversationId);
  }, [projectId, conversationId]);

  return (
    <div className="grid h-screen min-h-0 grid-cols-[minmax(340px,420px)_minmax(0,1fr)] bg-bg text-text">
      <div className="min-h-0">
        <ChatPanel projectId={projectId} conversationId={conversationId} initialMessage={initialMessage} />
      </div>
      <div className="min-h-0">
        <PreviewPanel projectId={projectId} />
      </div>
      <FileEditorDrawer />
    </div>
  );
}
