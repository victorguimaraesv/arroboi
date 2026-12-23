import type { CountryCode, CurrencyCode, Lot } from '../types';

export const CURRENCY_SYMBOL: Record<CurrencyCode, string> = {
  BRL: 'R$',
  USD: 'US$',
  PYG: '₲',
};

/** Cotações estimadas usadas para filtro/ordenação. Não são cotações financeiras. */
export const BRL_EST_RATE: Record<CurrencyCode, number> = {
  BRL: 1,
  USD: 5.45,
  PYG: 0.00074,
};

export function toBrl(value: number, currency: CurrencyCode): number {
  return Math.round(value * BRL_EST_RATE[currency]);
}

export function formatMoney(value: number, currency: CurrencyCode): string {
  const symbol = CURRENCY_SYMBOL[currency];
  if (currency === 'PYG') {
    return `${symbol} ${Math.round(value).toLocaleString('es-PY')}`;
  }
  const decimals = value % 1 === 0 ? 0 : 2;
  const formatted = value.toLocaleString(currency === 'USD' ? 'en-US' : 'pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${symbol} ${formatted}`;
}

export function formatCompact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace('.', ',')}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1).replace('.', ',')}k`;
  return String(value);
}

export function formatNumber(value: number): string {
  return value.toLocaleString('pt-BR');
}

export function arrobas(weightKg: number): number {
  return Math.round((weightKg / 30) * 10) / 10;
}

export function formatWeight(weightKg: number): string {
  return `${formatNumber(Math.round(weightKg))} kg (${arrobas(weightKg).toFixed(1).replace('.', ',')} @)`;
}

export function formatAge(months: number): string {
  if (months < 12) return `${months} ${months === 1 ? 'mês' : 'meses'}`;
  const years = months / 12;
  const rounded = Math.round(years * 2) / 2;
  const label = Number.isInteger(rounded)
    ? `${rounded} ${rounded === 1 ? 'ano' : 'anos'}`
    : `${rounded.toFixed(1).replace('.', ',')} anos`;
  return label;
}

export function formatDistance(km: number): string {
  if (!Number.isFinite(km)) return '—';
  if (km < 1) return 'aqui';
  if (km < 10) return `${km.toFixed(1).replace('.', ',')} km`;
  return `${Math.round(km).toLocaleString('pt-BR')} km`;
}

export function lotTotal(lot: Lot): number {
  return lot.price_unit === 'arroba'
    ? lot.price * arrobas(lot.avg_weight_kg) * lot.quantity
    : lot.price * lot.quantity;
}

export function formatLotTotal(lot: Lot): string {
  return formatMoney(lotTotal(lot), lot.currency);
}

/**
 * Fuso de referência do anúncio/notícia. O app é binacional (BR + PY) e a
 * base é UTC (`timestamptz` no Postgres): sem isto o horário saía no fuso do
 * aparelho — num device em UTC aparecia 4 h adiantado em relação à praça.
 */
export const COUNTRY_TIME_ZONE: Record<CountryCode, string> = {
  BR: 'America/Campo_Grande',
  PY: 'America/Asuncion',
};

/**
 * Tempo relativo curto. `now` vem do `useNow()` (que atualiza sozinho), então
 * o rótulo não congela enquanto a tela está aberta.
 *
 * `now` aceita `Date` ou epoch ms para manter compatibilidade com chamadas
 * antigas: `timeAgo(iso)` e `timeAgo(iso, now)`.
 */
export function timeAgo(iso: string, now: Date | number = Date.now()): string {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return '—';
  const current = typeof now === 'number' ? now : now.getTime();
  const diff = Math.max(0, current - then);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'agora';
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  // "ontem" é dia de calendário no fuso de quem lê, não 24 h corridas.
  const dayStart = (value: number) => {
    const date = new Date(value);
    date.setHours(0, 0, 0, 0);
    return date.getTime();
  };
  const days = Math.round((dayStart(current) - dayStart(then)) / 86_400_000);
  if (days <= 1) return 'ontem';
  if (days < 30) return `há ${days} dias`;
  const months = Math.floor(days / 30);
  if (months < 12) return `há ${months} ${months === 1 ? 'mês' : 'meses'}`;
  const years = Math.floor(months / 12);
  return `há ${years} ${years === 1 ? 'ano' : 'anos'}`;
}

/** Data + hora curtas (dd/mm • hh:mm) no fuso do país do anúncio, quando houver. */
export function formatDateTime(iso: string, country?: CountryCode): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: country ? COUNTRY_TIME_ZONE[country] : undefined,
  });
}

/** Só a hora (hh:mm) no fuso do país — usado em "publicado às 14:20". */
export function formatClock(iso: string, country?: CountryCode): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: country ? COUNTRY_TIME_ZONE[country] : undefined,
  });
}

export function countryLabel(country: CountryCode): string {
  return country === 'BR' ? 'Brasil' : 'Paraguai';
}

export function countryFlag(country: CountryCode): string {
  return country === 'BR' ? '🇧🇷' : '🇵🇾';
}

export function priceUnitLabel(unit: Lot['price_unit']): string {
  if (unit === 'arroba') return '@';
  if (unit === 'dose') return 'dose';
  if (unit === 'partida') return 'partida';
  return 'cab.';
}

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}
