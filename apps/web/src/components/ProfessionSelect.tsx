import type { DailyPulseResponse, Profession } from '@cashflow/shared';
import { getSalaryTaxRate } from '@cashflow/shared';
import { motion } from 'framer-motion';
import { ArrowRight, Flame, Sparkles, Trophy } from 'lucide-react';
import { formatMoney } from '../lib/format';
import { haptic } from '../lib/telegram';

interface ProfessionSelectProps {
  professions: Profession[];
  daily: DailyPulseResponse | null;
  loading: boolean;
  onSelect: (professionId: string) => void;
  onOpenLeaderboard: () => void;
  onOpenDaily: () => void;
}

const ACCENT_MAP: Record<Profession['accent'], { ring: string; badge: string; glow: string }> = {
  emerald: {
    ring: 'hover:border-emerald-400/50',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
    glow: 'from-emerald-500/15',
  },
  cyan: {
    ring: 'hover:border-cyan-400/50',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/25',
    glow: 'from-cyan-500/15',
  },
  violet: {
    ring: 'hover:border-violet-400/50',
    badge: 'bg-violet-500/15 text-violet-300 border-violet-400/25',
    glow: 'from-violet-500/15',
  },
  amber: {
    ring: 'hover:border-amber-400/50',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-400/25',
    glow: 'from-amber-500/15',
  },
};

export function ProfessionSelect({
  professions,
  daily,
  loading,
  onSelect,
  onOpenLeaderboard,
  onOpenDaily,
}: ProfessionSelectProps) {
  return (
    <div className="min-h-dvh game-backdrop flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/12 border border-emerald-400/25 text-emerald-300 text-xs font-semibold tracking-wide mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            SIMULADOR DE LIBERTAD FINANCIERA
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
            Cash<span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-cyan-300 to-amber-300">Flow</span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-400 max-w-lg mx-auto">
            Escapa de la carrera de ratas construyendo <span className="text-slate-200 font-medium">ingresos pasivos</span> que superen tus gastos mensuales. Elige tu punto de partida:
          </p>

          <div className="mt-4 flex items-center justify-center gap-2.5 flex-wrap">
            {daily && (
              <button
                type="button"
                onClick={() => {
                  haptic('tap');
                  onOpenDaily();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl btn-game-amber text-xs font-bold cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5 fill-current" />
                {daily.profile.todayAnswered
                  ? `Racha 🔥 ${daily.profile.currentStreak}d`
                  : 'Pulso Diario (60s)'}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                haptic('tap');
                onOpenLeaderboard();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl btn-game-ghost text-xs font-semibold text-amber-300 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" />
              Ranking de Escapistas
            </button>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {professions.map((prof, idx) => {
            const theme = ACCENT_MAP[prof.accent];
            const tax = Math.round(prof.salary * getSalaryTaxRate(prof.salary));
            const netFlow = prof.salary - prof.fixedExpenses - prof.startingDebtPayment - tax;
            return (
              <motion.button
                key={prof.id}
                type="button"
                disabled={loading}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  haptic('heavy');
                  onSelect(prof.id);
                }}
                className={`neo-card group relative text-left rounded-3xl p-5 overflow-hidden transition-all cursor-pointer disabled:opacity-50 ${theme.ring}`}
              >
                <div
                  className={`pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b ${theme.glow} to-transparent opacity-70`}
                />

                <div className="relative flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-900/80 border border-white/10 flex items-center justify-center text-2xl shadow-inner">
                      {prof.emoji}
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold text-white leading-tight">
                        {prof.name}
                      </h2>
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${theme.badge}`}
                      >
                        Dificultad {prof.difficulty}
                      </span>
                    </div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-slate-400 group-hover:bg-emerald-400 group-hover:text-slate-950 transition-colors">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>

                <p className="relative mt-3 text-xs text-slate-400 leading-relaxed">{prof.tagline}</p>

                <div className="relative mt-4 grid grid-cols-3 gap-2 pt-3 border-t border-white/8 text-center">
                  <div className="rounded-xl bg-slate-950/50 p-2">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">Salario</div>
                    <div className="font-display text-sm font-bold text-slate-100 tabular-nums">
                      {formatMoney(prof.salary)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-950/50 p-2">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">Flujo/mes</div>
                    <div className="font-display text-sm font-bold text-emerald-300 tabular-nums">
                      {formatMoney(netFlow, true)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-950/50 p-2">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">Efectivo</div>
                    <div className="font-display text-sm font-bold text-amber-300 tabular-nums">
                      {formatMoney(prof.startingCash)}
                    </div>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
