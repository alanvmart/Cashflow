import {
  DEAL_TEMPLATES,
  INITIAL_STOCKS,
  LIFE_ACTIONS,
  MACRO_CYCLES,
  PROFESSIONS,
  type DealTemplate,
} from './catalog.js';
import { generateMonthlyEvent, type RngFn } from './events.js';
import type {
  FinancialSummary,
  GameState,
  MacroCycle,
  MacroCycleId,
  MarketDeal,
  OwnedAsset,
  StockAsset,
} from './types.js';

export type { RngFn };

const roundMoney = (n: number): number => Math.round(n);
const clamp = (n: number, min: number, max: number): number => Math.max(min, Math.min(max, n));

export const LLC_FORMATION_COST = 1500;
export const LLC_MIN_IQ = 40;

export function getSalaryTaxRate(salary: number): number {
  if (salary >= 5500) return 0.21;
  if (salary >= 3800) return 0.18;
  if (salary >= 2800) return 0.17;
  return 0.15;
}

export function normalizeGameState(raw: GameState): GameState {
  const next = structuredClone(raw);
  if (typeof next.hasLLC !== 'boolean') next.hasLLC = false;
  if (!Array.isArray(next.completedMissions)) next.completedMissions = [];
  if (next.version < 3) {
    // Smoothly migrate v2 fixedExpenses so total expenses with explicit salary taxes stay fair
    const estSalaryTax = roundMoney(next.salary * getSalaryTaxRate(next.salary));
    next.fixedExpenses = Math.max(800, next.fixedExpenses - estSalaryTax);
    next.version = 3;
  }
  return next;
}

export function getBankLoanRate(cycleId: MacroCycleId): number {
  if (cycleId === 'boom') return 0.08;
  if (cycleId === 'inflation' || cycleId === 'recession') return 0.12;
  return 0.1;
}

function syncBankLoanRates(state: GameState): void {
  const rate = getBankLoanRate(state.macroCycle.id);
  const pctLabel = Math.round(rate * 100);
  for (const loan of state.loans) {
    if (loan.kind === 'bank') {
      loan.monthlyPayment = Math.max(25, roundMoney(loan.principal * rate));
      loan.label = `Préstamo Bancario (${pctLabel}%/mes)`;
    }
  }
}

function addBankLoanInternal(next: GameState, loanChunk: number): void {
  const rate = getBankLoanRate(next.macroCycle.id);
  const pctLabel = Math.round(rate * 100);
  const existing = next.loans.find((l) => l.id === 'bank-loan');
  if (existing) {
    existing.principal += loanChunk;
    existing.monthlyPayment = roundMoney(existing.principal * rate);
    existing.label = `Préstamo Bancario (${pctLabel}%/mes)`;
  } else {
    next.loans.push({
      id: 'bank-loan',
      label: `Préstamo Bancario (${pctLabel}%/mes)`,
      kind: 'bank',
      principal: loanChunk,
      monthlyPayment: roundMoney(loanChunk * rate),
    });
  }
  next.cash += loanChunk;
}

function randomId(prefix: string, rng: RngFn): string {
  return `${prefix}_${Math.floor(rng() * 1e9).toString(36)}`;
}

function createMacroCycle(id: MacroCycleId, rng: RngFn): MacroCycle {
  const tpl = MACRO_CYCLES[id];
  return {
    ...tpl,
    monthsLeft: 4 + Math.floor(rng() * 3), // 4 to 6 months
  };
}

function nextMacroCycle(current: MacroCycle, rng: RngFn): MacroCycle {
  if (current.monthsLeft > 1) {
    return { ...current, monthsLeft: current.monthsLeft - 1 };
  }
  const order: MacroCycleId[] = ['expansion', 'boom', 'inflation', 'recession'];
  const candidates = order.filter((c) => c !== current.id);
  const nextId = candidates[Math.floor(rng() * candidates.length)];
  return createMacroCycle(nextId, rng);
}

