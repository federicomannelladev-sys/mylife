import { useId } from 'react';

/** Sfondo dell'app: cielo al crepuscolo (rosa e viola in alto) e montagne sfumate. */
export function Backdrop() {
  const id = useId().replace(/:/g, '');
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, var(--sky-top) 0%, var(--sky-mid) 42%, var(--sky-low) 100%)',
        }}
      />
      {/* Bagliore rosa e viola in alto */}
      <div
        className="absolute inset-x-0 top-0 h-[60vh]"
        style={{
          background:
            'radial-gradient(60% 80% at 78% 0%, rgb(var(--sky-glow) / 0.34), transparent 70%), radial-gradient(55% 75% at 18% 4%, rgb(var(--sky-glow-2) / 0.32), transparent 72%)',
        }}
      />
      {/* Stelle tenui */}
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'radial-gradient(1px 1px at 12% 18%, rgb(255 255 255 / 0.7), transparent), radial-gradient(1px 1px at 34% 9%, rgb(255 255 255 / 0.5), transparent), radial-gradient(1.5px 1.5px at 58% 22%, rgb(255 255 255 / 0.55), transparent), radial-gradient(1px 1px at 81% 12%, rgb(255 255 255 / 0.6), transparent), radial-gradient(1px 1px at 92% 30%, rgb(255 255 255 / 0.4), transparent)',
        }}
      />
      {/* Montagne sfumate */}
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-[46vh] min-h-[260px] w-full"
      >
        <defs>
          <linearGradient id={`far-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--mountain-far)" stopOpacity="0.85" />
            <stop offset="100%" stopColor="var(--mountain-far)" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id={`mid-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--mountain-mid)" stopOpacity="0.95" />
            <stop offset="100%" stopColor="var(--mountain-mid)" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id={`near-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--mountain-near)" />
            <stop offset="100%" stopColor="var(--sky-low)" />
          </linearGradient>
        </defs>
        <path
          d="M0 260 L140 170 L260 230 L390 130 L520 250 L650 175 L780 265 L900 150 L1040 245 L1170 165 L1300 240 L1440 180 L1440 420 L0 420 Z"
          fill={`url(#far-${id})`}
        />
        <path
          d="M0 320 L180 220 L330 290 L480 195 L640 310 L800 225 L960 315 L1120 215 L1280 300 L1440 235 L1440 420 L0 420 Z"
          fill={`url(#mid-${id})`}
        />
        <path
          d="M0 380 L200 300 L400 365 L600 285 L820 370 L1030 295 L1240 360 L1440 305 L1440 420 L0 420 Z"
          fill={`url(#near-${id})`}
        />
      </svg>
    </div>
  );
}
