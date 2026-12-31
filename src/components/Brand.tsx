import { useId } from 'react';
import { cn } from '../lib/cn';

interface BrandProps {
  /** Mostra solo il simbolo, senza il nome. */
  markOnly?: boolean;
  className?: string;
}

/** Logo montagna viola e scritta "MyLIFE". */
export function Brand({ markOnly = false, className }: BrandProps) {
  const gradientId = useId();

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0 drop-shadow-[0_0_10px_rgba(139,92,246,0.55)]" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a78bfa" />
            <stop offset="0.55" stopColor="#7c3aed" />
            <stop offset="1" stopColor="#4f46e5" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="12" fill={`url(#${gradientId})`} />
        <circle cx="29" cy="11" r="3" fill="#f9a8d4" opacity="0.95" />
        <path d="M5 31 L15.5 14 L21 23 L24.5 17.5 L35 31 Z" fill="#ffffff" opacity="0.95" />
        <path d="M15.5 14 L18.4 19 L14.4 21.5 L12.2 18.6 Z" fill="#ddd6fe" />
        <path d="M8 31 L13 24 L18 31 Z" fill="#c4b5fd" opacity="0.8" />
        <path d="M24.5 17.5 L27.4 22 L24.2 23.8 L22.2 20.5 Z" fill="#ede9fe" />
      </svg>
      {!markOnly && (
        <span className="flex flex-col leading-none">
          <span className="text-[19px] font-extrabold tracking-tight text-ink">
            My<span className="brand-text">LIFE</span>
          </span>
        </span>
      )}
    </span>
  );
}
