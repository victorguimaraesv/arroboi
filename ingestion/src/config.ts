import {
  loadRegistry,
  resolveSources,
  type ResolvedSource,
  type SourceSpec,
} from './connectors/registry';

export type SourceDefinition = SourceSpec;

/**
 * Fontes que podem rodar agora (habilitadas, URL real, adaptador existente e
 * sem exigir browser). O registry é a fonte da verdade — `sources.json`.
 */
export function configuredSources(browser = false): ResolvedSource[] {
  return resolveSources({ browser }).filter((source) => source.runnable);
}

/** Problemas estruturais do `sources.json` (id duplicado, kind inválido...). */
export function registryProblems(): { id: string; problem: string }[] {
  return loadRegistry().problems;
}


export const CURRENCY_TO_BRL = {
  BRL: Number(process.env.ARROBOI_BRL_RATE ?? 1),
  USD: Number(process.env.ARROBOI_USD_RATE ?? 5.45),
  PYG: Number(process.env.ARROBOI_PYG_RATE ?? 0.00074),
} as const;

const trimmedEnv = (value: string | undefined): string => (value ?? '').trim();

/**
 * Papel (role) da chave do Supabase usada pela ingestão.
 *
 * Só a `service_role` pode escrever em `lots` / `ingestion_runs`. Com a chave
 * anon/publishable o PostgREST responde `42501 permission denied for table
 * ingestion_runs` — foi exatamente o que apareceu na execução #8 do workflow,
 * porque o `??` deixava a anon key entrar quando o secret vinha vazio/errado.
 */
export type SupabaseKeyRole = 'service_role' | 'anon' | 'missing' | 'unknown';

function jwtRole(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      role?: unknown;
    };
    return typeof payload.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

/** Classifica a chave por prefixo (novos formatos) ou pelo claim `role` do JWT. */
export function keyRoleOf(key: string): SupabaseKeyRole {
  const value = key.trim();
  if (!value) return 'missing';
  if (value.startsWith('sb_publishable_')) return 'anon';
  if (value.startsWith('sb_secret_')) return 'service_role';
  const role = jwtRole(value);
  if (role === 'service_role') return 'service_role';
  if (role === 'anon') return 'anon';
  return 'unknown';
}

export const CONFIG = {
  /** Sem rede: conectores leem snapshots de ingestion/seeds. */
  offline: process.env.ARROBOI_OFFLINE === '1' || process.env.ARROBOI_OFFLINE === 'true',
  dryRun: false,
  /** Falhas consecutivas sem aparecer para desativar um lote. */
  maxMissingRuns: Number(process.env.ARROBOI_MAX_MISSING ?? 3),
  /** Rate limit padrão por domínio (ms entre requisições). */
  minDelayMs: Number(process.env.ARROBOI_MIN_DELAY_MS ?? 1200),
  maxRetries: Number(process.env.ARROBOI_MAX_RETRIES ?? 3),
  requestTimeoutMs: Number(process.env.ARROBOI_TIMEOUT_MS ?? 15000),
  /** Timeout da fonte inteira (coleta + parsing). Isola conector travado. */
  connectorTimeoutMs: Number(process.env.ARROBOI_CONNECTOR_TIMEOUT_MS ?? 120000),
  /** Tentativas curtas por fonte (total = retries + 1). Uma fonte caindo não derruba o job. */
  connectorRetries: Number(process.env.ARROBOI_CONNECTOR_RETRIES ?? 1),
  /** Playwright habilitado? SPA (`requiresBrowser`) só entra com isto ligado. */
  browser: process.env.ARROBOI_BROWSER === '1' || process.env.ARROBOI_BROWSER === 'true',
  supabaseUrl: trimmedEnv(process.env.SUPABASE_URL) || trimmedEnv(process.env.VITE_SUPABASE_URL),
  /**
   * Apenas a service role. Sem fallback para `SUPABASE_ANON_KEY`: a ingestão
   * escreve (lotes + `ingestion_runs`), e a anon key nunca terá permissão.
   */
  supabaseKey: trimmedEnv(process.env.SUPABASE_SERVICE_ROLE_KEY),
  logDir: process.env.ARROBOI_LOG_DIR ?? 'logs',
  userAgents: [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36 ArroboiBot/1.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 13_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15 ArroboiBot/1.0',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 ArroboiBot/1.0',
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Mobile Safari/537.36 ArroboiBot/1.0',
  ],
};

export function supabaseKeyRole(): SupabaseKeyRole {
  return keyRoleOf(CONFIG.supabaseKey);
}

/** true quando existe URL + alguma chave (pode ser só leitura/erro). */
export function hasSupabase(): boolean {
  return Boolean(CONFIG.supabaseUrl && CONFIG.supabaseKey);
}

/** true só quando há URL + `service_role`: é o único caso em que grava. */
export function canWriteSupabase(): boolean {
  return Boolean(CONFIG.supabaseUrl) && supabaseKeyRole() === 'service_role';
}

/**
 * Motivo pelo qual a escrita não pode acontecer (null quando está tudo certo).
 * Vira log de erro acionável em vez de um 42501 perdido no meio do relatório.
 */
export function supabaseWriteProblem(): string | null {
  if (!CONFIG.supabaseUrl) return 'SUPABASE_URL ausente';
  const role = supabaseKeyRole();
  if (role === 'missing') return 'SUPABASE_SERVICE_ROLE_KEY ausente';
  if (role === 'anon') {
    return 'SUPABASE_SERVICE_ROLE_KEY tem uma chave anon/publishable (use Project Settings → API → service_role)';
  }
  if (role !== 'service_role') {
    return 'SUPABASE_SERVICE_ROLE_KEY não parece ser a service_role (claim `role` não reconhecido)';
  }
  return null;
}

/** Rótulo curto do estado do Supabase para a linha de abertura do CLI. */
export function supabaseLabel(): string {
  if (!CONFIG.supabaseUrl) return 'ausente (SUPABASE_URL)';
  const role = supabaseKeyRole();
  if (role === 'missing') return 'ausente (SUPABASE_SERVICE_ROLE_KEY)';
  return role;
}
