type ToolCallCardProps = {
  name: string;
  summary: string;
};

export function ToolCallCard({ name, summary }: ToolCallCardProps) {
  return (
    <div className="rounded-lg border border-border bg-surface1 px-3 py-2 text-xs text-secondary">
      <span className="font-mono text-text">{name}</span> {summary}
    </div>
  );
}
