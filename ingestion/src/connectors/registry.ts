import { readFileSync } from 'node:fs';
import sourcesFile from '../../sources.json';

/**
 * Registry declarativo de fontes (BR + PY).
 *
 * `sources.json` é a única fonte da verdade sobre *quais* fontes existem e se
 * podem rodar; cada entrada aponta para um `adapter` (implementação de coleta e
 * parsing) deste diretório. O registry:
 *
 *  - valida o arquivo (id duplicado, kind/adapter desconhecido, URL inválida);
 *  - bloqueia URLs placeholder (`example.com`, `example.com.br`, `example.com.py`)
 *    — nenhuma execução online toca em domínio de exemplo;
 *  - separa fontes `requiresBrowser` do fluxo padrão (SPA só roda com
 *    `--browser` / ARROBOI_BROWSER=1);
 *  - resolve `envUrl` (ligar uma fonte pendente sem editar o JSON).
 */

export type SourceKind = 'auction' | 'consignataria' | 'fair' | 'farm_direct' | 'pdf';
export type ScheduleGroup = 'daily' | 'auctions' | 'weekly';

export const SOURCE_KINDS: SourceKind[] = [
  'auction',
  'consignataria',
  'fair',
  'farm_direct',
  'pdf',
];

/** Adaptadores implementados em `src/connectors/**`. */
export const ADAPTERS = [
  'programa-leiloes',
  'leiloeira-vale-parana',
  'portal-pecuaria',
  'regional-portal',
  'consignataria-del-este',
  'ganadera-concepcion',
  'feria-concepcion',
  'tropeando-py',
] as const;

export type AdapterId = (typeof ADAPTERS)[number];

export interface SourceSpec {
  /** Identificador estável — é o `origin`/`connector_name` gravado no banco. */
  id: string;
  name: string;
  country: 'BR' | 'PY';
  regions: string[];
  kind: SourceKind;
  adapter: string;
  /** `false` = pendente (sem URL/parser real). Só roda se explicitamente ligada. */
  enabled: boolean;
  /** SPA/JS: exige Playwright e fica fora do fluxo padrão. */
  requiresBrowser: boolean;
  baseUrl: string;
  scheduleGroup: ScheduleGroup;
  seed: string;
  /** Variável de ambiente que pode sobrescrever `baseUrl`. */
  envUrl?: string;
  /** Motivo pelo qual a fonte ainda está desligada (documentação). */
  pending?: string;
}

export type SkipReason =
  | 'disabled'
  | 'placeholder_url'
  | 'requires_browser'
  | 'adapter_missing'
  | 'schedule_group';

export interface ResolvedSource extends SourceSpec {
  /** URL efetiva (env > baseUrl). */
  url: string;
  /** URL ainda aponta para domínio de exemplo. */
  placeholderUrl: boolean;
  /** Pode rodar nesta execução? (sem contar filtros de país/grupo) */
  runnable: boolean;
  /** Por que não roda (null quando `runnable`). */
  skip: SkipReason | null;
  /** Explicação curta do skip. */
  skipDetail: string | null;
}

const PLACEHOLDER_HOSTS = ['example.com', 'example.com.br', 'example.com.py'];

/** `true` quando a URL é placeholder (domínio de exemplo, host vazio ou inválida). */
export function isPlaceholderUrl(url: string | undefined): boolean {
  const value = (url ?? '').trim();
  if (!value) return true;
  let host: string;
  try {
    host = new URL(value).hostname.toLowerCase();
  } catch {
    return true;
  }
  return PLACEHOLDER_HOSTS.some(
    (placeholder) => host === placeholder || host.endsWith(`.${placeholder}`),
  );
}

export interface RegistryProblem {
  id: string;
  problem: string;
}

export interface Registry {
  sources: SourceSpec[];
  problems: RegistryProblem[];
}

