interface TelegramWebApp {
  initData: string;
  initDataUnsafe?: {
    user?: {
      id: number;
      first_name?: string;
      last_name?: string;
      username?: string;
    };
  };
  ready: () => void;
  expand: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  HapticFeedback?: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
    selectionChanged: () => void;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

export function getTelegramWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null;
  const tg = window.Telegram?.WebApp;
  if (!tg || !tg.initData) return null;
  return tg;
}

export function initTelegramApp(): void {
  const tg = window.Telegram?.WebApp;
  if (!tg) return;
  try {
    tg.ready();
    tg.expand();
    tg.setHeaderColor?.('#070913');
    tg.setBackgroundColor?.('#070913');
  } catch {
    // Ignore when running outside Telegram
  }
}

export function haptic(kind: 'tap' | 'heavy' | 'success' | 'error' | 'select' = 'tap'): void {
  const fb = window.Telegram?.WebApp?.HapticFeedback;
  if (!fb) return;
  try {
    if (kind === 'tap') fb.impactOccurred('light');
    else if (kind === 'heavy') fb.impactOccurred('medium');
    else if (kind === 'success') fb.notificationOccurred('success');
    else if (kind === 'error') fb.notificationOccurred('error');
    else if (kind === 'select') fb.selectionChanged();
  } catch {
    // Ignore unsupported clients
  }
}

export function getDevIdentity(): { id: string; name: string } {
  const key = 'cashflow_dev_user_id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = `web_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(key, id);
  }
  return { id, name: 'Inversor Web' };
}
