import type { FinancialSummary, GameState, LifeAction } from '@cashflow/shared';
import { Brain, Heart, Landmark, Smile, Zap } from 'lucide-react';
import { formatMoney } from '../../lib/format';
import { haptic } from '../../lib/telegram';

interface LifeBankTabProps {
  state: GameState;
  financials: FinancialSummary;
  lifeActions: LifeAction[];
  busy: boolean;
  onLifeAction: (actionId: string) => void;
  onTakeLoan: (amount: number) => void;
}

const LOAN_PRESETS = [500, 1500, 3000, 5000];

export function LifeBankTab({
  state,
  financials,
  lifeActions,
  busy,
  onLifeAction,
  onTakeLoan,
}: LifeBankTabProps) {
  return (
    <div className="space-y-4">
      {/* Vitals & Financial IQ Card */}
      <div className="neo-card rounded-3xl p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-sm font-bold text-white">Equilibrio & IQ Financiero</h2>
            <p className="text-[11px] text-slate-400">
              IQ ≥ 35 detecta pasivos trampa · Cada 6 pts de IQ descuenta 1% en enganches
            </p>
          </div>
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-400/12 border border-amber-300/25 text-amber-300 text-xs font-bold shrink-0">
            <Zap className="w-3.5 h-3.5 fill-current" />
            {state.energy}/{state.maxEnergy}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400/30" />
                Salud
              </span>
              <span className="font-display font-bold text-white tabular-nums">{state.health}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden border border-white/8">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  state.health < 30
                    ? 'bg-gradient-to-r from-rose-500 to-amber-400'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-300'
                }`}
                style={{ width: `${state.health}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                <Smile className="w-3.5 h-3.5 text-amber-300" />
                Felicidad
              </span>
              <span className="font-display font-bold text-white tabular-nums">{state.happiness}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden border border-white/8">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  state.happiness < 25
                    ? 'bg-gradient-to-r from-rose-500 to-orange-400'
                    : 'bg-gradient-to-r from-cyan-400 to-amber-300'
                }`}
                style={{ width: `${state.happiness}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                <Brain className="w-3.5 h-3.5 text-cyan-300" />
                IQ Financiero
              </span>
              <span className="font-display font-bold text-cyan-300 tabular-nums">
                {state.financialIQ}/100
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden border border-white/8">
              <div
                className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-cyan-400 via-violet-400 to-amber-300"
                style={{ width: `${state.financialIQ}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Life & Growth Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {lifeActions.map((action) => {
          const canAfford = state.cash >= action.cost;
          const hasEnergy = state.energy >= action.energyCost;

          return (
            <div key={action.id} className="neo-card rounded-3xl p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-slate-950/75 border border-white/10 flex items-center justify-center text-2xl">
                      {action.emoji}
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold text-white">{action.title}</h3>
                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 mt-0.5">
                        {action.badge}
                      </span>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">{action.subtitle}</p>
              </div>

              <button
                type="button"
                disabled={busy || !canAfford || !hasEnergy}
                onClick={() => {
                  haptic('heavy');
                  onLifeAction(action.id);
                }}
                className={`mt-4 w-full py-2.5 rounded-2xl font-display font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  action.cashGain ? 'btn-game-cyan' : 'btn-game-emerald'
                }`}
              >
                <span>
                  {!hasEnergy
                    ? 'Sin energía'
                    : action.cost > 0
                      ? `Hacer · ${formatMoney(action.cost)}`
                      : `Cobrar +${formatMoney(action.cashGain ?? 0)}`}
                </span>
                {hasEnergy && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-slate-950/25 text-[10px]">
                    <Zap className="w-3 h-3 fill-current" />
                    {action.energyCost}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Bank Leverage Card */}
      <div className="neo-card rounded-3xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/15 border border-amber-300/30 flex items-center justify-center text-amber-300">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-white">
                Banco (Tasa actual {Math.round(financials.bankLoanMonthlyRate * 100)}%/mes)
              </h2>
              <p className="text-[11px] text-slate-400">
                Tasa variable por ciclo (8% Boom · 10% Exp. · 12% Inflación/Recesión). Amortiza en Balance.
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Línea disponible</div>
            <div className="font-display text-base font-bold text-amber-300 tabular-nums">
              {formatMoney(financials.availableCredit)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3">
          {LOAN_PRESETS.map((amount) => {
            const allowed = financials.availableCredit >= amount;
            const monthlyEst = Math.round(amount * financials.bankLoanMonthlyRate);
            return (
              <button
                key={amount}
                type="button"
                disabled={busy || !allowed}
                onClick={() => {
                  haptic('heavy');
                  onTakeLoan(amount);
                }}
                className="rounded-2xl p-3 text-left bg-slate-950/70 border border-white/10 hover:border-amber-400/45 transition disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <div className="font-display text-sm font-bold text-amber-300 tabular-nums">
                  +{formatMoney(amount)}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                  Interés ${monthlyEst}/mes
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