export function computeFinancials(state: GameState): FinancialSummary {
  const positiveAssetPassive = state.ownedAssets.reduce(
    (sum, a) => sum + (a.monthlyCashflow > 0 ? a.monthlyCashflow : 0),
    0,
  );
  const trapAssetDrain = state.ownedAssets.reduce(
    (sum, a) => sum + (a.monthlyCashflow < 0 ? Math.abs(a.monthlyCashflow) : 0),
    0,
  );
  const dividendIncome = roundMoney(
    state.stocks.reduce((sum, s) => sum + s.sharesOwned * s.monthlyDividendPerShare, 0),
  );
  const totalPassiveIncome = positiveAssetPassive + dividendIncome;
  const passiveTaxRate = state.hasLLC ? 0.04 : 0.15;
  const passiveTaxes = roundMoney(totalPassiveIncome * passiveTaxRate);
  const netPassiveIncome = Math.max(0, totalPassiveIncome - passiveTaxes);

  const effectiveSalary =
    state.layoffMonthsRemaining > 0 ? roundMoney(state.salary * 0.35) : state.salary;
  const salaryTaxes = roundMoney(effectiveSalary * getSalaryTaxRate(state.salary));
  const totalTaxes = salaryTaxes + passiveTaxes;
  const totalIncome = effectiveSalary + totalPassiveIncome;

  const inflationMult = state.macroCycle.id === 'inflation' ? 1.08 : 1;
  const effectiveFixedExpenses = roundMoney(state.fixedExpenses * inflationMult);
  const debtPayments = state.loans.reduce((sum, l) => sum + l.monthlyPayment, 0);
  // Expenses for living + debt + taxes (freedom requires netPassiveIncome >= non-salary living+debt expenses!)
  const livingAndDebtExpenses = effectiveFixedExpenses + debtPayments + trapAssetDrain;
  const totalExpenses = livingAndDebtExpenses + totalTaxes;
  const monthlyCashflow = totalIncome - totalExpenses;

  // Classic Kiyosaki escape: when you quit your job you stop paying salary taxes,
  // so you are free once your NET passive income (after passive tax) covers living + debt expenses!
  const freedomTarget = Math.max(1, livingAndDebtExpenses);
  const freedomProgress = clamp(Math.round((netPassiveIncome / freedomTarget) * 1000) / 10, 0, 100);

  const emergencyMonths =
    totalExpenses <= 0 ? 12 : Math.round((Math.max(0, state.cash) / totalExpenses) * 10) / 10;

  // Financial IQ gives up to 15% negotiation discount on deal down payments
  const iqDiscountPct = Math.min(15, Math.floor(state.financialIQ / 6));

  const stocksValue = roundMoney(state.stocks.reduce((sum, s) => sum + s.sharesOwned * s.price, 0));
  const realAssetsEquity = roundMoney(
    state.ownedAssets.reduce((sum, a) => sum + Math.max(0, a.currentValue - a.mortgageRemaining), 0),
  );
  const totalAssetsValue = roundMoney(
    Math.max(0, state.cash) + stocksValue + state.ownedAssets.reduce((sum, a) => sum + a.currentValue, 0),
  );
  const loanDebt = state.loans.reduce((sum, l) => sum + l.principal, 0);
  const mortgageDebt = state.ownedAssets.reduce((sum, a) => sum + a.mortgageRemaining, 0);
  const totalDebt = roundMoney(loanDebt + mortgageDebt);
  const netWorth = roundMoney(state.cash + stocksValue + realAssetsEquity - loanDebt);

  // Realistic DTI-based credit line (counts bank/doodad debt against new credit, stops infinite loops!)
  const creditMult = state.macroCycle.id === 'recession' ? 1.8 : 2.5;
  const revolvingDebt = state.loans
    .filter((l) => l.kind !== 'starter')
    .reduce((sum, l) => sum + l.principal, 0);
  const maxCreditLine = roundMoney(state.salary * creditMult + totalPassiveIncome * 1.2);
  const availableCredit = Math.max(0, roundMoney(maxCreditLine - revolvingDebt));
  const bankLoanMonthlyRate = getBankLoanRate(state.macroCycle.id);

  const hasPositiveAsset = state.ownedAssets.some((a) => a.monthlyCashflow > 0);
  const canFormLLC =
    !state.hasLLC &&
    state.financialIQ >= LLC_MIN_IQ &&
    hasPositiveAsset &&
    state.cash >= LLC_FORMATION_COST;

  const completedSet = new Set(state.completedMissions ?? []);
  const missions = [
    {
      id: 'first-investment',
      title: 'Compra tu primer activo o acción',
      rewardLabel: '+$250 · +5 IQ',
      completed: completedSet.has('first-investment'),
    },
    {
      id: 'iq-radar',
      title: 'Alcanza IQ Financiero ≥ 35 (Radar Trampas)',
      rewardLabel: '+$300',
      completed: completedSet.has('iq-radar'),
    },
    {
      id: 'reserve-or-llc',
      title: 'Crea Fondo ≥ 2 meses o funda tu LLC',
      rewardLabel: '+$400 · +6 IQ',
      completed: completedSet.has('reserve-or-llc'),
    },
  ];

  return {
    salary: state.salary,
    effectiveSalary,
    assetPassiveIncome: positiveAssetPassive,
    dividendIncome,
    totalPassiveIncome,
    passiveTaxRate,
    passiveTaxes,
    netPassiveIncome,
    salaryTaxes,
    totalTaxes,
    totalIncome,
    fixedExpenses: state.fixedExpenses,
    effectiveFixedExpenses,
    debtPayments: debtPayments + trapAssetDrain,
    totalExpenses,
    monthlyCashflow,
    freedomProgress,
    emergencyMonths,
    iqDiscountPct,
    stocksValue,
    realAssetsEquity,
    totalAssetsValue,
    totalDebt,
    netWorth,
    availableCredit,
    bankLoanMonthlyRate,
    canFormLLC,
    llcCost: LLC_FORMATION_COST,
    missions,
  };
}

