import { useId } from 'react';

interface LineChartProps {
  points: { label: string; value: number }[];
  height?: number;
  color?: string;
  unit?: string;
  /** Valore massimo fisso; se assente usa il massimo dei dati (minimo 1). */
  max?: number;
  ariaLabel?: string;
}

/** Grafico a linee pulito con area sfumata, adatto a card scure. */
export function LineChart({
  points,
  height = 150,
  color = 'rgb(var(--brand-1))',
  unit = '',
  max,
  ariaLabel = 'Grafico andamento',
}: LineChartProps) {
  const id = useId().replace(/:/g, '');
  const width = 320;
  const padX = 14;
  const padTop = 14;
  const padBottom = 24;
  const top = Math.max(max ?? 0, ...points.map((p) => p.value), 1);
  const innerH = height - padTop - padBottom;
  const stepX = points.length > 1 ? (width - padX * 2) / (points.length - 1) : 0;
  const coords = points.map((p, i) => {
    const x = points.length > 1 ? padX + i * stepX : width / 2;
    const y = padTop + innerH * (1 - Math.max(0, Math.min(1, p.value / top)));
    return [x, y] as const;
  });
  const line = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const baseline = padTop + innerH;
  const area =
    coords.length > 0
      ? `${coords[0]![0]},${baseline} ${line} ${coords[coords.length - 1]![0]},${baseline}`
      : '';

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
      <defs>
        <linearGradient id={`line-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={color} />
          <stop offset="100%" stopColor="rgb(var(--brand-3))" />
        </linearGradient>
        <linearGradient id={`area-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75, 1].map((t) => (
        <line
          key={t}
          x1={padX}
          x2={width - padX}
          y1={padTop + innerH * (1 - t)}
          y2={padTop + innerH * (1 - t)}
          stroke="currentColor"
          className="text-white/[0.06]"
          strokeWidth="1"
        />
      ))}
      {coords.length > 1 && <polygon points={area} fill={`url(#area-${id})`} />}
      {coords.length > 1 && (
        <polyline
          points={line}
          fill="none"
          stroke={`url(#line-${id})`}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {coords.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="3.4" fill={color} stroke="rgb(var(--c-card))" strokeWidth="1.6">
            <title>{`${points[i]!.label}: ${points[i]!.value}${unit}`}</title>
          </circle>
          {points.length <= 12 && (
            <text
              x={x}
              y={height - 6}
              textAnchor="middle"
              fontSize="9.5"
              className="fill-current text-muted"
              fill="currentColor"
            >
              {points[i]!.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

interface MiniBarsProps {
  values: { label: string; value: number; highlight?: boolean }[];
  height?: number;
  max?: number;
  color?: string;
  ariaLabel?: string;
}

/** Piccole barre verticali (es. minuti per giorno). */
export function MiniBars({ values, height = 110, max, color = 'rgb(var(--brand-1))', ariaLabel = 'Grafico settimanale' }: MiniBarsProps) {
  const top = Math.max(max ?? 0, ...values.map((v) => v.value), 1);
  return (
    <div className="flex items-end gap-2" style={{ height }} role="img" aria-label={ariaLabel}>
      {values.map((v, i) => {
        const h = v.value > 0 ? Math.max(8, Math.round((v.value / top) * 100)) : 4;
        return (
          <div key={`${v.label}-${i}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <div
              className="w-full max-w-[26px] rounded-t-lg transition-all"
              style={{
                height: `${h}%`,
                background: v.value > 0 ? color : 'rgb(var(--c-white) / 0.08)',
                opacity: v.value > 0 ? (v.highlight ? 1 : 0.8) : 1,
                boxShadow: v.value > 0 ? `0 0 12px ${color}` : undefined,
              }}
              title={`${v.label}: ${v.value}`}
            />
            <span className="text-[10px] font-medium uppercase text-muted">{v.label}</span>
          </div>
        );
      })}
    </div>
  );
}
