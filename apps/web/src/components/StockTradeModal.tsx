import type { StockAsset } from '@cashflow/shared';
import { Landmark, Minus, Plus, X, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatMoney } from '../lib/format';
import { haptic } from '../lib/telegram';
import { GameDialog } from './GameDialog';
import { Sparkline } from './Sparkline';

interface StockTradeModalProps {
  stock: StockAsset | null;
  cash: number;
  availableCredit: number;
  bankLoanRate: number;
  busy: boolean;
  onClose: () => void;
  onBuy: (ticker: string, shares: number, useLoan: boolean) => void;
  onSell: (ticker: string, shares: number) => void;
}

export function StockTradeModal({
  stock,
  cash,
  availableCredit,
  bankLoanRate,
  busy,
  onClose,
  onBuy,
  onSell,
}: StockTradeModalProps) {
  const [mode, setMode] = useState<'buy' | 'sell'>('buy');
  const [qtyInput, setQtyInput] = useState('1');

  useEffect(() => {
    setMode('buy');
    setQtyInput('1');
  }, [stock?.ticker]);

  if (!stock) {
    return (
      <GameDialog open={false} onClose={onClose} labelledBy="stock-modal-title">
        <div />
      </GameDialog>
    );
  }

  const delta = stock.price - stock.prevPrice;
  const pct = stock.prevPrice > 0 ? (delta / stock.prevPrice) * 100 : 0;
  const isUp = delta >= 0;

  const maxCashShares = Math.floor(Math.max(0, cash) / stock.price);
  const maxCreditShares = Math.floor(Math.max(0, cash + availableCredit) / stock.price);
  const maxAllowed = mode === 'buy' ? maxCreditShares : stock.sharesOwned;

  const parsedQty = Number.parseInt(qtyInput, 10);
  const qty = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 0;
  const totalAmount = qty * stock.price;

  const needsLoan = mode === 'buy' && totalAmount > cash && qty > 0;
  const shortfall = needsLoan ? totalAmount - cash : 0;
  const loanNeeded = needsLoan ? Math.ceil(shortfall / 500) * 500 : 0;
  const ratePct = Math.round(bankLoanRate * 100);
  const loanMonthlyInterest = Math.round(loanNeeded * bankLoanRate);
  const exceedsCredit = needsLoan && loanNeeded > availableCredit;

  const canExecute =
    !busy &&
    qty > 0 &&
    (mode === 'sell' ? qty <= stock.sharesOwned : !exceedsCredit && totalAmount > 0);

  const unrealizedPnL =
    stock.sharesOwned > 0 ? Math.round((stock.price - stock.avgBuyPrice) * stock.sharesOwned) : 0;

  const setQtySafe = (n: number) => {
    setQtyInput(String(Math.max(1, Math.floor(n))));
  };

  return (
    <GameDialog open={Boolean(stock)} onClose={onClose} labelledBy="stock-modal-title">
      <div>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-900/90 border border-white/10 flex items-center justify-center text-2xl">
              {stock.emoji}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 id="stock-modal-title" className="font-display text-lg font-bold text-white">
                  {stock.ticker}
                </h1>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full tabular-nums ${
                    isUp ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {isUp ? '+' : ''}
                  {pct.toFixed(1)}%
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {stock.name} · {stock.sector}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-slate-950/60 border border-white/6 p-3.5 mb-3.5">
          <div className="flex items-baseline justify-between mb-2">
            <span className="font-display text-2xl font-bold text-white tabular-nums">
              {formatMoney(stock.price)}
            </span>
            {stock.monthlyDividendPerShare > 0 ? (
              <span className="text-xs text-emerald-300 font-semibold">
                Dividendo: ${stock.monthlyDividendPerShare.toFixed(2)}/mes
              </span>
            ) : (
              <span className="text-xs text-amber-300/85 font-semibold">
                {stock.isOpportunityStock ? 'Acción de oportunidad' : 'Sin dividendo · Crecimiento'}
              </span>
            )}
          </div>
          <Sparkline data={stock.history} positive={isUp} height={50} />
        </div>

        {stock.sharesOwned > 0 && (
          <div className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-white/4 border border-white/8 mb-3.5">
            <span className="text-slate-400">
              En cartera: <strong className="text-white">{stock.sharesOwned} acc.</strong> (prom.{' '}
              {formatMoney(stock.avgBuyPrice)})
            </span>
            <span
              className={`font-bold tabular-nums ${
                unrealizedPnL >= 0 ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {formatMoney(unrealizedPnL, true)}
            </span>
          </div>
        )}

        {/* Buy / Sell mode */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-950/80 border border-white/8 mb-3.5">
          <button
            type="button"
            onClick={() => {
              haptic('select');
              setMode('buy');
              setQtyInput('1');
            }}
            className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mode === 'buy'
                ? 'bg-emerald-400 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Comprar
          </button>
          <button
            type="button"
            onClick={() => {
              haptic('select');
              setMode('sell');
              setQtyInput(String(Math.max(1, stock.sharesOwned)));
            }}
            className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mode === 'sell'
                ? 'bg-amber-400 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Vender ({stock.sharesOwned})
          </button>
        </div>

        {/* Free Quantity Input + Stepper */}
        <div className="flex items-center gap-2 mb-2.5">
          <button
            type="button"
            onClick={() => {
              haptic('tap');
              setQtySafe(Math.max(1, qty - 1));
            }}
            aria-label="Restar 1 acción"
            className="w-11 h-11 rounded-xl btn-game-ghost flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
          >
            <Minus className="w-4 h-4" />
          </button>

          <div className="flex-1 relative">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={Math.max(1, maxAllowed)}
              value={qtyInput}
              onChange={(e) => setQtyInput(e.target.value.replace(/[^\d]/g, ''))}
              aria-label="Cantidad de acciones"
              className="w-full h-11 rounded-xl bg-slate-950/90 border border-white/15 focus:border-emerald-400/60 focus:outline-none text-center font-display text-lg font-bold text-white tabular-nums px-3"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-500 uppercase">
              acc.
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              haptic('tap');
              setQtySafe(qty + 1);
            }}
            aria-label="Sumar 1 acción"
            className="w-11 h-11 rounded-xl btn-game-ghost flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Slider up to full buying power (Cash + Credit) */}
        {maxAllowed > 1 && (
          <div className="mb-3 px-0.5">
            <input
              type="range"
              min={1}
              max={maxAllowed}
              value={Math.min(Math.max(1, qty), maxAllowed)}
              onChange={(e) => setQtyInput(e.target.value)}
              aria-label="Selector deslizante de acciones"
              className={`w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-900 ${
                needsLoan ? 'accent-amber-400' : 'accent-emerald-400'
              }`}
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1 tabular-nums">
              <span>1</span>
              {mode === 'buy' && maxCashShares > 0 && maxCashShares < maxCreditShares && (
                <span className="text-emerald-400/80">Efectivo: {maxCashShares}</span>
              )}
              <span className={mode === 'buy' && maxCreditShares > maxCashShares ? 'text-amber-300/85' : ''}>
                Máx: {maxAllowed}
              </span>
            </div>
          </div>
        )}

        {/* Quick Presets */}
        <div className="grid grid-cols-4 gap-1.5 mb-3.5">
          {mode === 'buy' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  haptic('tap');
                  setQtySafe(qty + 10);
                }}
                className="py-2 rounded-xl text-[11px] font-bold bg-slate-900/75 border border-white/8 text-slate-300 hover:text-white cursor-pointer"
              >
                +10
              </button>
              <button
                type="button"
                onClick={() => {
                  haptic('tap');
                  setQtySafe(qty + 50);
                }}
                className="py-2 rounded-xl text-[11px] font-bold bg-slate-900/75 border border-white/8 text-slate-300 hover:text-white cursor-pointer"
              >
                +50
              </button>
              <button
                type="button"
                disabled={maxCashShares <= 0}
                onClick={() => {
                  haptic('tap');
                  setQtySafe(maxCashShares);
                }}
                className="py-2 rounded-xl text-[11px] font-bold bg-emerald-500/12 border border-emerald-400/25 text-emerald-300 disabled:opacity-35 cursor-pointer"
              >
                Cash ({maxCashShares})
              </button>
              <button
                type="button"
                disabled={maxCreditShares <= 0}
                onClick={() => {
                  haptic('tap');
                  setQtySafe(maxCreditShares);
                }}
                className="py-2 rounded-xl text-[11px] font-bold bg-amber-400/15 border border-amber-300/35 text-amber-200 disabled:opacity-35 cursor-pointer"
              >
                ⚡Crédito ({maxCreditShares})
              </button>
            </>
          ) : (
            <>
              {[0.25, 0.5, 0.75, 1].map((frac) => {
                const target = Math.max(1, Math.floor(stock.sharesOwned * frac));
                return (
                  <button
                    key={frac}
                    type="button"
                    disabled={stock.sharesOwned <= 0}
                    onClick={() => {
                      haptic('tap');
                      setQtySafe(target);
                    }}
                    className="py-2 rounded-xl text-[11px] font-bold bg-slate-900/75 border border-white/8 text-amber-200 disabled:opacity-35 cursor-pointer"
                  >
                    {Math.round(frac * 100)}%
                  </button>
                );
              })}
            </>
          )}
        </div>

        {/* Tempting Inline Credit Banner when exceeding cash */}
        {needsLoan && !exceedsCredit && (
          <div className="rounded-2xl bg-amber-400/12 border border-amber-300/35 p-3 mb-3.5 flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-400/20 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
              <Landmark className="w-4 h-4" />
            </div>
            <div className="text-xs leading-snug">
              <div className="font-display font-bold text-amber-200">
                ⚡ Crédito instantáneo disponible ({ratePct}%/mes)
              </div>
              <p className="text-amber-100/80 mt-0.5 tabular-nums">
                Te faltan <strong>{formatMoney(shortfall)}</strong>. El banco financia{' '}
                <strong>+{formatMoney(loanNeeded)}</strong> al instante (interés{' '}
                <strong>{formatMoney(loanMonthlyInterest)}/mes</strong>).
              </p>
            </div>
          </div>
        )}

        {exceedsCredit && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-400/35 p-3 mb-3.5 text-xs text-rose-200">
            Supera tu poder de compra máximo ({formatMoney(cash)} efectivo +{' '}
            {formatMoney(availableCredit)} crédito). Máximo posible: <strong>{maxCreditShares} acc.</strong>
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-slate-400 mb-3.5 px-1 tabular-nums">
          <span>
            {mode === 'buy'
              ? `Efectivo: ${formatMoney(cash)} · Crédito: ${formatMoney(availableCredit)}`
              : `Disponibles: ${stock.sharesOwned} acc.`}
          </span>
          <span className="font-bold text-white">Total {formatMoney(totalAmount)}</span>
        </div>

        <button
          type="button"
          disabled={!canExecute}
          onClick={() => {
            haptic('heavy');
            if (mode === 'buy') onBuy(stock.ticker, qty, needsLoan);
            else onSell(stock.ticker, qty);
          }}
          className={`w-full py-3.5 rounded-2xl font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            mode === 'sell'
              ? 'btn-game-amber'
              : needsLoan
                ? 'btn-game-amber'
                : 'btn-game-emerald'
          }`}
        >
          {mode === 'sell' ? (
            `Vender ${qty} ${stock.ticker} · +${formatMoney(totalAmount)}`
          ) : needsLoan ? (
            <>
              <Zap className="w-4 h-4 fill-current" />
              <span>
                Financiar {qty} {stock.ticker} ({ratePct}%/mes)
              </span>
            </>
          ) : (
            `Comprar ${qty} ${stock.ticker} · ${formatMoney(totalAmount)}`
          )}
        </button>
      </div>
    </GameDialog>
  );
}
