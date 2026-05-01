export function CodeHighlight({ code }: { code: string }) {
  return (
    <pre className="overflow-x-auto rounded-xl border border-border bg-surface1 p-4 text-xs text-secondary">
      <code>{code}</code>
    </pre>
  );
}
