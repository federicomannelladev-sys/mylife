import { useId } from 'react';
import { cn } from '../lib/cn';

interface BrandProps {
  /** Mostra solo il simbolo, senza il nome. */
  markOnly?: boolean;
  className?: string;
}

/** Simbolo e nome dell'app, riutilizzati in sidebar e header mobile. */
export function Brand({ markOnly = false, className }: BrandProps) {
  const gradientId = useId();

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#14B8A6" />
            <stop offset="1" stopColor="#0D766E" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="11" fill={`url(#${gradientId})`} />
        <path
          d="M11.5 27.5V14.8c0-.7.8-1 1.2-.5L20 22l7.3-7.7c.4-.5 1.2-.2 1.2.5v12.7"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!markOnly && (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-[0.18em] text-ink">MYLIFE</span>
          <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
            Crescita personale
          </span>
        </span>
      )}
    </span>
  );
}
