import type { LeaderboardEntry } from '@cashflow/shared';
import { Trophy, X } from 'lucide-react';
import { formatMoney } from '../lib/format';
import { GameDialog } from './GameDialog';

interface LeaderboardModalProps {
  open: boolean;
  entries: LeaderboardEntry[];
  onClose: () => void;
}

export function LeaderboardModal({ open, entries, onClose }: LeaderboardModalProps) {
  return (
    <GameDialog open={open} onClose={onClose} labelledBy="leaderboard-title">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/15 border border-amber-300/30 flex items-center justify-center text-amber-300">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h1 id="leaderboard-title" className="font-display text-lg font-bold text-white">
                Salón de la Libertad
              </h1>
              <p className="text-xs text-slate-400">Menos meses para escapar</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ranking"
            className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {entries.length === 0 ? (
          <div className="rounded-2xl bg-slate-950/60 border border-white/8 p-6 text-center">
            <p className="text-2xl mb-2">🏁</p>
            <p className="text-sm font-semibold text-slate-200">Aún no hay ganadores</p>
            <p className="text-xs text-slate-400 mt-1">
              Sé el primero en llevar tus ingresos pasivos al 100% de tus gastos.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((item, idx) => (
              <div
                key={item.userId}
                className="flex items-center justify-between gap-3 rounded-2xl bg-slate-950/65 border border-white/8 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-xl flex items-center justify-center font-display text-xs font-bold shrink-0 ${
                      idx === 0
                        ? 'bg-amber-400 text-slate-950'
                        : idx === 1
                          ? 'bg-slate-300 text-slate-950'
                          : idx === 2
                            ? 'bg-amber-700 text-amber-100'
                            : 'bg-white/8 text-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">{item.displayName}</div>
                    <div className="text-[11px] text-slate-400 truncate">{item.professionName}</div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-display text-sm font-bold text-emerald-300 tabular-nums">
                    {item.wonAtMonth} meses
                  </div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    {formatMoney(item.netWorth)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </GameDialog>
  );
}
