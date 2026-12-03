import type {
  DailyPulseResponse,
  FinancialSummary,
  GameState,
  LeaderboardEntry,
  LifeAction,
  Profession,
  StockAsset,
} from '@cashflow/shared';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FastForward,
  Flame,
  HeartPulse,
  LayoutDashboard,
  PieChart,
  RotateCcw,
  Store,
  Trophy,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatedNumber } from './components/AnimatedNumber';
import { DailyPulseModal } from './components/DailyPulseModal';
import { EndgameModal } from './components/EndgameModal';
import { EventModal } from './components/EventModal';
import { FreedomGauge } from './components/FreedomGauge';
import { LeaderboardModal } from './components/LeaderboardModal';
import { ProfessionSelect } from './components/ProfessionSelect';
import { StockTradeModal } from './components/StockTradeModal';
import { BalanceTab } from './components/tabs/BalanceTab';
import { DashboardTab } from './components/tabs/DashboardTab';
import { LifeBankTab } from './components/tabs/LifeBankTab';
import { MarketTab } from './components/tabs/MarketTab';
import { api, type GameResponse } from './lib/api';
import { formatCompact, formatMoney, formatMonthLabel } from './lib/format';
import { haptic, initTelegramApp } from './lib/telegram';

type TabId = 'dashboard' | 'market' | 'balance' | 'life';

interface ToastItem {
  id: number;
  text: string;
  tone: 'emerald' | 'amber' | 'rose' | 'cyan';
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Inicio', icon: LayoutDashboard },
  { id: 'market', label: 'Mercado', icon: Store },
  { id: 'balance', label: 'Balance', icon: PieChart },
  { id: 'life', label: 'Vida', icon: HeartPulse },
];

