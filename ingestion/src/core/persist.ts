import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { CONFIG, canWriteSupabase, supabaseWriteProblem } from '../config';
import type { Logger } from '../core/logger';
import type { Connector } from '../connectors/types';
import type { ConnectorRunResult, NormalizedLot } from '../types';
import { buildPriceHistoryRows, pricePointsFromLots } from './priceHistory';

export interface SyncResult {
  inserted: number;
  updated: number;
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

/** Dica para os erros que já custaram uma execução inteira em silêncio. */
function writeHint(message: string): string {
  if (/permission denied|42501/i.test(message)) {
    return (
      ' — confirme que SUPABASE_SERVICE_ROLE_KEY é a chave service_role e que' +
      ' database/migrations/20261223_grants_feed_publico.sql foi aplicada'
    );
  }
  return '';
}

/** Repositório de persistência. Sem service_role, opera em modo relatório (dry-run). */
export class LotRepository {
  private client: SupabaseClient | null;

  constructor(private readonly log: Logger) {
    const problem = supabaseWriteProblem();
    this.client = canWriteSupabase()
      ? createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey, {
          auth: { persistSession: false },
        })
      : null;
    if (problem) {
      // Nunca cria cliente com anon key: só geraria 401 no meio do relatório.
      // Em dry-run o CLI já imprime `supabase=...` na abertura, então isso fica só no debug.
      const message = `Supabase sem escrita (${problem}) — nada será gravado.`;
      if (CONFIG.dryRun) this.log.debug(message);
      else this.log.warn(message);
    }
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
      this.log.warn(`não foi possível abrir ingestion_run: ${error.message}${writeHint(error.message)}`);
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
    if (error) this.log.warn(`falha ao fechar ingestion_run: ${error.message}${writeHint(error.message)}`);
  }

  async sync(connector: Connector, lots: NormalizedLot[], dryRun: boolean): Promise<SyncResult> {
    if (!this.client || dryRun) {
      // Simulação não grava: reportar "inseridos" aqui foi o que fez o log da
      // ingestão dizer `inserted=18` com a tabela `lots` vazia.
      this.log.warn(
        `${connector.name}: simulação (dry-run) — ${lots.length} lote(s) seriam gravados, nada foi escrito`,
      );
      return { inserted: 0, updated: 0 };
    }

    // 1) Dedupe por source_hash (unique) + fallback por (source_url, country).
    const existingHashes = new Set<string>();
    const byUrl = new Map<string, { id: string; source_hash: string }>();
    for (const group of chunk(lots, 80)) {
      const hashes = group.map((lot) => lot.source_hash);
      const { data, error } = await this.client
        .from('lots')
        .select('id, source_hash')
        .in('source_hash', hashes);
      if (error) throw new Error(`select lots: ${error.message}${writeHint(error.message)}`);
      for (const row of (data ?? []) as { id: string; source_hash: string }[]) {
        existingHashes.add(row.source_hash);
      }

      const urls = Array.from(
        new Set(group.map((lot) => lot.raw_source_url).filter((url): url is string => Boolean(url))),
      );
      if (urls.length) {
        const { data: byUrlRows, error: urlError } = await this.client
          .from('lots')
          .select('id, source_hash, raw_source_url, country_code')
          .in('raw_source_url', urls);
        if (urlError) throw new Error(`select lots by url: ${urlError.message}`);
        for (const row of (byUrlRows ?? []) as {
          id: string;
          source_hash: string;
          raw_source_url: string;
          country_code: string;
        }[]) {
          byUrl.set(`${row.country_code}|${row.raw_source_url}`, {
            id: row.id,
            source_hash: row.source_hash,
          });
        }
      }
    }

    // 2) Linha antiga com mesma URL/país ganha o hash novo (evita duplicar anúncio).
    let updated = 0;
    for (const lot of lots) {
      if (!lot.raw_source_url || existingHashes.has(lot.source_hash)) continue;
      const legacy = byUrl.get(`${lot.country_code}|${lot.raw_source_url}`);
      if (!legacy) continue;
      const { error } = await this.client
        .from('lots')
        .update({ source_hash: lot.source_hash })
        .eq('id', legacy.id);
      if (!error) {
        existingHashes.add(lot.source_hash);
        updated += 1;
      }
    }

    // 3) Upsert em lotes, sempre gratuito por padrão (sem destaque/patrocínio).
    const rows = lots.map((lot) => ({
      ...lot,
      is_featured: false,
      is_sponsored: false,
      sponsor_tier: null,
      is_active: true,
      missing_runs: 0,
    }));

    for (const group of chunk(rows, 50)) {
      const { error } = await this.client
        .from('lots')
        .upsert(group, { onConflict: 'source_hash', ignoreDuplicates: false });
      if (error) throw new Error(`upsert lots: ${error.message}${writeHint(error.message)}`);
    }

    const inserted = lots.filter((lot) => !existingHashes.has(lot.source_hash)).length;
    this.log.info(
      `${connector.name}: ${inserted} inserido(s), ${updated} atualizado(s) por URL/país, ` +
        `${lots.length - inserted} upsert(s) no total`,
    );
    return { inserted, updated };
  }

