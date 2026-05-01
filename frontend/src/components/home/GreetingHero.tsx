import { useState } from "react";
import { ArrowUp } from "lucide-react";
import { createProject } from "@/services/vibeApi";
import { t } from "@/i18n";

type GreetingHeroProps = {
  onOpenProject: (projectId: string, conversationId: string, initialMessage: string) => void;
};

const codeStreams = [
  "const app = await dploy.create({ idea })",
  "agent.inspect(files).then(edit).then(build)",
  "preview.sync('/api/vibe/preview')",
  "tool.read_file('src/app.tsx')",
  "if (build.ok) ship.preview()",
  "skills.load('ui-patterns')",
  "await sandbox.run('npm build')",
  "diff.apply({ safe: true })",
];

export function GreetingHero({ onOpenProject }: GreetingHeroProps) {
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startProject() {
    const msg = description.trim();
    if (!msg || loading) return;
    setLoading(true);
    setError(null);
    try {
      const created = await createProject({ name: t("home_default_project_name"), template: "vite-react", description: msg });
      onOpenProject(created.project.id, created.conversation.id, msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("home_error_default"));
      setLoading(false);
    }
  }

  return (
    <section className="relative grid min-h-[calc(100vh-64px)] place-items-center overflow-hidden py-10">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-16 h-64 w-64 -translate-x-1/2 rounded-full bg-accent/15 blur-3xl" />
        <div className="absolute left-1/2 top-1/2 h-[520px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.10),transparent_62%)]" />
        <div className="absolute inset-x-20 top-1/2 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
        <div className="absolute inset-0 opacity-70 [mask-image:radial-gradient(circle_at_center,black,transparent_72%)]">
          {codeStreams.map((line, index) => (
            <span
              key={line}
              className="absolute whitespace-nowrap font-mono text-[11px] text-secondary/20 animate-[codeDrift_18s_linear_infinite]"
              style={{
                top: `${18 + (index % 4) * 16}%`,
                left: `${-20 - index * 7}%`,
                animationDelay: `${index * -2.2}s`,
                animationDuration: `${17 + index * 1.7}s`,
              }}
            >
              {line}
            </span>
          ))}
          {codeStreams.map((line, index) => (
            <span
              key={`${line}-slow`}
              className="absolute whitespace-nowrap font-mono text-[10px] text-accent/15 animate-[codeDriftReverse_24s_linear_infinite]"
              style={{
                top: `${28 + (index % 5) * 12}%`,
                right: `${-35 - index * 5}%`,
                animationDelay: `${index * -3.1}s`,
                animationDuration: `${24 + index * 1.3}s`,
              }}
            >
              {line.replace("await ", "").replace("const ", "")}
            </span>
          ))}
        </div>
      </div>

      <div className="relative z-10 w-full max-w-3xl text-center">
        <h1 className="text-balance text-4xl font-semibold tracking-[-0.04em] text-text md:text-5xl">
          {t("home_title")}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-secondary">
          {t("home_hint")}
        </p>

        <div className="mx-auto mt-8 max-w-2xl rounded-3xl border border-border/80 bg-[#111116]/90 p-2 shadow-2xl shadow-black/35 backdrop-blur">
          <div className="flex items-end gap-2 rounded-2xl bg-control px-4 py-3">
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  startProject();
                }
              }}
              className="max-h-32 min-h-[52px] flex-1 resize-none border-0 bg-transparent text-left text-base leading-6 text-text outline-none placeholder:text-muted"
              placeholder={t("home_input_placeholder")}
              disabled={loading}
              autoFocus
            />
            <button
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-text text-bg transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-30"
              onClick={startProject}
              disabled={loading || !description.trim()}
              title={loading ? t("home_creating") : t("home_send")}
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-auto mt-5 max-w-2xl rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </div>
        )}
      </div>
    </section>
  );
}
