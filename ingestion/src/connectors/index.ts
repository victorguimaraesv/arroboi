import type { Connector } from './types';
import { programaLeiloes } from './br/programa-leiloes';
import { leiloeiraValeParana } from './br/leiloeira-vale-parana';
import { portalPecuaria } from './br/portal-pecuaria';
import { regionalBrasil } from './br/regional-portal';
import { consignatariaDelEste } from './py/consignataria-del-este';
import { ganaderaConcepcion } from './py/ganadera-concepcion';
import { feriaConcepcion } from './py/feria-concepcion';

export const CONNECTORS: Connector[] = [
  // Brasil
  programaLeiloes,
  leiloeiraValeParana,
  portalPecuaria,
  regionalBrasil,
  // Paraguai
  consignatariaDelEste,
  ganaderaConcepcion,
  feriaConcepcion,
];

export function connectorsByCountry(country: 'BR' | 'PY'): Connector[] {
  return CONNECTORS.filter((connector) => connector.countryCode === country);
}

export function findConnector(name: string): Connector | undefined {
  return CONNECTORS.find((connector) => connector.name === name);
}
