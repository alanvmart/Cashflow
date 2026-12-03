import type { FinancialSummary, GameState } from '@cashflow/shared';
import { CreditCard, Layers, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatMoney } from '../../lib/format';
import { haptic } from '../../lib/telegram';
import { CashflowDiagram } from '../CashflowDiagram';

interface BalanceTabProps {
  state: GameState;
  financials: FinancialSummary;
  busy: boolean;
  onSellAsset: (assetId: string) => void;
  onRepayLoan: (loanId: string, amount: number) => void;
}

export function BalanceTab({
  state,
  financials,
  busy,
  onSellAsset,
  onRepayLoan,
}: BalanceTabProps) {
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);

  const passiveShare =
    financials.totalIncome > 0
      ? Math.round((financials.totalPassiveIncome / financials.totalIncome) * 100)
      : 0;

  return (
    <div className="space-y-4">
      {/* Animated Rich Dad 4-Quadrant Flow Diagram */}
      <CashflowDiagram state={state} financials={financials} />

      {/* Rich Dad Cashflow Statement */}
      <div className="neo-card rounded-3xl p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-sm font-bold text-white">Estado de Flujo Mensual</h2>
          <div className="flex items-center gap-2">
            {state.childrenCount > 0 && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-200 border border-violet-400/25">
                👶 {state.childrenCount} {state.childrenCount === 1 ? 'hijo' : 'hijos'}
              </span>
            )}
            <span className="text-xs font-bold text-emerald-300 tabular-nums">
              {passiveShare}% pasivo
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl bg-emerald-500/8 border border-emerald-400/20 p-3.5 space-y-2">
            <div className="font-display font-bold text-emerald-300 uppercase tracking-wider text-[11px]">
              Ingresos (+{formatMoney(financials.totalIncome)})
            </div>
            <div className="flex justify-between text-slate-300">
              <span>
                Salario {state.layoffMonthsRemaining > 0 ? '(Desempleo 35%)' : `(${state.professionName})`}
              </span>
              <span className="font-semibold tabular-nums">{formatMoney(financials.effectiveSalary)}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Rentas y Negocios</span>
              <span className="font-semibold text-emerald-300 tabular-nums">
                +{formatMoney(financials.assetPassiveIncome)}
              </span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Dividendos de Bolsa</span>
              <span className="font-semibold text-cyan-300 tabular-nums">
                +{formatMoney(financials.dividendIncome)}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-rose-500/8 border border-rose-400/20 p-3.5 space-y-2">
            <div className="font-display font-bold text-rose-300 uppercase tracking-wider text-[11px]">
              Gastos (-{formatMoney(financials.totalExpenses)})
            </div>
            <div className="flex justify-between text-slate-300">
              <span>
                Costo de vida {state.macroCycle.id === 'inflation' ? '(🔥 +8% infl.)' : 'fijo'}
              </span>
              <span className="font-semibold tabular-nums">
                {formatMoney(financials.effectiveFixedExpenses)}
              </span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Cuotas y pasivos</span>
              <span className="font-semibold text-rose-300 tabular-nums">
                {formatMoney(financials.debtPayments)}
              </span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>
                Impuestos ({state.hasLLC ? '🏛️ LLC 4% pasivo' : '15% pasivo'})
              </span>
              <span className="font-semibold text-amber-300 tabular-nums">
                {formatMoney(financials.totalTaxes)}
              </span>
            </div>
            <div className="pt-1.5 border-t border-white/8 flex justify-between font-bold text-white">
              <span>Flujo neto disponible</span>
              <span
                className={
                  financials.monthlyCashflow >= 0
                    ? 'text-emerald-300 tabular-nums'
                    : 'text-rose-300 tabular-nums'
                }
              >
                {formatMoney(financials.monthlyCashflow, true)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Owned Assets */}
      <div className="neo-card rounded-3xl p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-3">
          <Layers className="w-4 h-4 text-emerald-300" />
          <h2 className="font-display text-sm font-bold text-white">
            Mis Activos ({state.ownedAssets.length})
          </h2>
        </div>

        {state.ownedAssets.length === 0 ? (
          <div className="rounded-2xl bg-slate-950/55 border border-dashed border-white/10 p-5 text-center text-xs text-slate-400">
            Aún no posees inmuebles ni negocios. Compra tu primer activo en la pestaña{' '}
            <strong className="text-white">Mercado</strong>.
          </div>
        ) : (
          <div className="space-y-2.5">
            {state.ownedAssets.map((asset) => {
              const equity = Math.max(0, asset.currentValue - asset.mortgageRemaining);
              const confirming = confirmSellId === asset.id;
              const isTrap = asset.monthlyCashflow < 0;

              return (
                <div
                  key={asset.id}
                  className={`rounded-2xl bg-slate-950/65 border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isTrap ? 'border-rose-500/35' : 'border-white/8'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-slate-900 border border-white/10 flex items-center justify-center text-2xl shrink-0">
                      {asset.emoji}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display text-sm font-bold text-white truncate">
                          {asset.title}
                        </span>
                        {isTrap && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300">
                            Pasivo disfrazado
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5 tabular-nums">
                        <span className={`font-semibold ${isTrap ? 'text-rose-400' : 'text-emerald-300'}`}>
                          {formatMoney(asset.monthlyCashflow, true)}/mes
                        </span>
                        <span>Valor {formatMoney(asset.currentValue)}</span>
                        <span>Neto venta {formatMoney(equity)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {confirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmSellId(null)}
                          className="px-3 py-2 rounded-xl btn-game-ghost text-xs font-semibold text-slate-300 cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            haptic('heavy');
                            setConfirmSellId(null);
                            onSellAsset(asset.id);
                          }}
                          className="px-3 py-2 rounded-xl btn-game-amber text-xs font-bold cursor-pointer"
                        >
                          Confirmar +{formatMoney(equity)}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          haptic('tap');
                          setConfirmSellId(asset.id);
                        }}
                        className="px-3 py-2 rounded-xl btn-game-ghost text-xs font-semibold text-slate-300 hover:text-amber-300 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Vender
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Liabilities / Loans */}
      <div className="neo-card rounded-3xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-rose-300" />
            <h2 className="font-display text-sm font-bold text-white">
              Mis Deudas ({state.loans.length})
            </h2>
          </div>
          <span className="text-[10px] text-slate-400">Amortiza capital para bajar cuotas</span>
        </div>

        {state.loans.length === 0 ? (
          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/25 p-4 text-center text-xs font-semibold text-emerald-300">
            ✨ ¡Libre de deudas bancarias y caprichos! Todo tu flujo te pertenece.
          </div>
        ) : (
          <div className="space-y-2.5">
            {state.loans.map((loan) => {
              const payChunk = Math.min(500, loan.principal);
              const canPayChunk = state.cash >= payChunk;
              const canPayAll = state.cash >= loan.principal;

              return (
                <div
                  key={loan.id}
                  className="rounded-2xl bg-slate-950/65 border border-rose-400/15 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-white">{loan.label}</span>
                      {loan.kind === 'doodad' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300">
                          Deuda Mala
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
                      Capital: <strong className="text-rose-300">{formatMoney(loan.principal)}</strong>
                      <span className="mx-2 text-slate-600">·</span>
                      Cuota: <strong className="text-slate-200">{formatMoney(loan.monthlyPayment)}/mes</strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {loan.principal > 500 && (
                      <button
                        type="button"
                        disabled={busy || !canPayChunk}
                        onClick={() => {
                          haptic('tap');
                          onRepayLoan(loan.id, payChunk);
                        }}
                        className="px-3 py-2 rounded-xl btn-game-ghost text-xs font-bold text-slate-200 disabled:opacity-40 cursor-pointer"
                      >
                        Pagar -$500
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy || !canPayAll}
                      onClick={() => {
                        haptic('success');
                        onRepayLoan(loan.id, loan.principal);
                      }}
                      className="px-3.5 py-2 rounded-xl btn-game-emerald text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Liquidar ({formatMoney(loan.principal)})
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
