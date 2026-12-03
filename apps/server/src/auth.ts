import crypto from 'node:crypto';
import { config } from './config.js';

export interface AuthUser {
  id: string;
  displayName: string;
  username?: string;
  isTelegram: boolean;
}

export function verifyTelegramInitData(initData: string, botToken: string): AuthUser | null {
  if (!initData || !botToken) return null;

  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;

  params.delete('hash');
  const dataCheckString = Array.from(params.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const computedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  const hashBuf = Buffer.from(hash, 'hex');
  const computedBuf = Buffer.from(computedHash, 'hex');
  if (hashBuf.length !== computedBuf.length || !crypto.timingSafeEqual(hashBuf, computedBuf)) {
    return null;
  }

  const userRaw = params.get('user');
  if (!userRaw) return null;

  try {
    const parsed = JSON.parse(userRaw) as {
      id: number;
      first_name?: string;
      last_name?: string;
      username?: string;
    };
    const fullName = [parsed.first_name, parsed.last_name].filter(Boolean).join(' ').trim();
    return {
      id: String(parsed.id),
      displayName: fullName || parsed.username || `Jugador ${parsed.id}`,
      username: parsed.username,
      isTelegram: true,
    };
  } catch {
    return null;
  }
}

export function authenticateRequest(headers: Headers): AuthUser | null {
  const tgInitData = headers.get('x-telegram-init-data');
  if (tgInitData && config.botToken) {
    const verified = verifyTelegramInitData(tgInitData, config.botToken);
    if (verified) return verified;
  }

  if (config.devAuthBypass) {
    const devId = headers.get('x-dev-user-id')?.trim() || 'dev-player-1';
    const devName = headers.get('x-dev-user-name')?.trim() || 'Jugador Local';
    return {
      id: devId,
      displayName: devName,
      isTelegram: false,
    };
  }

  return null;
}