  /**
   * Higiene diária: desativa o que já venceu (leilão com evento há mais de 6h,
   * `expires_at` no passado ou venda direta com mais de 60 dias). Não apaga nada.
   */
  async expireStale(now = new Date()): Promise<number> {
    if (!this.client) return 0;
    const nowIso = now.toISOString();
    const auctionCutoff = new Date(now.getTime() - 6 * 3600_000).toISOString();
    const saleCutoff = new Date(now.getTime() - 60 * 86_400_000).toISOString();

    const ids = new Set<string>();
    const collect = async (query: PromiseLike<{ data: unknown; error: { message: string } | null }>) => {
      const { data, error } = await query;
      if (error) {
        this.log.warn(`falha ao buscar vencidos: ${error.message}`);
        return;
      }
      for (const row of (data as { id: string }[] | null) ?? []) ids.add(row.id);
    };

    await collect(
      this.client
        .from('lots')
        .select('id')
        .eq('is_active', true)
        .not('expires_at', 'is', null)
        .lt('expires_at', nowIso) as unknown as PromiseLike<{
        data: unknown;
        error: { message: string } | null;
      }>,
    );
    await collect(
      this.client
        .from('lots')
        .select('id')
        .eq('is_active', true)
        .eq('source_type', 'leilao')
        .not('event_at', 'is', null)
        .lt('event_at', auctionCutoff) as unknown as PromiseLike<{
        data: unknown;
        error: { message: string } | null;
      }>,
    );
    await collect(
      this.client
        .from('lots')
        .select('id')
        .eq('is_active', true)
        .eq('source_type', 'venda_direta')
        .is('expires_at', null)
        .lt('created_at', saleCutoff) as unknown as PromiseLike<{
        data: unknown;
        error: { message: string } | null;
      }>,
    );

    const list = [...ids];
    for (const group of chunk(list, 100)) {
      const { error } = await this.client
        .from('lots')
        .update({ is_active: false })
        .in('id', group);
      if (error) this.log.warn(`falha ao desativar vencidos: ${error.message}`);
    }

    // Leilões encerrados também recebem status `closed` (check do schema permite).
    for (const group of chunk(list, 100)) {
      const { error } = await this.client
        .from('lots')
        .update({ auction_status: 'closed' })
        .eq('source_type', 'leilao')
        .in('id', group);
      if (error) this.log.warn(`falha ao fechar leilões vencidos: ${error.message}`);
    }

    if (list.length) this.log.info(`${list.length} lote(s) vencido(s) desativados`);
    return list.length;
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

  /**
   * Consolida `price_history` (média mensal por país/estado/categoria) a partir
   * dos lotes ativos dos últimos `months` meses. Idempotente: o banco tem
   * `unique (country_code, state, category, month)`, então o upsert atualiza a
   * linha do mês em vez de duplicar. Em dry-run só lê e informa quantas linhas
   * seriam gravadas.
   */
  async syncPriceHistory(
    dryRun: boolean,
    months = 12,
  ): Promise<{ rows: number; written: boolean }> {
    if (!this.client) return { rows: 0, written: false };
    const since = new Date();
    since.setMonth(since.getMonth() - months);
    const { data, error } = await this.client
      .from('lots')
      .select('country_code,state,category,price,price_unit,price_brl_est,currency,created_at,is_active,price_on_request')
      .eq('is_active', true)
      .gte('created_at', since.toISOString())
      .limit(5000);
    if (error) {
      this.log.warn(`falha ao ler lotes para price_history: ${error.message}`);
      return { rows: 0, written: false };
    }
    const rows = buildPriceHistoryRows(pricePointsFromLots((data ?? []) as never));
    if (!rows.length) {
      this.log.info('price_history: nenhum lote elegível ainda (nada a consolidar)');
      return { rows: 0, written: false };
    }
    if (dryRun) {
      this.log.info(`price_history: simulação (dry-run) — ${rows.length} linha(s) mensais seriam gravadas`);
      return { rows: rows.length, written: false };
    }
    for (const group of chunk(rows, 200)) {
      const { error: upError } = await this.client
        .from('price_history')
        .upsert(group, { onConflict: 'country_code,state,category,month' });
      if (upError) {
        this.log.warn(`falha ao gravar price_history: ${upError.message}`);
        return { rows: rows.length, written: false };
      }
    }
    this.log.info(`price_history: ${rows.length} linha(s) mensais consolidadas`);
    return { rows: rows.length, written: true };
  }
}
