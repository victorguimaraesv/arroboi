import './polyfills';
import { activeConnectors, describeSource, resolveSourceIds, type ResolvedSource } from './connectors';
import { loadRegistry, resolveSources } from './connectors/registry';
import { CONFIG, configuredSources, hasSupabase } from './config';
import { runIngestion } from './core/run';
import { rootLogger } from './core/logger';
import type { ScheduleGroup } from './connectors/registry';

interface CliOptions {
  connectors: string[];
  country: 'BR' | 'PY' | 'ALL';
  group: ScheduleGroup | 'ALL';
  offline: boolean;
  dryRun: boolean;
  browser: boolean;
  includeDisabled: boolean;
  /** Só imprime o mapa do registry (URL/adaptador/status) e sai — sem rede, sem banco. */
  check: boolean;
  limit?: number;
}

function parseArgs(argv: string[]): CliOptions {
  const envDryRun = (process.env.DRY_RUN ?? '').trim().toLowerCase();
  const wantsWrite = envDryRun === 'false' || argv.includes('--write');
  const supabaseReady = hasSupabase();
  const options: CliOptions = {
    connectors: [],
    country: 'ALL',
    group: 'ALL',
    offline: !argv.includes('--online'),
    // Só escreve com credenciais + DRY_RUN=false/--write; qualquer outro caso é relatório.
    dryRun:
      argv.includes('--dry-run') ||
      envDryRun === 'true' ||
      envDryRun === '1' ||
      !wantsWrite ||
      !supabaseReady,
    browser: argv.includes('--browser') || CONFIG.browser,
    includeDisabled: argv.includes('--include-disabled'),
    check: argv.includes('--check'),
  };
  if (wantsWrite && !supabaseReady) {
    rootLogger.warn(
      'DRY_RUN=false sem SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY: rodando em modo relatório.',
    );
  }

  for (const arg of argv) {
    if (arg.startsWith('--connector=')) {
      options.connectors.push(arg.split('=')[1]);
    }
    if (arg.startsWith('--country=')) {
      const value = arg.split('=')[1].toUpperCase();
      if (value === 'BR' || value === 'PY') options.country = value;
    }
    if (arg.startsWith('--group=')) {
      const value = arg.split('=')[1].toLowerCase();
      if (value === 'daily' || value === 'auctions' || value === 'weekly') options.group = value;
    }
    if (arg.startsWith('--limit=')) {
      options.limit = Number(arg.split('=')[1]);
    }
    if (arg === '--online') options.offline = false;
    if (arg === '--offline') options.offline = true;
    if (arg === '--write') options.dryRun = false;
    if (arg === '--browser') options.browser = true;
    if (arg === '--include-disabled') options.includeDisabled = true;
  }
  return options;
}

/**
 * Mapa do registry para ativar fonte por fonte: mostra, para cada fonte, qual
 * adaptador faz o parsing, de onde vem a URL (env > baseUrl) e por que ela
 * está fora agora. Não faz requisição nem fala com o Supabase.
 */
function printRegistryCheck(browser: boolean): void {
  const sources = resolveSources({ browser });
  const rows = sources.map((source) => {
    const fromEnv = Boolean(source.envUrl && (process.env[source.envUrl] ?? '').trim());
    return {
      id: source.id,
      país: source.country,
      fonte: source.kind,
      adaptador: source.adapter,
      habilitada: source.enabled ? 'sim' : 'não',
      browser: source.requiresBrowser ? 'sim' : 'não',
      grupo: source.scheduleGroup,
      url: `${fromEnv ? `env ${source.envUrl}` : 'baseUrl'} → ${source.url}`,
      status: source.runnable ? 'PRONTA' : `fora: ${source.skip}`,
    };
  });
  console.table(rows);

  const problems = loadRegistry().problems;
  if (problems.length) {
    console.log('\nProblemas no registry (corrija sources.json antes de ativar):');
    for (const problem of problems) console.log(`  - ${problem.id}: ${problem.problem}`);
  }
  const ready = rows.filter((row) => row.status === 'PRONTA').length;
  console.log(
    `\n${ready} fonte(s) pronta(s) · ${rows.length} no registry · browser=${browser ? 'sim' : 'não'}`,
  );
  const pending = sources.filter((source) => source.skip === 'disabled' || source.skip === 'placeholder_url');
  if (pending.length) {
    console.log('\nPendentes (URL/parser real):');
    for (const source of pending) {
      console.log(`  - ${source.id}: ${source.envUrl ?? '(sem envUrl)'} · ${source.pending ?? ''}`);
    }
  }
}

