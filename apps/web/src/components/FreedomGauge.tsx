import { motion } from 'framer-motion';
import { formatMoney } from '../lib/format';

interface FreedomGaugeProps {
  progress: number;
  passiveIncome: number;
  totalExpenses: number;
  compact?: boolean;
}

function stageLabel(progress: number): { title: string; color: string } {
  if (progress >= 100) return { title: '¡LIBRE!', color: 'text-amber-300' };
  if (progress >= 70) return { title: 'Casi libre', color: 'text-emerald-300' };
  if (progress >= 35) return { title: 'Despegando', color: 'text-cyan-300' };
  return { title: 'Carrera de ratas', color: 'text-slate-300' };
}

export function FreedomGauge({
  progress,
  passiveIncome,
  totalExpenses,
  compact = false,
}: FreedomGaugeProps) {
  const size = compact ? 132 : 168;
  const strokeWidth = compact ? 11 : 13;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, progress));
  const offset = circumference - (clamped / 100) * circumference;
  const stage = stageLabel(clamped);

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90 drop-shadow-[0_0_16px_rgba(16,185,129,0.28)]">
          <defs>
            <linearGradient id="freedom-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="55%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(148,163,184,0.14)"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="url(#freedom-grad)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ type: 'spring', stiffness: 70, damping: 16 }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          <span className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white tabular-nums">
            {clamped.toFixed(0)}%
          </span>
          <span className={`text-[11px] font-semibold uppercase tracking-wider mt-0.5 ${stage.color}`}>
            {stage.title}
          </span>
        </div>
      </div>

      <div className="mt-2 text-center">
        <p className="text-xs text-slate-400">
          Pasivo <span className="text-emerald-300 font-semibold tabular-nums">{formatMoney(passiveIncome)}</span>
          <span className="mx-1.5 text-slate-600">/</span>
          Gastos <span className="text-slate-200 font-semibold tabular-nums">{formatMoney(totalExpenses)}</span>
        </p>
      </div>
    </div>
  );
}
