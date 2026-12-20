import { createHash } from 'node:crypto';
import type { NormalizedLot, RawLot } from '../types';

const clean = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * Hash determinístico para deduplicação:
 *  - com external_id: source + país + id externo
 *  - sem external_id: source + título + cidade + preço + data (fallback exigido)
 */
export function buildSourceHash(connector: string, country: string, raw: RawLot): string {
  const identity = raw.externalId
    ? `${connector}|${country}|${raw.externalId}`
    : `${connector}|${country}|${clean(raw.title)}|${clean(raw.city ?? '')}|${String(
        raw.price ?? '',
      )}|${(raw.rawDate ?? '').slice(0, 10)}`;
  return createHash('sha256').update(identity).digest('hex').slice(0, 40);
}

export function dedupeLots(lots: NormalizedLot[]): {
  unique: NormalizedLot[];
  duplicates: NormalizedLot[];
} {
  const byHash = new Map<string, NormalizedLot>();
  const duplicates: NormalizedLot[] = [];

  for (const lot of lots) {
    const existing = byHash.get(lot.source_hash);
    if (!existing) {
      byHash.set(lot.source_hash, lot);
      continue;
    }
    // Mantém o registro mais recente (preço/status atualizados).
    const existingDate = new Date(existing.last_seen_at).getTime();
    const nextDate = new Date(lot.last_seen_at).getTime();
    if (nextDate >= existingDate) {
      duplicates.push(existing);
      byHash.set(lot.source_hash, lot);
    } else {
      duplicates.push(lot);
    }
  }

  return { unique: [...byHash.values()], duplicates };
}

/** Compara preço/status para decidir se vale atualizar o registro existente. */
export function changedFields(previous: NormalizedLot, next: NormalizedLot): string[] {
  const changes: string[] = [];
  if (previous.price !== next.price) changes.push('price');
  if (previous.price_brl_est !== next.price_brl_est) changes.push('price_brl_est');
  if (previous.currency !== next.currency) changes.push('currency');
  if (previous.auction_status !== next.auction_status) changes.push('auction_status');
  if (previous.is_active !== next.is_active) changes.push('is_active');
  return changes;
}
