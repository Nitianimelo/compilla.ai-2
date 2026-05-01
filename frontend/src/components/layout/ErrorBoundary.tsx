import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

type ErrorBoundaryState = {
  error: Error | null;
};

export class ErrorBoundary extends React.Component<React.PropsWithChildren, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="grid h-full min-h-[320px] place-items-center bg-bg p-8 text-text">
        <div className="max-w-lg rounded-3xl border border-danger/25 bg-danger/10 p-6">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-danger/15 text-danger">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold">A tela travou, mas o app continua seguro.</h2>
              <p className="mt-1 text-xs text-secondary">Um componente falhou ao carregar. Recarregue a tela ou volte para os projetos.</p>
            </div>
          </div>
          <pre className="mt-4 max-h-40 overflow-auto rounded-xl border border-danger/20 bg-bg/70 p-3 text-[11px] text-danger">
            {this.state.error.message}
          </pre>
          <button
            onClick={() => this.setState({ error: null })}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-danger px-3 py-2 text-xs font-semibold text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }
}
