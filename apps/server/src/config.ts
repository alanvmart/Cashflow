import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

const rootEnv = path.resolve(process.cwd(), '../../.env');
const localEnv = path.resolve(process.cwd(), '.env');

if (fs.existsSync(rootEnv)) {
  dotenv.config({ path: rootEnv });
} else if (fs.existsSync(localEnv)) {
  dotenv.config({ path: localEnv });
}

export const config = {
  port: Number(process.env.PORT ?? 3001),
  botToken: process.env.BOT_TOKEN?.trim() ?? '',
  webappUrl: process.env.WEBAPP_URL?.trim() ?? 'http://localhost:5173',
  devAuthBypass:
    process.env.DEV_AUTH_BYPASS !== undefined
      ? process.env.DEV_AUTH_BYPASS.toLowerCase() === 'true'
      : process.env.NODE_ENV !== 'production',
  databasePath: path.resolve(process.cwd(), process.env.DATABASE_PATH ?? '../../data/cashflow.db'),
};
