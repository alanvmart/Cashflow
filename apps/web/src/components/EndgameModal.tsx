import type { FinancialSummary, GameState } from '@cashflow/shared';
import { RotateCcw, Trophy } from 'lucide-react';
import { formatMoney } from '../lib/format';
import { haptic } from '../lib/telegram';
import { GameDialog } from './GameDialog';
import { RadarPostMortem } from './RadarPostMortem';

interface EndgameModalProps {
  state: GameState;
  financials: FinancialSummary;
  onRestart: () => void;
  onOpenLeaderboard: () => void;
}

export function EndgameModal({
  state,
  financials,
  onRestart,
  onOpenLeaderboard,
}: EndgameModalProps) {
  const isWon = state.status === 'won';
  const open = state.status === 'won' || state.status === 'bankrupt';

  return (
    <GameDialog open={open} dismissible={false} labelledBy="endgame-title">
      <div className="text-center">
        <div
          className={`mx-auto w-20 h-20 rounded-3xl flex items-center justify-center text-4xl mb-4 border ${
            isWon
              ? 'bg-amber-400/15 border-amber-300/40 shadow-[0_0_40px_rgba(251,191,36,0.3)]'
              : 'bg-rose-500/15 border-rose-400/35 shadow-[0_0_40px_rgba(244,63,94,0.25)]'
          }`}
        >
          {isWon ? '👑' : '💥'}
        </div>

        <span
          className={`inline-block text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-2 ${
            isWon ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'
          }`}
        >
          {isWon ? '¡Escapaste de la Carrera de Ratas!' : 'Bancarrota'}
        </span>

        <h1 id="endgame-title" className="font-display text-2xl font-bold text-white">
          {isWon ? `Libertad en ${state.wonAtMonth ?? state.month} meses` : 'Fin de la partida'}
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          {isWon
            ? 'Tus ingresos pasivos netos ya superan todos tus gastos de vida y deudas. ¡El dinero trabaja para ti!'
            : state.bankruptReason || 'Tus deudas y gastos superaron tu liquidez.'}
        </p>

        <RadarPostMortem state={state} financials={financials} />

        <div className="grid grid-cols-2 gap-2.5 my-4 text-left">
          <div className="rounded-2xl bg-slate-950/65 border border-white/8 p-3">
            <div className="text-[11px] text-slate-400">Ingresos Pasivos</div>
            <div className="font-display text-lg font-bold text-emerald-300 tabular-nums">
              {formatMoney(financials.totalPassiveIncome)}/mes
            </div>
          </div>
          <div className="rounded-2xl bg-slate-950/65 border border-white/8 p-3">
            <div className="text-[11px] text-slate-400">Patrimonio Neto</div>
            <div className="font-display text-lg font-bold text-amber-300 tabular-nums">
              {formatMoney(financials.netWorth)}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-950/65 border border-white/8 p-3">
            <div className="text-[11px] text-slate-400">IQ Financiero</div>
            <div className="font-display text-lg font-bold text-cyan-300 tabular-nums">
              {state.financialIQ}/100
            </div>
          </div>
          <div className="rounded-2xl bg-slate-950/65 border border-white/8 p-3">
            <div className="text-[11px] text-slate-400">Profesión</div>
            <div className="font-display text-sm font-bold text-white truncate">
              {state.professionEmoji} {state.professionName}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {isWon && (
            <button
              type="button"
              onClick={() => {
                haptic('tap');
                onOpenLeaderboard();
              }}
              className="w-full py-3 rounded-2xl btn-game-amber font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              Ver Ranking Global
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              haptic('heavy');
              onRestart();
            }}
            className="w-full py-3.5 rounded-2xl btn-game-emerald font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Jugar Nueva Partida
          </button>
        </div>
      </div>
    </GameDialog>
  );
}
