import { render } from '@testing-library/react';
import { MemoryRouter, useRoutes } from 'react-router-dom';
import { routes } from '../app/routes';
import { ThemeProvider } from '../features/theme/ThemeProvider';

function AppRoutes() {
  return useRoutes(routes);
}

/** Monta l'app completa (rotte + tema) su un percorso in memoria. */
export function renderApp(initialPath = '/') {
  return render(
    <ThemeProvider>
      <MemoryRouter
        initialEntries={[initialPath]}
        future={{ v7_relativeSplatPath: true, v7_startTransition: true }}
      >
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>,
  );
}
