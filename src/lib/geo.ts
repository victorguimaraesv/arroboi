import type {
  CountryCode,
  CountryScope,
  LocationFilter,
  Lot,
  LotFilters,
} from '../types';
import { normalizeText } from './format';

export interface PlacePreset {
  name: string;
  state: string;
  country: CountryCode;
  lat: number;
  lng: number;
}

export const BR_STATES: { code: string; name: string }[] = [
  { code: 'MS', name: 'Mato Grosso do Sul' },
  { code: 'MT', name: 'Mato Grosso' },
  { code: 'GO', name: 'Goiás' },
  { code: 'PR', name: 'Paraná' },
  { code: 'SP', name: 'São Paulo' },
  { code: 'MG', name: 'Minas Gerais' },
  { code: 'RO', name: 'Rondônia' },
  { code: 'TO', name: 'Tocantins' },
  { code: 'PA', name: 'Pará' },
  { code: 'BA', name: 'Bahia' },
  { code: 'RS', name: 'Rio Grande do Sul' },
];

export const PY_DEPARTMENTS: { code: string; name: string }[] = [
  { code: 'Amambay', name: 'Amambay' },
  { code: 'Concepción', name: 'Concepción' },
  { code: 'Boquerón', name: 'Boquerón' },
  { code: 'Presidente Hayes', name: 'Presidente Hayes' },
  { code: 'Central', name: 'Central' },
  { code: 'Alto Paraná', name: 'Alto Paraná' },
  { code: 'Canindeyú', name: 'Canindeyú' },
  { code: 'San Pedro', name: 'San Pedro' },
  { code: 'Caaguazú', name: 'Caaguazú' },
  { code: 'Misiones', name: 'Misiones' },
  { code: 'Itapúa', name: 'Itapúa' },
];

export const PLACES: PlacePreset[] = [
  { name: 'Campo Grande', state: 'MS', country: 'BR', lat: -20.4697, lng: -54.6201 },
  { name: 'Terenos', state: 'MS', country: 'BR', lat: -20.4422, lng: -54.8606 },
  { name: 'Ribas do Rio Pardo', state: 'MS', country: 'BR', lat: -20.4447, lng: -53.7639 },
  { name: 'Dourados', state: 'MS', country: 'BR', lat: -22.2211, lng: -54.8056 },
  { name: 'Aquidauana', state: 'MS', country: 'BR', lat: -20.4711, lng: -55.7872 },
  { name: 'Três Lagoas', state: 'MS', country: 'BR', lat: -20.7511, lng: -51.6783 },
  { name: 'Naviraí', state: 'MS', country: 'BR', lat: -23.0619, lng: -54.1994 },
  { name: 'Cáceres', state: 'MT', country: 'BR', lat: -16.0764, lng: -57.6819 },
  { name: 'Cuiabá', state: 'MT', country: 'BR', lat: -15.6014, lng: -56.0979 },
  { name: 'Rio Verde', state: 'GO', country: 'BR', lat: -17.7923, lng: -50.9192 },
  { name: 'Maringá', state: 'PR', country: 'BR', lat: -23.4205, lng: -51.9331 },
  { name: 'Araçatuba', state: 'SP', country: 'BR', lat: -21.2089, lng: -50.4328 },
  { name: 'Pedro Juan Caballero', state: 'Amambay', country: 'PY', lat: -22.5472, lng: -55.7333 },
  { name: 'Concepción', state: 'Concepción', country: 'PY', lat: -23.4097, lng: -57.4344 },
  { name: 'Loma Plata', state: 'Boquerón', country: 'PY', lat: -22.3833, lng: -59.8333 },
  { name: 'Filadelfia', state: 'Boquerón', country: 'PY', lat: -22.35, lng: -60.0333 },
  { name: 'Asunción', state: 'Central', country: 'PY', lat: -25.2637, lng: -57.5759 },
  { name: 'Ciudad del Este', state: 'Alto Paraná', country: 'PY', lat: -25.5097, lng: -54.6111 },
  { name: 'Salto del Guairá', state: 'Canindeyú', country: 'PY', lat: -24.0625, lng: -54.3069 },
  { name: 'Pozo Colorado', state: 'Presidente Hayes', country: 'PY', lat: -23.4919, lng: -58.7928 },
  { name: 'Encarnación', state: 'Itapúa', country: 'PY', lat: -27.3306, lng: -55.8667 },
];

