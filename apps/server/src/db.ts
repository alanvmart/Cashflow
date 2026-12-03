import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { normalizeGameState, type GameState, type LeaderboardEntry } from '@cashflow/shared';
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
