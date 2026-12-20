import { useEffect, useState } from 'react';
import type { FeedModality, FeedSort, LotCategory } from '../types';
import { CATEGORY_OPTIONS } from '../data/categories';
import { Sheet } from './Sheet';
import { FilterIcon, MapPinIcon } from './Icons';

export interface FeedFilterState {
  category: LotCategory | 'all';
  modality: FeedModality;
  minPrice: string;
  maxPrice: string;
  sort: FeedSort;
}

export const DEFAULT_FEED_FILTERS: FeedFilterState = {
  category: 'all',
  modality: 'all',
  minPrice: '',
  maxPrice: '',
  sort: 'recent',
};

const SORTS: { key: FeedSort; label: string }[] = [
  { key: 'recent', label: 'Mais recentes' },
  { key: 'price_asc', label: 'Menor valor' },
  { key: 'price_desc', label: 'Maior valor' },
  { key: 'views', label: 'Mais vistos' },
  { key: 'engagement', label: 'Mais engajados' },
];

const MODALITIES: { key: FeedModality; label: string }[] = [
  { key: 'all', label: 'Tudo' },
  { key: 'leilao', label: 'Leilão' },
  { key: 'venda_direta', label: 'Venda direta' },
  { key: 'genetica', label: 'Genética' },
];

export function activeFilterCount(filters: FeedFilterState): number {
  let count = 0;
  if (filters.category !== 'all') count += 1;
  if (filters.modality !== 'all') count += 1;
  if (filters.minPrice || filters.maxPrice) count += 1;
  if (filters.sort !== 'recent') count += 1;
  return count;
}

export function FeedFilterButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10.5px] font-medium ${
        count ? 'border-transparent bg-invert text-ink-invert' : 'border-line text-muted'
      }`}
    >
      <FilterIcon size={12} />
      Filtros{count ? ` (${count})` : ''}
    </button>
  );
}

export function FeedFilterSheet({
  open,
  onClose,
  value,
  onApply,
  onOpenLocation,
  locationLabel,
}: {
  open: boolean;
  onClose: () => void;
  value: FeedFilterState;
  onApply: (next: FeedFilterState) => void;
  onOpenLocation: () => void;
  locationLabel: string;
}) {
  const [draft, setDraft] = useState<FeedFilterState>(value);

  useEffect(() => {
    if (open) setDraft(value);
  }, [open, value]);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Filtrar feed"
      subtitle="Combine categoria, modalidade, preço e ordenação."
      tall
    >
      <div className="space-y-3.5 pb-2">
        <section>
          <p className="label mb-1.5">Categoria</p>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setDraft((current) => ({ ...current, category: 'all' }))}
              className={`rounded-lg border px-1.5 py-1.5 text-[9.5px] ${
                draft.category === 'all'
                  ? 'border-transparent bg-invert font-semibold text-ink-invert'
                  : 'border-line text-muted'
              }`}
            >
              Todas
            </button>
            {CATEGORY_OPTIONS.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setDraft((current) => ({ ...current, category: option.key }))}
                className={`rounded-lg border px-1.5 py-1.5 text-[9.5px] ${
                  draft.category === option.key
                    ? 'border-transparent bg-invert font-semibold text-ink-invert'
                    : option.group === 'genetica'
                      ? 'border-line-strong text-ink'
                      : 'border-line text-muted'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <p className="label mb-1.5">Modalidade</p>
          <div className="grid grid-cols-4 gap-1.5">
            {MODALITIES.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setDraft((current) => ({ ...current, modality: option.key }))}
                className={`rounded-lg border px-1 py-1.5 text-[9.5px] ${
                  draft.modality === option.key
                    ? 'border-transparent bg-invert font-semibold text-ink-invert'
                    : 'border-line text-muted'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="label mb-1 block">Preço mín. (≈BRL)</span>
            <input
              value={draft.minPrice}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  minPrice: event.target.value.replace(/\D/g, ''),
                }))
              }
              inputMode="numeric"
              className="field"
              placeholder="Opcional"
            />
          </label>
          <label className="block">
            <span className="label mb-1 block">Preço máx. (≈BRL)</span>
            <input
              value={draft.maxPrice}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  maxPrice: event.target.value.replace(/\D/g, ''),
                }))
              }
              inputMode="numeric"
              className="field"
              placeholder="Opcional"
            />
          </label>
        </section>

        <label className="block">
          <span className="label mb-1 block">Ordenar por</span>
          <select
            value={draft.sort}
            onChange={(event) =>
              setDraft((current) => ({ ...current, sort: event.target.value as FeedSort }))
            }
            className="field"
          >
            {SORTS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={onOpenLocation}
          className="flex w-full items-center gap-2 rounded-xl border border-line px-3 py-2 text-left"
        >
          <MapPinIcon size={14} className="text-muted" />
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold">Praça / país / raio</span>
            <span className="block truncate text-[10px] text-muted">{locationLabel}</span>
          </span>
          <span className="text-[10px] text-faint">alterar</span>
        </button>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setDraft(DEFAULT_FEED_FILTERS)}
            className="btn-secondary flex-1 text-[11px]"
          >
            Limpar
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
            className="btn-primary flex-1 text-[11px]"
          >
            Aplicar filtros
          </button>
        </div>
      </div>
    </Sheet>
  );
}

