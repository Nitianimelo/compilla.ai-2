type ToolResultCardProps = {
  status: string;
  summary: string;
};

export function ToolResultCard({ status, summary }: ToolResultCardProps) {
  return (
    <div className="rounded-lg border border-border bg-surface2 px-3 py-2 text-xs">
      <span className="mr-2 text-success">{status}</span>
      <span className="text-secondary">{summary}</span>
    </div>
  );
}
