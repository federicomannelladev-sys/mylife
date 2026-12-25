import { RotateCcw, TriangleAlert } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  detail: string;
}

/** Protegge l'intera app da errori imprevisti di rendering. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, detail: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      detail: error instanceof Error ? error.message : 'Errore sconosciuto',
    };
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error('[MYLIFE] Errore di rendering', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg px-4 py-10 text-ink">
        <div className="card w-full max-w-md p-6 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
            <TriangleAlert className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-lg font-semibold tracking-tight">Si è verificato un errore</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            MYLIFE non riesce a mostrare questa schermata. I dati salvati sul dispositivo non sono stati toccati.
          </p>
          <p className="mt-3 rounded-xl bg-elevated px-3 py-2 text-left text-xs text-muted">
            Dettaglio: {this.state.detail}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-accent-ink transition-opacity hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Ricarica l'app
          </button>
        </div>
      </div>
    );
  }
}
