import path from 'node:path';
import { pathToFileURL } from 'node:url';

const engineUrl = pathToFileURL(
  path.resolve(process.cwd(), 'packages/shared/dist/index.js'),
).href;

const {
  PROFESSIONS,
  advanceMonth,
  buyDeal,
  buyStock,
  computeFinancials,
  createNewGame,
  formLLC,
  performLifeAction,
  repayLoan,
  resolveEvent,
  sellStock,
  takeBankLoan,
} = await import(engineUrl);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function runSingle(professionId, strategy, seed, maxMonths = 90) {
  const rng = mulberry32(seed);
  let state = createNewGame(professionId, rng);

  for (let step = 0; step < maxMonths && state.status === 'playing'; step++) {
    if (state.pendingEvent) {
      const ev = state.pendingEvent;
      let pick = ev.choices[0];

      if (strategy === 'impulsive_doodad') {
        pick = ev.choices.find((c) => c.addLoan) ?? ev.choices[0];
      } else if (ev.kind === 'doodad') {
        pick = ev.choices[ev.choices.length - 1];
      } else if (ev.kind === 'buyer_offer') {
        const fin = computeFinancials(state);
        pick = fin.freedomProgress < 65 ? ev.choices[0] : ev.choices[1];
      } else {
        pick =
          ev.choices.find((c) => (c.cashDelta ?? 0) > 0 && state.health > 40) ??
          ev.choices.find((c) => (c.iqDelta ?? 0) >= 6 && state.cash > 800) ??
          ev.choices[0];
      }

      state = resolveEvent(state, pick.id, rng);
      if (state.status !== 'playing') break;
    }

    if (state.health < 38 && state.energy > 0 && state.cash >= 180) {
      state = performLifeAction(state, 'wellness-gym');
    }
    if (state.happiness < 32 && state.energy > 0 && state.cash >= 340) {
      state = performLifeAction(state, 'weekend-getaway');
    }

    const fin = computeFinancials(state);

    if (strategy === 'rich_dad_llc_pro') {
      // Pay off expensive variable bank loans first
      const bankLoan = state.loans.find((l) => l.kind === 'bank');
      if (bankLoan && state.cash > fin.totalExpenses + 500) {
        state = repayLoan(state, bankLoan.id, Math.min(bankLoan.principal, state.cash - fin.totalExpenses));
        if (state.status !== 'playing') break;
      }

      // Form LLC as soon as eligible + reserve safe
      const fNow = computeFinancials(state);
      if (fNow.canFormLLC && state.cash >= fNow.llcCost + 800) {
        state = formLLC(state);
        if (state.status !== 'playing') break;
      }

      // Flip OK4U crashes (<= $10 buy, >= $28 sell)
      const ok4u = state.stocks.find((s) => s.ticker === 'OK4U');
      if (ok4u && ok4u.sharesOwned > 0 && ok4u.price >= 28) {
        state = sellStock(state, 'OK4U', ok4u.sharesOwned);
      } else if (ok4u && ok4u.price <= 10 && state.cash > 1400) {
        const budget = Math.floor((state.cash - 1000) * 0.6);
        const shares = Math.floor(budget / ok4u.price);
        if (shares > 0) {
          state = buyStock(state, 'OK4U', shares);
          if (state.status !== 'playing') break;
        }
      }

      // Take 2 seminars early to hit IQ >= 40 for Trap Radar, discounts & LLC
      if (state.coursesCompleted < 2 && state.energy > 0 && state.cash > 2000 && state.health > 45) {
        state = performLifeAction(state, 'pro-course');
      }

      // Buy positive deals keeping ~1.1 months emergency buffer
      const reserve = Math.round(computeFinancials(state).totalExpenses * 1.1);
      const goodDeals = state.availableDeals
        .filter((d) => d.monthlyCashflow > 0)
        .sort((a, b) => b.monthlyCashflow / b.downPayment - a.monthlyCashflow / a.downPayment);

      for (const deal of goodDeals) {
        if (state.status === 'playing' && state.energy > 0 && state.cash - deal.downPayment >= reserve) {
          state = buyDeal(state, deal.id, rng);
        }
      }
    } else if (strategy === 'disciplined_deals') {
      const goodDeals = state.availableDeals
        .filter((d) => d.monthlyCashflow > 0)
        .sort((a, b) => b.monthlyCashflow / b.downPayment - a.monthlyCashflow / a.downPayment);
      for (const deal of goodDeals) {
        if (state.status === 'playing' && state.energy > 0 && state.cash >= deal.downPayment) {
          state = buyDeal(state, deal.id, rng);
        }
      }
    } else if (strategy === 'reckless_borrower') {
      for (const deal of [...state.availableDeals]) {
        if (state.status !== 'playing' || state.energy <= 0) break;
        const shortfall = deal.downPayment - state.cash;
        if (shortfall > 0) {
          const need = Math.ceil(shortfall / 500) * 500;
          const fNow = computeFinancials(state);
          if (need <= fNow.availableCredit) {
            state = takeBankLoan(state, need);
          }
        }
        if (state.cash >= deal.downPayment) {
          state = buyDeal(state, deal.id, rng);
        }
      }
    } else if (strategy === 'impulsive_doodad') {
      for (const deal of [...state.availableDeals]) {
        if (state.status === 'playing' && state.energy > 0 && state.cash >= deal.downPayment) {
          state = buyDeal(state, deal.id, rng);
        }
      }
    }

    if (state.status !== 'playing') break;
    state = advanceMonth(state, rng);
  }

  const finEnd = computeFinancials(state);
  return {
    status: state.status,
    month: state.wonAtMonth ?? state.month,
    freedom: finEnd.freedomProgress,
    iq: state.financialIQ,
    hasLLC: state.hasLLC,
  };
}

const STRATEGIES = ['rich_dad_llc_pro', 'disciplined_deals', 'reckless_borrower', 'impulsive_doodad'];
const RUNS = 150;
const rows = [];

for (const prof of PROFESSIONS) {
  for (const strat of STRATEGIES) {
    let wins = 0;
    let bankrupts = 0;
    let winMonths = 0;
    let avgFreedom = 0;
    let avgIQ = 0;
    let llcCount = 0;

    for (let i = 0; i < RUNS; i++) {
      const r = runSingle(prof.id, strat, 3000 + i * 37);
      avgFreedom += r.freedom;
      avgIQ += r.iq;
      if (r.hasLLC) llcCount++;
      if (r.status === 'won') {
        wins++;
        winMonths += r.month;
      } else if (r.status === 'bankrupt') {
        bankrupts++;
      }
    }

    rows.push({
      profession: prof.id,
      strategy: strat,
      winRate: `${Math.round((wins / RUNS) * 100)}%`,
      bankrupt: `${Math.round((bankrupts / RUNS) * 100)}%`,
      avgMonths: wins > 0 ? (winMonths / wins).toFixed(1) : 'N/A',
      llcRate: `${Math.round((llcCount / RUNS) * 100)}%`,
      avgIQ: Math.round(avgIQ / RUNS),
    });
  }
}

console.table(rows);
