import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { fetchProjects } from "@/services/vibeApi";
import type { Project } from "@/stores/vibeStore";
import { t } from "@/i18n";

type RecentProjectsProps = {
  onOpenProject: (projectId: string, conversationId: string, initialMessage?: string) => void;
};

export function RecentProjects({ onOpenProject }: RecentProjectsProps) {
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    fetchProjects().then(setProjects).catch(() => setProjects([]));
  }, []);

  return (
    <section className="rounded-md border border-border bg-surface1">
      {projects.length === 0 && <div className="p-5 text-sm text-secondary">{t("projects_empty")}</div>}

      {projects.map((project, index) => (
        <button
          key={project.id}
          className={[
            "flex w-full items-center justify-between px-5 py-4 text-left transition hover:bg-surface2",
            index > 0 ? "border-t border-border" : "",
          ].join(" ")}
          onClick={async () => {
            const response = await fetch(`/api/vibe/projects/${project.id}/conversations`);
            const conversations = await response.json();
            onOpenProject(project.id, conversations[0]?.id ?? "missing-conversation");
          }}
        >
          <div className="min-w-0">
            <div className="truncate text-sm font-medium">{project.name}</div>
            <div className="mt-1 truncate text-xs text-tertiary">{project.template}</div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-secondary" />
        </button>
      ))}
    </section>
  );
}
