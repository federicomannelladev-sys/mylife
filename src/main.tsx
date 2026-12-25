import '@fontsource-variable/inter';
import '@fontsource/playfair-display/400.css';
import '@fontsource/playfair-display/400-italic.css';
import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/700.css';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { initializeDatabase } from './db';

const container = document.getElementById('root');

if (!container) {
  throw new Error('Elemento #root non trovato in index.html');
}

initializeDatabase().catch((error: unknown) => {
  console.error('[MYLIFE] Inizializzazione del database locale non riuscita', error);
});

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
