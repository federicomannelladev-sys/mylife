import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Dumbbell, Target, FolderKanban, BookHeart, type LucideIcon } from 'lucide-react';
import { db } from '../../db';
import { toISODate } from '../../lib/date';
import { dayPercent } from '../../lib/stats';
import { ActivityGraph } from './ActivityGraph';
import { QuickAdd } from './QuickAdd';
import { YearDots } from './YearDots';
import { WithoutDays } from './WithoutDays';

interface Slice {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  centerAngle: number;
  color: string;
  highlight?: boolean;
}

const SLICES: Slice[] = [
  { id: 'scuola', label: 'SCUOLA', path: '/scuola', icon: GraduationCap, centerAngle: -126, color: '#9b7bf7', highlight: true },
  { id: 'fitness', label: 'FITNESS', path: '/fitness', icon: Dumbbell, centerAngle: -54, color: '#a78bfa' },
  { id: 'diario', label: 'DIARIO', path: '/diario', icon: BookHeart, centerAngle: 18, color: '#a855f7' },
  { id: 'progetti', label: 'PROGETTI', path: '/progetti', icon: FolderKanban, centerAngle: 90, color: '#8b5cf6' },
  { id: 'obiettivi', label: 'OBIETTIVI', path: '/obiettivi', icon: Target, centerAngle: 162, color: '#c084fc' },
];

const CX = 260;
const CY = 260;
const R_OUT = 190;
const R_IN = 122;
const HALF = 34; // metà spicchio in gradi (72° totali meno un piccolo spazio)

function polar(angleDeg: number, radius: number): [number, number] {
  const rad = (angleDeg * Math.PI) / 180;
  return [CX + radius * Math.cos(rad), CY + radius * Math.sin(rad)];
}

function slicePath(centerAngle: number): string {
  const start = centerAngle - HALF;
  const end = centerAngle + HALF;
  const [ox1, oy1] = polar(start, R_OUT);
  const [ox2, oy2] = polar(end, R_OUT);
  const [ix2, iy2] = polar(end, R_IN);
  const [ix1, iy1] = polar(start, R_IN);
  return [
    `M ${ox1} ${oy1}`,
    `A ${R_OUT} ${R_OUT} 0 0 1 ${ox2} ${oy2}`,
    `L ${ix2} ${iy2}`,
    `A ${R_IN} ${R_IN} 0 0 0 ${ix1} ${iy1}`,
    'Z',
  ].join(' ');
}