function printSkipped(skipped: ResolvedSource[]): void {
  if (!skipped.length) return;
  console.log('\nFontes fora desta execução:');
  for (const source of skipped) {
    console.log(`  - ${source.id} [${source.country}/${source.kind}] ${source.skip}: ${source.skipDetail ?? ''}`);
  }
}

function printSummary(
  results: Awaited<ReturnType<typeof runIngestion>>,
  skipped: ResolvedSource[],
): void {
  const rows = results.map((result) => ({
    fonte: result.connector,
    país: result.country_code,
    encontrados: result.items_found,
    novos: result.items_inserted,
    atualizados: result.items_updated,
    descartados: result.items_dropped,
    erros: result.errors.length,
    status: result.status,
    motivo: result.outcome,
    ms: result.duration_ms,
  }));
  if (rows.length) console.table(rows);

  for (const result of results) {
    if (result.errors.length) {
      console.log(`\nErros de ${result.connector}:`);
      for (const error of result.errors) console.log(`  - ${error}`);
    }
  }
  printSkipped(skipped);

  const ok = results.filter((r) => r.status === 'success').length;
  const partial = results.filter((r) => r.status === 'partial').length;
  const failed = results.filter((r) => r.status === 'failed').length;
  const outcomes = new Map<string, number>();
  for (const result of results) outcomes.set(result.outcome, (outcomes.get(result.outcome) ?? 0) + 1);
  console.log(
    `\nResumo: ${ok} ok · ${partial} parcial(is) · ${failed} falhou(aram) · ${skipped.length} fonte(s) fora`,
  );
  console.log(
    `Motivos por fonte: ${[...outcomes.entries()].map(([key, value]) => `${key}=${value}`).join(' · ') || '-'}`,
  );
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  CONFIG.offline = options.offline;
  CONFIG.dryRun = options.dryRun;
  CONFIG.browser = options.browser;

  // `--check`: mapa do registry (URL, adaptador, status). Sem rede e sem banco.
  if (options.check) {
    printRegistryCheck(options.browser);
    return;
  }

  const explicit = options.connectors.length > 0;
  const selection = activeConnectors({
    country: options.country,
    group: options.group,
    browser: options.browser,
    // Fonte desabilitada só entra quando pedida por id + offline (teste com
    // snapshot local). Online nunca: o guard de URL placeholder continua valendo.
    includeDisabled: options.includeDisabled || (explicit && options.offline),
    offline: options.offline,
    ids: explicit ? resolveSourceIds(options.connectors) : undefined,
  });
  const { connectors, skipped } = selection;

  rootLogger.info(
    `modo=${CONFIG.offline ? 'offline (snapshots)' : 'online'} · dryRun=${
      options.dryRun ? 'sim' : 'não'
    } · supabase=${hasSupabase() ? 'configurado' : 'ausente'} · fontes ativas=${
      configuredSources(options.browser).length
    } · browser=${options.browser ? 'sim' : 'não'} · grupo=${options.group} · fontes=${
      connectors.map((connector) => connector.name).join(', ') || 'nenhuma'
    }`,
  );

  if (!connectors.length) {
    printSkipped(skipped);
    const message = explicit
      ? 'nenhuma das fontes pedidas em --connector pode rodar (veja os motivos acima)'
      : 'nenhuma fonte habilitada: todas as fontes do registry estão pendentes de URL/parser real (enabled: false) ou fora do grupo pedido';
    if (explicit) {
      rootLogger.error(message);
      process.exitCode = 1;
    } else {
      rootLogger.warn(`${message} — nada a ingerir nesta execução.`);
    }
    return;
  }

  for (const source of skipped) rootLogger.info(describeSource(source));

  const results = await runIngestion({
    connectors,
    dryRun: options.dryRun,
    limitPerConnector: options.limit,
    skipped: skipped.map((source) => ({
      id: source.id,
      reason: source.skip ?? 'unknown',
      detail: source.skipDetail ?? '',
    })),
  });

  printSummary(results, skipped);

  const failed = results.filter((result) => result.status === 'failed').length;
  // Só falha o job quando TODAS as fontes falharem (uma fonte caindo não derruba o run).
  if (failed === results.length) process.exitCode = 1;
}

main().catch((error) => {
  rootLogger.error('falha fatal na ingestão', error);
  process.exitCode = 1;
});
