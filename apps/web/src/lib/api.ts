import type {
  DailyPulseResponse,
  FinancialSummary,
  GameState,
  LeaderboardEntry,
  LifeAction,
  Profession,
} from '@cashflow/shared';
import { getDevIdentity, getTelegramWebApp } from './telegram';

export interface GameResponse {
  user: {
    id: string;
    displayName: string;
    isTelegram: boolean;
  };
  state: GameState | null;
  financials: FinancialSummary | null;
}

export interface MetaResponse {
  professions: Profession[];
  lifeActions: LifeAction[];
}

function authHeaders(): Record<string, string> {
  const tg = getTelegramWebApp();
  if (tg?.initData) {
    return {
      'Content-Type': 'application/json',
      'x-telegram-init-data': tg.initData,
    };
  }
  const dev = getDevIdentity();
  return {
    'Content-Type': 'application/json',
    'x-dev-user-id': dev.id,
    'x-dev-user-name': dev.name,
  };
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...options,
    headers: {
      ...authHeaders(),
      ...(options?.headers ?? {}),
    },
  });

  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Error al comunicarse con el servidor.');
  }
  return data;
}

export const api = {
  getMeta: () => request<MetaResponse>('/api/meta'),
  getGame: () => request<GameResponse>('/api/game'),
  getDaily: () => request<DailyPulseResponse>('/api/daily'),
  answerDaily: (optionId: string) =>
    request<{ daily: DailyPulseResponse; game: GameResponse | null }>('/api/daily/answer', {
      method: 'POST',
      body: JSON.stringify({ optionId }),
    }),
  getLeaderboard: () => request<{ entries: LeaderboardEntry[] }>('/api/leaderboard'),
  newGame: (professionId: string) =>
    request<GameResponse>('/api/game/new', {
      method: 'POST',
      body: JSON.stringify({ professionId }),
    }),
  buyStock: (ticker: string, shares: number, useLoan = false) =>
    request<GameResponse>('/api/game/stock/buy', {
      method: 'POST',
      body: JSON.stringify({ ticker, shares, useLoan }),
    }),
  sellStock: (ticker: string, shares: number) =>
    request<GameResponse>('/api/game/stock/sell', {
      method: 'POST',
      body: JSON.stringify({ ticker, shares }),
    }),
  buyDeal: (dealId: string, useLoan = false) =>
    request<GameResponse>('/api/game/deal/buy', {
      method: 'POST',
      body: JSON.stringify({ dealId, useLoan }),
    }),
  sellAsset: (assetId: string) =>
    request<GameResponse>('/api/game/asset/sell', {
      method: 'POST',
      body: JSON.stringify({ assetId }),
    }),
  takeLoan: (amount: number) =>
    request<GameResponse>('/api/game/loan/take', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    }),
  repayLoan: (loanId: string, amount: number) =>
    request<GameResponse>('/api/game/loan/repay', {
      method: 'POST',
      body: JSON.stringify({ loanId, amount }),
    }),
  lifeAction: (actionId: string) =>
    request<GameResponse>('/api/game/life', {
      method: 'POST',
      body: JSON.stringify({ actionId }),
    }),
  formLLC: () =>
    request<GameResponse>('/api/game/llc', {
      method: 'POST',
    }),
  resolveEvent: (choiceId: string) =>
    request<GameResponse>('/api/game/event/resolve', {
      method: 'POST',
      body: JSON.stringify({ choiceId }),
    }),
  advanceMonth: () =>
    request<GameResponse>('/api/game/advance', {
      method: 'POST',
    }),
};
