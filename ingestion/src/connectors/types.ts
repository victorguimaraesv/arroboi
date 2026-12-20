import type { CountryCode, RawLot } from '../types';
import type { HttpClient } from '../core/http';
import type { Logger } from '../core/logger';

export interface ConnectorContext {
  http: HttpClient;
  log: Logger;
  offline: boolean;
  seedPath: (file: string) => string;
}

export interface Connector {
  /** Identificador estável usado em `source_hash`, `origin` e `ingestion_runs`. */
  name: string;
  countryCode: CountryCode;
  /** Estratégia de coleta: html estático, API interna JSON ou SPA renderizada. */
  kind: 'html' | 'json' | 'spa';
  /** URL real do parceiro (placeholder até autorização formal). */
  sourceUrl: string;
  /** Snapshot usado quando ARROBOI_OFFLINE=1. */
  seedFile: string;
  fetcher: (ctx: ConnectorContext) => Promise<RawLot[]>;
}