function generateDeals(
  stateCash: number,
  month: number,
  cycleId: MacroCycleId,
  iqDiscountPct: number,
  rng: RngFn,
): MarketDeal[] {
  const smallGood = DEAL_TEMPLATES.filter((d) => d.tier === 'small' && !d.isTrap);
  const midGood = DEAL_TEMPLATES.filter((d) => d.tier === 'mid' && !d.isTrap);
  const bigGood = DEAL_TEMPLATES.filter((d) => d.tier === 'big' && !d.isTrap);
  const traps = DEAL_TEMPLATES.filter((d) => d.isTrap);

  const pickFrom = (pool: DealTemplate[], used: Set<string>): DealTemplate => {
    const candidates = pool.filter((p) => !used.has(p.templateId));
    const list = candidates.length > 0 ? candidates : pool;
    const chosen = list[Math.floor(rng() * list.length)];
    used.add(chosen.templateId);
    return chosen;
  };

  const used = new Set<string>();
  const selected: DealTemplate[] = [];

  selected.push(pickFrom(smallGood, used));
  if (stateCash >= 6000 || month >= 4) {
    selected.push(pickFrom(midGood, used));
  } else {
    selected.push(pickFrom(smallGood, used));
  }

  // ~28% chance the 3rd slot is a Trap Deal (liability disguised as asset!) to test Financial IQ
  if (traps.length > 0 && month >= 2 && rng() < 0.28) {
    selected.push(pickFrom(traps, used));
  } else if (stateCash >= 16000 || month >= 9) {
    selected.push(pickFrom(bigGood, used));
  } else {
    selected.push(pickFrom(midGood, used));
  }

  const cyclePriceMult =
    cycleId === 'recession' ? 0.82 : cycleId === 'boom' ? 1.1 : cycleId === 'inflation' ? 1.05 : 1;
  const iqMult = 1 - iqDiscountPct / 100;

  return selected.map((tpl) => {
    const priceVar = (0.92 + rng() * 0.16) * cyclePriceMult;
    const cashflowVar = 0.94 + rng() * 0.14;
    const cost = Math.max(1000, roundMoney((tpl.cost * priceVar) / 100) * 100);
    const downPayment = Math.max(
      500,
      roundMoney((tpl.downPayment * priceVar * (tpl.isTrap ? 1 : iqMult)) / 50) * 50,
    );
    const mortgage = Math.max(0, cost - downPayment);
    const monthlyCashflow = roundMoney((tpl.monthlyCashflow * cashflowVar) / 10) * 10;

    return {
      id: randomId('deal', rng),
      templateId: tpl.templateId,
      kind: tpl.kind,
      title: tpl.title,
      subtitle: tpl.subtitle,
      emoji: tpl.emoji,
      rarity: tpl.rarity,
      cost,
      downPayment,
      mortgage,
      monthlyCashflow,
      energyCost: 1,
      isTrap: tpl.isTrap,
    };
  });
}

export function createNewGame(professionId: string, rng: RngFn = Math.random): GameState {
  const profession = PROFESSIONS.find((p) => p.id === professionId) ?? PROFESSIONS[0];

  const stocks: StockAsset[] = INITIAL_STOCKS.map((s) => ({
    ...s,
    history: [...s.history],
    sharesOwned: 0,
    avgBuyPrice: 0,
  }));

  const loans =
    profession.startingDebt > 0
      ? [
          {
            id: 'starter-debt',
            label: 'Crédito Inicial',
            kind: 'starter' as const,
            principal: profession.startingDebt,
            monthlyPayment: profession.startingDebtPayment,
          },
        ]
      : [];

  const macroCycle = createMacroCycle('expansion', rng);

  const state: GameState = {
    version: 3,
    gameId: randomId('game', rng),
    status: 'playing',
    month: 1,
    professionId: profession.id,
    professionName: profession.name,
    professionEmoji: profession.emoji,
    cash: profession.startingCash,
    salary: profession.salary,
    fixedExpenses: profession.fixedExpenses,
    childrenCount: 0,
    layoffMonthsRemaining: 0,
    financialIQ: 15,
    hasLLC: false,
    completedMissions: [],
    macroCycle,
    health: 88,
    happiness: 84,
    energy: 3,
    maxEnergy: 3,
    stocks,
    availableDeals: generateDeals(profession.startingCash, 1, macroCycle.id, 2, rng),
    ownedAssets: [],
    loans,
    pendingEvent: null,
    lastMonthSummary: null,
    lastMentorTip:
      'Padre Rico: Revisa tu Balance. Tu objetivo es que tus ingresos pasivos superen tus gastos sin caer en deuda mala.',
    history: [],
    dealsClosed: 0,
    coursesCompleted: 0,
  };

  const fin = computeFinancials(state);
  state.history.push({
    month: 1,
    cash: state.cash,
    passiveIncome: fin.totalPassiveIncome,
    expenses: fin.totalExpenses,
    netWorth: fin.netWorth,
    cashflow: fin.monthlyCashflow,
  });

  return state;
}

