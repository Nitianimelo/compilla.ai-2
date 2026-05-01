import { ChevronsLeft, ChevronsRight, FolderKanban, LayoutTemplate, Plus, Settings, UserRound } from "lucide-react";
import { t } from "@/i18n";

export type SidebarView = "new" | "projects" | "templates" | "settings" | "workspace";

type SidebarProps = {
  activeView: SidebarView;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onSelectView: (view: Exclude<SidebarView, "workspace">) => void;
};

const navItems = [
  { id: "new", labelKey: "nav_new", icon: Plus },
  { id: "projects", labelKey: "nav_projects", icon: FolderKanban },
  { id: "templates", labelKey: "nav_templates", icon: LayoutTemplate },
  { id: "settings", labelKey: "nav_settings", icon: Settings },
] as const;

export function Sidebar({ activeView, collapsed, onToggleCollapsed, onSelectView }: SidebarProps) {
  return (
    <aside className={[
      "flex h-screen shrink-0 flex-col border-r border-border/80 bg-bg px-3 py-4 transition-[width] duration-200",
      collapsed ? "w-[76px]" : "w-[248px]",
    ].join(" ")}>
      <div className="mb-7 flex h-16 items-center justify-between px-2">
        {!collapsed && <img src="/logo.png" alt="Dploy.ai" className="h-[60px] w-auto object-contain" />}
        <button
          onClick={onToggleCollapsed}
          title={collapsed ? t("sidebar_expand") : t("sidebar_collapse")}
          className="grid h-9 w-9 place-items-center rounded-xl border border-border/70 bg-surface1 text-secondary transition hover:text-text"
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
        </button>
      </div>

      <nav className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id || (activeView === "workspace" && item.id === "projects");

          const label = t(item.labelKey);
          return (
            <button
              key={item.id}
              className={[
                "flex h-10 w-full items-center gap-3 rounded-md px-3 text-left text-sm transition",
                collapsed ? "justify-center px-0" : "",
                active ? "bg-surface2 text-text" : "text-secondary hover:bg-surface1 hover:text-text",
              ].join(" ")}
              onClick={() => onSelectView(item.id)}
              title={collapsed ? label : undefined}
            >
              <Icon className="h-4 w-4" />
              {!collapsed && <span>{label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-border/70 pt-3">
        <button className={[
          "flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-surface1",
          collapsed ? "justify-center px-0" : "",
        ].join(" ")}>
          <div className="grid h-9 w-9 place-items-center rounded-md bg-surface2 text-secondary">
            <UserRound className="h-4 w-4" />
          </div>
          {!collapsed && <div className="min-w-0">
            <div className="truncate text-sm font-medium text-text">Usuario</div>
            <div className="truncate text-xs text-tertiary">demo@dploy.ai</div>
          </div>}
        </button>
      </div>
    </aside>
  );
}
