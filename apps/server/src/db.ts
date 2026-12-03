import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  computeDailyStreakReward,
  getDailyChallengeForDate,
  getPreviousUtcDateKey,
  getUtcDateKey,
  normalizeGameState,
  type DailyProfile,
  type GameState,
  type LeaderboardEntry,
  type StreakLeaderEntry,
} from '@cashflow/shared';
import { config } from './config.js';

fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });

const db = new DatabaseSync(config.databasePath);
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS players (
    user_id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    state_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS leaderboard (
    user_id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    profession_name TEXT NOT NULL,
    won_at_month INTEGER NOT NULL,
    net_worth INTEGER NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS daily_profiles (
    user_id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    current_streak INTEGER NOT NULL DEFAULT 0,
    best_streak INTEGER NOT NULL DEFAULT 0,
    total_answered INTEGER NOT NULL DEFAULT 0,
    total_correct INTEGER NOT NULL DEFAULT 0,
    total_xp INTEGER NOT NULL DEFAULT 0,
    last_played_date TEXT,
    last_selected_option TEXT,
    last_was_correct INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );
`);

export function getPlayerGame(userId: string): GameState | null {
  const row = db.prepare('SELECT state_json FROM players WHERE user_id = ?').get(userId) as
    | { state_json: string }
    | undefined;
  if (!row) return null;
  try {
    const parsed = JSON.parse(row.state_json) as GameState;
    // Invalidate ancient v1 saves cleanly, smoothly migrate v2 -> v3!
    if (!parsed || parsed.version < 2 || !parsed.macroCycle) {
      return null;
    }
    return normalizeGameState(parsed);
  } catch {
    return null;
  }
}

export function savePlayerGame(userId: string, displayName: string, state: GameState): void {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO players (user_id, display_name, state_json, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       display_name = excluded.display_name,
       state_json = excluded.state_json,
       updated_at = excluded.updated_at`,
  ).run(userId, displayName, JSON.stringify(state), now);
}

export function recordVictory(
  userId: string,
  displayName: string,
  professionName: string,
  wonAtMonth: number,
  netWorth: number,
): void {
  const now = new Date().toISOString();
  const existing = db
    .prepare('SELECT won_at_month, net_worth FROM leaderboard WHERE user_id = ?')
    .get(userId) as { won_at_month: number; net_worth: number } | undefined;

  if (
    existing &&
    (existing.won_at_month < wonAtMonth ||
      (existing.won_at_month === wonAtMonth && existing.net_worth >= netWorth))
  ) {
    return;
  }

  db.prepare(
    `INSERT INTO leaderboard (user_id, display_name, profession_name, won_at_month, net_worth, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       display_name = excluded.display_name,
       profession_name = excluded.profession_name,
       won_at_month = excluded.won_at_month,
       net_worth = excluded.net_worth,
       updated_at = excluded.updated_at`,
  ).run(userId, displayName, professionName, wonAtMonth, netWorth, now);
}

export function getLeaderboard(limit = 10): LeaderboardEntry[] {
  const rows = db
    .prepare(
      `SELECT user_id, display_name, profession_name, won_at_month, net_worth, updated_at
       FROM leaderboard
       ORDER BY won_at_month ASC, net_worth DESC
       LIMIT ?`,
    )
    .all(limit) as Array<{
    user_id: string;
    display_name: string;
    profession_name: string;
    won_at_month: number;
    net_worth: number;
    updated_at: string;
  }>;

  return rows.map((r) => ({
    userId: r.user_id,
    displayName: r.display_name,
    professionName: r.profession_name,
    wonAtMonth: r.won_at_month,
    netWorth: r.net_worth,
    updatedAt: r.updated_at,
  }));
}

interface DailyProfileRow {
  user_id: string;
  display_name: string;
  current_streak: number;
  best_streak: number;
  total_answered: number;
  total_correct: number;
  total_xp: number;
  last_played_date: string | null;
  last_selected_option: string | null;
  last_was_correct: number;
}

