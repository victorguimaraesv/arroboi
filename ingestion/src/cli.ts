import './polyfills';
import { CONNECTORS, findConnector } from './connectors';
import {
  CONFIG,
  canWriteSupabase,
  configuredSources,
  supabaseLabel,
  supabaseWriteProblem,
} from './config';
import { runIngestion } from './core/run';
import { rootLogger } from './core/logger';

interface CliOptions {
  connectors: string[];
  country: 'BR' | 'PY' | 'ALL';
  offline: boolean;
  dryRun: boolean;
  /** Pediu-se escrita (`--write`/`DRY_RUN=false`) mas a service_role não está disponível. */
  writeBlocked: boolean;
  limit?: number;
}

function parseArgs(argv: string[]): CliOptions {
  const envDryRun = (process.env.DRY_RUN ?? '').trim().toLowerCase();
  const wantsWrite = envDryRun === 'false' || argv.includes('--write');
  const writeReady = canWriteSupabase();
  const problem = supabaseWriteProblem();
  const options: CliOptions = {
    connectors: [],
    country: 'ALL',
    offline: !argv.includes('--online'),
    // Só escreve com URL + service_role + DRY_RUN=false/--write; qualquer outro
    // caso é relatório. Nunca cai na anon key: a chave errada bloqueia a escrita.
    dryRun:
      argv.includes('--dry-run') ||
      envDryRun === 'true' ||
      envDryRun === '1' ||
      !wantsWrite ||
      !writeReady,
    writeBlocked: wantsWrite && !writeReady,
  };
  if (wantsWrite && !writeReady) {
    rootLogger.error(
      `escrita no Supabase bloqueada: ${problem ?? 'credenciais ausentes'}. ` +
        'Rodando em modo relatório (dry-run) — nada será gravado.',
    );
    options.dryRun = true;
  }

  for (const arg of argv) {
    if (arg.startsWith('--connector=')) {
      options.connectors.push(arg.split('=')[1]);
    }
    if (arg.startsWith('--country=')) {
      const value = arg.split('=')[1].toUpperCase();
      if (value === 'BR' || value === 'PY') options.country = value;
    }
    if (arg.startsWith('--limit=')) {
      options.limit = Number(arg.split('=')[1]);
    }
    if (arg === '--online') options.offline = false;
    if (arg === '--offline') options.offline = true;
    if (arg === '--write' && writeReady) options.dryRun = false;
  }
  return options;
}

function printSummary(results: Awaited<ReturnType<typeof runIngestion>>): void {
  const rows = results.map((result) => ({
    conector: result.connector,
    país: result.country_code,
    encontrados: result.items_found,
    novos: result.items_inserted,
    atualizados: result.items_updated,
    descartados: result.items_dropped,
    erros: result.errors.length,
    status: result.status,
  }));
  console.table(rows);

  for (const result of results) {
    if (result.drops.length) {
      console.log(`\nDescartes de ${result.connector}:`);
      for (const drop of result.drops) {
        console.log(`  - [${drop.reason}] ${drop.title} (${drop.detail})`);
      }
    }
    if (result.errors.length) {
      console.log(`\nErros de ${result.connector}:`);
      for (const error of result.errors) console.log(`  - ${error}`);
    }
  }
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  CONFIG.offline = options.offline;
  CONFIG.dryRun = options.dryRun;

  const selected = options.connectors.length
    ? options.connectors
        .map((name) => findConnector(name))
        .filter((connector): connector is NonNullable<typeof connector> => Boolean(connector))
    : CONNECTORS.filter(
        (connector) => options.country === 'ALL' || connector.countryCode === options.country,
      );

  if (!selected.length) {
    rootLogger.error('nenhum conector selecionado');
    process.exitCode = 1;
    return;
  }

  rootLogger.info(
    `modo=${CONFIG.offline ? 'offline (snapshots)' : 'online'} · dryRun=${
      options.dryRun ? 'sim' : 'não'
    } · supabase=${supabaseLabel()} · fontes=${configuredSources().length} · conectores=${selected
      .map((connector) => connector.name)
      .join(', ')}`,
  );

  const results = await runIngestion({
    connectors: selected,
    dryRun: options.dryRun,
    limitPerConnector: options.limit,
  });

  printSummary(results);

  // Pediu escrita e não foi possível: o relatório sai, mas o job falha de
  // propósito para a falta de service_role não passar batida (foi assim que a
  // execução #8 ficou "verde" sem gravar nada).
  if (options.writeBlocked) process.exitCode = 1;

  const failed = results.filter((result) => result.status === 'failed').length;
  if (failed === results.length) process.exitCode = 1;
}

main().catch((error) => {
  rootLogger.error('falha fatal na ingestão', error);
  process.exitCode = 1;
});
