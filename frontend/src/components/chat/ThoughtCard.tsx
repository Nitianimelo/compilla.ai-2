type ThoughtCardProps = {
  text: string;
};

export function ThoughtCard({ text }: ThoughtCardProps) {
  return (
    <details className="rounded-lg border border-border bg-surface1 px-3 py-2 text-xs text-secondary">
      <summary className="cursor-pointer">Pensamento</summary>
      <div className="mt-2 leading-6">{text}</div>
    </details>
  );
}
