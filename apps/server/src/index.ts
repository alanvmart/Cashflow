import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import {
  LIFE_ACTIONS,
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
  sellOwnedAsset,
  sellStock,
  takeBankLoan,
  type GameState,
} from '@cashflow/shared';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { authenticateRequest, type AuthUser } from './auth.js';
import { startTelegramBot } from './bot.js';
import { config } from './config.js';
import { getLeaderboard, getPlayerGame, recordVictory, savePlayerGame } from './db.js';

type Env = {
  Variables: {
    user: AuthUser;
  };
};

const app = new Hono<Env>();

app.use(
  '/api/*',
  cors({
    origin: '*',
    allowHeaders: ['Content-Type', 'x-telegram-init-data', 'x-dev-user-id', 'x-dev-user-name'],
    allowMethods: ['GET', 'POST', 'OPTIONS'],
  }),
);

app.get('/api/health', (c) => c.json({ ok: true, devAuthBypass: config.devAuthBypass }));

app.get('/api/meta', (c) =>
  c.json({
    professions: PROFESSIONS,
    lifeActions: LIFE_ACTIONS,
  }),
);

app.get('/api/leaderboard', (c) => c.json({ entries: getLeaderboard(15) }));

app.use('/api/game/*', async (c, next) => {
  const user = authenticateRequest(c.req.raw.headers);
  if (!user) {
    return c.json({ error: 'Sesión de Telegram inválida o no autorizada.' }, 401);
  }
  c.set('user', user);
  await next();
});

app.use('/api/game', async (c, next) => {
  const user = authenticateRequest(c.req.raw.headers);
  if (!user) {
    return c.json({ error: 'Sesión de Telegram inválida o no autorizada.' }, 401);
  }
  c.set('user', user);
  await next();
});

function respondWithGame(user: AuthUser, state: GameState | null) {
  return {
    user,
    state,
    financials: state ? computeFinancials(state) : null,
  };
}

function persistAndRespond(user: AuthUser, nextState: GameState) {
  savePlayerGame(user.id, user.displayName, nextState);
  const financials = computeFinancials(nextState);
  if (nextState.status === 'won' && nextState.wonAtMonth) {
    recordVictory(
      user.id,
      user.displayName,
      nextState.professionName,
      nextState.wonAtMonth,
      financials.netWorth,
    );
  }
  return { user, state: nextState, financials };
}

function requireExistingGame(user: AuthUser): GameState {
  const state = getPlayerGame(user.id);
  if (!state) {
    throw new Error('No tienes una partida activa. Elige una profesión primero.');
  }
  return state;
}

app.get('/api/game', (c) => {
  const user = c.get('user');
  const state = getPlayerGame(user.id);
  return c.json(respondWithGame(user, state));
});

app.post('/api/game/new', async (c) => {
  const user = c.get('user');
  const body = z.object({ professionId: z.string().min(1) }).parse(await c.req.json());
  const state = createNewGame(body.professionId);
  return c.json(persistAndRespond(user, state));
});

app.post('/api/game/stock/buy', async (c) => {
  const user = c.get('user');
  const body = z
    .object({
      ticker: z.string().min(1),
      shares: z.number().int().positive(),
      useLoan: z.boolean().optional(),
    })
    .parse(await c.req.json());
  const next = buyStock(requireExistingGame(user), body.ticker, body.shares, Boolean(body.useLoan));
  return c.json(persistAndRespond(user, next));
});

app.post('/api/game/stock/sell', async (c) => {
  const user = c.get('user');
  const body = z.object({ ticker: z.string().min(1), shares: z.number().int().positive() }).parse(await c.req.json());
  const next = sellStock(requireExistingGame(user), body.ticker, body.shares);
  return c.json(persistAndRespond(user, next));
});

app.post('/api/game/deal/buy', async (c) => {
  const user = c.get('user');
  const body = z
    .object({
      dealId: z.string().min(1),
      useLoan: z.boolean().optional(),
    })
    .parse(await c.req.json());
  const next = buyDeal(requireExistingGame(user), body.dealId, Math.random, Boolean(body.useLoan));
  return c.json(persistAndRespond(user, next));
});

app.post('/api/game/asset/sell', async (c) => {
  const user = c.get('user');
  const body = z.object({ assetId: z.string().min(1) }).parse(await c.req.json());
  const next = sellOwnedAsset(requireExistingGame(user), body.assetId);
  return c.json(persistAndRespond(user, next));
});

app.post('/api/game/loan/take', async (c) => {
  const user = c.get('user');
  const body = z.object({ amount: z.number().int().positive() }).parse(await c.req.json());
  const next = takeBankLoan(requireExistingGame(user), body.amount);
  return c.json(persistAndRespond(user, next));
});

app.post('/api/game/loan/repay', async (c) => {
  const user = c.get('user');
  const body = z.object({ loanId: z.string().min(1), amount: z.number().int().positive() }).parse(await c.req.json());
  const next = repayLoan(requireExistingGame(user), body.loanId, body.amount);
  return c.json(persistAndRespond(user, next));
});

app.post('/api/game/life', async (c) => {
  const user = c.get('user');
  const body = z.object({ actionId: z.string().min(1) }).parse(await c.req.json());
  const next = performLifeAction(requireExistingGame(user), body.actionId);
  return c.json(persistAndRespond(user, next));
});

app.post('/api/game/event/resolve', async (c) => {
  const user = c.get('user');
  const body = z.object({ choiceId: z.string().min(1) }).parse(await c.req.json());
  const next = resolveEvent(requireExistingGame(user), body.choiceId);
  return c.json(persistAndRespond(user, next));
});

app.post('/api/game/llc', (c) => {
  const user = c.get('user');
  const next = formLLC(requireExistingGame(user));
  return c.json(persistAndRespond(user, next));
});

app.post('/api/game/advance', (c) => {
  const user = c.get('user');
  const next = advanceMonth(requireExistingGame(user));
  return c.json(persistAndRespond(user, next));
});

app.onError((err, c) => {
  if (err instanceof z.ZodError) {
    return c.json({ error: 'Datos de solicitud inválidos.', details: err.errors }, 400);
  }
  return c.json({ error: err.message || 'Error interno del servidor.' }, 400);
});

// Serve built Mini App statically when available (great for single-tunnel testing!)
const webDistDir = path.resolve(process.cwd(), '../web/dist');
if (fs.existsSync(webDistDir)) {
  app.use('/*', serveStatic({ root: path.relative(process.cwd(), webDistDir) }));
  app.get('*', (c) => {
    const indexHtml = fs.readFileSync(path.join(webDistDir, 'index.html'), 'utf8');
    return c.html(indexHtml);
  });
}

startTelegramBot();

serve(
  {
    fetch: app.fetch,
    port: config.port,
  },
  (info) => {
    console.log(`🚀 CashFlow API escuchando en http://localhost:${info.port}`);
  },
);
