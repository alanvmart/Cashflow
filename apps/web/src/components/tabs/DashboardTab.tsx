import type { DailyPulseResponse, FinancialSummary, GameState } from '@cashflow/shared';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Brain,
  Briefcase,
  CheckCircle2,
  Circle,
  Flame,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { formatMoney } from '../../lib/format';
import { haptic } from '../../lib/telegram';
import { AnimatedNumber } from '../AnimatedNumber';
import { FreedomGauge } from '../FreedomGauge';
import { Sparkline } from '../Sparkline';

interface DashboardTabProps {
  state: GameState;
  financials: FinancialSummary;
  daily: DailyPulseResponse | null;
  onOpenDaily: () => void;
  onNavigate: (tab: 'market' | 'balance' | 'life') => void;
}

const CYCLE_STYLE = {
  expansion: 'bg-emerald-500/12 border-emerald-400/25 text-emerald-200',
  boom: 'bg-amber-400/14 border-amber-300/35 text-amber-200',
  inflation: 'bg-orange-500/14 border-orange-400/35 text-orange-200',
  recession: 'bg-cyan-500/14 border-cyan-400/35 text-cyan-200',
};

export function DashboardTab({
  state,
  financials,
  daily,
  onOpenDaily,
  onNavigate,
}: DashboardTabProps) {
  const netWorthSeries = state.history.map((h) => h.netWorth);
  const netWorthUp =
    netWorthSeries.length < 2 || netWorthSeries[netWorthSeries.length - 1] >= netWorthSeries[0];
  const lowVitals = state.health < 30 || state.happiness < 25;
  const incompleteMissions = financials.missions.filter((m) => !m.completed).length;
  const freedomExpenses = Math.max(1, financials.totalExpenses - financials.totalTaxes);
  const reserveColor =
    financials.emergencyMonths >= 3
      ? 'text-emerald-300'
      : financials.emergencyMonths >= 1.2
        ? 'text-amber-300'
        : 'text-rose-300';

  return (
    <div className="space-y-4">
      {/* Daily Pulse Retention Banner */}
      {daily && (
        <button
          type="button"
          onClick={() => {
            haptic('tap');
            onOpenDaily();
          }}
          className={`w-full text-left rounded-2xl px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer ${
            daily.profile.todayAnswered
              ? 'neo-card border-emerald-400/25 hover:border-emerald-400/45'
              : 'neo-card-epic hover:brightness-110'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 relative ${
                daily.profile.todayAnswered
                  ? 'bg-emerald-500/15 border border-emerald-400/30'
                  : 'bg-amber-400/20 border border-amber-300/40'
              }`}
            >
              {daily.challenge.emoji}
              {!daily.profile.todayAnswered && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-300 animate-ping" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display text-xs font-bold text-white">
                  {daily.profile.todayAnswered
                    ? 'Pulso Diario completado ✅'
                    : `🔥 Pulso Diario: ${daily.challenge.title}`}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/18 text-amber-200 tabular-nums">
                  🔥 {daily.profile.currentStreak}d
                </span>
              </div>
              <p className="text-[11px] text-slate-300/85 truncate mt-0.5">
                {daily.profile.todayAnswered
                  ? `Racha activa · ${daily.profile.totalXP} XP · Toca para ver la lección`
                  : `Reto de 60s · Gana +${formatMoney(daily.challenge.rewardCash)} y +${daily.challenge.rewardIQ} IQ hoy`}
              </p>
            </div>
          </div>
          <span
            className={`text-xs font-bold shrink-0 ${
              daily.profile.todayAnswered ? 'text-emerald-300' : 'text-amber-300'
            }`}
          >
            {daily.profile.todayAnswered ? 'Ver →' : 'Jugar →'}
          </span>
        </button>
      )}

      {/* Macro Cycle Status Bar */}
      <div className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 ${CYCLE_STYLE[state.macroCycle.id]}`}>
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-2xl shrink-0">{state.macroCycle.emoji}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display text-xs font-bold uppercase tracking-wider">
                Ciclo: {state.macroCycle.label}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/25 font-semibold">
                {state.macroCycle.monthsLeft} {state.macroCycle.monthsLeft === 1 ? 'mes' : 'meses'}
              </span>
            </div>
            <p className="text-[11px] opacity-85 mt-0.5 leading-snug">{state.macroCycle.description}</p>
          </div>
        </div>
      </div>

      {/* Layoff Alert */}
      {state.layoffMonthsRemaining > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-rose-500/16 border border-rose-400/40 px-4 py-3 flex items-center gap-3"
        >
          <div className="w-9 h-9 rounded-xl bg-rose-500/20 flex items-center justify-center text-rose-300 shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-rose-200">
              Despido activo ({state.layoffMonthsRemaining} {state.layoffMonthsRemaining === 1 ? 'mes' : 'meses'} restante)
            </div>
            <p className="text-[11px] text-rose-300/90">
              Estás cobrando solo el 35% de tu salario ({formatMoney(financials.effectiveSalary)}/mes). Apóyate en tu reserva y pasivos.
            </p>
          </div>
        </motion.div>
      )}

      {lowVitals && (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => {
            haptic('tap');
            onNavigate('life');
          }}
          className="w-full text-left rounded-2xl bg-rose-500/14 border border-rose-400/35 px-4 py-3 flex items-center gap-3 cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-rose-500/20 flex items-center justify-center text-rose-300 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-rose-200">¡Alerta de Burnout!</div>
            <p className="text-[11px] text-rose-300/85">
              Tu salud ({state.health}%) o ánimo ({state.happiness}%) están bajos. Recupérate en Vida para evitar multas médicas.
            </p>
          </div>
        </motion.button>
      )}

      {/* Rich Dad Mentor Tip */}
      {state.lastMentorTip && (
        <div className="neo-card rounded-2xl px-4 py-3 border-amber-400/25 flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-300/30 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
            <Brain className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Nota del Mentor
              </span>
              <span className="text-[10px] font-bold text-cyan-300 tabular-nums">
                IQ {state.financialIQ}/100 · -{financials.iqDiscountPct}% enganches
              </span>
            </div>
            <p className="text-xs text-slate-200 mt-0.5 leading-relaxed">{state.lastMentorTip}</p>
          </div>
        </div>
      )}

      {/* Novice Missions Onboarding Checklist (hides automatically once all 3 done!) */}
      {incompleteMissions > 0 && (
        <div className="neo-card-rare rounded-2xl p-3.5 sm:p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-cyan-200">
              🎯 Misiones de Inicio ({3 - incompleteMissions}/3)
            </span>
            <span className="text-[10px] text-slate-400">Recompensas automáticas</span>
          </div>
          <div className="space-y-1.5">
            {financials.missions.map((m) => (
              <div
                key={m.id}
                className={`flex items-center justify-between gap-2 text-xs rounded-xl px-2.5 py-1.5 ${
                  m.completed ? 'bg-emerald-500/12 text-emerald-200' : 'bg-slate-950/55 text-slate-300'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {m.completed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                  <span className={m.completed ? 'line-through opacity-75 truncate' : 'truncate'}>
                    {m.title}
                  </span>
                </span>
                <span className="text-[10px] font-bold text-amber-300 shrink-0">{m.rewardLabel}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Freedom Hero */}
      <div className="neo-card rounded-3xl p-5 lg:hidden">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-3 min-w-0 flex-1">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Flujo de Caja Mensual
              </span>
              <div
                className={`font-display text-2xl font-bold mt-0.5 ${
                  financials.monthlyCashflow >= 0 ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                <AnimatedNumber value={financials.monthlyCashflow} signed />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-slate-950/60 border border-white/6 px-2.5 py-2">
                <div className="text-[10px] text-slate-400">Fondo Emerg.</div>
                <div className={`font-display text-sm font-bold tabular-nums ${reserveColor}`}>
                  {financials.emergencyMonths} meses
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/60 border border-white/6 px-2.5 py-2">
                <div className="text-[10px] text-slate-400">Pasivos/mes</div>
                <div className="font-display text-sm font-bold text-cyan-300 tabular-nums">
                  +{formatMoney(financials.totalPassiveIncome)}
                </div>
              </div>
            </div>
          </div>

          <FreedomGauge
            progress={financials.freedomProgress}
            passiveIncome={financials.netPassiveIncome}
            totalExpenses={freedomExpenses}
            compact
          />
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="neo-card rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-medium">
            <span>Ingresos Totales</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="font-display text-lg font-bold text-white mt-1 tabular-nums">
            {formatMoney(financials.totalIncome)}
          </div>
          <div className="text-[11px] text-emerald-300/90 mt-0.5 tabular-nums">
            Pasivo {formatMoney(financials.totalPassiveIncome)}
          </div>
        </div>

        <div className="neo-card rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-medium">
            <span>Gastos Totales</span>
            <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="font-display text-lg font-bold text-white mt-1 tabular-nums">
            {formatMoney(financials.totalExpenses)}
          </div>
          <div className="text-[11px] text-rose-300/90 mt-0.5 tabular-nums">
            Deudas/fugas {formatMoney(financials.debtPayments)}/mes
          </div>
        </div>

        <div className="neo-card rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-medium">
            <span>Fondo Emergencia</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className={`font-display text-lg font-bold mt-1 tabular-nums ${reserveColor}`}>
            {financials.emergencyMonths} meses
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Meta ideal: 3+ meses</div>
        </div>

        <div className="neo-card rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-medium">
            <span>Portafolio</span>
            <Wallet className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="font-display text-lg font-bold text-white mt-1 tabular-nums">
            {formatMoney(financials.stocksValue + financials.realAssetsEquity)}
          </div>
          <div className="text-[11px] text-amber-300/90 mt-0.5 tabular-nums">
            {state.ownedAssets.length} activos · {formatMoney(financials.stocksValue)} bolsa
          </div>
        </div>
      </div>

      {/* Net Worth Curve + Last Month Settlement */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="neo-card rounded-3xl p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-sm font-bold text-white">Evolución de Patrimonio</h2>
              <p className="text-[11px] text-slate-400">Historial mes a mes</p>
            </div>
            <span className="font-display text-base font-bold text-emerald-300 tabular-nums">
              {formatMoney(financials.netWorth)}
            </span>
          </div>

          {netWorthSeries.length >= 2 ? (
            <Sparkline data={netWorthSeries} positive={netWorthUp} height={72} />
          ) : (
            <div className="h-[72px] rounded-2xl bg-slate-950/50 border border-dashed border-white/10 flex items-center justify-center text-xs text-slate-500">
              Avanza tu primer mes para ver tu curva de riqueza
            </div>
          )}
        </div>

        <div className="neo-card rounded-3xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-display text-sm font-bold text-white">Último Cierre Mensual</h2>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/8 text-slate-300 font-semibold">
                Mes {state.lastMonthSummary?.month ?? state.month}
              </span>
            </div>

            {state.lastMonthSummary ? (
              <div className="space-y-1.5 text-xs mt-3">
                <div className="flex justify-between text-slate-300">
                  <span>
                    Salario {state.lastMonthSummary.wasLaidOff ? '(desempleo 35%)' : ''} + Pasivos
                  </span>
                  <span className="text-emerald-300 font-semibold tabular-nums">
                    +{formatMoney(
                      state.lastMonthSummary.salary +
                        state.lastMonthSummary.assetPassiveIncome +
                        state.lastMonthSummary.dividendIncome,
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Gastos fijos y cuotas</span>
                  <span className="text-rose-300 font-semibold tabular-nums">
                    -{formatMoney(
                      state.lastMonthSummary.fixedExpenses + state.lastMonthSummary.debtPayments,
                    )}
                  </span>
                </div>
                {state.lastMonthSummary.burnoutPenalty > 0 && (
                  <div className="flex justify-between text-rose-300">
                    <span>Multa médica por burnout</span>
                    <span className="font-bold tabular-nums">
                      -{formatMoney(state.lastMonthSummary.burnoutPenalty)}
                    </span>
                  </div>
                )}
                <div className="pt-2 mt-2 border-t border-white/8 flex justify-between font-display font-bold text-sm">
                  <span className="text-white">Resultado neto</span>
                  <span
                    className={
                      state.lastMonthSummary.netCashflow >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }
                  >
                    {formatMoney(state.lastMonthSummary.netCashflow, true)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 mt-3 leading-relaxed">
                Tip inicial: mantén algo de reserva antes de invertir y vigila <strong className="text-cyan-300">OK4U</strong> en{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('market')}
                  className="text-emerald-300 underline underline-offset-2 cursor-pointer"
                >
                  Bolsa
                </button>{' '}
                cuando caiga en rebaja para multiplicar tu enganche.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            haptic('tap');
            onNavigate('market');
          }}
          className="neo-card-rare rounded-2xl p-4 text-left flex items-center justify-between gap-3 hover:brightness-110 transition cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-cyan-400/15 border border-cyan-300/30 flex items-center justify-center text-cyan-300">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-white">
                {state.availableDeals.length} Oportunidades · {state.stocks.length} Acciones
              </div>
              <div className="text-xs text-slate-400">Analiza bien el flujo: ¡evita pasivos disfrazados!</div>
            </div>
          </div>
          <span className="text-xs font-bold text-cyan-300">Ver →</span>
        </button>

        <button
          type="button"
          onClick={() => {
            haptic('tap');
            onNavigate('balance');
          }}
          className="neo-card rounded-2xl p-4 text-left flex items-center justify-between gap-3 hover:border-amber-400/40 transition cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-300/30 flex items-center justify-center text-amber-300">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-white">
                Deuda Total: {formatMoney(financials.totalDebt)}
              </div>
              <div className="text-xs text-slate-400">
                <TrendingUp className="w-3 h-3 inline mr-1 text-emerald-300" />
                Liquida deudas malas para reducir gastos
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-amber-300">Abrir →</span>
        </button>
      </div>
    </div>
  );
}
