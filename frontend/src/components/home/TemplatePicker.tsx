import { useState } from "react";
import { createProject } from "@/services/vibeApi";

type TemplatePickerProps = {
  onOpenProject: (projectId: string, conversationId: string, initialMessage?: string) => void;
};

function LuminaPreview() {
  return (
    <div className="h-full w-full relative overflow-hidden" style={{ background: "#05050a" }}>
      <div className="absolute -top-16 -left-16 w-56 h-56 rounded-full pointer-events-none" style={{ background: "radial-gradient(circle, rgba(99,102,241,0.45), transparent 70%)" }} />
      <div className="absolute -bottom-12 -right-12 w-40 h-40 rounded-full pointer-events-none" style={{ background: "radial-gradient(circle, rgba(167,139,250,0.3), transparent 70%)" }} />
      <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: "rgba(255,255,255,0.07)" }}>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded-[4px]" style={{ background: "linear-gradient(135deg,#6366f1,#a78bfa)" }} />
          <div className="h-2 w-10 rounded-full" style={{ background: "rgba(255,255,255,0.22)" }} />
        </div>
        <div className="flex gap-2.5">
          {[1, 2, 3].map(i => <div key={i} className="h-1.5 w-6 rounded-full" style={{ background: "rgba(255,255,255,0.1)" }} />)}
        </div>
        <div className="h-5 w-14 rounded-[5px]" style={{ background: "#6366f1" }} />
      </div>
      <div className="px-3 pt-3 pb-2">
        <div className="h-1.5 w-20 rounded-full mb-2" style={{ background: "rgba(99,102,241,0.55)" }} />
        <div className="h-5 w-40 rounded-[4px] mb-1.5" style={{ background: "linear-gradient(90deg, rgba(99,102,241,0.85), rgba(167,139,250,0.85))" }} />
        <div className="h-3.5 w-36 rounded-[4px] mb-1" style={{ background: "rgba(255,255,255,0.65)" }} />
        <div className="h-2 w-48 rounded-full mb-3" style={{ background: "rgba(255,255,255,0.12)" }} />
        <div className="flex gap-2">
          <div className="h-5 w-24 rounded-[5px]" style={{ background: "#6366f1" }} />
          <div className="h-5 w-20 rounded-[5px]" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }} />
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0 px-3 pb-0">
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              ["98.9%", "Uptime", "99%", "#6366f1"],
              ["2.4M", "Req/day", "74%", "#a78bfa"],
              ["$0", "Start", "100%", "#10b981"],
              ["140ms", "Response", "55%", "#f59e0b"],
            ] as [string, string, string, string][]
          ).map(([n, l, w, c]) => (
            <div key={n} className="rounded-lg p-2" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="text-[10px] font-bold" style={{ color: "#f0f0f8" }}>{n}</div>
              <div className="text-[8px]" style={{ color: "rgba(120,120,160,1)" }}>{l}</div>
              <div className="mt-1.5 h-0.5 w-full rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
                <div className="h-0.5 rounded-full" style={{ width: w, background: c }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function BotanicaPreview() {
  return (
    <div className="h-full w-full relative overflow-hidden">
      <img
        src="https://images.unsplash.com/photo-1448375240586-882707db888b?w=600&q=75"
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
        style={{ transform: "scale(1.05)" }}
      />
      <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(20,18,14,0.2) 0%, rgba(20,18,14,0.68) 100%)" }} />
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-3 py-2.5" style={{ background: "rgba(250,248,245,0.12)", backdropFilter: "blur(8px)", borderBottom: "1px solid rgba(255,255,255,0.1)", zIndex: 1 }}>
        <div className="text-[11px] font-medium uppercase" style={{ color: "#fff", letterSpacing: "0.12em", fontFamily: "Georgia, serif" }}>BOTANICA</div>
        <div className="flex gap-3">
          {["Story", "Shop", "Journal"].map(s => <div key={s} className="text-[7px] tracking-widest uppercase" style={{ color: "rgba(255,255,255,0.55)" }}>{s}</div>)}
        </div>
        <div className="text-[7px] font-bold tracking-widest uppercase px-2 py-1" style={{ background: "rgba(45,90,39,1)", color: "#fff" }}>Shop</div>
      </div>
      <div className="absolute bottom-4 left-3 right-3 z-10">
        <div className="text-[8px] tracking-[0.18em] uppercase mb-1.5" style={{ color: "rgba(255,255,255,0.55)" }}>Spring Collection 2025</div>
        <div style={{ fontSize: "22px", fontWeight: 400, color: "#fff", lineHeight: 0.92, letterSpacing: "-0.02em", fontFamily: "Georgia, serif" }}>
          Where nature<br />meets design
        </div>
        <div className="mt-2 text-[8px]" style={{ color: "rgba(255,255,255,0.5)" }}>Explore the collection ↓</div>
      </div>
    </div>
  );
}

function ApexPreview() {
  return (
    <div className="h-full w-full relative overflow-hidden" style={{ background: "#080808" }}>
      <img
        src="https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?w=600&q=60"
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
        style={{ filter: "brightness(0.22) saturate(0.5)" }}
      />
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-3 py-2" style={{ background: "rgba(8,8,8,0.85)", backdropFilter: "blur(10px)", borderBottom: "1px solid #1a1a1a", zIndex: 1 }}>
        <div className="text-[12px] font-black tracking-tight uppercase" style={{ color: "#f2f2f0" }}>
          APEX<span style={{ color: "#e8311a" }}>.</span>
        </div>
        <div className="flex gap-3">
          {["Work", "Services", "About"].map(s => <div key={s} className="text-[7px] tracking-widest uppercase" style={{ color: "#666" }}>{s}</div>)}
        </div>
        <div className="text-[7px] font-bold tracking-widest uppercase px-2 py-1" style={{ background: "#e8311a", color: "#fff" }}>Project</div>
      </div>
      <div className="absolute z-10" style={{ top: "36%", left: "12px", right: "12px" }}>
        <div className="text-[8px] tracking-[0.2em] uppercase mb-2" style={{ color: "#e8311a" }}>Digital Creative Studio</div>
        <div className="font-black uppercase leading-none" style={{ fontSize: "28px", letterSpacing: "-0.05em", color: "#f2f2f0" }}>
          We craft<br /><span style={{ color: "#e8311a" }}>digital</span><br />experiences
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0 grid grid-cols-4 z-10" style={{ borderTop: "1px solid #1a1a1a" }}>
        {(
          [["8+", "Years"], ["140+", "Projects"], ["48+", "Clients"], ["12×", "Awards"]] as [string, string][]
        ).map(([n, l]) => (
          <div key={n} className="py-2 px-2" style={{ background: "#080808", borderRight: "1px solid #1a1a1a" }}>
            <div className="font-black text-[11px]" style={{ color: "#f2f2f0", letterSpacing: "-0.04em" }}>{n}</div>
            <div className="text-[7px] tracking-wider uppercase" style={{ color: "#555" }}>{l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

const TEMPLATES = [
  {
    id: "lumina",
    name: "Lumina",
    tag: "SaaS · Dark",
    desc: "Modern dark SaaS with animated dashboard and glassmorphism cards",
    Preview: LuminaPreview,
  },
  {
    id: "botanica",
    name: "Botanica",
    tag: "Lifestyle · Editorial",
    desc: "Elegant nature brand with full-bleed photography and serif editorial type",
    Preview: BotanicaPreview,
  },
  {
    id: "apex",
    name: "Apex Studio",
    tag: "Agency · Bold",
    desc: "High-contrast agency portfolio with dramatic typography and case studies",
    Preview: ApexPreview,
  },
] as const;

export function TemplatePicker({ onOpenProject }: TemplatePickerProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  async function useTemplate(templateId: string, name: string) {
    if (loading) return;
    setLoading(templateId);
    try {
      const created = await createProject({ name, template: templateId });
      onOpenProject(created.project.id, created.conversation.id);
    } finally {
      setLoading(null);
    }
  }

  return (
    <section className="grid gap-4 md:grid-cols-3">
      {TEMPLATES.map(({ id, name, Preview }) => (
        <div
          key={id}
          className="relative rounded-2xl overflow-hidden cursor-pointer h-64"
          style={{
            background: "#0e0e12",
            border: "1px solid rgba(255,255,255,0.07)",
            transform: hovered === id ? "translateY(-4px)" : "translateY(0)",
            boxShadow: hovered === id ? "0 18px 52px rgba(0,0,0,0.55)" : "none",
            transition: "transform 0.28s ease, box-shadow 0.28s ease, border-color 0.2s ease",
            borderColor: hovered === id ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.07)",
          }}
          onMouseEnter={() => setHovered(id)}
          onMouseLeave={() => setHovered(null)}
          onClick={() => useTemplate(id, name)}
        >
          <div
            className="absolute inset-0"
            style={{
              transform: hovered === id ? "scale(1.04)" : "scale(1)",
              transition: "transform 0.5s ease",
            }}
          >
            <Preview />
          </div>

          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{
              background: "rgba(0,0,0,0.55)",
              backdropFilter: "blur(3px)",
              opacity: hovered === id ? 1 : 0,
              transition: "opacity 0.24s ease",
            }}
          >
            <span
              className="px-6 py-2.5 text-[12px] font-semibold rounded-full"
              style={{
                background: "#fff",
                color: "#0a0a0b",
                letterSpacing: "0.03em",
                transform: hovered === id ? "scale(1) translateY(0)" : "scale(0.9) translateY(6px)",
                opacity: hovered === id ? 1 : 0,
                transition: "transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease",
              }}
            >
              {loading === id ? "Creating…" : "Use template"}
            </span>
          </div>
        </div>
      ))}
    </section>
  );
}
