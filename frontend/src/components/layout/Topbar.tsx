type TopbarProps = {
  projectId: string;
  onBack: () => void;
};

export function Topbar({ projectId, onBack }: TopbarProps) {
  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-surface1 px-4">
      <div className="flex items-center gap-3">
        <button className="rounded-md border border-border px-3 py-1 text-sm text-secondary" onClick={onBack}>
          Voltar
        </button>
        <div>
          <div className="text-sm font-semibold">Projeto ativo</div>
          <div className="text-xs text-secondary">{projectId}</div>
        </div>
      </div>
      <div className="text-xs text-secondary">Sandbox: ready</div>
    </header>
  );
}
