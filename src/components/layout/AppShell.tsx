import { NavLink, Outlet } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { RefreshCw, Settings } from 'lucide-react';
import { SECTIONS } from '../../config/navigation';
import { db } from '../../db';
import { getSetting } from '../../db/settings';
import { cn } from '../../lib/cn';
import { Brand } from '../Brand';
import { BottomNav } from './BottomNav';
import { Backdrop } from './Backdrop';

/** Struttura comune: sidebar su PC, header compatto e bottom nav su telefono. */
export function AppShell() {
  const savedName = useLiveQuery(() => getSetting<string>('profile.displayName'), []);
  const displayName = typeof savedName === 'string' && savedName.trim() ? savedName.trim() : 'Fede';
  // useLiveQuery su db.settings per aggiornare il nome quando cambia dalle impostazioni.
  const settingsRow = useLiveQuery(() => db.settings.get('profile.displayName'), []);
  const name =
    settingsRow && typeof settingsRow.value === 'string' && settingsRow.value.trim()
      ? settingsRow.value.trim()
      : displayName;

  return (
    <div className="min-h-dvh text-ink">
      <Backdrop />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-ink"
      >
        Vai al contenuto
      </a>

      {/* SIDEBAR DESKTOP */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/[0.07] bg-[rgb(var(--c-card)/0.72)] px-4 py-6 backdrop-blur-xl lg:flex">
        <NavLink to="/" className="px-2" aria-label="MyLIFE, torna alla Home">
          <Brand />
        </NavLink>

        <nav aria-label="Navigazione principale" className="mt-8 flex-1">
          <ul className="space-y-1">
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              return (
                <li key={section.id}>
                  <NavLink
                    to={section.path}
                    end={section.path === '/'}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-white/10 text-white shadow-[inset_0_0_0_1px_rgb(var(--c-accent)/0.25)]'
                          : 'text-muted hover:bg-white/5 hover:text-ink',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={cn('h-[18px] w-[18px]', isActive ? 'brand-text' : 'text-muted')}
                          fill={isActive ? 'currentColor' : 'none'}
                          strokeWidth={isActive ? 1.6 : 2}
                          aria-hidden="true"
                        />
                        {section.label}
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-1 border-t border-white/[0.07] pt-4">
          <NavLink
            to="/impostazioni"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive ? 'bg-white/10 text-white' : 'text-muted hover:bg-white/5 hover:text-ink',
              )
            }
          >
            <Settings className="h-[18px] w-[18px]" aria-hidden="true" />
            Impostazioni
          </NavLink>
          <NavLink
            to="/impostazioni#sincronizza"
            className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-white/5 hover:text-ink"
          >
            <RefreshCw className="h-[18px] w-[18px]" aria-hidden="true" />
            Sincronizza
          </NavLink>
          <div className="mt-2 flex items-center gap-3 rounded-2xl bg-white/[0.04] px-3 py-2.5">
            <span className="brand-gradient flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white">
              {name.charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-white">{name}</span>
              <span className="block text-[11px] text-muted">Profilo locale</span>
            </span>
          </div>
        </div>
      </aside>

      {/* HEADER MOBILE */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[rgb(var(--c-bg)/0.72)] backdrop-blur-xl lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <NavLink to="/" aria-label="MyLIFE, torna alla Home">
            <Brand />
          </NavLink>
          <NavLink
            to="/impostazioni"
            aria-label="Impostazioni"
            className="brand-gradient flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white"
          >
            {name.charAt(0).toUpperCase()}
          </NavLink>
        </div>
      </header>

      <main
        id="main"
        className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-5 lg:pl-[17rem] lg:pr-8 lg:pb-16 lg:pt-8"
      >
        <Outlet />
      </main>

      <BottomNav />
    </div>
  );
}
