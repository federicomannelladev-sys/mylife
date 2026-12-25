import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BookHeart,
  CalendarCheck,
  Database,
  Dumbbell,
  FolderKanban,
  GraduationCap,
  Menu,
  Target,
  X,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../../lib/cn';

interface MobileItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

/** Voci essenziali della barra in basso (solo telefono). */
const PRIMARY: MobileItem[] = [
  { label: 'Oggi', path: '/oggi', icon: CalendarCheck },
  { label: 'Scuola', path: '/scuola', icon: GraduationCap },
  { label: 'Fitness', path: '/fitness', icon: Dumbbell },
  { label: 'Diario', path: '/diario', icon: BookHeart },
];

/** Sezioni secondarie, reachable dal pannello "Altro". */
const SECONDARY: MobileItem[] = [
  { label: 'Anello', path: '/', icon: Target },
  { label: 'Obiettivi', path: '/obiettivi', icon: Target },
  { label: 'Progetti', path: '/progetti', icon: FolderKanban },
  { label: 'Backup', path: '/impostazioni', icon: Database },
];

/** Barra di navigazione inferiore, visibile solo sotto 800 px. */
export function BottomNav() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const isSecondary = SECONDARY.some((item) => item.path === location.pathname);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <nav
        aria-label="Navigazione telefono"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b0820]/90 backdrop-blur-xl md:hidden"
      >
        <ul className="grid grid-cols-5 px-1.5 pb-1 pt-1.5">
          {PRIMARY.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors',
                      isActive ? 'text-cyan-300' : 'text-muted hover:text-ink',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className={cn('flex h-7 w-11 items-center justify-center rounded-full', isActive && 'bg-cyan-400/15')}>
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={open}
              className={cn(
                'flex min-h-[56px] w-full flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors',
                isSecondary ? 'text-cyan-300' : 'text-muted',
              )}
            >
              <span className={cn('flex h-7 w-11 items-center justify-center rounded-full', isSecondary && 'bg-cyan-400/15')}>
                <Menu className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>Altro</span>
            </button>
          </li>
        </ul>
      </nav>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Altre sezioni">
          <button
            type="button"
            aria-label="Chiudi menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 animate-fade-in bg-black/60"
          />
          <div className="pb-safe absolute inset-x-0 bottom-0 animate-sheet-up rounded-t-3xl border-t border-white/10 bg-[#120d26] p-4">
            <div className="flex items-center justify-between px-2 pb-2">
              <p className="label">Altre sezioni</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Chiudi menu"
                className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <ul className="space-y-1.5">
              {SECONDARY.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      onClick={() => setOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex min-h-[52px] items-center gap-3 rounded-2xl px-4 text-[15px] font-medium transition-colors',
                          isActive ? 'bg-cyan-400/15 text-cyan-200' : 'bg-white/[0.04] text-white hover:bg-white/10',
                        )
                      }
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      {item.label}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
