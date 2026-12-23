import type { CountryCode, RawLot } from '../types';
import type { HttpClient } from '../core/http';
import type { Logger } from '../core/logger';
import type { ScheduleGroup, SourceKind } from './registry';

export interface ConnectorContext {
  http: HttpClient;
  log: Logger;
  offline: boolean;
  seedPath: (file: string) => string;
}

export interface Connector {
  /** Identificador estável usado em `source_hash`, `origin` e `ingestion_runs`. */
  name: string;
  /** Nome legível da fonte (registry). */
  label?: string;
  countryCode: CountryCode;
  /** Estratégia de coleta: html estático, API interna JSON ou SPA renderizada. */
  kind: 'html' | 'json' | 'spa';
  /** Natureza da fonte (registry): leilão, consignatária, feira, venda direta, PDF. */
  sourceKind?: SourceKind;
  /** Adaptador do registry que implementa a coleta. */
  adapter?: string;
  /** Exige Playwright (SPA) — fora do fluxo padrão. */
  requiresBrowser?: boolean;
  /** Grupo de agenda (daily / auctions / weekly). */
  scheduleGroup?: ScheduleGroup;
  /** Regiões cobertas (UF/departamento). */
  regions?: string[];
  /** URL real do parceiro (placeholder até autorização formal). */
  sourceUrl: string;
  /** Snapshot usado quando ARROBOI_OFFLINE=1. */
  seedFile: string;
  /** Timeout da fonte inteira (ms). Padrão em CONFIG.connectorTimeoutMs. */
  timeoutMs?: number;
  /** Tentativas curtas por fonte (total = retries + 1). */
  retries?: number;
  fetcher: (ctx: ConnectorContext) => Promise<RawLot[]>;
}
