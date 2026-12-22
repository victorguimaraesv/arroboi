import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CONFIG } from '../config';
import { HttpClient } from './http';
import { rootLogger } from './logger';
import { LotRepository } from './persist';
import { dedupeLots } from './dedupe';
import { normalizeRawLot } from '../normalizers/normalize';
import type { Connector } from '../connectors/types';
import type { ConnectorRunResult, DroppedLot, NormalizedLot } from '../types';

export interface RunOptions {
  connectors: Connector[];
  dryRun?: boolean;
  limitPerConnector?: number;
}

/**
 * Orquestra a ingestão: coleta → normaliza → aplica regras de qualidade →
 * deduplica → persiste → registra ingestion_runs e log local.
 */
export async function runIngestion(options: RunOptions): Promise<ConnectorRunResult[]> {
  const log = rootLogger.child('runner');
  const repository = new LotRepository(log);
  const results: ConnectorRunResult[] = [];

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
      connectorLog.info(`iniciando conector ${connector.kind} (${connector.countryCode})`);
      const rawLots = await connector.fetcher({
        http: new HttpClient(connectorLog),
        log: connectorLog,
        offline: CONFIG.offline,
        seedPath: (file) => path.resolve('seeds', file),
      });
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

      const limited =
        options.limitPerConnector && normalized.length > options.limitPerConnector
          ? normalized.slice(0, options.limitPerConnector)
          : normalized;

      const { unique, duplicates } = dedupeLots(limited);
      if (duplicates.length) {
        connectorLog.info(`${duplicates.length} duplicata(s) removida(s) pelo source_hash`);
      }

      const sync = await repository.sync(connector, unique, options.dryRun ?? false);
      inserted = sync.inserted;
      updated = sync.updated;

      await repository.markMissing(connector, startedAt, options.dryRun ?? false);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(message);
      connectorLog.error(`falha no conector: ${message}`);
    }

    const status: ConnectorRunResult['status'] = errors.length
      ? found > 0
        ? 'partial'
        : 'failed'
      : drops.length > 0
        ? 'partial'
        : 'success';

    const result: ConnectorRunResult = {
      connector: connector.name,
      country_code: connector.countryCode,
      items_found: found,
      items_inserted: inserted,
      items_updated: updated,
      items_dropped: drops.length,
      errors,
      status,
      duration_ms: Date.now() - startedAt.getTime(),
      drops,
    };

    results.push(result);
    await repository.finishRun(runId, result);
    connectorLog.info(
      `concluído: ${inserted} novos, ${updated} atualizados, ${drops.length} descartados em ${result.duration_ms}ms`,
    );
  }

  const expired = options.dryRun ? 0 : await repository.expireStale();
  await persistLog(results, options.dryRun ?? false, repository.enabled, expired);
  return results;
}

async function persistLog(
  results: ConnectorRunResult[],
  dryRun: boolean,
  supabaseEnabled: boolean,
  expired = 0,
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
          totals: results.reduce(
            (acc, result) => ({
              found: acc.found + result.items_found,
              inserted: acc.inserted + result.items_inserted,
              updated: acc.updated + result.items_updated,
              dropped: acc.dropped + result.items_dropped,
              errors: acc.errors + result.errors.length,
            }),
            { found: 0, inserted: 0, updated: 0, dropped: 0, errors: 0 },
          ),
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
