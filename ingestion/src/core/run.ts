import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CONFIG } from '../config';
import { HttpClient } from './http';
import { rootLogger } from './logger';
import { LotRepository } from './persist';
import { dedupeLots } from './dedupe';
import { withRetry } from './queue';
import { normalizeRawLot } from '../normalizers/normalize';
import type { Connector } from '../connectors/types';
import type { ConnectorRunResult, DroppedLot, NormalizedLot } from '../types';

export interface RunOptions {
  connectors: Connector[];
  dryRun?: boolean;
  limitPerConnector?: number;
  /** Fontes que ficaram de fora do run (com motivo) — vai para o log e o resumo. */
  skipped?: { id: string; reason: string; detail: string }[];
}

/** Rejeita quando a fonte passa do tempo limite — conector travado não prende o job. */
async function withTimeout<T>(task: () => Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      task(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          const limit = ms >= 1000 ? `${Math.round(ms / 1000)}s` : `${ms}ms`;
          reject(new Error(`${label} excedeu ${limit} e foi cancelado`));
        }, ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Orquestra a ingestão: coleta → normaliza → aplica regras de qualidade →
 * deduplica → persiste → registra ingestion_runs e log local.
 *
 * Isolamento por fonte: cada conector roda com timeout próprio e um retry
 * curto; se uma fonte falhar (rede, parsing, robots.txt, SPA sem Playwright),
 * o erro é registrado naquele conector e o job segue para os próximos.
 */
export async function runIngestion(options: RunOptions): Promise<ConnectorRunResult[]> {
  const log = rootLogger.child('runner');
  const repository = new LotRepository(log);
  const results: ConnectorRunResult[] = [];
  const dryRun = options.dryRun ?? false;

  for (const connector of options.connectors) {
    const startedAt = new Date();
    const connectorLog = log.child(connector.name);
    const runId = await repository.startRun(connector, startedAt);
    const errors: string[] = [];
    const drops: DroppedLot[] = [];
    let found = 0;
    let inserted = 0;
    let updated = 0;

    try {
      connectorLog.info(
        `iniciando fonte ${connector.sourceKind ?? connector.kind} (${connector.countryCode})` +
          `${connector.requiresBrowser ? ' [requer browser]' : ''}`,
      );

      const collect = async (): Promise<NormalizedLot[]> => {
        const rawLots = await withTimeout(
          () =>
            connector.fetcher({
              http: new HttpClient(connectorLog),
              log: connectorLog,
              offline: CONFIG.offline,
              seedPath: (file) => path.resolve('seeds', file),
            }),
          connector.timeoutMs ?? CONFIG.connectorTimeoutMs,
          `fonte ${connector.name}`,
        );
        found = rawLots.length;
        connectorLog.info(`${rawLots.length} registros brutos coletados`);

        const normalized: NormalizedLot[] = [];
        for (const raw of rawLots) {
          const outcome = normalizeRawLot(connector.name, raw);
          if (outcome.drop) {
            drops.push(outcome.drop);
            connectorLog.warn(`descartado (${outcome.drop.reason}): ${outcome.drop.title}`);
          } else if (outcome.lot) {
            normalized.push(outcome.lot);
          }
        }
        return normalized;
      };

      const normalized = await withRetry(collect, connectorLog, {
        retries: connector.retries ?? CONFIG.connectorRetries,
        baseDelayMs: 800,
        label: `fonte ${connector.name}`,
      });

      const limited =
        options.limitPerConnector && normalized.length > options.limitPerConnector
          ? normalized.slice(0, options.limitPerConnector)
          : normalized;

      const { unique, duplicates } = dedupeLots(limited);
      if (duplicates.length) {
        connectorLog.info(`${duplicates.length} duplicata(s) removida(s) pelo source_hash`);
      }

      const sync = await repository.sync(connector, unique, dryRun);
      inserted = sync.inserted;
      updated = sync.updated;

      await repository.markMissing(connector, startedAt, dryRun);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(message);
      connectorLog.error(`falha na fonte (isolada): ${message}`);
    }

    // Fonte respondeu mas o extrator não achou NADA: seletor quebrado não pode
    // sair como `ok`/`success`. Fica `partial` + `empty_source`, com aviso.
    const emptySource = found === 0 && errors.length === 0 && drops.length === 0;
    const status: ConnectorRunResult['status'] = errors.length
      ? found > 0
        ? 'partial'
        : 'failed'
      : drops.length > 0 || emptySource
        ? 'partial'
        : 'success';
    const outcome = classifyOutcome({ status, dropped: drops.length, errors, found });
    if (emptySource) {
      connectorLog.warn(
        'nenhum item extraído da fonte (0 brutos, 0 descartes, 0 erros) — confira os seletores do parser',
      );
    }

    const result: ConnectorRunResult = {
      connector: connector.name,
      country_code: connector.countryCode,
      items_found: found,
      items_inserted: inserted,
      items_updated: updated,
      items_dropped: drops.length,
      errors,
      status,
      outcome,
      duration_ms: Date.now() - startedAt.getTime(),
      drops,
    };

    results.push(result);
    await repository.finishRun(runId, result);
    connectorLog.info(
      `concluído: ${inserted} novos, ${updated} atualizados, ${drops.length} descartados em ${result.duration_ms}ms [${outcome}]`,
    );
  }

  // Fonte que falhou no parse/coleta (ex.: HTML no lugar de JSON) não pode
  // disparar higiene/consolidação no banco: sem nenhuma fonte ok, nada é escrito.
  const anySourceOk = results.some((result) => result.status !== 'failed');
  let expired = 0;
  let priceHistory = { rows: 0, written: false };
  if (!anySourceOk) {
    rootLogger.warn(
      'nenhuma fonte coletou com sucesso (parse_error/erro/bloqueio) — expireStale e price_history NÃO serão gravados',
    );
  } else {
    expired = dryRun ? 0 : await repository.expireStale();
    try {
      priceHistory = await repository.syncPriceHistory(dryRun);
    } catch (error) {
      rootLogger.warn(
        `falha ao consolidar price_history: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
  await persistLog(results, dryRun, repository.enabled, expired, options.skipped ?? [], priceHistory);
  return results;
}

/**
 * Traduz o resultado bruto da fonte num motivo legível para o relatório
 * (`ok`, `parcial`, `descartados`, `bloqueada`, `timeout`, `parse_error`, `erro`).
 * A falha de uma fonte nunca muda o status das outras — cada uma é julgada só
 * pelos próprios erros/descartes.
 */
export function classifyOutcome(input: {
  status: ConnectorRunResult['status'];
  dropped: number;
  errors: string[];
  /** Itens brutos coletados. 0 com status parcial = extrator vazio. */
  found?: number;
}): ConnectorRunResult['outcome'] {
  const message = input.errors.join(' | ').toLowerCase();
  if (input.status === 'success') return input.dropped > 0 ? 'descartados' : 'ok';
  // 0 brutos, sem erro e sem descarte: a fonte respondeu, o seletor não casou.
  if (input.status === 'partial' && (input.found ?? 1) === 0 && input.dropped === 0) {
    return 'empty_source';
  }
  if (input.status === 'partial') return 'parcial';
  if (/(robots|403|401|forbidden|permission denied|unauthorized)/.test(message)) return 'bloqueada';
  if (/excedeu .*cancelado|timeout|etimedout|aborted/.test(message)) return 'timeout';
  if (/(json|parse|unexpected token|html inicial sem conteudo|nenhum .* encontrado)/.test(message)) {
    return 'parse_error';
  }
  return 'erro';
}

async function persistLog(
  results: ConnectorRunResult[],
  dryRun: boolean,
  supabaseEnabled: boolean,
  expired = 0,
  skipped: { id: string; reason: string; detail: string }[] = [],
  priceHistory: { rows: number; written: boolean } = { rows: 0, written: false },
): Promise<void> {
  try {
    await mkdir(CONFIG.logDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const file = path.join(CONFIG.logDir, `run-${stamp}.json`);
    await writeFile(
      file,
      JSON.stringify(
        {
          generated_at: new Date().toISOString(),
          offline: CONFIG.offline,
          dry_run: dryRun,
          supabase: supabaseEnabled ? 'enabled' : 'disabled',
          expired,
          price_history: priceHistory,
          totals: results.reduce(
            (acc, result) => ({
              found: acc.found + result.items_found,
              inserted: acc.inserted + result.items_inserted,
              updated: acc.updated + result.items_updated,
              dropped: acc.dropped + result.items_dropped,
              errors: acc.errors + result.errors.length,
              failed: acc.failed + (result.status === 'failed' ? 1 : 0),
            }),
            { found: 0, inserted: 0, updated: 0, dropped: 0, errors: 0, failed: 0 },
          ),
          skipped,
          results,
        },
        null,
        2,
      ),
      'utf8',
    );
    rootLogger.info(`log da execução salvo em ${file}`);
  } catch (error) {
    rootLogger.warn(
      `não foi possível salvar o log: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
