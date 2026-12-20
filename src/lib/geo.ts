import type { LocationFilter, Lot, LotFilters } from '../types';
import { normalizeText } from './format';
import {
  PLACES,
  findPlace,
  placesFor,
  statesFor,
  type PlacePreset,
} from '../data/locations';

export { PLACES, findPlace, placesFor, statesFor };
export type { PlacePreset };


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
  precision: 'default',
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
  const country = loc.country === 'ALL' ? 'BR + PY' : loc.country;
  if (loc.scope === 'near' && loc.source === 'gps') {
    return `${country} • GPS • ${loc.radiusKm} km`;
  }
  if (loc.scope === 'state' && loc.state) return `${country} • ${loc.state}`;
  if (loc.scope === 'city' && loc.city) {
    return `${country} • ${loc.city}${loc.state ? `/${loc.state}` : ''}`;
  }
  if (loc.scope === 'near') return `${country} • ${loc.label} • ${loc.radiusKm} km`;
  if (loc.city) return `${country} • ${loc.city}`;
  return `${country} • Todas as praças`;
}

export function matchesLocation(lot: Lot, loc: LocationFilter): boolean {
  if (loc.country !== 'ALL' && lot.country_code !== loc.country) return false;
  if (loc.scope === 'state' && loc.state && normalizeText(lot.state) !== normalizeText(loc.state)) {
    return false;
  }
  if (loc.scope === 'city' && loc.city && normalizeText(lot.city) !== normalizeText(loc.city)) {
    return false;
  }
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