export function App() {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<TabId>('dashboard');
  const [professions, setProfessions] = useState<Profession[]>([]);
  const [lifeActions, setLifeActions] = useState<LifeAction[]>([]);
  const [state, setState] = useState<GameState | null>(null);
  const [financials, setFinancials] = useState<FinancialSummary | null>(null);
  const [userName, setUserName] = useState('Inversor');
  const [selectedTicker, setSelectedTicker] = useState<string | null>(null);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [daily, setDaily] = useState<DailyPulseResponse | null>(null);
  const [dailyOpen, setDailyOpen] = useState(false);
  const [choosingProfession, setChoosingProfession] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [cashPulse, setCashPulse] = useState<{ id: number; delta: number } | null>(null);
  const prevCashRef = useRef<number | null>(null);
  const prevMilestoneRef = useRef<number>(0);

  const pushToast = useCallback((text: string, tone: ToastItem['tone'] = 'emerald') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2400);
  }, []);

  const applyResponse = useCallback(
    (res: GameResponse) => {
      setUserName(res.user.displayName);

      // Floating cash delta particle juice
      if (res.state && prevCashRef.current !== null && res.state.cash !== prevCashRef.current) {
        const delta = res.state.cash - prevCashRef.current;
        const id = Date.now();
        setCashPulse({ id, delta });
        setTimeout(() => {
          setCashPulse((curr) => (curr?.id === id ? null : curr));
        }, 1500);
      }
      prevCashRef.current = res.state ? res.state.cash : null;

      // Financial Freedom milestone celebration (25%, 50%, 75%)
      if (res.financials) {
        const currentBucket = Math.floor(res.financials.freedomProgress / 25) * 25;
        if (currentBucket > prevMilestoneRef.current && currentBucket >= 25 && currentBucket < 100) {
          haptic('success');
          pushToast(`🎉 ¡Hito alcanzado: ${currentBucket}% de Libertad Financiera!`, 'cyan');
        }
        prevMilestoneRef.current = currentBucket;
      } else {
        prevMilestoneRef.current = 0;
      }

      setState(res.state);
      setFinancials(res.financials);
    },
    [pushToast],
  );

  useEffect(() => {
    initTelegramApp();
    let mounted = true;
    (async () => {
      try {
        const [meta, game, dailyRes] = await Promise.all([
          api.getMeta(),
          api.getGame(),
          api.getDaily().catch(() => null),
        ]);
        if (!mounted) return;
        setProfessions(meta.professions);
        setLifeActions(meta.lifeActions);
        if (dailyRes) setDaily(dailyRes);
        applyResponse(game);
      } catch (err) {
        if (mounted) {
          pushToast(err instanceof Error ? err.message : 'Error de conexión', 'rose');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [applyResponse, pushToast]);

  const openLeaderboard = async () => {
    try {
      const res = await api.getLeaderboard();
      setLeaderboard(res.entries);
      setLeaderboardOpen(true);
    } catch {
      pushToast('No se pudo cargar el ranking', 'rose');
    }
  };

  const handleAnswerDaily = async (optionId: string) => {
    setBusy(true);
    try {
      const res = await api.answerDaily(optionId);
      setDaily(res.daily);
      if (res.game) {
        applyResponse(res.game);
      }
      if (res.daily.profile.todayCorrect) {
        haptic('success');
        pushToast(
          `🔥 ¡Correcto! Racha ${res.daily.profile.currentStreak}d · +${formatMoney(res.daily.appliedCashBonus ?? 0)}`,
          'cyan',
        );
      } else {
        haptic('tap');
        pushToast(`💡 Racha ${res.daily.profile.currentStreak}d · +$150 por entrenar hoy`, 'emerald');
      }
    } catch (err) {
      haptic('error');
      pushToast(err instanceof Error ? err.message : 'No se pudo enviar respuesta', 'rose');
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (
    actionFn: () => Promise<GameResponse>,
    successMsg?: (next: GameResponse, prev: GameState | null) => string | null,
  ) => {
    setBusy(true);
    const prev = state;
    try {
      const res = await actionFn();
      applyResponse(res);
      const msg = successMsg?.(res, prev);
      if (msg) pushToast(msg, 'emerald');
      if (res.state?.status === 'won' && prev?.status !== 'won') {
        haptic('success');
      }
    } catch (err) {
      haptic('error');
      pushToast(err instanceof Error ? err.message : 'Acción no disponible', 'rose');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-dvh game-backdrop flex flex-col items-center justify-center gap-4">
        <div className="w-14 h-14 rounded-3xl bg-emerald-400/15 border border-emerald-400/35 flex items-center justify-center text-3xl animate-pulse">
          💸
        </div>
        <p className="font-display text-sm font-semibold text-slate-300 tracking-wide">
          Cargando CashFlow...
        </p>
      </div>
    );
  }

  if (!state || !financials || choosingProfession) {
    return (
      <>
        <ProfessionSelect
          professions={professions}
          daily={daily}
          loading={busy}
          onOpenLeaderboard={openLeaderboard}
          onOpenDaily={() => setDailyOpen(true)}
          onSelect={(professionId) => {
            runAction(
              () => api.newGame(professionId),
              () => '¡Partida iniciada! Construye tus ingresos pasivos.',
            ).then(() => {
              setChoosingProfession(false);
              setTab('dashboard');
            });
          }}
        />
        <DailyPulseModal
          open={dailyOpen}
          data={daily}
          busy={busy}
          hasActiveGame={Boolean(state && state.status === 'playing')}
          onClose={() => setDailyOpen(false)}
          onAnswer={handleAnswerDaily}
        />
        <LeaderboardModal
          open={leaderboardOpen}
          entries={leaderboard}
          onClose={() => setLeaderboardOpen(false)}
        />
      </>
    );
  }

  const selectedStock: StockAsset | null =
    selectedTicker ? state.stocks.find((s) => s.ticker === selectedTicker) ?? null : null;

  const handleAdvanceMonth = () => {
    haptic('heavy');
    runAction(
      () => api.advanceMonth(),
      (res) => {
        const net = res.state?.lastMonthSummary?.netCashflow ?? 0;
        return `Mes ${res.state?.month}: ${formatMoney(net, true)} flujo neto`;
      },
    );
  };

  return (
    <div className="min-h-dvh game-backdrop text-slate-100 pb-36 lg:pb-10">
      {/* Floating Game Toasts */}
      <div className="fixed top-3 inset-x-0 z-50 pointer-events-none flex flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -14, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.94 }}
              className={`px-4 py-2 rounded-full text-xs font-bold shadow-xl border backdrop-blur-md ${
                t.tone === 'rose'
                  ? 'bg-rose-950/90 border-rose-400/40 text-rose-200'
                  : t.tone === 'cyan'
                    ? 'bg-amber-950/90 border-amber-300/50 text-amber-200 shadow-amber-500/20'
                    : 'bg-emerald-950/90 border-emerald-400/40 text-emerald-200'
              }`}
            >
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Mobile Top Sticky HUD */}
      <header className="lg:hidden sticky top-0 z-30 backdrop-blur-xl bg-[#070913]/82 border-b border-white/8 px-3.5 py-2.5">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-slate-900 border border-white/10 flex items-center justify-center text-xl shrink-0">
              {state.professionEmoji}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-300 truncate">
                  {formatMonthLabel(state.month)}
                </span>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-400/15 text-amber-300 text-[10px] font-bold">
                  <Zap className="w-2.5 h-2.5 fill-current" />
                  {state.energy}
                </span>
              </div>
              <div className="font-display text-lg font-bold text-white leading-tight flex items-center gap-2">
                <AnimatedNumber value={state.cash} />
                <AnimatePresence>
                  {cashPulse && (
                    <motion.span
                      key={cashPulse.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className={`text-xs font-bold tabular-nums ${
                        cashPulse.delta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {formatMoney(cashPulse.delta, true)}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {daily && (
              <button
                type="button"
                onClick={() => {
                  haptic('tap');
                  setDailyOpen(true);
                }}
                aria-label="Pulso Diario"
                className={`relative h-9 px-2.5 rounded-xl flex items-center gap-1 text-xs font-bold cursor-pointer ${
                  daily.profile.todayAnswered
                    ? 'btn-game-ghost text-amber-300'
                    : 'btn-game-amber text-slate-950'
                }`}
              >
                <Flame className="w-3.5 h-3.5 fill-current" />
                <span className="tabular-nums">{daily.profile.currentStreak}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                haptic('tap');
                openLeaderboard();
              }}
              aria-label="Ranking"
              className="w-9 h-9 rounded-xl btn-game-ghost flex items-center justify-center text-amber-300 cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                haptic('tap');
                setChoosingProfession(true);
              }}
              aria-label="Nueva partida"
              className="w-9 h-9 rounded-xl btn-game-ghost flex items-center justify-center text-slate-300 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Layout: Mobile single-column -> Desktop 2-column Command Center */}
      <div className="max-w-6xl mx-auto px-3.5 sm:px-6 pt-4 lg:pt-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Persistent Command Rail */}
        <aside className="hidden lg:flex lg:col-span-4 flex-col gap-4 sticky top-6">
          <div className="neo-card rounded-3xl p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-white/10 flex items-center justify-center text-2xl shrink-0">
                  {state.professionEmoji}
                </div>
                <div className="min-w-0">
                  <div className="font-display text-base font-bold text-white truncate">
                    {userName}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {state.professionName} · {formatMonthLabel(state.month)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {daily && (
                  <button
                    type="button"
                    onClick={() => setDailyOpen(true)}
                    title="Pulso Diario y Racha"
                    className={`h-9 px-2.5 rounded-xl flex items-center gap-1 text-xs font-bold cursor-pointer ${
                      daily.profile.todayAnswered
                        ? 'btn-game-ghost text-amber-300'
                        : 'btn-game-amber text-slate-950'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5 fill-current" />
                    <span className="tabular-nums">{daily.profile.currentStreak}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={openLeaderboard}
                  title="Ranking"
                  className="w-9 h-9 rounded-xl btn-game-ghost flex items-center justify-center text-amber-300 cursor-pointer"
                >
                  <Trophy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setChoosingProfession(true)}
                  title="Cambiar profesión / Reiniciar"
                  className="w-9 h-9 rounded-xl btn-game-ghost flex items-center justify-center text-slate-300 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="py-2 flex justify-center">
              <FreedomGauge
                progress={financials.freedomProgress}
                passiveIncome={financials.netPassiveIncome}
                totalExpenses={Math.max(1, financials.totalExpenses - financials.totalTaxes)}
              />
            </div>

            <div className="mt-4 rounded-2xl bg-slate-950/70 border border-white/8 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Efectivo disponible</span>
                <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  {state.energy}/{state.maxEnergy} energía
                </span>
              </div>
              <div className="font-display text-3xl font-bold text-white mt-1 flex items-baseline gap-2.5">
                <AnimatedNumber value={state.cash} />
                <AnimatePresence>
                  {cashPulse && (
                    <motion.span
                      key={cashPulse.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      className={`text-sm font-bold tabular-nums ${
                        cashPulse.delta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {formatMoney(cashPulse.delta, true)}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs pt-2 border-t border-white/8">
                <span className="text-slate-400">Flujo mensual neto</span>
                <span
                  className={`font-display font-bold tabular-nums ${
                    financials.monthlyCashflow >= 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {formatMoney(financials.monthlyCashflow, true)}/mes
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
              <div className="rounded-xl bg-slate-950/60 border border-white/6 px-2.5 py-2">
                <span className="text-slate-400 text-[10px]">Salud</span>
                <div className="font-display font-bold text-emerald-300 mt-0.5 tabular-nums">
                  ❤️ {state.health}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/60 border border-white/6 px-2.5 py-2">
                <span className="text-slate-400 text-[10px]">Ánimo</span>
                <div className="font-display font-bold text-amber-300 mt-0.5 tabular-nums">
                  😊 {state.happiness}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/60 border border-white/6 px-2.5 py-2">
                <span className="text-slate-400 text-[10px]">IQ Fin.</span>
                <div className="font-display font-bold text-cyan-300 mt-0.5 tabular-nums">
                  🧠 {state.financialIQ}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={busy || Boolean(state.pendingEvent) || state.status !== 'playing'}
              onClick={handleAdvanceMonth}
              className="mt-4 w-full py-3.5 rounded-2xl btn-game-emerald font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
            >
              <FastForward className="w-4 h-4 fill-current" />
              Avanzar al Mes {state.month + 1}
              <span className="text-xs font-bold opacity-80">
                ({formatCompact(financials.monthlyCashflow)})
              </span>
            </button>
          </div>
        </aside>

        {/* Main Playfield */}
        <main className="lg:col-span-8 space-y-4">
          {/* Desktop Top Tab Bar */}
          <nav
            aria-label="Secciones del juego"
            className="hidden lg:grid grid-cols-4 gap-2 p-1.5 rounded-2xl neo-card"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    haptic('select');
                    setTab(item.id);
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-display text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              {tab === 'dashboard' && (
                <DashboardTab
                  state={state}
                  financials={financials}
                  daily={daily}
                  onOpenDaily={() => setDailyOpen(true)}
                  onNavigate={setTab}
                />
              )}
              {tab === 'market' && (
                <MarketTab
                  state={state}
                  financials={financials}
                  busy={busy}
                  onSelectStock={(s) => setSelectedTicker(s.ticker)}
                  onBuyDeal={(dealId, useLoan) =>
                    runAction(
                      () => api.buyDeal(dealId, Boolean(useLoan)),
                      (res) =>
                        res.state?.lastMentorTip?.includes('pasivo')
                          ? '⚠️ Compraste un pasivo con flujo negativo'
                          : useLoan
                            ? '⚡ Activo adquirido con financiamiento bancario'
                            : '¡Activo adquirido! Tu ingreso pasivo subió.',
                    )
                  }
                />
              )}
              {tab === 'balance' && (
                <BalanceTab
                  state={state}
                  financials={financials}
                  busy={busy}
                  onSellAsset={(assetId) =>
                    runAction(
                      () => api.sellAsset(assetId),
                      () => 'Activo vendido. Liquidez acreditada en efectivo.',
                    )
                  }
                  onRepayLoan={(loanId, amount) =>
                    runAction(
                      () => api.repayLoan(loanId, amount),
                      () => 'Deuda amortizada. Tu flujo mensual mejoró.',
                    )
                  }
                />
              )}
              {tab === 'life' && (
                <LifeBankTab
                  state={state}
                  financials={financials}
                  lifeActions={lifeActions}
                  busy={busy}
                  onLifeAction={(actionId) =>
                    runAction(
                      () => api.lifeAction(actionId),
                      () => '¡Acción completada!',
                    )
                  }
                  onTakeLoan={(amount) =>
                    runAction(
                      () => api.takeLoan(amount),
                      () => `Préstamo de ${formatMoney(amount)} acreditado.`,
                    )
                  }
                  onFormLLC={() =>
                    runAction(
                      () => api.formLLC(),
                      () => '🏛️ ¡Holding / LLC constituida! Impuestos pasivos bajaron al 4%.',
                    )
                  }
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Floating Advance CTA + Glass Bottom Dock */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 bg-gradient-to-t from-[#070913] via-[#070913]/95 to-transparent">
        <div className="max-w-xl mx-auto space-y-2">
          <button
            type="button"
            disabled={busy || Boolean(state.pendingEvent) || state.status !== 'playing'}
            onClick={handleAdvanceMonth}
            className="w-full py-3 rounded-2xl btn-game-emerald font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
          >
            <FastForward className="w-4 h-4 fill-current" />
            Avanzar Mes {state.month + 1}
            <span className="text-xs opacity-80 tabular-nums">
              ({formatMoney(financials.monthlyCashflow, true)})
            </span>
          </button>

          <nav
            aria-label="Navegación principal"
            className="neo-card rounded-2xl p-1.5 grid grid-cols-4 gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    haptic('select');
                    setTab(item.id);
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                    active ? 'bg-emerald-400/18 text-emerald-300' : 'text-slate-400'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Modals (all using native <dialog> via GameDialog) */}
      <EventModal
        event={state.pendingEvent}
        busy={busy}
        onResolve={(choiceId) =>
          runAction(
            () => api.resolveEvent(choiceId),
            () => 'Decisión registrada.',
          )
        }
      />

      <StockTradeModal
        stock={selectedStock}
        cash={state.cash}
        availableCredit={financials.availableCredit}
        bankLoanRate={financials.bankLoanMonthlyRate}
        busy={busy}
        onClose={() => setSelectedTicker(null)}
        onBuy={(ticker, shares, useLoan) =>
          runAction(
            () => api.buyStock(ticker, shares, useLoan),
            () =>
              useLoan
                ? `⚡ Compraste ${shares} ${ticker} con crédito bancario`
                : `Compraste ${shares} ${ticker}`,
          ).then(() => setSelectedTicker(null))
        }
        onSell={(ticker, shares) =>
          runAction(
            () => api.sellStock(ticker, shares),
            () => `Vendiste ${shares} ${ticker}`,
          ).then(() => setSelectedTicker(null))
        }
      />

      <EndgameModal
        state={state}
        financials={financials}
        onRestart={() => setChoosingProfession(true)}
        onOpenLeaderboard={openLeaderboard}
      />

      <DailyPulseModal
        open={dailyOpen}
        data={daily}
        busy={busy}
        hasActiveGame={state.status === 'playing'}
        onClose={() => setDailyOpen(false)}
        onAnswer={handleAnswerDaily}
      />

      <LeaderboardModal
        open={leaderboardOpen}
        entries={leaderboard}
        onClose={() => setLeaderboardOpen(false)}
      />
    </div>
  );
}
export default App;
