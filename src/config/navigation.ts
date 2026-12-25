import {
  BookHeart,
  CalendarCheck,
  Dumbbell,
  FolderKanban,
  GraduationCap,
  Target,
  type LucideIcon,
} from 'lucide-react';

export type SectionId = 'oggi' | 'scuola' | 'fitness' | 'obiettivi' | 'progetti' | 'diario';

export interface SectionConfig {
  id: SectionId;
  label: string;
  path: string;
  icon: LucideIcon;
  accent: string;
}

export const SECTIONS: readonly SectionConfig[] = [
  { id: 'oggi', label: 'Oggi', path: '/oggi', icon: CalendarCheck, accent: '#22d3ee' },
  { id: 'scuola', label: 'Scuola', path: '/scuola', icon: GraduationCap, accent: '#a78bfa' },
  { id: 'fitness', label: 'Fitness', path: '/fitness', icon: Dumbbell, accent: '#22d3ee' },
  { id: 'obiettivi', label: 'Obiettivi', path: '/obiettivi', icon: Target, accent: '#f472b6' },
  { id: 'progetti', label: 'Progetti', path: '/progetti', icon: FolderKanban, accent: '#34d399' },
  { id: 'diario', label: 'Diario', path: '/diario', icon: BookHeart, accent: '#f472b6' },
];
