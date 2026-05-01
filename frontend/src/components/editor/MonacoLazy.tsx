import { lazy, Suspense } from "react";

type MonacoLazyProps = {
  value: string;
  onChange: (value: string) => void;
};

const MonacoEditor = lazy(async () => {
  const mod = await import("@monaco-editor/react");
  return {
    default: ({ value, onChange }: MonacoLazyProps) => (
      <mod.default
        height="100%"
        defaultLanguage="javascript"
        value={value}
        onChange={(next) => onChange(next ?? "")}
        theme="vs-dark"
      />
    ),
  };
});

export function MonacoLazy(props: MonacoLazyProps) {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-secondary">Carregando editor...</div>}>
      <MonacoEditor {...props} />
    </Suspense>
  );
}
