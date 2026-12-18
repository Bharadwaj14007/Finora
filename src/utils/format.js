const CURRENCY_META = {
  INR: { symbol: '₹', locale: 'en-IN', label: 'INR (₹) — Indian Rupee', rate: 1 },
  USD: { symbol: '$', locale: 'en-US', label: 'USD ($) — US Dollar', rate: 1 },
  EUR: { symbol: '€', locale: 'de-DE', label: 'EUR (€) — Euro', rate: 1 }
};

export function getCurrencyMeta(code) {
  return CURRENCY_META[code] || CURRENCY_META.INR;
}

export function formatMoney(num, currency = 'INR', { showSign = false, privacy = false } = {}) {
  if (privacy) return getCurrencyMeta(currency).symbol + '•••••';
  const meta = getCurrencyMeta(currency);
  const n = Number.isFinite(num) ? Math.round(num) : 0;
  const absFormatted = Math.abs(n).toLocaleString(meta.locale);
  if (n < 0) return '-' + meta.symbol + absFormatted;
  if (showSign && n > 0) return '+' + meta.symbol + absFormatted;
  return meta.symbol + absFormatted;
}

function trimNum(value) {
  return (Math.round(value * 10) / 10).toFixed(1).replace(/\.0$/, '');
}

export function formatCompactMoney(num, currency = 'INR', { privacy = false } = {}) {
  if (privacy) return getCurrencyMeta(currency).symbol + '•••';
  const meta = getCurrencyMeta(currency);
  const raw = Number.isFinite(num) ? num : 0;
  const sign = raw < 0 ? '-' : '';
  const n = Math.abs(raw);
  if (currency === 'INR') {
    if (n >= 10000000) return `${sign}${meta.symbol}${trimNum(n / 10000000)}Cr`;
    if (n >= 100000) return `${sign}${meta.symbol}${trimNum(n / 100000)}L`;
    if (n >= 1000 && n % 1000 === 0) return `${sign}${meta.symbol}${trimNum(n / 1000)}K`;
    return `${sign}${meta.symbol}${Math.round(n).toLocaleString(meta.locale)}`;
  }
  if (n >= 1000000) return `${sign}${meta.symbol}${trimNum(n / 1000000)}M`;
  if (n >= 1000) return `${sign}${meta.symbol}${trimNum(n / 1000)}K`;
  return `${sign}${meta.symbol}${Math.round(n).toLocaleString(meta.locale)}`;
}

export function escapeCsvCell(value) {
  const s = String(value ?? '');
  if (/[",\n\r]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

export function initialsFromName(name) {
  const parts = String(name || 'A').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'A';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
