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
    // `--write` só desliga o dry-run quando há credenciais de escrita (URL +
    // service_role). Sem elas o CLI permanece em modo relatório — antes esta
    // linha forçava `dry_run:false` no log mesmo sem gravar nada.
    if (arg === '--write' && supabaseReady) options.dryRun = false;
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
/** Rótulo curto e objetivo do estado de uma fonte (registry vs falta de URL). */
function sourceStatusLabel(source: ResolvedSource): string {
  if (source.runnable) return 'PRONTA';
  if (source.skip === 'disabled') return 'DESATIVADA (registry)';
  if (source.skip === 'placeholder_url') return 'BLOQUEADA (sem URL real)';
  if (source.skip === 'requires_browser') return 'PRONTA c/ --browser';
  return `fora: ${source.skip}`;
}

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
      env: source.envUrl ? (fromEnv ? 'definida' : 'ausente') : '-',
      browser: source.requiresBrowser ? 'sim' : 'não',
      grupo: source.scheduleGroup,
      url: `${fromEnv ? `env ${source.envUrl}` : 'baseUrl'} → ${source.url}`,
      status: sourceStatusLabel(source),
    };
  });
  console.table(rows);

  const problems = loadRegistry().problems;
  if (problems.length) {
    console.log('\nProblemas no registry (corrija sources.json antes de ativar):');
    for (const problem of problems) console.log(`  - ${problem.id}: ${problem.problem}`);
  }

  const byStatus = (skip: ResolvedSource['skip']) =>
    sources.filter((source) => !source.runnable && source.skip === skip);
  const ready = sources.filter((source) => source.runnable);
  const blocked = byStatus('placeholder_url');
  const disabled = byStatus('disabled');
  const browserOnly = byStatus('requires_browser');

  console.log(
    `\n${ready.length} pronta(s) · ${blocked.length} bloqueada(s) por falta de URL real · ${disabled.length} desativada(s) no registry · ${browserOnly.length} só com --browser · ${rows.length} no registry · browser=${browser ? 'sim' : 'não'}`,
  );

  if (blocked.length) {
    console.log('\nBLOQUEADAS — habilitadas/pedidas, mas sem URL real (defina a env):');
    for (const source of blocked) console.log(`  - ${source.id}: ${source.skipDetail}`);
  }
  if (disabled.length) {
    console.log('\nDESATIVADAS no registry (enabled: false) — ligam ao definir a env:');
    for (const source of disabled) {
      console.log(`  - ${source.id}: ${source.envUrl ?? '(sem envUrl)'}${source.pending ? ` · ${source.pending}` : ''}`);
    }
  }
  if (browserOnly.length) {
    console.log('\nSPA/JS — precisam de --browser (Playwright):');
    for (const source of browserOnly) console.log(`  - ${source.id}: ${source.skipDetail}`);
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
    // Fonte desabilitada entra quando pedida por id (`--connector=<id>`): o
    // operador pediu explicitamente. Online o guard de URL placeholder continua
    // valendo — sem URL real o motivo vira "bloqueada: falta URL real".
    includeDisabled: options.includeDisabled || explicit,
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
