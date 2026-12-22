import type { Lot, LocationFilter } from '../types';
import { lotDistanceKm, matchesLocation } from '../lib/geo';
import { isLotVisible } from '../lib/lotStatus';
import { GENETIC_CATEGORIES } from '../data/categories';

export type QuickFilterKey =
  | 'all'
  | 'br'
  | 'py'
  | 'live'
  | 'bezerros'
  | 'boi'
  | 'novilhas'
  | 'confinamento'
  | 'touros'
  | 'matrizes'
  | 'semen'
  | 'genetica'
  | 'leite'
  | 'pequenos';

export const QUICK_FILTERS: { key: QuickFilterKey; label: string; countLabel?: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'br', label: 'Brasil' },
  { key: 'py', label: 'Paraguai' },
  { key: 'live', label: 'Leilões Ativos' },
  { key: 'bezerros', label: 'Bezerros', countLabel: '6,5 a 8 @' },
  { key: 'boi', label: 'Boi Gordo' },
  { key: 'novilhas', label: 'Novilhas / Novillos' },
  { key: 'confinamento', label: 'Confinamento' },
  { key: 'touros', label: 'Touros' },
  { key: 'matrizes', label: 'Matrizes' },
  { key: 'semen', label: 'Sêmen' },
  { key: 'genetica', label: 'Genética' },
  { key: 'leite', label: 'Leite' },
  { key: 'pequenos', label: 'Pequenos Lotes' },
];

export function matchesQuickFilter(lot: Lot, key: QuickFilterKey): boolean {
  switch (key) {
    case 'br':
      return lot.country_code === 'BR';
    case 'py':
      return lot.country_code === 'PY';
    case 'live':
      return lot.auction_status === 'live';
    case 'bezerros':
      return lot.category === 'bezerro' || lot.category === 'desmama';
    case 'boi':
      return lot.category === 'boi_gordo';
    case 'novilhas':
      return lot.category === 'novilha' || lot.category === 'novilho';
    case 'confinamento':
      return lot.category === 'confinamento';
    case 'touros':
      return lot.category === 'touro_po' || lot.category === 'touro';
    case 'matrizes':
      return lot.category === 'matriz';
    case 'semen':
      return lot.category === 'semen';
    case 'genetica':
      return GENETIC_CATEGORIES.has(lot.category);
    case 'leite':
      return lot.category === 'leite';
    case 'pequenos':
      return lot.category === 'pequeno_lote' || lot.quantity <= 35;
    default:
      return true;
  }
}

export function quickFilterCount(
  lots: Lot[],
  key: QuickFilterKey,
  location: LocationFilter,
): number {
  return lots.filter(
    (lot) => isLotVisible(lot) && matchesLocation(lot, location) && matchesQuickFilter(lot, key),
  ).length;
}

export function QuickFilters({
  lots,
  active,
  onSelect,
  location,
}: {
  lots: Lot[];
  active: QuickFilterKey;
  onSelect: (key: QuickFilterKey) => void;
  location: LocationFilter;
}) {
  return (
    <div className="-mx-4 mt-3 overflow-x-auto px-4 no-scrollbar">
      <div className="flex w-max gap-1.5">
        {QUICK_FILTERS.map((filter) => {
          const count = quickFilterCount(lots, filter.key, location);
          const isActive = active === filter.key;
          return (
            <button
              key={filter.key}
              type="button"
              onClick={() => onSelect(filter.key)}
              className={`chip ${isActive ? 'chip-active' : ''}`}
              aria-pressed={isActive}
            >
              {filter.key === 'all' ? <span aria-hidden="true">★</span> : null}
              <span>
                {filter.label}
                {filter.countLabel ? (
                  <span className={`ml-1 ${isActive ? 'opacity-70' : 'text-faint'}`}>
                    ({filter.countLabel})
                  </span>
                ) : (
                  <span className={`ml-1 ${isActive ? 'opacity-70' : 'text-faint'}`}>({count})</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function distanceLabel(lot: Lot, location: LocationFilter): string {
  const km = lotDistanceKm(lot, location);
  if (km < 1) return 'aqui';
  return `${km.toLocaleString('pt-BR')} km de você`;
}
