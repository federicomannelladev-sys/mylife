import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { ThemePreference } from '../../db/types';

export const THEME_STORAGE_KEY = 'mylife.theme';
export const ACCENT_STORAGE_KEY = 'mylife.accent';
export const BACKGROUND_STORAGE_KEY = 'mylife.background';

type ResolvedTheme = 'light' | 'dark';
export type AccentId = 'viola' | 'indaco' | 'rosa' | 'azzurro' | 'verde' | 'arancio';
export type BackgroundId = 'crepuscolo' | 'notte' | 'aurora';

export interface AccentOption {
  id: AccentId;
  label: string;
  from: string;
  to: string;
  rgb: string;
}

export const ACCENTS: readonly AccentOption[] = [
  { id: 'viola', label: 'Viola', from: '#8b5cf6', to: '#6366f1', rgb: '167 139 250' },
  { id: 'indaco', label: 'Indaco', from: '#6366f1', to: '#3b82f6', rgb: '129 140 248' },
  { id: 'rosa', label: 'Rosa', from: '#ec4899', to: '#a855f7', rgb: '244 114 182' },
  { id: 'azzurro', label: 'Azzurro', from: '#38bdf8', to: '#6366f1', rgb: '56 189 248' },
  { id: 'verde', label: 'Verde', from: '#34d399', to: '#0ea5e9', rgb: '52 211 153' },
  { id: 'arancio', label: 'Arancio', from: '#fb923c', to: '#ec4899', rgb: '251 146 60' },
];

export const BACKGROUNDS: readonly { id: BackgroundId; label: string }[] = [
  { id: 'crepuscolo', label: 'Crepuscolo' },
  { id: 'notte', label: 'Notte' },
  { id: 'aurora', label: 'Aurora' },
];

interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
  toggleTheme: () => void;
  accent: AccentId;
  setAccent: (accent: AccentId) => void;
  background: BackgroundId;
  setBackground: (background: BackgroundId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: '#F6F3FF',
  dark: '#140E2C',
};

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

function isAccent(value: unknown): value is AccentId {
  return ACCENTS.some((a) => a.id === value);
}

function isBackground(value: unknown): value is BackgroundId {
  return BACKGROUNDS.some((b) => b.id === value);
}

function readStored<T>(key: string, fallback: T, check: (v: unknown) => v is T): T {
  try {
    const stored = window.localStorage.getItem(key);
    return check(stored) ? stored : fallback;
  } catch {
    return fallback;
  }
}

function readStoredPreference(): ThemePreference {
  return readStored<ThemePreference>(THEME_STORAGE_KEY, 'dark', isThemePreference);
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window.matchMedia !== 'function') return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolveTheme(preference: ThemePreference, systemTheme: ResolvedTheme): ResolvedTheme {
  return preference === 'system' ? systemTheme : preference;
}

function applyTheme(theme: ResolvedTheme): void {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.classList.toggle('light', theme === 'light');
  root.dataset.theme = theme;
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => meta.setAttribute('content', THEME_COLORS[theme]));
}

function applyAccent(accent: AccentId): void {
  const option = ACCENTS.find((a) => a.id === accent) ?? ACCENTS[0]!;
  const root = document.documentElement;
  root.style.setProperty('--brand-1', option.from);
  root.style.setProperty('--brand-2', option.to);
  root.style.setProperty('--c-accent', option.rgb);
}

function applyBackground(background: BackgroundId): void {
  document.documentElement.dataset.bg = background;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredPreference);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme);
  const [accent, setAccentState] = useState<AccentId>(() => readStored<AccentId>(ACCENT_STORAGE_KEY, 'viola', isAccent));
  const [background, setBackgroundState] = useState<BackgroundId>(() =>
    readStored<BackgroundId>(BACKGROUND_STORAGE_KEY, 'crepuscolo', isBackground),
  );

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => setSystemTheme(media.matches ? 'dark' : 'light');
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const resolvedTheme = resolveTheme(preference, systemTheme);

  useEffect(() => {
    applyTheme(resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    applyAccent(accent);
  }, [accent]);

  useEffect(() => {
    applyBackground(background);
  }, [background]);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* localStorage non disponibile: il tema resta valido per la sessione */
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setPreference(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setPreference]);

  const setAccent = useCallback((next: AccentId) => {
    setAccentState(next);
    try {
      window.localStorage.setItem(ACCENT_STORAGE_KEY, next);
    } catch {
      /* ignora */
    }
  }, []);

  const setBackground = useCallback((next: BackgroundId) => {
    setBackgroundState(next);
    try {
      window.localStorage.setItem(BACKGROUND_STORAGE_KEY, next);
    } catch {
      /* ignora */
    }
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ preference, resolvedTheme, setPreference, toggleTheme, accent, setAccent, background, setBackground }),
    [preference, resolvedTheme, setPreference, toggleTheme, accent, setAccent, background, setBackground],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme deve essere usato dentro <ThemeProvider>.');
  }
  return context;
}
