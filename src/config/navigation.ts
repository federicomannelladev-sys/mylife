import {
  BookOpen,
  BrainCircuit,
  Dumbbell,
  FolderKanban,
  GraduationCap,
  Home,
  Repeat,
  type LucideIcon,
} from 'lucide-react';

export type SectionId = 'home' | 'abitudini' | 'fitness' | 'scuola' | 'apprendimento' | 'progetti' | 'ai';

export interface SectionConfig {
  id: SectionId;
  label: string;
  path: string;
  icon: LucideIcon;
  accent: string;
}

/** Voci della sidebar desktop. */
export const SECTIONS: readonly SectionConfig[] = [
  { id: 'home', label: 'Home', path: '/', icon: Home, accent: '#a78bfa' },
  { id: 'abitudini', label: 'Abitudini', path: '/abitudini', icon: Repeat, accent: '#34d399' },
  { id: 'fitness', label: 'Fitness', path: '/fitness', icon: Dumbbell, accent: '#a78bfa' },
  { id: 'scuola', label: 'Scuola', path: '/scuola', icon: GraduationCap, accent: '#38bdf8' },
  { id: 'apprendimento', label: 'Apprendimento', path: '/apprendimento', icon: BookOpen, accent: '#fb923c' },
  { id: 'progetti', label: 'Progetti', path: '/progetti', icon: FolderKanban, accent: '#f472b6' },
  { id: 'ai', label: 'AI Analyst', path: '/ai-analyst', icon: BrainCircuit, accent: '#a78bfa' },
];
