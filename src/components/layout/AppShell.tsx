import { NavLink, Outlet } from 'react-router-dom';
import { Database } from 'lucide-react';
import { SECTIONS } from '../../config/navigation';
import { cn } from '../../lib/cn';
import { BottomNav } from './BottomNav';

/** Struttura comune: su PC header con schede, su telefono header compatto e barra in basso. */
export function AppShell() {
  return (
    <div className="min-h-dvh text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-ink"
      >
        Vai al contenuto
      </a>

      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#08061a]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full max-w-[1440px] items-center gap-4 px-4 md:h-16 md:gap-6 md:px-8">
          <NavLink to="/" className="flex items-baseline gap-2 md:gap-3" aria-label="MYLIFE, torna all'anello">
            <span className="text-[12px] font-semibold uppercase tracking-[0.28em] text-ink md:text-[13px] md:tracking-[0.32em]">
              MYLIFE
            </span>
            <span className="text-cyan-300/90">·</span>
            <span className="text-[12px] font-medium tracking-[0.24em] text-cyan-300 md:text-[13px] md:tracking-[0.28em]">
              2027
            </span>
          </NavLink>

          {/* Navigazione completa: solo da 768 px in su. */}
          <nav aria-label="Navigazione principale" className="ml-auto hidden items-center gap-1 md:flex">
            {SECTIONS.map((section) => (
              <NavLink
                key={section.id}
                to={section.path}
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors',
                    isActive
                      ? 'bg-white/10 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]'
                      : 'text-muted hover:bg-white/5 hover:text-ink',
                  )
                }
              >
                {section.label}
              </NavLink>
            ))}
            <NavLink
              to="/impostazioni"
              className={({ isActive }) =>
                cn(
                  'ml-2 inline-flex items-center gap-2 rounded-full border border-white/10 px-3.5 py-1.5 text-[13px] font-medium transition-colors',
                  isActive ? 'bg-white/10 text-white' : 'text-muted hover:bg-white/5 hover:text-ink',
                )
              }
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Backup
            </NavLink>
          </nav>

          {/* Su telefono: solo icona backup in alto. */}
          <NavLink
            to="/impostazioni"
            aria-label="Backup"
            className="ml-auto inline-flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-white/10 hover:text-white md:hidden"
          >
            <Database className="h-5 w-5" aria-hidden="true" />
          </NavLink>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-[1440px] px-4 pb-32 pt-5 md:px-8 md:pb-16 md:pt-8">
        <Outlet />
      </main>

      <BottomNav />
    </div>
  );
}