function assertPlayable(state: GameState): void {
  if (state.status !== 'playing') {
    throw new Error('La partida ya ha finalizado.');
  }
}

function evaluateMissions(state: GameState): void {
  if (!Array.isArray(state.completedMissions)) state.completedMissions = [];
  const hasInvested =
    state.ownedAssets.some((a) => a.monthlyCashflow > 0) ||
    state.stocks.some((s) => s.sharesOwned > 0);

  if (hasInvested && !state.completedMissions.includes('first-investment')) {
    state.completedMissions.push('first-investment');
    state.cash += 250;
    state.financialIQ = clamp(state.financialIQ + 5, 0, 100);
  }
  if (state.financialIQ >= 35 && !state.completedMissions.includes('iq-radar')) {
    state.completedMissions.push('iq-radar');
    state.cash += 300;
  }
  const fin = computeFinancials(state);
  if ((fin.emergencyMonths >= 2 || state.hasLLC) && !state.completedMissions.includes('reserve-or-llc')) {
    state.completedMissions.push('reserve-or-llc');
    state.cash += 400;
    state.financialIQ = clamp(state.financialIQ + 6, 0, 100);
  }
}

function checkWinCondition(state: GameState): void {
  evaluateMissions(state);
  const fin = computeFinancials(state);
  if (fin.freedomProgress >= 100) {
    state.status = 'won';
    state.wonAtMonth = state.month;
    state.pendingEvent = null;
  }
}

export function applyDailyBonus(
  state: GameState,
  cashBonus: number,
  iqBonus: number,
  streak: number,
): GameState {
  if (state.status !== 'playing') return state;
  const next: GameState = structuredClone(state);
  next.cash += Math.max(0, roundMoney(cashBonus));
  next.financialIQ = clamp(next.financialIQ + Math.max(0, iqBonus), 0, 100);
  next.happiness = clamp(next.happiness + 3, 0, 100);
  next.lastMentorTip = `🔥 Pulso Diario completado (Racha ${streak} ${streak === 1 ? 'día' : 'días'}): +$${roundMoney(cashBonus)} en efectivo y +${iqBonus} IQ Financiero.`;
  checkWinCondition(next);
  return next;
}

export function formLLC(state: GameState): GameState {
  assertPlayable(state);
  if (state.hasLLC) {
    throw new Error('Ya tienes tu LLC / Holding constituida.');
  }
  if (state.financialIQ < LLC_MIN_IQ) {
    throw new Error(`Necesitas IQ Financiero ≥ ${LLC_MIN_IQ} para fundar una LLC.`);
  }
  const hasPositiveAsset = state.ownedAssets.some((a) => a.monthlyCashflow > 0);
  if (!hasPositiveAsset) {
    throw new Error('Necesitas al menos 1 activo generador antes de constituir tu Holding.');
  }
  if (state.cash < LLC_FORMATION_COST) {
    throw new Error(`Necesitas $${LLC_FORMATION_COST} en efectivo para constituir la LLC.`);
  }

  const next: GameState = structuredClone(state);
  next.cash -= LLC_FORMATION_COST;
  next.hasLLC = true;
  next.financialIQ = clamp(next.financialIQ + 10, 0, 100);
  next.happiness = clamp(next.happiness + 6, 0, 100);
  next.lastMentorTip =
    'Padre Rico (Cap. 4): ¡Holding constituido! Tus ingresos pasivos ahora tributan solo 4% (antes 15%) y ahorras 28% en ajustes fiscales.';

  checkWinCondition(next);
  return next;
}

function settleNegativeCash(next: GameState): void {
  if (next.cash >= 0) return;
  const deficit = Math.abs(next.cash);
  const fin = computeFinancials(next);
  if (deficit <= fin.availableCredit) {
    const loanChunk = Math.ceil(deficit / 500) * 500;
    const ratePct = Math.round(fin.bankLoanMonthlyRate * 100);
    addBankLoanInternal(next, loanChunk);
    next.lastMentorTip = `Padre Rico: Te quedaste sin liquidez y el banco cubrió tu déficit al ${ratePct}% mensual. ¡Construye un fondo de emergencia!`;
  } else {
    next.status = 'bankrupt';
    next.bankruptReason =
      'Tu liquidez cayó en negativo y agotaste tu línea de crédito. Un fondo de emergencia te habría salvado.';
  }
}

