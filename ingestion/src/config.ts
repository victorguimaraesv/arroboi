import sourcesFile from '../sources.json';

export interface SourceDefinition {
  id: string;
  name: string;
  country: 'BR' | 'PY';
  regions: string[];
  kind: 'html' | 'json' | 'spa';
  url: string;
  seed: string;
  env_url?: string;
  enabled: boolean;
}

export const SOURCE_CATALOG = sourcesFile as {
  version: number;
  policy: { respect_robots_txt: boolean; terms_review_required: boolean; user_agent: string; offline_snapshots: boolean };
  sources: SourceDefinition[];
};

export function configuredSources(): SourceDefinition[] {
  return SOURCE_CATALOG.sources
    .filter((source) => source.enabled)
    .map((source) =>
      source.env_url && process.env[source.env_url]
        ? { ...source, url: process.env[source.env_url] as string }
        : source,
    );
}

export const CURRENCY_TO_BRL = {
  BRL: Number(process.env.ARROBOI_BRL_RATE ?? 1),
  USD: Number(process.env.ARROBOI_USD_RATE ?? 5.45),
  PYG: Number(process.env.ARROBOI_PYG_RATE ?? 0.00074),
} as const;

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
  supabaseUrl: process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? '',
  supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_ANON_KEY ?? '',
  logDir: process.env.ARROBOI_LOG_DIR ?? 'logs',
  userAgents: [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36 ArroboiBot/1.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 13_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15 ArroboiBot/1.0',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 ArroboiBot/1.0',
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Mobile Safari/537.36 ArroboiBot/1.0',
  ],
};

export function hasSupabase(): boolean {
  return Boolean(CONFIG.supabaseUrl && CONFIG.supabaseKey);
}
