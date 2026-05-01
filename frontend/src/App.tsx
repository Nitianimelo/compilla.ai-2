import { useState } from "react";
import { ErrorBoundary } from "@/components/layout/ErrorBoundary";
import { Sidebar, type SidebarView } from "@/components/layout/Sidebar";
import { HomePage } from "@/pages/HomePage";
import { ProjectPage } from "@/pages/ProjectPage";
import { SettingsPage } from "@/pages/SettingsPage";

export default function App() {
  const [active, setActive] = useState<{ projectId: string; conversationId: string; initialMessage?: string } | null>(null);
  const [activeView, setActiveView] = useState<Exclude<SidebarView, "workspace">>("new");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  function selectView(view: Exclude<SidebarView, "workspace">) {
    setActive(null);
    setActiveView(view);
  }

  return (
    <div className="flex min-h-screen bg-bg text-text">
      <Sidebar
        activeView={active ? "workspace" : activeView}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed((value) => !value)}
        onSelectView={selectView}
      />
      <main className="min-w-0 flex-1">
        <ErrorBoundary>
          {active ? (
            <ProjectPage
              projectId={active.projectId}
              conversationId={active.conversationId}
              initialMessage={active.initialMessage}
              onBack={() => selectView("projects")}
            />
          ) : activeView === "settings" ? (
            <SettingsPage />
          ) : (
            <HomePage
              activeView={activeView}
              onSelectView={setActiveView}
              onOpenProject={(projectId, conversationId, initialMessage) =>
                setActive({ projectId, conversationId, initialMessage })
              }
            />
          )}
        </ErrorBoundary>
      </main>
    </div>
  );
}
