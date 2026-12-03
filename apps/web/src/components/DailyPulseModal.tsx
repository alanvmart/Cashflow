import type { DailyCategory, DailyPulseResponse } from '@cashflow/shared';
import { CheckCircle2, Clock, Flame, Sparkles, X, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatMoney } from '../lib/format';
import { haptic } from '../lib/telegram';
import { GameDialog } from './GameDialog';

interface DailyPulseModalProps {
  open: boolean;
  data: DailyPulseResponse | null;
  busy: boolean;
  hasActiveGame: boolean;
  onClose: () => void;
  onAnswer: (optionId: string) => void;
}

const CATEGORY_LABEL: Record<DailyCategory, string> = {
  activo_pasivo: '¿Activo o Pasivo?',
  deuda: 'Gestión de Deuda',
  inversion: 'Estrategia de Inversión',
  impuestos: 'Impuestos & Corporaciones',
};

function getTimeUntilNextUtcDay(): string {
  const now = new Date();
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  const diffSec = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000));
  const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const s = String(diffSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function DailyPulseModal({
  open,
  data,
  busy,
  hasActiveGame,
  onClose,
  onAnswer,
}: DailyPulseModalProps) {
  const [countdown, setCountdown] = useState(getTimeUntilNextUtcDay);

  useEffect(() => {
    if (!open || !data?.profile.todayAnswered) return;
    const id = setInterval(() => setCountdown(getTimeUntilNextUtcDay()), 1000);
    return () => clearInterval(id);
  }, [open, data?.profile.todayAnswered]);

  if (!data) {
    return (
      <GameDialog open={false} onClose={onClose} labelledBy="daily-pulse-title">
        <div />
      </GameDialog>
    );
  }

  const { challenge, profile } = data;
  const answered = profile.todayAnswered;
  const accuracy =
    profile.totalAnswered > 0 ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100) : 0;

  return (
    <GameDialog open={open} onClose={onClose} labelledBy="daily-pulse-title">
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-300/35 flex items-center justify-center text-2xl shrink-0">
              {challenge.emoji}
            </div>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-400/18 text-amber-200 border border-amber-300/35">
                  <Flame className="w-3 h-3 fill-amber-300 text-amber-300" />
                  Pulso Diario
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/8 text-slate-300">
                  {CATEGORY_LABEL[challenge.category]}
                </span>
              </div>
              <h1 id="daily-pulse-title" className="font-display text-lg font-bold text-white mt-1 leading-tight">
                {challenge.title}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar Pulso Diario"
            className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Streak & XP Telemetry Strip */}
        <div className="grid grid-cols-3 gap-2 mb-4 text-center">
          <div className="rounded-2xl bg-slate-950/65 border border-amber-400/20 p-2.5">
            <div className="text-[10px] text-slate-400">Racha</div>
            <div className="font-display text-base font-bold text-amber-300 tabular-nums">
              🔥 {profile.currentStreak}d
            </div>
          </div>
          <div className="rounded-2xl bg-slate-950/65 border border-white/8 p-2.5">
            <div className="text-[10px] text-slate-400">XP Total</div>
            <div className="font-display text-base font-bold text-cyan-300 tabular-nums">
              {profile.totalXP}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-950/65 border border-white/8 p-2.5">
            <div className="text-[10px] text-slate-400">Precisión</div>
            <div className="font-display text-base font-bold text-emerald-300 tabular-nums">
              {profile.totalAnswered > 0 ? `${accuracy}%` : '—'}
            </div>
          </div>
        </div>

        {/* Scenario Box */}
        <div className="rounded-2xl bg-slate-950/75 border border-white/10 p-4 mb-4">
          <p className="text-sm text-slate-200 leading-relaxed">{challenge.scenario}</p>
          {!answered && (
            <div className="mt-3 pt-2.5 border-t border-white/8 flex items-center justify-between text-[11px]">
              <span className="text-slate-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Recompensa por acierto
              </span>
              <span className="font-display font-bold text-emerald-300 tabular-nums">
                +{formatMoney(challenge.rewardCash)} · +{challenge.rewardIQ} IQ
              </span>
            </div>
          )}
        </div>

        {/* Choices */}
        <div className="space-y-2.5">
          {challenge.options.map((opt) => {
            const isSelected = profile.todaySelectedOptionId === opt.id;
            const isCorrectOpt = profile.todayCorrectOptionId === opt.id;

            let btnClass =
              'btn-game-ghost text-slate-100 hover:border-emerald-400/45 hover:bg-emerald-500/10';
            if (answered) {
              if (isCorrectOpt) {
                btnClass = 'bg-emerald-500/20 border border-emerald-400/60 text-emerald-100';
              } else if (isSelected && !isCorrectOpt) {
                btnClass = 'bg-rose-500/20 border border-rose-400/60 text-rose-100';
              } else {
                btnClass = 'bg-slate-950/50 border border-white/6 text-slate-500';
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={busy || answered}
                onClick={() => {
                  haptic('heavy');
                  onAnswer(opt.id);
                }}
                className={`w-full rounded-2xl px-4 py-3 text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 transition cursor-pointer disabled:cursor-default ${btnClass}`}
              >
                <span className="leading-snug">{opt.label}</span>
                {answered && isCorrectOpt && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                )}
                {answered && isSelected && !isCorrectOpt && (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Post-answer explanation & countdown */}
        {answered && profile.todayExplanation && (
          <div className="mt-4 space-y-3">
            <div
              className={`rounded-2xl p-3.5 border ${
                profile.todayCorrect
                  ? 'bg-emerald-500/12 border-emerald-400/35'
                  : 'bg-amber-400/12 border-amber-300/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span
                  className={`font-display text-xs font-bold ${
                    profile.todayCorrect ? 'text-emerald-300' : 'text-amber-200'
                  }`}
                >
                  {profile.todayCorrect
                    ? '✅ ¡Mentalidad Padre Rico!'
                    : '💡 ¡Buena práctica! Sigue entrenando'}
                </span>
                {data.appliedCashBonus && hasActiveGame && (
                  <span className="text-[11px] font-bold text-emerald-300 tabular-nums">
                    +{formatMoney(data.appliedCashBonus)} · +{data.appliedIQBonus ?? 0} IQ
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{profile.todayExplanation}</p>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400 px-1">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-cyan-300" />
                Próximo Pulso Diario
              </span>
              <span className="font-display font-bold text-cyan-300 tabular-nums">{countdown}</span>
            </div>
          </div>
        )}
      </div>
    </GameDialog>
  );
}
