import type { FinancialSummary, GameState } from '@cashflow/shared';
import { formatMoney } from '../lib/format';

interface CashflowDiagramProps {
  state: GameState;
  financials: FinancialSummary;
}

function getPatternBadge(state: GameState, fin: FinancialSummary): { label: string; cls: string } {
  if (fin.freedomProgress >= 100) {
    return {
      label: '👑 Patrón Libertad Financiera',
      cls: 'bg-amber-400/20 text-amber-200 border-amber-300/40',
    };
  }
  if (fin.freedomProgress >= 40) {
    return {
      label: '🚀 Patrón Padre Rico',
      cls: 'bg-emerald-500/18 text-emerald-200 border-emerald-400/35',
    };
  }
  if (fin.totalPassiveIncome > 0) {
    return {
      label: '🌱 Transición a Inversor',
      cls: 'bg-cyan-500/18 text-cyan-200 border-cyan-400/35',
    };
  }
  return {
    label: '⚙️ Patrón Carrera de Ratas',
    cls: 'bg-rose-500/16 text-rose-200 border-rose-400/35',
  };
}

export function CashflowDiagram({ state, financials }: CashflowDiagramProps) {
  const pattern = getPatternBadge(state, financials);
  const hasAssetsFlow = financials.totalPassiveIncome > 0;
  const hasDebtDrain = financials.debtPayments > 0;

  return (
    <div className="neo-card rounded-3xl p-4 sm:p-5 overflow-hidden">
      <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
        <div>
          <h2 className="font-display text-sm font-bold text-white">
            Mapa de Flujo de Dinero (Padre Rico)
          </h2>
          <p className="text-[11px] text-slate-400">
            Los activos inyectan dinero a tus ingresos; los pasivos drenan hacia gastos
          </p>
        </div>
        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${pattern.cls}`}>
          {pattern.label}
        </span>
      </div>

      {/* Top Row: INGRESOS & GASTOS */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/25 p-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            Ingresos / mes
          </div>
          <div className="font-display text-lg font-bold text-white mt-0.5 tabular-nums">
            +{formatMoney(financials.totalIncome)}
          </div>
          <div className="text-[11px] text-slate-300 mt-1 space-y-0.5 tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-400">Salario</span>
              <span>{formatMoney(financials.effectiveSalary)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-emerald-300">Pasivo neto</span>
              <span className="text-emerald-300 font-bold">
                +{formatMoney(financials.netPassiveIncome)}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-rose-500/10 border border-rose-400/25 p-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
            Gastos / mes
          </div>
          <div className="font-display text-lg font-bold text-white mt-0.5 tabular-nums">
            -{formatMoney(financials.totalExpenses)}
          </div>
          <div className="text-[11px] text-slate-300 mt-1 space-y-0.5 tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-400">Vida + Deuda</span>
              <span>{formatMoney(financials.effectiveFixedExpenses + financials.debtPayments)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-amber-300">Impuestos</span>
              <span className="text-amber-300 font-semibold">{formatMoney(financials.totalTaxes)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Animated SVG Flow Pipes connecting Bottom (Assets/Liabilities) -> Top (Income/Expenses) */}
      <div className="grid grid-cols-2 gap-3 my-1" aria-hidden="true">
        <div className="flex flex-col items-center">
          <svg width="64" height="34" viewBox="0 0 64 34" className="overflow-visible">
            <path
              d="M32 32 L32 4"
              stroke={hasAssetsFlow ? '#34d399' : '#334155'}
              strokeWidth={hasAssetsFlow ? '3.5' : '2'}
              strokeLinecap="round"
              className={hasAssetsFlow ? 'flow-pipe-animate' : ''}
            />
            <polygon
              points="32,0 26,9 38,9"
              fill={hasAssetsFlow ? '#34d399' : '#475569'}
            />
          </svg>
        </div>

        <div className="flex flex-col items-center">
          <svg width="64" height="34" viewBox="0 0 64 34" className="overflow-visible">
            <path
              d="M32 32 L32 4"
              stroke={hasDebtDrain ? '#fb7185' : '#10b981'}
              strokeWidth={hasDebtDrain ? '3.2' : '2'}
              strokeLinecap="round"
              className={hasDebtDrain ? 'flow-pipe-animate' : ''}
            />
            <polygon
              points="32,0 26,9 38,9"
              fill={hasDebtDrain ? '#fb7185' : '#10b981'}
            />
          </svg>
        </div>
      </div>

      {/* Bottom Row: ACTIVOS & PASIVOS */}
      <div className="grid grid-cols-2 gap-3">
        <div
          className={`rounded-2xl p-3 border ${
            hasAssetsFlow
              ? 'bg-emerald-500/12 border-emerald-400/35 shadow-[0_0_24px_rgba(16,185,129,0.12)]'
              : 'bg-slate-950/65 border-white/10'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              Activos
            </span>
            {state.hasLLC && (
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200">
                🏛️ LLC
              </span>
            )}
          </div>
          <div className="font-display text-base font-bold text-white mt-0.5 tabular-nums">
            {formatMoney(financials.stocksValue + financials.realAssetsEquity)}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">
            {hasAssetsFlow
              ? `Generan +${formatMoney(financials.totalPassiveIncome)}/mes`
              : 'Compra activos en Mercado para encender tu flujo'}
          </div>
        </div>

        <div
          className={`rounded-2xl p-3 border ${
            hasDebtDrain
              ? 'bg-rose-500/12 border-rose-400/35'
              : 'bg-emerald-500/8 border-emerald-400/25'
          }`}
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
            Pasivos / Deudas
          </div>
          <div className="font-display text-base font-bold text-white mt-0.5 tabular-nums">
            {formatMoney(financials.totalDebt)}
          </div>
          <div className="text-[10px] mt-1">
            {hasDebtDrain ? (
              <span className="text-rose-300">
                Drenan -{formatMoney(financials.debtPayments)}/mes
              </span>
            ) : (
              <span className="text-emerald-300 font-semibold">✨ ¡Cero fugas de deuda!</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