/** Lê e valida `sources.json`. Nunca lança: problemas viram relatório. */
export function loadRegistry(): Registry {
  const raw = (sourcesFile as { sources?: unknown }).sources;
  const list = Array.isArray(raw) ? (raw as SourceSpec[]) : [];
  const problems: RegistryProblem[] = [];
  const valid: SourceSpec[] = [];

  // Manifesto externo opcional (ARROBOI_SOURCES_MANIFEST=/caminho/extra.json):
  // permite ligar/declarar fontes sem editar o sources.json do repo. Passa
  // exatamente pelas mesmas validações e pelo mesmo bloqueio de placeholder.
  const manifestPath = (process.env.ARROBOI_SOURCES_MANIFEST ?? '').trim();
  let external: unknown[] = [];
  if (manifestPath) {
    try {
      const parsed = JSON.parse(readFileSync(manifestPath, 'utf8')) as { sources?: unknown };
      external = Array.isArray(parsed.sources) ? parsed.sources : [];
    } catch (error) {
      problems.push({
        id: '(manifesto)',
        problem: `ARROBOI_SOURCES_MANIFEST inválido (${manifestPath}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      });
    }
  }

  const validate = (spec: SourceSpec): string[] => {
    const notes: string[] = [];
    if (!spec?.id) notes.push('sem id');
    if (spec?.country !== 'BR' && spec?.country !== 'PY') {
      notes.push(`country inválido (${spec?.country})`);
    }
    if (!SOURCE_KINDS.includes(spec?.kind)) notes.push(`kind inválido (${spec?.kind})`);
    if (!(ADAPTERS as readonly string[]).includes(String(spec?.adapter))) {
      notes.push(`adapter desconhecido (${spec?.adapter})`);
    }
    if (!spec?.baseUrl) notes.push('sem baseUrl');
    if (typeof spec?.requiresBrowser !== 'boolean') notes.push('requiresBrowser ausente');
    if (typeof spec?.enabled !== 'boolean') notes.push('enabled ausente');
    return notes;
  };

  const index = new Map<string, number>();
  const origin = new Map<string, 'repo' | 'manifest'>();

  const ingest = (specs: unknown[], source: 'repo' | 'manifest') => {
    for (const spec of specs as SourceSpec[]) {
      const id = String(spec?.id ?? '(sem id)');
      const notes = validate(spec);
      if (notes.length) {
        problems.push({ id, problem: notes.join('; ') });
        continue;
      }
      const existing = index.get(id);
      // Manifesto com o mesmo `id` do repo SOBRESCREVE a entrada do repo (é assim
      // que se liga uma fonte sem editar o sources.json) — e continua passando
      // pelo bloqueio de placeholder. Duplicar dentro da mesma origem é erro.
      if (existing !== undefined && origin.get(id) === source) {
        problems.push({ id, problem: 'id duplicado' });
        continue;
      }
      if (existing !== undefined) {
        valid[existing] = spec;
        origin.set(id, source);
        continue;
      }
      index.set(id, valid.length);
      origin.set(id, source);
      valid.push(spec);
    }
  };

  ingest(list, 'repo');
  ingest(external, 'manifest');

  return { sources: valid, problems };
}


/**
 * Resolve URL + status de execução de cada fonte.
 *
 * Regra de ouro: **nunca** rodar `example.com` online. Uma fonte com URL
 * placeholder é forçada para fora mesmo que `enabled: true` — o JSON não
 * consegue, sozinho, colocar um domínio de exemplo em produção.
 */
export function resolveSources(
  options: { browser?: boolean; includeDisabled?: boolean; offline?: boolean } = {},
): ResolvedSource[] {
  const browser = options.browser ?? false;
  const includeDisabled = options.includeDisabled ?? false;
  // Offline lê snapshot local: a URL placeholder não é usada, então não bloqueia.
  const offline = options.offline ?? false;

  return loadRegistry().sources.map((spec) => {
    const envValue = spec.envUrl ? (process.env[spec.envUrl] ?? '').trim() : '';
    const url = envValue || spec.baseUrl;
    const placeholderUrl = isPlaceholderUrl(url);
    const adapterKnown = (ADAPTERS as readonly string[]).includes(spec.adapter);
    // Variável de ambiente com URL real liga a fonte pendente (sem editar o JSON).
    const envActivated = Boolean(envValue) && !placeholderUrl;
    const wants = spec.enabled || envActivated || includeDisabled;

    let skip: SkipReason | null = null;
    let skipDetail: string | null = null;

    if (!adapterKnown) {
      skip = 'adapter_missing';
      skipDetail = `adaptador "${spec.adapter}" não implementado`;
    } else if (!wants) {
      // Diferente de "bloqueada": aqui a fonte está DESATIVADA no registry
      // (`enabled: false`) e ninguém pediu por ela — não é falta de URL.
      skip = 'disabled';
      skipDetail = spec.envUrl
        ? `desativada no registry (enabled: false) — ligue com ${spec.envUrl}=<URL real>${spec.pending ? ` · ${spec.pending}` : ''}`
        : `desativada no registry (enabled: false)${spec.pending ? ` · ${spec.pending}` : ''}`;
    } else if (placeholderUrl && !offline) {
      // Aqui sim: a fonte está habilitada/pedida, mas BLOQUEADA por falta de URL real.
      skip = 'placeholder_url';
      skipDetail = envValue
        ? `bloqueada: a URL de ${spec.envUrl} também é placeholder (${url})`
        : `bloqueada: falta URL real — ${spec.envUrl ?? 'baseUrl'} não definida (baseUrl é placeholder: ${url})`;
    } else if (spec.requiresBrowser && !browser && !offline) {
      skip = 'requires_browser';
      skipDetail = 'SPA/JS: rode com --browser (ARROBOI_BROWSER=1) para instalar o Playwright';
    }

    return {
      ...spec,
      url,
      placeholderUrl,
      runnable: skip === null,
      skip,
      skipDetail,
    };
  });
}

export interface SourceFilter {
  country?: 'BR' | 'PY' | 'ALL';
  group?: ScheduleGroup | 'ALL';
  browser?: boolean;
  includeDisabled?: boolean;
  /** Offline lê snapshot local: não usa URL, então placeholder/browser não bloqueiam. */
  offline?: boolean;
  /** Só os ids pedidos (as travas de segurança continuam valendo). */
  ids?: string[];
}

export interface SourceSelection {
  runnable: ResolvedSource[];
  skipped: ResolvedSource[];
}

/**
 * Seleciona fontes para uma execução: aplica país, grupo de agenda e as
 * travas de segurança (placeholder, browser, enabled).
 */
export function selectSources(filter: SourceFilter = {}): SourceSelection {
  const country = filter.country ?? 'ALL';
  const group = filter.group ?? 'ALL';
  const ids = filter.ids?.length ? new Set(filter.ids) : null;

  const resolved = resolveSources({
    browser: filter.browser,
    includeDisabled: filter.includeDisabled,
    offline: filter.offline,
  }).filter((source) => {
    if (country !== 'ALL' && source.country !== country) return false;
    if (ids && !ids.has(source.id)) return false;
    return true;
  });

  const runnable: ResolvedSource[] = [];
  const skipped: ResolvedSource[] = [];
  for (const source of resolved) {
    if (group !== 'ALL' && source.scheduleGroup !== group) {
      skipped.push({
        ...source,
        runnable: false,
        skip: 'schedule_group',
        skipDetail: `grupo ${source.scheduleGroup} ≠ ${group}`,
      });
      continue;
    }
    if (source.runnable) runnable.push(source);
    else skipped.push(source);
  }

  return { runnable, skipped };
}

/** Linha legível para o log de abertura / resumo. */
export function describeSource(source: ResolvedSource): string {
  const status = source.runnable ? 'ok' : `fora (${source.skip})`;
  return `${source.id} [${source.country}/${source.kind}] ${status}`;
}