export function buyStock(
  state: GameState,
  ticker: string,
  shares: number,
  useLoan = false,
): GameState {
  assertPlayable(state);
  if (!Number.isInteger(shares) || shares <= 0) {
    throw new Error('La cantidad de acciones debe ser un entero positivo.');
  }
  const next: GameState = structuredClone(state);
  const stock = next.stocks.find((s) => s.ticker === ticker);
  if (!stock) throw new Error('Acción no encontrada.');

  const totalCost = roundMoney(stock.price * shares);
  let borrowed = 0;

  if (next.cash < totalCost) {
    if (!useLoan) {
      throw new Error('Efectivo insuficiente para esta compra.');
    }
    const shortfall = totalCost - next.cash;
    const neededLoan = Math.ceil(shortfall / 500) * 500;
    const fin = computeFinancials(next);
    if (neededLoan > fin.availableCredit) {
      throw new Error(`Crédito insuficiente para financiar el faltante (máx $${fin.availableCredit}).`);
    }
    addBankLoanInternal(next, neededLoan);
    borrowed = neededLoan;
  }

  const prevValue = stock.sharesOwned * stock.avgBuyPrice;
  stock.sharesOwned += shares;
  stock.avgBuyPrice = Math.round(((prevValue + totalCost) / stock.sharesOwned) * 100) / 100;
  next.cash -= totalCost;

  const isBargain = Boolean(stock.isOpportunityStock && stock.price <= stock.basePrice * 0.55);
  if (borrowed > 0) {
    const ratePct = Math.round(getBankLoanRate(next.macroCycle.id) * 100);
    if (isBargain) {
      next.financialIQ = clamp(next.financialIQ + 3, 0, 100);
      next.lastMentorTip = `Padre Rico: Apalancamiento audaz en ${stock.ticker} en rebaja ($${stock.price}). Al subir, vende y liquida tu crédito del ${ratePct}%/mes.`;
    } else {
      next.financialIQ = clamp(next.financialIQ - 2, 0, 100);
      next.lastMentorTip = `Padre Rico: Compraste bolsa a crédito (${ratePct}%/mes). Si la acción cae, el banco igual cobrará intereses cada mes.`;
    }
  } else if (isBargain) {
    next.financialIQ = clamp(next.financialIQ + 3, 0, 100);
    next.lastMentorTip = `Padre Rico: ¡Gran ojo! Compraste ${stock.ticker} en zona de rebaja ($${stock.price}).`;
  }

  checkWinCondition(next);
  return next;
}

export function sellStock(state: GameState, ticker: string, shares: number): GameState {
  assertPlayable(state);
  if (!Number.isInteger(shares) || shares <= 0) {
    throw new Error('La cantidad de acciones debe ser un entero positivo.');
  }
  const next: GameState = structuredClone(state);
  const stock = next.stocks.find((s) => s.ticker === ticker);
  if (!stock) throw new Error('Acción no encontrada.');
  if (stock.sharesOwned < shares) {
    throw new Error('No tienes suficientes acciones para vender.');
  }

  const gainPerShare = stock.price - stock.avgBuyPrice;
  const proceeds = roundMoney(stock.price * shares);
  stock.sharesOwned -= shares;
  if (stock.sharesOwned === 0) {
    stock.avgBuyPrice = 0;
  }
  next.cash += proceeds;

  if (gainPerShare > stock.avgBuyPrice * 0.5 && gainPerShare > 0) {
    next.financialIQ = clamp(next.financialIQ + 4, 0, 100);
    next.lastMentorTip =
      'Padre Rico: ¡Excelente toma de ganancias! Ahora convierte ese capital en activos de flujo mensual.';
  }

  return next;
}

