const options = ["Dashboard interno", "Landing page", "Ferramenta SaaS"];

export function ClarificationCard() {
  return (
    <div className="rounded-xl border border-accent/40 bg-accent/10 p-4">
      <div className="mb-3 text-sm font-medium">Qual direção do produto você quer priorizar?</div>
      <div className="grid gap-2">
        {options.map((option) => (
          <button key={option} className="rounded-md border border-border bg-surface1 px-3 py-2 text-left text-sm">
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