export const DEFAULT_LOCATION: LocationFilter = {
  country: 'ALL',
  scope: 'all',
  state: null,
  city: 'Campo Grande',
  radiusKm: 400,
  lat: -20.4697,
  lng: -54.6201,
  source: 'default',
  label: 'Campo Grande',
};

export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

export function lotDistanceKm(lot: Lot, loc: LocationFilter): number {
  return haversineKm({ lat: loc.lat, lng: loc.lng }, { lat: lot.lat, lng: lot.lng });
}

export function locationSummary(loc: LocationFilter): string {
  const country = loc.country === 'ALL' ? 'BR / PY' : loc.country;
  if (loc.scope === 'near' && loc.source === 'gps') {
    return `${country} • GPS (${loc.radiusKm} km)`;
  }
  if (loc.scope === 'state' && loc.state) return `${country} • ${loc.state}`;
  if (loc.scope === 'city' && loc.city) return `${country} • ${loc.city}`;
  if (loc.scope === 'near') return `${country} • ${loc.label} (${loc.radiusKm} km)`;
  return `${country} • ${loc.city ?? loc.label}`;
}

export function matchesLocation(lot: Lot, loc: LocationFilter): boolean {
  if (loc.country !== 'ALL' && lot.country_code !== loc.country) return false;
  if (loc.scope === 'state' && loc.state && lot.state !== loc.state) return false;
  if (loc.scope === 'city' && loc.city && lot.city !== loc.city) return false;
  if (loc.scope === 'near') {
    return lotDistanceKm(lot, loc) <= loc.radiusKm;
  }
  return true;
}

export function matchesQuery(lot: Lot, query: string): boolean {
  const q = normalizeText(query.trim());
  if (!q) return true;
  const haystack = normalizeText(
    [
      lot.title,
      lot.description,
      lot.breed,
      lot.category_label,
      lot.city,
      lot.state,
      lot.farm_name ?? '',
      lot.auction_house ?? '',
      lot.country_code,
      lot.country_code === 'BR' ? 'brasil' : 'paraguai',
    ].join(' '),
  );
  return q.split(/\s+/).every((term) => haystack.includes(term));
}

export function filterLots(lots: Lot[], filters: LotFilters): Lot[] {
  return lots.filter((lot) => {
    if (!lot.is_active) return false;
    if (!matchesLocation(lot, filters.location)) return false;
    if (!matchesQuery(lot, filters.query)) return false;
    if (filters.country !== 'ALL' && lot.country_code !== filters.country) return false;
    if (filters.category !== 'all' && lot.category !== filters.category) return false;
    if (filters.sourceType !== 'all' && lot.source_type !== filters.sourceType) return false;
    if (filters.onlyActiveAuctions && lot.auction_status !== 'live') return false;
    if (filters.maxPriceBrl && lot.price_brl_est > filters.maxPriceBrl) return false;
    return true;
  });
}

export function sortFeed(lots: Lot[]): Lot[] {
  return [...lots].sort((a, b) => {
    const featured = Number(b.is_featured) - Number(a.is_featured);
    if (featured !== 0) return featured;
    const liveA = a.auction_status === 'live' ? 1 : 0;
    const liveB = b.auction_status === 'live' ? 1 : 0;
    if (liveB !== liveA) return liveB - liveA;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

export function placesFor(country: CountryScope): PlacePreset[] {
  if (country === 'ALL') return PLACES;
  return PLACES.filter((place) => place.country === country);
}

export function statesFor(country: CountryScope): { code: string; name: string }[] {
  if (country === 'BR') return BR_STATES;
  if (country === 'PY') return PY_DEPARTMENTS;
  return [
    ...BR_STATES.map((s) => ({ code: s.code, name: `${s.name} (BR)` })),
    ...PY_DEPARTMENTS.map((d) => ({ code: d.code, name: `${d.name} (PY)` })),
  ];
}

export function findPlace(
  city: string,
  state: string | null,
  country: CountryScope,
): PlacePreset | undefined {
  return PLACES.find(
    (p) =>
      p.name === city &&
      (!state || p.state === state) &&
      (country === 'ALL' || p.country === country),
  );
}

export function requestGps(timeoutMs = 9000): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('GPS não disponível neste navegador.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? 'Permissão de localização negada. Escolha a praça manualmente.'
            : 'Não foi possível obter o GPS agora. Escolha a praça manualmente.';
        reject(new Error(message));
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60000 },
    );
  });
}
