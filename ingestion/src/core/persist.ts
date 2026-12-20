import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { CONFIG, hasSupabase } from '../config';
import type { Logger } from '../core/logger';
import type { Connector } from '../connectors/types';
import type { ConnectorRunResult, NormalizedLot } from '../types';

export interface SyncResult {
  inserted: number;
  updated: number;
}

interface ExistingRow {
  id: string;
  source_hash: string;
  price: number;
  price_brl_est: number;
  currency: string;
  auction_status: string | null;
  is_active: boolean;
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

/** Repositório de persistência. Sem Supabase, opera em modo relatório (dry-run). */
export class LotRepository {
  private client: SupabaseClient | null;

  constructor(private readonly log: Logger) {
    this.client = hasSupabase()
      ? createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey, {
          auth: { persistSession: false },
        })
      : null;
  }

  get enabled(): boolean {
    return Boolean(this.client);
  }

  async startRun(connector: Connector, startedAt: Date): Promise<string | null> {
    if (!this.client) return null;
    const { data, error } = await this.client
      .from('ingestion_runs')
      .insert({
        connector_name: connector.name,
        country_code: connector.countryCode,
        started_at: startedAt.toISOString(),
        status: 'running',
        notes: connector.kind,
      })
      .select('id')
      .single();
    if (error) {
      this.log.warn(`não foi possível abrir ingestion_run: ${error.message}`);
      return null;
    }
    return data?.id ?? null;
  }

  async finishRun(runId: string | null, result: ConnectorRunResult): Promise<void> {
    if (!this.client || !runId) return;
    const { error } = await this.client
      .from('ingestion_runs')
      .update({
        finished_at: new Date().toISOString(),
        items_found: result.items_found,
        items_inserted: result.items_inserted,
        items_updated: result.items_updated,
        errors_count: result.errors.length,
        status: result.status,
        notes: result.errors.length ? result.errors.slice(0, 3).join(' | ') : result.connector,
      })
      .eq('id', runId);
    if (error) this.log.warn(`falha ao fechar ingestion_run: ${error.message}`);
  }

  async sync(connector: Connector, lots: NormalizedLot[], dryRun: boolean): Promise<SyncResult> {
    if (!this.client || dryRun) {
      return { inserted: lots.length, updated: 0 };
    }

    const existing: ExistingRow[] = [];
    for (const group of chunk(lots, 80)) {
      const hashes = group.map((lot) => lot.source_hash);
      const { data, error } = await this.client
        .from('lots')
        .select('id, source_hash, price, price_brl_est, currency, auction_status, is_active')
        .in('source_hash', hashes);
      if (error) throw new Error(`select lots: ${error.message}`);
      existing.push(...((data ?? []) as ExistingRow[]));
    }

    const byHash = new Map(existing.map((row) => [row.source_hash, row]));
    const toInsert: NormalizedLot[] = [];
    const toUpdate: { lot: NormalizedLot; row: ExistingRow }[] = [];

    for (const lot of lots) {
      const row = byHash.get(lot.source_hash);
      if (row) toUpdate.push({ lot, row });
      else toInsert.push(lot);
    }

    let inserted = 0;
    let updated = 0;

    for (const group of chunk(toInsert, 40)) {
      const { error } = await this.client.from('lots').insert(group);
      if (error) throw new Error(`insert lots: ${error.message}`);
      inserted += group.length;
    }

    for (const { lot, row } of toUpdate) {
      const priceChanged = Number(row.price) !== lot.price || row.currency !== lot.currency;
      const statusChanged =
        (row.auction_status ?? null) !== (lot.auction_status ?? null) || !row.is_active;

      if (!priceChanged && !statusChanged) {
        await this.client
          .from('lots')
          .update({ last_seen_at: lot.last_seen_at, missing_runs: 0, is_active: true })
          .eq('source_hash', lot.source_hash);
        continue;
      }

      const { error } = await this.client
        .from('lots')
        .update({
          price: lot.price,
          price_brl_est: lot.price_brl_est,
          currency: lot.currency,
          auction_status: lot.auction_status,
          last_seen_at: lot.last_seen_at,
          missing_runs: 0,
          is_active: true,
        })
        .eq('source_hash', lot.source_hash);
      if (error) throw new Error(`update lots: ${error.message}`);
      updated += 1;
    }

    this.log.info(
      `${connector.name}: ${inserted} inseridos, ${updated} atualizados (${
        toUpdate.length - updated
      } sem mudança de preço/status)`,
    );
    return { inserted, updated };
  }

  /**
   * Regra de qualidade: lotes que sumiram da fonte por N execuções consecutivas
   * são desativados (não apagados, preservando histórico e preço).
   */
  async markMissing(connector: Connector, runStartedAt: Date, dryRun: boolean): Promise<number> {
    if (!this.client || dryRun) return 0;

    const { data: stale, error } = await this.client
      .from('lots')
      .select('id, missing_runs')
      .eq('origin', connector.name)
      .eq('is_active', true)
      .lt('last_seen_at', runStartedAt.toISOString());

    if (error) {
      this.log.warn(`falha ao buscar lotes ausentes: ${error.message}`);
      return 0;
    }

    let deactivated = 0;
    for (const row of stale ?? []) {
      const nextMissing = Number(row.missing_runs ?? 0) + 1;
      const shouldDeactivate = nextMissing >= CONFIG.maxMissingRuns;
      const { error: updateError } = await this.client
        .from('lots')
        .update({ missing_runs: nextMissing, is_active: !shouldDeactivate })
        .eq('id', row.id);
      if (updateError) {
        this.log.warn(`falha ao atualizar lote ${row.id}: ${updateError.message}`);
        continue;
      }
      if (shouldDeactivate) deactivated += 1;
    }

    if (deactivated > 0) {
      this.log.warn(
        `${deactivated} lote(s) de ${connector.name} desativados após ${CONFIG.maxMissingRuns} execuções ausentes`,
      );
    }
    return deactivated;
  }
}
