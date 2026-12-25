import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="label text-cyan-300">Errore 404</p>
      <h1 className="serif mt-3 text-5xl text-white">Pagina non trovata</h1>
      <p className="mt-4 max-w-md text-sm text-muted">
        L'indirizzo richiesto non corrisponde a nessuna sezione di MYLIFE.
      </p>
      <Link to="/" className="btn-primary mt-8">
        Torna all'anello
      </Link>
    </div>
  );
}
