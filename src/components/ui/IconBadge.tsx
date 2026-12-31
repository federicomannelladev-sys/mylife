import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';

interface IconBadgeProps {
  icon: LucideIcon;
  /** Colore pieno dell'icona (es. #34d399). */
  color: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/** Icona piena e colorata dentro un riquadro arrotondato tenue. */
export function IconBadge({ icon: Icon, color, size = 'md', className }: IconBadgeProps) {
  const box = size === 'sm' ? 'h-8 w-8 rounded-xl' : size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-10 w-10 rounded-2xl';
  const iconSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center', box, className)}
      style={{ backgroundColor: `${color}22`, color, boxShadow: `0 0 16px -6px ${color}88` }}
    >
      <Icon className={iconSize} fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
    </span>
  );
}
