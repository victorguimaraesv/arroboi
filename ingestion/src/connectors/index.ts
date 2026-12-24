import type { Connector } from './types';
import { programaLeiloes } from './br/programa-leiloes';
import { leiloeiraValeParana } from './br/leiloeira-vale-parana';
import { portalPecuaria } from './br/portal-pecuaria';
import { regionalBrasil } from './br/regional-portal';
import { consignatariaDelEste } from './py/consignataria-del-este';
import { ganaderaConcepcion } from './py/ganadera-concepcion';
import { feriaConcepcion } from './py/feria-concepcion';
import { tropeando } from './py/tropeando';
import {
  ADAPTERS,
  describeSource,
  loadRegistry,
  selectSources,
  type AdapterId,
  type ResolvedSource,
  type ScheduleGroup,
  type SourceSelection,
} from './registry';

/**
 * Implementações de coleta/parsing, indexadas pelo `adapter` do registry.
 * Cada objeto declara seu próprio `fetcher`; o registry decide *se* e *com qual
 * URL* ele roda — o adaptador não escolhe URL nem habilita a fonte.
 */
const ADAPTER_IMPLS: Record<AdapterId, Connector> = {
  'programa-leiloes': programaLeiloes,
  'leiloeira-vale-parana': leiloeiraValeParana,
  'portal-pecuaria': portalPecuaria,
  'regional-portal': regionalBrasil,
  'consignataria-del-este': consignatariaDelEste,
  'ganadera-concepcion': ganaderaConcepcion,
  'feria-concepcion': feriaConcepcion,
  'tropeando-py': tropeando,
};

/** Monta o conector concreto: adaptador + identidade/URL/agenda do registry. */
export function connectorFromSource(source: ResolvedSource): Connector {
  const adapter = ADAPTER_IMPLS[source.adapter as AdapterId];
  if (!adapter) {
    throw new Error(`adaptador "${source.adapter}" não implementado (fonte ${source.id})`);
  }
  return {
    ...adapter,
    name: source.id,
    label: source.name,
    countryCode: source.country,
    sourceKind: source.kind,
    adapter: source.adapter,
    requiresBrowser: source.requiresBrowser,
    scheduleGroup: source.scheduleGroup,
    regions: source.regions,
    sourceUrl: source.url,
    seedFile: source.seed,
  };
}

/** Conectores das fontes habilitadas (todas as fontes válidas, sem filtro). */
export const CONNECTORS: Connector[] = loadRegistry().sources.map((spec) =>
  connectorFromSource({
    ...spec,
    url: spec.baseUrl,
    placeholderUrl: false,
    runnable: spec.enabled,
    skip: spec.enabled ? null : 'disabled',
    skipDetail: null,
  }),
);

export interface ConnectorOptions {
  country?: 'BR' | 'PY' | 'ALL';
  group?: ScheduleGroup | 'ALL';
  browser?: boolean;
  includeDisabled?: boolean;
  offline?: boolean;
  ids?: string[];
}

/**
 * Fontes prontas para rodar + as que ficaram de fora (com o motivo). É o que o
 * CLI usa: nenhuma fonte desabilitada/placeholder/SPA entra por acidente.
 */
export function activeConnectors(options: ConnectorOptions = {}): {
  connectors: Connector[];
  skipped: ResolvedSource[];
} {
  const selection: SourceSelection = selectSources({
    country: options.country ?? 'ALL',
    group: options.group ?? 'ALL',
    browser: options.browser,
    includeDisabled: options.includeDisabled,
    offline: options.offline,
    ids: options.ids,
  });
  const byId = new Map(loadRegistry().sources.map((spec) => [spec.id, spec]));
  const connectors = selection.runnable
    .filter((source) => byId.has(source.id))
    .map((source) => connectorFromSource(source));
  return { connectors, skipped: selection.skipped };
}

export function connectorsByCountry(country: 'BR' | 'PY'): Connector[] {
  return activeConnectors({ country }).connectors;
}

/** Aceita id do registry ou nome do adaptador (compatível com workflows antigos). */
export function resolveSourceIds(names: string[]): string[] {
  const sources = loadRegistry().sources;
  return names.map((name) => sources.find((item) => item.id === name || item.adapter === name)?.id ?? name);
}

/** Busca por id do registry (ou pelo nome antigo do adaptador). */
export function findConnector(name: string): Connector | undefined {
  const sources = loadRegistry().sources;
  const spec = sources.find((item) => item.id === name || item.adapter === name);
  if (!spec) return undefined;
  return CONNECTORS.find((connector) => connector.name === spec.id);
}

export { ADAPTERS, describeSource, selectSources };
export type { ResolvedSource, ScheduleGroup, SourceSelection };