export function HomePage() {
  const navigate = useNavigate();
  const today = toISODate(new Date());
  const tasks = useLiveQuery(() => db.tasks.where('date').equals(today).toArray(), [today]) ?? [];
  const percent = dayPercent(tasks);

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col items-center justify-center">
      <div className="animate-rise text-center">
        <p className="text-[10px] font-medium uppercase tracking-[0.34em] text-white/70 md:text-xs md:tracking-[0.42em]">MYLIFE · 2027</p>
        <h1 className="serif mt-3 text-[46px] leading-none text-white md:mt-4 md:text-[72px]">
          Il tuo <em className="italic text-[#b18cff] text-glow">anno</em>
        </h1>
      </div>

      <div className="relative mt-4 w-full animate-fade-in md:mt-6 md:w-auto" style={{ animationDelay: '180ms' }}>
        <svg
          viewBox="0 0 520 520"
          className="mx-auto h-auto w-[min(520px,92vw)] select-none overflow-visible"
          role="group"
          aria-label="Anello delle sezioni"
        >
          <defs>
            <radialGradient id="ringBg" cx="50%" cy="50%" r="50%">
              <stop offset="55%" stopColor="#0d0a1f" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#0d0a1f" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="sliceViolet" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#b794ff" />
              <stop offset="100%" stopColor="#7c3aed" />
            </linearGradient>
            <linearGradient id="sliceCyan" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#67e8f9" />
              <stop offset="45%" stopColor="#8b7cf6" />
              <stop offset="100%" stopColor="#a855f7" />
            </linearGradient>
            <radialGradient id="centerGlow" cx="50%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#3b2a6b" />
              <stop offset="60%" stopColor="#120d26" />
              <stop offset="100%" stopColor="#070512" />
            </radialGradient>
          </defs>

          {/* Alone e cerchio decorativo esterno */}
          <circle cx={CX} cy={CY} r={225} fill="url(#ringBg)" />
          <circle cx={CX} cy={CY} r={220} fill="none" stroke="rgba(167,139,250,0.18)" strokeWidth="1" />
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = i * 30 - 90;
            const [x1, y1] = polar(angle, 212);
            const [x2, y2] = polar(angle, 226);
            return (
              <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(167,139,250,0.35)" strokeWidth={i % 3 === 0 ? 2 : 1} />
            );
          })}

          {SLICES.map((slice, index) => {
            const Icon = slice.icon;
            const [lx, ly] = polar(slice.centerAngle, (R_OUT + R_IN) / 2 - 14);
            const [iconX, iconY] = polar(slice.centerAngle, (R_OUT + R_IN) / 2 + 14);
            const labelRotation = slice.centerAngle + 90 > 90 || slice.centerAngle + 90 < -90
              ? slice.centerAngle - 90
              : slice.centerAngle + 90;
            return (
              <g
                key={slice.id}
                className="cursor-pointer outline-none transition-all duration-300 hover:brightness-125 focus-visible:brightness-125"
                role="link"
                tabIndex={0}
                aria-label={`Apri ${slice.label}`}
                onClick={() => navigate(slice.path)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(slice.path);
                  }
                }}
                style={{
                  animation: `fade-in 500ms ease-out both`,
                  animationDelay: `${220 + index * 90}ms`,
                  filter: 'drop-shadow(0 0 14px rgba(139,92,246,0.55))',
                }}
              >
                <path
                  d={slicePath(slice.centerAngle)}
                  fill={slice.highlight ? 'url(#sliceCyan)' : 'url(#sliceViolet)'}
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.2"
                  opacity={slice.highlight ? 0.95 : 0.88}
                />
                <g transform={`translate(${iconX} ${iconY}) rotate(${labelRotation + 90})`} opacity={0.9}>
                  <Icon x={-10} y={-10} width={20} height={20} color="#ffffff" strokeWidth={1.8} aria-hidden="true" />
                </g>
                <text
                  x={lx}
                  y={ly}
                  transform={`rotate(${labelRotation} ${lx} ${ly})`}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#ffffff"
                  fontSize="15"
                  fontWeight={600}
                  letterSpacing="1.6"
                >
                  {slice.label}
                </text>
              </g>
            );
          })}

          {/* Cerchio centrale */}
          <circle cx={CX} cy={CY} r={112} fill="url(#centerGlow)" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
          <circle cx={CX} cy={CY} r={104} fill="none" stroke="rgba(167,139,250,0.18)" strokeWidth="1" />
          <text x={CX} y={CY - 26} textAnchor="middle" fill="#ffffff" fontSize="26" fontFamily="'Playfair Display', Georgia, serif">
            Oggi
          </text>
          <text
            x={CX}
            y={CY + 36}
            textAnchor="middle"
            fill="#22d3ee"
            fontSize="58"
            fontWeight={700}
            style={{ filter: 'drop-shadow(0 0 14px rgba(34,211,238,0.55))' }}
          >
            {percent}%
          </text>
        </svg>
        <button
          type="button"
          onClick={() => navigate('/oggi')}
          className="absolute left-1/2 top-1/2 h-[38%] w-[38%] -translate-x-1/2 -translate-y-1/2 rounded-full"
          aria-label={`Apri Oggi, giornata completata al ${percent}%`}
        />
      </div>

      <p className="animate-fade-in px-4 pb-2 text-center text-xs text-muted md:text-[13px]" style={{ animationDelay: '700ms' }}>
        Clicca uno spicchio per aprire la sezione · {tasks.filter((t) => t.done).length} di {tasks.length} task fatti oggi
      </p>

      <QuickAdd />

      <WithoutDays />

      <YearDots />

      <ActivityGraph />
    </div>
  );
}

export default HomePage;