export function buyDeal(
  state: GameState,
  dealId: string,
  rng: RngFn = Math.random,
  useLoan = false,
): GameState {
  assertPlayable(state);
  const next: GameState = structuredClone(state);
  const idx = next.availableDeals.findIndex((d) => d.id === dealId);
  if (idx === -1) throw new Error('Esta oportunidad ya no está disponible.');

  const deal = next.availableDeals[idx];
  if (next.energy < deal.energyCost) {
    throw new Error('Sin energía este mes. Avanza al siguiente mes para recargar.');
  }

  let borrowed = 0;
  if (next.cash < deal.downPayment) {
    if (!useLoan) {
      throw new Error('Efectivo insuficiente para el enganche.');
    }
    const shortfall = deal.downPayment - next.cash;
    const neededLoan = Math.ceil(shortfall / 500) * 500;
    const fin = computeFinancials(next);
    if (neededLoan > fin.availableCredit) {
      throw new Error(`Crédito insuficiente para cubrir el enganche (máx $${fin.availableCredit}).`);
    }
    addBankLoanInternal(next, neededLoan);
    borrowed = neededLoan;
  }

  next.cash -= deal.downPayment;
  next.energy -= deal.energyCost;
  next.dealsClosed += 1;

  const asset: OwnedAsset = {
    id: randomId('asset', rng),
    kind: deal.kind,
    title: deal.title,
    subtitle: deal.subtitle,
    emoji: deal.emoji,
    purchasePrice: deal.cost,
    currentValue: deal.cost,
    mortgageRemaining: deal.mortgage,
    monthlyCashflow: deal.monthlyCashflow,
    acquiredMonth: next.month,
    isTrap: deal.isTrap,
  };
  next.ownedAssets.push(asset);
  next.availableDeals.splice(idx, 1);

  const loanInterest = borrowed > 0 ? roundMoney(borrowed * getBankLoanRate(next.macroCycle.id)) : 0;

  if (deal.isTrap || deal.monthlyCashflow < 0) {
    next.financialIQ = clamp(next.financialIQ - (borrowed > 0 ? 7 : 4), 0, 100);
    next.happiness = clamp(next.happiness - 3, 0, 100);
    next.lastMentorTip =
      borrowed > 0
        ? 'Padre Rico: ¡Doble golpe! Te endeudaste para comprar un pasivo con flujo negativo. Véndelo en Balance y amortiza tu préstamo.'
        : 'Padre Rico: ¡Cuidado! Compraste un pasivo disfrazado de activo: saca dinero de tu bolsillo cada mes. Puedes venderlo en Balance.';
  } else if (borrowed > 0 && loanInterest >= deal.monthlyCashflow) {
    next.financialIQ = clamp(next.financialIQ - 1, 0, 100);
    next.happiness = clamp(next.happiness + 2, 0, 100);
    next.lastMentorTip = `Padre Rico: Cuidado con el sobreapalancamiento: el interés del préstamo ($${loanInterest}/mes) supera el flujo de este activo (+$${deal.monthlyCashflow}/mes). Amortízalo pronto.`;
  } else if (borrowed > 0) {
    next.financialIQ = clamp(next.financialIQ + 5, 0, 100);
    next.happiness = clamp(next.happiness + 4, 0, 100);
    next.lastMentorTip = `Padre Rico: ¡Deuda buena bien usada! El flujo (+$${deal.monthlyCashflow}/mes) supera el interés puente ($${loanInterest}/mes).`;
  } else {
    next.financialIQ = clamp(next.financialIQ + 4, 0, 100);
    next.happiness = clamp(next.happiness + 4, 0, 100);
    next.lastMentorTip = `Padre Rico: ¡Nuevo activo! «${deal.title}» ahora pone +$${deal.monthlyCashflow}/mes directo en tu bolsillo.`;
  }

  checkWinCondition(next);
  return next;
}

export function sellOwnedAsset(state: GameState, assetId: string): GameState {
  assertPlayable(state);
  const next: GameState = structuredClone(state);
  const idx = next.ownedAssets.findIndex((a) => a.id === assetId);
  if (idx === -1) throw new Error('Activo no encontrado.');

  const asset = next.ownedAssets[idx];
  const netProceeds = roundMoney(asset.currentValue - asset.mortgageRemaining);
  next.cash += netProceeds;
  next.ownedAssets.splice(idx, 1);

  if (asset.isTrap) {
    next.financialIQ = clamp(next.financialIQ + 3, 0, 100);
    next.lastMentorTip =
      'Padre Rico: Bien hecho al cortar tus pérdidas y deshacerte de un activo con flujo negativo.';
  }

  checkWinCondition(next);
  return next;
}

export function takeBankLoan(state: GameState, amount: number): GameState {
  assertPlayable(state);
  const cleanAmount = roundMoney(amount);
  if (cleanAmount < 500 || cleanAmount % 500 !== 0) {
    throw new Error('Los préstamos deben ser múltiplos de $500.');
  }

  const fin = computeFinancials(state);
  if (cleanAmount > fin.availableCredit) {
    throw new Error(`Crédito disponible insuficiente (máx $${fin.availableCredit}).`);
  }

  const next: GameState = structuredClone(state);
  const ratePct = Math.round(fin.bankLoanMonthlyRate * 100);
  addBankLoanInternal(next, cleanAmount);
  next.lastMentorTip = `Padre Rico: El banco cobra ${ratePct}% mensual en este ciclo (tasa variable). Úsalo como puente corto y amortiza capital en Balance cuanto antes.`;
  return next;
}