export function getDailyProfile(userId: string, dateKey: string = getUtcDateKey()): DailyProfile {
  const row = db
    .prepare('SELECT * FROM daily_profiles WHERE user_id = ?')
    .get(userId) as DailyProfileRow | undefined;

  const challenge = getDailyChallengeForDate(dateKey);
  const yesterdayKey = getPreviousUtcDateKey(dateKey);

  if (!row) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      totalAnswered: 0,
      totalCorrect: 0,
      totalXP: 0,
      lastPlayedDate: null,
      todayAnswered: false,
      todayCorrect: null,
      todaySelectedOptionId: null,
      todayCorrectOptionId: null,
      todayExplanation: null,
    };
  }

  const todayAnswered = row.last_played_date === dateKey;
  const streakAlive = todayAnswered || row.last_played_date === yesterdayKey;

  return {
    currentStreak: streakAlive ? row.current_streak : 0,
    bestStreak: row.best_streak,
    totalAnswered: row.total_answered,
    totalCorrect: row.total_correct,
    totalXP: row.total_xp,
    lastPlayedDate: row.last_played_date,
    todayAnswered,
    todayCorrect: todayAnswered ? row.last_was_correct === 1 : null,
    todaySelectedOptionId: todayAnswered ? row.last_selected_option : null,
    todayCorrectOptionId: todayAnswered ? challenge.correctOptionId : null,
    todayExplanation: todayAnswered ? challenge.explanation : null,
  };
}

export function submitDailyAnswer(
  userId: string,
  displayName: string,
  optionId: string,
  dateKey: string = getUtcDateKey(),
): {
  profile: DailyProfile;
  cashBonus: number;
  iqBonus: number;
  xpGain: number;
  isCorrect: boolean;
} {
  const challenge = getDailyChallengeForDate(dateKey);
  if (!challenge.options.some((o) => o.id === optionId)) {
    throw new Error('Opción inválida para el Pulso Diario.');
  }

  const existing = db
    .prepare('SELECT * FROM daily_profiles WHERE user_id = ?')
    .get(userId) as DailyProfileRow | undefined;

  if (existing && existing.last_played_date === dateKey) {
    throw new Error('Ya completaste el Pulso Diario de hoy. ¡Vuelve mañana para mantener tu racha!');
  }

  const yesterdayKey = getPreviousUtcDateKey(dateKey);
  const prevStreak = existing && existing.last_played_date === yesterdayKey ? existing.current_streak : 0;
  const newStreak = prevStreak + 1;
  const bestStreak = Math.max(existing?.best_streak ?? 0, newStreak);
  const isCorrect = optionId === challenge.correctOptionId;
  const { cashBonus, iqBonus, xpGain } = computeDailyStreakReward(challenge, isCorrect, newStreak);

  const totalAnswered = (existing?.total_answered ?? 0) + 1;
  const totalCorrect = (existing?.total_correct ?? 0) + (isCorrect ? 1 : 0);
  const totalXP = (existing?.total_xp ?? 0) + xpGain;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO daily_profiles (
       user_id, display_name, current_streak, best_streak,
       total_answered, total_correct, total_xp,
       last_played_date, last_selected_option, last_was_correct, updated_at
     )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       display_name = excluded.display_name,
       current_streak = excluded.current_streak,
       best_streak = excluded.best_streak,
       total_answered = excluded.total_answered,
       total_correct = excluded.total_correct,
       total_xp = excluded.total_xp,
       last_played_date = excluded.last_played_date,
       last_selected_option = excluded.last_selected_option,
       last_was_correct = excluded.last_was_correct,
       updated_at = excluded.updated_at`,
  ).run(
    userId,
    displayName,
    newStreak,
    bestStreak,
    totalAnswered,
    totalCorrect,
    totalXP,
    dateKey,
    optionId,
    isCorrect ? 1 : 0,
    now,
  );

  return {
    profile: getDailyProfile(userId, dateKey),
    cashBonus,
    iqBonus,
    xpGain,
    isCorrect,
  };
}

export function getTopStreaks(limit = 10): StreakLeaderEntry[] {
  const rows = db
    .prepare(
      `SELECT user_id, display_name, current_streak, best_streak, total_xp
       FROM daily_profiles
       ORDER BY current_streak DESC, total_xp DESC
       LIMIT ?`,
    )
    .all(limit) as Array<{
    user_id: string;
    display_name: string;
    current_streak: number;
    best_streak: number;
    total_xp: number;
  }>;

  return rows.map((r) => ({
    userId: r.user_id,
    displayName: r.display_name,
    currentStreak: r.current_streak,
    bestStreak: r.best_streak,
    totalXP: r.total_xp,
  }));
}
