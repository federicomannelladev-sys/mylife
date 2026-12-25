import { RotateCcw, TriangleAlert } from 'lucide-react';
import { Link, useRouteError } from 'react-router-dom';

/** Pagina mostrata quando una rotta o una query locale generano un errore. */
export function RouteErrorPage() {
  const error = useRouteError();
  const message = error instanceof Error ? error.message : 'Errore imprevisto.';

  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg px-4 py-10">
      <div className="card w-full max-w-md p-6 text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
          <TriangleAlert className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-lg font-semibold tracking-tight text-ink">Qualcosa è andato storto</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Non è stato possibile caricare questa sezione. I tuoi dati locali non sono stati modificati.
        </p>
        <p className="mt-3 rounded-xl bg-elevated px-3 py-2 text-left text-xs text-muted">
          Dettaglio: {message}
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-accent-ink transition-opacity hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Ricarica l'app
          </button>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-elevated"
          >
            Torna alla Home
          </Link>
        </div>
      </div>
    </div>
  );
}