export function repayLoan(state: GameState, loanId: string, amount: number): GameState {
  assertPlayable(state);
  const cleanAmount = roundMoney(amount);
  if (cleanAmount <= 0) {
    throw new Error('El monto a amortizar debe ser positivo.');
  }

  const next: GameState = structuredClone(state);
  const idx = next.loans.findIndex((l) => l.id === loanId);
  if (idx === -1) throw new Error('Deuda no encontrada.');

  const loan = next.loans[idx];
  const payAmount = Math.min(cleanAmount, loan.principal);
  if (next.cash < payAmount) {
    throw new Error('Efectivo insuficiente para pagar esta deuda.');
  }

  next.cash -= payAmount;
  loan.principal -= payAmount;

  if (loan.principal <= 0) {
    next.loans.splice(idx, 1);
    next.happiness = clamp(next.happiness + 5, 0, 100);
    next.financialIQ = clamp(next.financialIQ + 4, 0, 100);
    next.lastMentorTip =
      'Padre Rico: ¡Deuda liquidada! Cada cuota eliminada acerca tu meta de Libertad Financiera.';
  } else if (loan.kind === 'bank') {
    loan.monthlyPayment = Math.max(25, roundMoney(loan.principal * getBankLoanRate(next.macroCycle.id)));
  } else {
    loan.monthlyPayment = Math.max(
      20,
      roundMoney(loan.monthlyPayment * (loan.principal / (loan.principal + payAmount))),
    );
  }

  checkWinCondition(next);
  return next;
}

export function performLifeAction(state: GameState, actionId: string): GameState {
  assertPlayable(state);
  const action = LIFE_ACTIONS.find((a) => a.id === actionId);
  if (!action) throw new Error('Acción no encontrada.');

  const next: GameState = structuredClone(state);
  if (next.energy < action.energyCost) {
    throw new Error('No te queda energía este mes.');
  }
  if (next.cash < action.cost) {
    throw new Error('Efectivo insuficiente para esta acción.');
  }

  next.energy -= action.energyCost;
  next.cash -= action.cost;
  if (action.cashGain) {
    next.cash += action.cashGain;
  }
  next.health = clamp(next.health + action.healthDelta, 0, 100);
  next.happiness = clamp(next.happiness + action.happinessDelta, 0, 100);

  if (action.iqDelta) {
    next.financialIQ = clamp(next.financialIQ + action.iqDelta, 0, 100);
    next.lastMentorTip =
      'Padre Rico: Invertir en tu mente eleva tu IQ Financiero: ahora negocias menores enganches y detectas trampas.';
  }

  if (action.salaryGrowthPct) {
    next.salary = roundMoney(next.salary * (1 + action.salaryGrowthPct / 100));
    next.coursesCompleted += 1;
  }

  return next;
}

export function resolveEvent(state: GameState, choiceId: string, rng: RngFn = Math.random): GameState {
  assertPlayable(state);
  if (!state.pendingEvent) {
    throw new Error('No hay ningún evento pendiente.');
  }
  const choice = state.pendingEvent.choices.find((c) => c.id === choiceId);
  if (!choice) {
    throw new Error('Opción de evento inválida.');
  }

  const next: GameState = structuredClone(state);
  if (choice.cashDelta) {
    next.cash += choice.cashDelta;
  }
  if (choice.healthDelta) {
    next.health = clamp(next.health + choice.healthDelta, 0, 100);
  }
  if (choice.happinessDelta) {
    next.happiness = clamp(next.happiness + choice.happinessDelta, 0, 100);
  }
  if (choice.salaryPctDelta) {
    next.salary = roundMoney(next.salary * (1 + choice.salaryPctDelta / 100));
  }
  if (choice.fixedExpenseDelta) {
    next.fixedExpenses += choice.fixedExpenseDelta;
  }
  if (choice.iqDelta) {
    next.financialIQ = clamp(next.financialIQ + choice.iqDelta, 0, 100);
  }
  if (choice.layoffMonths) {
    next.layoffMonthsRemaining = Math.max(next.layoffMonthsRemaining, choice.layoffMonths);
  }
  if (choice.addChild) {
    next.childrenCount += 1;
  }
  if (choice.addLoan) {
    next.loans.push({
      id: randomId('doodad_loan', rng),
      label: choice.addLoan.label,
      kind: 'doodad',
      principal: choice.addLoan.principal,
      monthlyPayment: choice.addLoan.monthlyPayment,
    });
  }
  if (choice.sellAssetOffer) {
    const idx = next.ownedAssets.findIndex((a) => a.id === choice.sellAssetOffer!.assetId);
    if (idx !== -1) {
      const asset = next.ownedAssets[idx];
      const fee = choice.sellAssetOffer.closingFee ?? 0;
      const netProceeds = Math.max(
        0,
        roundMoney(choice.sellAssetOffer.offerPrice - fee - asset.mortgageRemaining),
      );
      next.cash += netProceeds;
      next.ownedAssets.splice(idx, 1);
    }
  }
  if (choice.stockImpacts) {
    for (const impact of choice.stockImpacts) {
      for (const s of next.stocks) {
        if (impact.ticker && s.ticker !== impact.ticker) continue;
        s.prevPrice = s.price;
        if (impact.splitFactor && impact.splitFactor > 1) {
          if (s.sharesOwned > 0) {
            s.sharesOwned *= impact.splitFactor;
            s.avgBuyPrice = Math.round((s.avgBuyPrice / impact.splitFactor) * 100) / 100;
          }
          s.price = Math.max(s.minPrice, roundMoney(s.price / impact.splitFactor));
        } else if (typeof impact.setPrice === 'number') {
          s.price = clamp(roundMoney(impact.setPrice), s.minPrice, s.maxPrice);
        } else if (typeof impact.pctDelta === 'number') {
          s.price = clamp(roundMoney(s.price * (1 + impact.pctDelta)), s.minPrice, s.maxPrice);
        }
        s.history = [...s.history.slice(-11), s.price];
      }
    }
  }

  if (choice.mentorTip) {
    next.lastMentorTip = choice.mentorTip;
  }

  next.pendingEvent = null;
  settleNegativeCash(next);

  if (next.status === 'playing') {
    checkWinCondition(next);
  }
  return next;
}

