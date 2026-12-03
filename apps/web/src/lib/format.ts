export function formatMoney(value: number, signed = false): string {
  const abs = Math.abs(Math.round(value));
  const formatted = `$${abs.toLocaleString('en-US')}`;
  if (value < 0) return `-${formatted}`;
  if (signed && value > 0) return `+${formatted}`;
  return formatted;
}

export function formatCompact(value: number): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 10_000) return `${sign}$${(abs / 1_000).toFixed(1)}k`;
  return `${sign}$${Math.round(abs).toLocaleString('en-US')}`;
}

export function formatMonthLabel(month: number): string {
  const year = Math.floor((month - 1) / 12) + 1;
  const m = ((month - 1) % 12) + 1;
  return `Año ${year} · Mes ${m}`;
}
