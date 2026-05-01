import { GreetingHero } from "@/components/home/GreetingHero";
import { RecentProjects } from "@/components/home/RecentProjects";
import { TemplatePicker } from "@/components/home/TemplatePicker";
import type { SidebarView } from "@/components/layout/Sidebar";
import { t } from "@/i18n";

type HomePageProps = {
  activeView: Exclude<SidebarView, "workspace">;
  onSelectView: (view: Exclude<SidebarView, "workspace">) => void;
  onOpenProject: (projectId: string, conversationId: string, initialMessage?: string) => void;
};

export function HomePage({ activeView, onSelectView, onOpenProject }: HomePageProps) {
  return (
    <div className="h-screen overflow-y-auto bg-bg">
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col px-8 py-8">
        {activeView === "new" && <GreetingHero onOpenProject={onOpenProject} />}

        {activeView === "projects" && (
          <section className="space-y-5">
            <div className="flex items-end justify-between">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">{t("projects_title")}</h1>
                <p className="mt-2 text-sm text-secondary">{t("projects_hint")}</p>
              </div>
              <button
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accentHover"
                onClick={() => onSelectView("new")}
              >
                {t("projects_new_button")}
              </button>
            </div>
            <RecentProjects onOpenProject={onOpenProject} />
          </section>
        )}

        {activeView === "templates" && (
          <section className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{t("templates_title")}</h1>
              <p className="mt-2 text-sm text-secondary">{t("templates_hint")}</p>
            </div>
            <TemplatePicker onOpenProject={onOpenProject} />
          </section>
        )}
      </div>
    </div>
  );
}
