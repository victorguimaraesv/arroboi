import type { Lot } from '../types';
import { COUNTRY_TIME_ZONE } from './format';

const DAY = 86_400_000;

/** Venda direta sem data explícita continua válida por 60 dias. */
export const DIRECT_SALE_DAYS = 60;
/** Leilão sem data explícita e ao vivo há mais de 2 dias é considerado vencido. */
export const AUCTION_STALE_HOURS = 48;

export function parseDate(value?: string | null): number | null {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}

/** Encerrado explicitamente pela leiloeira/vendedor. */
export function isClosed(lot: Lot): boolean {
  return lot.auction_status === 'closed';
}

/**
 * Vencido = encerrado, com `expires_at` no passado, venda direta com mais de
 * 60 dias ou leilão cujo evento já terminou (data + 6h de tolerância).
 */
export function isExpired(lot: Lot, now = Date.now()): boolean {
  if (isClosed(lot)) return true;

  const expires = parseDate(lot.expires_at);
  if (expires !== null && expires < now) return true;

  const event = parseDate(lot.event_at);
  if (event !== null && event + 6 * 3600_000 < now) return true;

  const created = parseDate(lot.created_at);

  if (lot.source_type === 'leilao') {
    if (event !== null) return false;
    if (created !== null && lot.auction_status === 'live') {
      return now - created > AUCTION_STALE_HOURS * 3600_000;
    }
    return false;
  }

  if (created !== null && now - created > DIRECT_SALE_DAYS * DAY) return true;
  return false;
}

/** O que aparece no feed e na agenda: ativo e não vencido. */
export function isLotVisible(lot: Lot, now = Date.now()): boolean {
  return Boolean(lot.is_active) && !isExpired(lot, now);
}

/** Destaque só vale enquanto `featured_until` não passou. */
export function isFeaturedActive(lot: Lot, now = Date.now()): boolean {
  if (!lot.is_featured) return false;
  const until = parseDate(lot.featured_until);
  return until === null || until > now;
}

/** Rótulo curto do estado do anúncio para o perfil e o card. */
export function lotStateLabel(lot: Lot, now = Date.now()): 'ativo' | 'pausado' | 'encerrado' | 'vencido' {
  if (isClosed(lot)) return 'encerrado';
  if (!lot.is_active) return 'pausado';
  if (isExpired(lot, now)) return 'vencido';
  return 'ativo';
}

/**
 * URL de transmissão aceita: só http(s), nunca domínio de exemplo nem o próprio
 * app. O domínio oficial é `arroboi.pages.dev` (e previews `*.arroboi.pages.dev`);
 * o antigo `arroboi.app/anuncio` não existe mais.
 */
export function validLiveUrl(value?: string): string | null {
  const url = (value ?? '').trim();
  if (!/^https?:\/\//i.test(url)) return null;
  if (/example\.com/i.test(url)) return null;
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host === 'arroboi.pages.dev' || host.endsWith('.arroboi.pages.dev')) return null;
  } catch {
    return null;
  }
  return url;
}

/** Data amigável para leilão (dd/mm • hh:mm) no fuso do país do lote. */
export function eventLabel(lot: Lot): string | null {
  const time = parseDate(lot.event_at);
  if (time === null) return null;
  return new Date(time).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: COUNTRY_TIME_ZONE[lot.country_code],
  });
}
