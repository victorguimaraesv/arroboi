import { deburr } from './text';

interface Coordinates {
  lat: number;
  lng: number;
}

/** Praças conhecidas (fronteira + interior) para geolocalização dos lotes ingeridos. */
const CITY_GAZETTEER: Record<string, Coordinates> = {
  // Brasil
  'campo grande|ms': { lat: -20.4697, lng: -54.6201 },
  'terenos|ms': { lat: -20.4422, lng: -54.8606 },
  'ribas do rio pardo|ms': { lat: -20.4447, lng: -53.7639 },
  'dourados|ms': { lat: -22.2211, lng: -54.8056 },
  'aquidauana|ms': { lat: -20.4711, lng: -55.7872 },
  'tres lagoas|ms': { lat: -20.7511, lng: -51.6783 },
  'navirai|ms': { lat: -23.0619, lng: -54.1994 },
  'ponta pora|ms': { lat: -22.5361, lng: -55.7256 },
  'corumba|ms': { lat: -19.0089, lng: -57.6513 },
  'caceres|mt': { lat: -16.0764, lng: -57.6819 },
  'cuiaba|mt': { lat: -15.6014, lng: -56.0979 },
  'sinop|mt': { lat: -11.8642, lng: -55.5025 },
  'rio verde|go': { lat: -17.7923, lng: -50.9192 },
  'goiania|go': { lat: -16.6869, lng: -49.2648 },
  'maringa|pr': { lat: -23.4205, lng: -51.9331 },
  'cascavel|pr': { lat: -24.9555, lng: -53.4552 },
  'aracatuba|sp': { lat: -21.2089, lng: -50.4328 },
  'presidente prudente|sp': { lat: -22.1256, lng: -51.3889 },
  'uberaba|mg': { lat: -19.7472, lng: -47.9381 },
  'porto velho|ro': { lat: -8.7608, lng: -63.8999 },
  'araguaina|to': { lat: -7.1926, lng: -48.2048 },
  // Paraguai
  'pedro juan caballero|amambay': { lat: -22.5472, lng: -55.7333 },
  'concepcion|concepcion': { lat: -23.4097, lng: -57.4344 },
  'loma plata|boqueron': { lat: -22.3833, lng: -59.8333 },
  'filadelfia|boqueron': { lat: -22.35, lng: -60.0333 },
  'mariscal estigarribia|boqueron': { lat: -22.0303, lng: -60.6117 },
  'asuncion|central': { lat: -25.2637, lng: -57.5759 },
  'san lorenzo|central': { lat: -25.3397, lng: -57.5089 },
  'ciudad del este|alto parana': { lat: -25.5097, lng: -54.6111 },
  'salto del guaira|canindeyu': { lat: -24.0625, lng: -54.3069 },
  'pozo colorado|presidente hayes': { lat: -23.4919, lng: -58.7928 },
  'encarnacion|itapua': { lat: -27.3306, lng: -55.8667 },
  'san pedro del ycuamandiyu|san pedro': { lat: -24.0919, lng: -57.08 },
  'coronel oviedo|caaguazu': { lat: -25.4447, lng: -56.4403 },
  'santa rosa del aguaray|misiones': { lat: -26.8872, lng: -56.8492 },
};

const STATE_CENTROIDS: Record<string, Coordinates> = {
  MS: { lat: -20.7, lng: -54.9 },
  MT: { lat: -13.0, lng: -55.5 },
  GO: { lat: -15.9, lng: -49.6 },
  PR: { lat: -24.5, lng: -51.5 },
  SP: { lat: -22.2, lng: -48.6 },
  MG: { lat: -18.5, lng: -44.5 },
  RO: { lat: -10.9, lng: -63.0 },
  TO: { lat: -10.2, lng: -48.3 },
  PA: { lat: -3.8, lng: -52.5 },
  BA: { lat: -12.5, lng: -41.7 },
  RS: { lat: -30.0, lng: -53.5 },
  Amambay: { lat: -22.5, lng: -56.0 },
  Concepción: { lat: -23.0, lng: -57.0 },
  Boquerón: { lat: -21.5, lng: -60.5 },
  'Presidente Hayes': { lat: -23.5, lng: -59.0 },
  Central: { lat: -25.4, lng: -57.4 },
  'Alto Paraná': { lat: -25.4, lng: -54.9 },
  Canindeyú: { lat: -24.1, lng: -55.3 },
  'San Pedro': { lat: -24.1, lng: -56.9 },
  Caaguazú: { lat: -25.4, lng: -56.1 },
  Misiones: { lat: -26.9, lng: -57.0 },
  Itapúa: { lat: -27.0, lng: -55.8 },
  Paraguarí: { lat: -25.6, lng: -57.1 },
  Ñeembucú: { lat: -26.9, lng: -58.1 },
  Caazapá: { lat: -26.2, lng: -56.4 },
  Guairá: { lat: -25.75, lng: -56.45 },
  Cordillera: { lat: -25.4, lng: -57.15 },
  'Alto Paraguay': { lat: -20.7, lng: -59.5 },
  Asunción: { lat: -25.2637, lng: -57.5759 },
};

export function coordinatesFor(city: string, state: string): Coordinates | null {
  const key = `${deburr(city)}|${deburr(state)}`;
  const direct = CITY_GAZETTEER[key];
  if (direct) return direct;
  const centroid = STATE_CENTROIDS[state];
  if (centroid) {
    // pequeno deslocamento determinístico evita sobreposição de pinos
    const jitter = (deburr(city).length % 7) * 0.045;
    return { lat: centroid.lat + jitter, lng: centroid.lng - jitter };
  }
  return null;
}
