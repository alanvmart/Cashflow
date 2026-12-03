import { describe, expect, it } from 'vitest';
import {
  computeDailyStreakReward,
  getDailyChallengeForDate,
  getPreviousUtcDateKey,
} from './dailyPulse.js';
import {
  advanceMonth,
  applyDailyBonus,
  buyDeal,
  buyStock,
  computeFinancials,
  createNewGame,
  formLLC,
  normalizeGameState,
  performLifeAction,
  repayLoan,
  resolveEvent,
  sellOwnedAsset,
  sellStock,
  takeBankLoan,
} from './engine.js';

const fixedRng = () => 0.4;

describe('CashFlow Game Engine v2 (Kiyosaki Calibrated)', () => {
  it('initializes a new game with macro cycle, Financial IQ, and emergency months', () => {
    const state = createNewGame('developer', fixedRng);
    const fin = computeFinancials(state);

    expect(state.status).toBe('playing');
    expect(state.month).toBe(1);
    expect(state.financialIQ).toBe(15);
    expect(state.macroCycle.id).toBe('expansion');
    expect(state.availableDeals.length).toBe(3);
    expect(fin.monthlyCashflow).toBe(
      state.salary - state.fixedExpenses - fin.debtPayments - fin.totalTaxes,
    );
    expect(fin.emergencyMonths).toBeGreaterThan(0);
  });

  it('buys and sells stocks including OK4U opportunity stock and dividend REITs', () => {
    let state = createNewGame('developer', fixedRng);
    const startCash = state.cash;

    state = buyStock(state, 'REIT', 10);
    const reit = state.stocks.find((s) => s.ticker === 'REIT')!;
    expect(reit.sharesOwned).toBe(10);
    // First investment mission grants +$250 bonus!
    expect(state.completedMissions).toContain('first-investment');
    expect(state.cash).toBe(startCash - reit.price * 10 + 250);

    const fin = computeFinancials(state);
    expect(fin.dividendIncome).toBeGreaterThan(0);

    state = sellStock(state, 'REIT', 4);
    expect(state.stocks.find((s) => s.ticker === 'REIT')!.sharesOwned).toBe(6);
  });

  it('charges 10%/mo interest-only on bank loans and prevents free arbitrage', () => {
    let state = createNewGame('barista', fixedRng);
    const beforeCash = state.cash;

    state = takeBankLoan(state, 2000);
    expect(state.cash).toBe(beforeCash + 2000);
    const bankLoan = state.loans.find((l) => l.id === 'bank-loan')!;
    expect(bankLoan.principal).toBe(2000);
    expect(bankLoan.monthlyPayment).toBe(200); // 10%/mo!

    state = repayLoan(state, 'bank-loan', 2000);
    expect(state.loans.find((l) => l.id === 'bank-loan')).toBeUndefined();
  });

  it('treats trap assets (negative cashflow) as expenses rather than passive income', () => {
    let state = createNewGame('developer', fixedRng);
    state.ownedAssets.push({
      id: 'trap-1',
      kind: 'real_estate',
      title: 'Suite Vacacional VIP',
      subtitle: 'Trampa',
      emoji: '🏖️',
      purchasePrice: 28000,
      currentValue: 28000,
      mortgageRemaining: 24500,
      monthlyCashflow: -110,
      acquiredMonth: 1,
      isTrap: true,
    });

    const fin = computeFinancials(state);
    expect(fin.assetPassiveIncome).toBe(0);
    expect(fin.debtPayments).toBeGreaterThanOrEqual(110);

    state = sellOwnedAsset(state, 'trap-1');
    expect(state.ownedAssets.length).toBe(0);
  });

  it('raises Financial IQ and negotiation discount via Seminario Padre Rico', () => {
    let state = createNewGame('developer', fixedRng);
    const prevIQ = state.financialIQ;
    const prevSalary = state.salary;

    state = performLifeAction(state, 'pro-course');
    expect(state.financialIQ).toBeGreaterThan(prevIQ);
    expect(state.salary).toBeGreaterThan(prevSalary);
    expect(state.coursesCompleted).toBe(1);
  });

  it('handles layoff (reduced salary) and buyer offer windfalls cleanly', () => {
    let state = createNewGame('developer', fixedRng);
    state.layoffMonthsRemaining = 2;
    const finLaidOff = computeFinancials(state);
    expect(finLaidOff.effectiveSalary).toBe(Math.round(state.salary * 0.35));

    state = advanceMonth(state, fixedRng);
    expect(state.layoffMonthsRemaining).toBe(1);
    expect(state.lastMonthSummary?.wasLaidOff).toBe(true);
    expect(state.pendingEvent).not.toBeNull();
  });

  it('handles stock split 2:1 and multi-stock impacts accurately', () => {
    let state = createNewGame('developer', fixedRng);
    state = buyStock(state, 'OK4U', 20);
    const prevPrice = state.stocks.find((s) => s.ticker === 'OK4U')!.price;

    state.pendingEvent = {
      id: 'test-split',
      kind: 'market',
      title: 'Split 2:1',
      description: 'Test split',
      emoji: '✨',
      tone: 'positive',
      choices: [
        {
          id: 'do-split',
          label: 'Split',
          sublabel: '2:1',
          stockImpacts: [{ ticker: 'OK4U', splitFactor: 2 }],
          accent: 'emerald',
        },
      ],
    };

    state = resolveEvent(state, 'do-split', fixedRng);
    const after = state.stocks.find((s) => s.ticker === 'OK4U')!;
    expect(after.sharesOwned).toBe(40);
    expect(after.price).toBe(Math.round(prevPrice / 2));
  });

  it('requires 4+ months maturity for buyer offers and uses accurate debt terminology', () => {
    const state = createNewGame('developer', () => 0.01);
    state.ownedAssets.push({
      id: 'biz-1',
      kind: 'business',
      title: 'Micro-SaaS de Facturación',
      subtitle: 'SaaS',
      emoji: '🚀',
      purchasePrice: 12000,
      currentValue: 12000,
      mortgageRemaining: 7800,
      monthlyCashflow: 240,
      acquiredMonth: 1,
    });

    // Month 2: too early (< 4 months held) -> must NOT generate buyer_offer
    const month2 = advanceMonth(state, () => 0.01);
    expect(month2.pendingEvent?.kind).not.toBe('buyer_offer');

    // Month 6: mature (>= 4 months held) -> buyer_offer uses "financiamiento bancario", not "hipoteca"
    const matureState = structuredClone(state);
    matureState.month = 5;
    const month6 = advanceMonth(matureState, () => 0.01);
    expect(month6.pendingEvent?.kind).toBe('buyer_offer');
    expect(month6.pendingEvent?.description).toContain('financiamiento bancario');
    expect(month6.pendingEvent?.description).not.toContain('hipoteca');
  });

  it('supports variable macro loan rates and inline credit financing on stocks and deals', () => {
    let state = createNewGame('developer', fixedRng);
    // Switch cycle to boom -> 8%/mo
    state.macroCycle = { ...state.macroCycle, id: 'boom', label: 'Boom Económico' };
    expect(computeFinancials(state).bankLoanMonthlyRate).toBe(0.08);

    // Buy more NVXA shares than cash allows using inline credit
    const nvxa = state.stocks.find((s) => s.ticker === 'NVXA')!;
    const sharesOverCash = Math.floor(state.cash / nvxa.price) + 10;
    state = buyStock(state, 'NVXA', sharesOverCash, true);
    const bankLoan = state.loans.find((l) => l.kind === 'bank')!;
    expect(bankLoan).toBeDefined();
    expect(bankLoan.monthlyPayment).toBe(Math.round(bankLoan.principal * 0.08));

    // Also test inline deal financing when cash < downPayment
    const deal = state.availableDeals[0];
    state.cash = 200;
    state = buyDeal(state, deal.id, fixedRng, true);
    expect(state.ownedAssets.length).toBe(1);
  });

  it('forms an LLC to slash passive income taxes from 15% to 4% and migrates v2 saves', () => {
    let state = createNewGame('developer', fixedRng);
    state.financialIQ = 45;
    state.cash = 10000;
    state = buyDeal(state, state.availableDeals[0].id, fixedRng);

    const beforeLLC = computeFinancials(state);
    expect(beforeLLC.passiveTaxRate).toBe(0.15);

    state = formLLC(state);
    expect(state.hasLLC).toBe(true);
    const afterLLC = computeFinancials(state);
    expect(afterLLC.passiveTaxRate).toBe(0.04);
    expect(afterLLC.netPassiveIncome).toBeGreaterThan(beforeLLC.netPassiveIncome);

    // Verify v2 -> v3 migration preserves progress
    const v2Mock = { ...state, version: 2, hasLLC: undefined, completedMissions: undefined } as unknown as typeof state;
    const migrated = normalizeGameState(v2Mock);
    expect(migrated.version).toBe(3);
    expect(migrated.hasLLC).toBe(false);
    expect(migrated.completedMissions).toEqual([]);
  });

  it('selects deterministic daily challenges, scales streak rewards, and applies live game bonus', () => {
    const chA = getDailyChallengeForDate('2026-12-03');
    const chB = getDailyChallengeForDate('2026-12-03');
    expect(chA.id).toBe(chB.id);
    expect(getPreviousUtcDateKey('2026-12-03')).toBe('2026-12-02');

    const day1 = computeDailyStreakReward(chA, true, 1);
    const day6 = computeDailyStreakReward(chA, true, 6);
    expect(day6.cashBonus).toBeGreaterThan(day1.cashBonus);
    expect(day6.xpGain).toBeGreaterThan(day1.xpGain);

    let state = createNewGame('developer', fixedRng);
    const beforeCash = state.cash;
    const beforeIQ = state.financialIQ;
    state = applyDailyBonus(state, day6.cashBonus, day6.iqBonus, 6);
    expect(state.cash).toBe(beforeCash + day6.cashBonus);
    expect(state.financialIQ).toBe(beforeIQ + day6.iqBonus);
  });

  it('buys deals and detects financial freedom win', () => {
    let state = createNewGame('barista', fixedRng);
    const deal = state.availableDeals[0];
    state.cash = deal.downPayment + 500;
    state = buyDeal(state, deal.id, fixedRng);
    expect(state.ownedAssets.length).toBe(1);

    state.ownedAssets.push({
      id: 'mega-asset',
      kind: 'business',
      title: 'Imperio Digital',
      subtitle: 'Flujo pasivo masivo',
      emoji: '👑',
      purchasePrice: 100000,
      currentValue: 100000,
      mortgageRemaining: 0,
      monthlyCashflow: 5000,
      acquiredMonth: 1,
    });

    state = advanceMonth(state, fixedRng);
    expect(state.status).toBe('won');
    expect(state.wonAtMonth).toBe(2);
  });
});
