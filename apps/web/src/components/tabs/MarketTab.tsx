import type { FinancialSummary, GameState, MarketDeal, StockAsset } from '@cashflow/shared';
import { motion } from 'framer-motion';
import { AlertOctagon, Building2, TrendingUp, Zap } from 'lucide-react';
import { useState } from 'react';
import { formatMoney } from '../../lib/format';
import { haptic } from '../../lib/telegram';
import { Sparkline } from '../Sparkline';

interface MarketTabProps {
  state: GameState;
  financials: FinancialSummary;
  busy: boolean;
  onBuyDeal: (dealId: string, useLoan?: boolean) => void;
  onSelectStock: (stock: StockAsset) => void;
}

const RARITY_BADGE: Record<MarketDeal['rarity'], { label: string; cls: string; card: string }> = {
  common: {
    label: 'Estándar',
    cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
    card: 'neo-card',
  },
  rare: {
    label: 'Destacada',
    cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
    card: 'neo-card-rare',
  },
  epic: {
    label: 'Épica',
    cls: 'bg-amber-400/18 text-amber-300 border-amber-300/35',
    card: 'neo-card-epic',
  },
};

export function MarketTab({ state, financials, busy, onBuyDeal, onSelectStock }: MarketTabProps) {
  const [subTab, setSubTab] = useState<'deals' | 'stocks'>('deals');
  const hasTrapRadar = state.financialIQ >= 35;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl neo-card">
        <button
          type="button"
          onClick={() => {
            haptic('select');
            setSubTab('deals');
          }}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            subTab === 'deals'
              ? 'bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Oportunidades ({state.availableDeals.length})
        </button>

        <button
          type="button"
          onClick={() => {
            haptic('select');
            setSubTab('stocks');
          }}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            subTab === 'stocks'
              ? 'bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Bolsa ({state.stocks.length})
        </button>
      </div>

      {subTab === 'deals' ? (
        state.availableDeals.length === 0 ? (
          <div className="neo-card rounded-3xl p-8 text-center">
            <div className="text-3xl mb-2">🤝</div>
            <h3 className="font-display text-base font-bold text-white">Cerraste todas las ofertas del mes</h3>
            <p className="text-xs text-slate-400 mt-1">
              Avanza al siguiente mes para descubrir nuevas propiedades y negocios.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {state.availableDeals.map((deal) => {
              const rarity = RARITY_BADGE[deal.rarity];
              const canAfford = state.cash >= deal.downPayment;
              const shortfall = Math.max(0, deal.downPayment - state.cash);
              const neededLoan = shortfall > 0 ? Math.ceil(shortfall / 500) * 500 : 0;
              const canFinance = !canAfford && neededLoan > 0 && neededLoan <= financials.availableCredit;
              const loanMonthly = Math.round(neededLoan * financials.bankLoanMonthlyRate);
              const ratePct = Math.round(financials.bankLoanMonthlyRate * 100);
              const hasEnergy = state.energy >= deal.energyCost;
              const isNegative = deal.monthlyCashflow < 0;
              const annualRoi = Math.round(((deal.monthlyCashflow * 12) / Math.max(1, deal.downPayment)) * 100);

              return (
                <motion.div
                  key={deal.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`${
                    isNegative && hasTrapRadar
                      ? 'neo-card border-rose-500/45 shadow-[0_0_24px_rgba(244,63,94,0.14)]'
                      : rarity.card
                  } rounded-3xl p-4 flex flex-col justify-between`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-slate-950/75 border border-white/10 flex items-center justify-center text-2xl shrink-0">
                          {deal.emoji}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${rarity.cls}`}
                            >
                              {rarity.label}
                            </span>
                            {isNegative && hasTrapRadar ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-200 bg-rose-500/20 border border-rose-400/35 px-2 py-0.5 rounded-md">
                                <AlertOctagon className="w-3 h-3" />
                                Pasivo Trampa (IQ)
                              </span>
                            ) : (
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                  annualRoi >= 0
                                    ? 'text-emerald-300 bg-emerald-500/10'
                                    : 'text-rose-300 bg-rose-500/12'
                                }`}
                              >
                                ROI {annualRoi}%/año
                              </span>
                            )}
                            {!isNegative && financials.iqDiscountPct > 0 && (
                              <span className="text-[10px] font-bold text-cyan-300 bg-cyan-500/12 px-1.5 py-0.5 rounded-md">
                                -{financials.iqDiscountPct}% IQ
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-base font-bold text-white mt-1 leading-tight">
                            {deal.title}
                          </h3>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 mt-2.5">{deal.subtitle}</p>

                    <div className="grid grid-cols-3 gap-2 my-3.5 text-center">
                      <div className="rounded-xl bg-slate-950/65 border border-white/6 p-2">
                        <div className="text-[10px] text-slate-400">Enganche</div>
                        <div className="font-display text-sm font-bold text-amber-300 tabular-nums">
                          {formatMoney(deal.downPayment)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-950/65 border border-white/6 p-2">
                        <div className="text-[10px] text-slate-400">Flujo/mes</div>
                        <div
                          className={`font-display text-sm font-bold tabular-nums ${
                            isNegative ? 'text-rose-400' : 'text-emerald-300'
                          }`}
                        >
                          {formatMoney(deal.monthlyCashflow, true)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-950/65 border border-white/6 p-2">
                        <div className="text-[10px] text-slate-400">Valor total</div>
                        <div className="font-display text-sm font-bold text-slate-200 tabular-nums">
                          {formatMoney(deal.cost)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={busy || (!canAfford && !canFinance) || !hasEnergy}
                    onClick={() => {
                      haptic('heavy');
                      onBuyDeal(deal.id, canFinance);
                    }}
                    className={`w-full py-3 rounded-2xl font-display font-bold text-xs flex flex-col items-center justify-center gap-0.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      !hasEnergy || (!canAfford && !canFinance)
                        ? 'btn-game-ghost text-slate-400'
                        : canFinance || isNegative
                          ? 'btn-game-amber'
                          : 'btn-game-emerald'
                    }`}
                  >
                    {!hasEnergy ? (
                      'Sin energía este mes'
                    ) : canFinance ? (
                      <>
                        <span className="flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5 fill-current" />
                          <span>
                            Financiar faltante (+{formatMoney(neededLoan)} al {ratePct}%/mes)
                          </span>
                        </span>
                        <span className="text-[10px] opacity-80 font-semibold tabular-nums">
                          Interés +{formatMoney(loanMonthly)}/mes · Usa {deal.energyCost}⚡
                        </span>
                      </>
                    ) : !canAfford ? (
                      `Faltan ${formatMoney(shortfall)} (excede tu crédito)`
                    ) : (
                      <span className="flex items-center gap-2">
                        <span>
                          {isNegative ? 'Comprar igualmente' : 'Invertir'} {formatMoney(deal.downPayment)}
                        </span>
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-slate-950/25 text-[11px]">
                          <Zap className="w-3 h-3 fill-current" />
                          {deal.energyCost}
                        </span>
                      </span>
                    )}
                  </button>
                </motion.div>
              );
            })}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {state.stocks.map((stock) => {
            const delta = stock.price - stock.prevPrice;
            const pct = stock.prevPrice > 0 ? (delta / stock.prevPrice) * 100 : 0;
            const isUp = delta >= 0;
            const isFireSale = stock.isOpportunityStock && stock.price <= stock.basePrice * 0.55;

            return (
              <motion.button
                key={stock.ticker}
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => {
                  haptic('tap');
                  onSelectStock(stock);
                }}
                className={`rounded-3xl p-4 text-left transition cursor-pointer ${
                  isFireSale
                    ? 'neo-card-epic hover:brightness-110'
                    : 'neo-card hover:border-cyan-400/40'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-slate-950/75 border border-white/10 flex items-center justify-center text-xl shrink-0">
                      {stock.emoji}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-display text-sm font-bold text-white">{stock.ticker}</span>
                        {isFireSale && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/40">
                            🔥 ¡Rebaja!
                          </span>
                        )}
                        {stock.sharesOwned > 0 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/18 text-cyan-200 border border-cyan-400/25">
                            {stock.sharesOwned} acc.
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 truncate">{stock.name}</div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-display text-base font-bold text-white tabular-nums">
                      {formatMoney(stock.price)}
                    </div>
                    <span
                      className={`inline-block text-[11px] font-bold tabular-nums ${
                        isUp ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {isUp ? '+' : ''}
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex items-end justify-between gap-3">
                  <div className="w-36">
                    <Sparkline data={stock.history} positive={isUp} height={36} />
                  </div>
                  <div className="text-right">
                    {stock.monthlyDividendPerShare > 0 ? (
                      <div className="text-[11px] font-semibold text-emerald-300">
                        +${stock.monthlyDividendPerShare.toFixed(2)}/mes div.
                      </div>
                    ) : stock.isOpportunityStock ? (
                      <div className="text-[11px] text-amber-300/90 font-semibold">
                        Oportunidad 3x–5x
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-500">Alto crecimiento</div>
                    )}
                    <div className="text-[10px] text-cyan-300 font-semibold mt-0.5">Operar →</div>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
}