export function advanceMonth(state: GameState, rng: RngFn = Math.random): GameState {
  assertPlayable(state);
  if (state.pendingEvent) {
    throw new Error('Resuelve el evento pendiente antes de avanzar al siguiente mes.');
  }

  const next: GameState = structuredClone(state);
  const finBefore = computeFinancials(next);
  const wasLaidOff = next.layoffMonthsRemaining > 0;

  let burnoutPenalty = 0;
  if (next.health < 25 || next.happiness < 20) {
    burnoutPenalty = roundMoney(Math.max(300, finBefore.effectiveFixedExpenses * 0.2));
  }

  const netCashflow = finBefore.monthlyCashflow - burnoutPenalty;
  next.cash += netCashflow;
  next.month += 1;
  next.energy = next.maxEnergy;

  if (next.layoffMonthsRemaining > 0) {
    next.layoffMonthsRemaining -= 1;
  }

  // Natural monthly wear
  next.health = clamp(next.health - 2, 0, 100);
  next.happiness = clamp(next.happiness - 2, 0, 100);

  // Advance macro cycle and update variable bank loan interest rates
  next.macroCycle = nextMacroCycle(next.macroCycle, rng);
  syncBankLoanRates(next);
  const cycleDriftBonus =
    next.macroCycle.id === 'boom' ? 0.03 : next.macroCycle.id === 'recession' ? -0.045 : 0;

  // Update stock market prices with cycle awareness and wider opportunity swings
  for (const s of next.stocks) {
    s.prevPrice = s.price;
    const shock = (rng() * 2 - 1) * s.volatility;
    const revWeight = s.isOpportunityStock ? 0.04 : 0.07;
    const meanReversion = ((s.basePrice - s.price) / s.basePrice) * revWeight;
    const pctChange = s.drift + cycleDriftBonus + shock + meanReversion;
    s.price = clamp(roundMoney(s.price * (1 + pctChange)), s.minPrice, s.maxPrice);
    s.history = [...s.history.slice(-11), s.price];
  }

  // Appreciate owned non-trap assets based on macro cycle
  const assetAppMult =
    next.macroCycle.id === 'inflation' || next.macroCycle.id === 'boom'
      ? 0.015
      : next.macroCycle.id === 'recession'
        ? -0.004
        : 0.007;

  for (const asset of next.ownedAssets) {
    const variance = rng() * 0.008;
    const factor = asset.isTrap ? 0.992 : 1 + assetAppMult + variance;
    asset.currentValue = Math.max(1000, roundMoney(asset.currentValue * factor));
    if (asset.mortgageRemaining > 0) {
      asset.mortgageRemaining = Math.max(0, roundMoney(asset.mortgageRemaining * 0.992));
    }
  }

  next.lastMonthSummary = {
    month: next.month,
    salary: finBefore.effectiveSalary,
    assetPassiveIncome: finBefore.assetPassiveIncome,
    dividendIncome: finBefore.dividendIncome,
    fixedExpenses: finBefore.effectiveFixedExpenses + finBefore.totalTaxes,
    debtPayments: finBefore.debtPayments,
    netCashflow,
    burnoutPenalty,
    wasLaidOff,
  };

  settleNegativeCash(next);

  const finAfter = computeFinancials(next);

  // Refresh market deals with current macro cycle & IQ discount
  next.availableDeals = generateDeals(
    next.cash,
    next.month,
    next.macroCycle.id,
    finAfter.iqDiscountPct,
    rng,
  );

  next.history = [
    ...next.history.slice(-23),
    {
      month: next.month,
      cash: next.cash,
      passiveIncome: finAfter.totalPassiveIncome,
      expenses: finAfter.totalExpenses,
      netWorth: finAfter.netWorth,
      cashflow: finAfter.monthlyCashflow,
    },
  ];

  if (next.status === 'playing') {
    checkWinCondition(next);
  }

  if (next.status === 'playing') {
    next.pendingEvent = generateMonthlyEvent(next, finAfter, rng);
  }

  return next;
}
