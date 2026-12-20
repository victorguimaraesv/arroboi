import { useEffect, useMemo, useState } from 'react';
import type { CountryScope, LocationFilter, LocationScope } from '../types';
import { Sheet } from './Sheet';
import { DEFAULT_LOCATION, findPlace, requestGps } from '../lib/geo';
import {
  LOCATION_KIND_LABEL,
  fetchIbgeMunicipalities,
  ibgeLocation,
  readIbgeCache,
  searchIbgeCache,
  searchMarketLocations,
  stateCentroid,
  statesFor,
  type MarketLocation,
} from '../data/locations';
import { setLocation } from '../lib/actions';
import { useAppState } from '../hooks/useAppState';
import { useToast } from './Toast';
import { CrosshairIcon, MapPinIcon, SearchIcon } from './Icons';

const COUNTRIES: { key: CountryScope; label: string }[] = [
  { key: 'ALL', label: 'Brasil + Paraguai' },
  { key: 'BR', label: 'Brasil' },
  { key: 'PY', label: 'Paraguai' },
];

const SCOPES: { key: LocationScope; label: string }[] = [
  { key: 'city', label: 'Praça / cidade' },
  { key: 'state', label: 'Estado / Depto' },
  { key: 'near', label: 'Perto de mim' },
  { key: 'all', label: 'Tudo' },
];

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function LocationSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const state = useAppState();
  const toast = useToast();
  const [draft, setDraft] = useState<LocationFilter>(state.location);
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [ibgeItems, setIbgeItems] = useState<MarketLocation[]>([]);
  const [ibgeLoading, setIbgeLoading] = useState(false);
  const [ibgeError, setIbgeError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(state.location);
      setQuery('');
      setIbgeItems([]);
      setIbgeError(null);
    }
  }, [open, state.location]);

  useEffect(() => {
    if (!open || draft.scope !== 'city' || draft.country === 'PY' || !draft.state) {
      setIbgeItems([]);
      return undefined;
    }
    if (query.trim().length < 2) {
      setIbgeItems([]);
      return undefined;
    }
    const uf = draft.state;
    const cached = readIbgeCache(uf);
    if (cached) {
      setIbgeItems(searchIbgeCache(uf, query, 20).map(ibgeLocation));
      return undefined;
    }
    let active = true;
    setIbgeLoading(true);
    setIbgeError(null);
    fetchIbgeMunicipalities(uf)
      .then((items) => {
        if (!active) return;
        const q = normalize(query);
        setIbgeItems(
          items
            .filter((item) => normalize(item.name).includes(q))
            .slice(0, 20)
            .map(ibgeLocation),
        );
      })
      .catch(() => {
        if (active) setIbgeError('Não foi possível consultar o IBGE agora. Use a lista local.');
      })
      .finally(() => {
        if (active) setIbgeLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, draft.scope, draft.country, draft.state, query]);

  const curated = useMemo(
    () => searchMarketLocations(query, draft.country, 24),
    [query, draft.country],
  );

  const results = useMemo(() => {
    const seen = new Set<string>();
    return [...curated, ...ibgeItems].filter((place) => {
      const key = `${normalize(place.name)}|${normalize(place.state)}|${place.country}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [curated, ibgeItems]);

  const applyPlace = (place: MarketLocation) => {
    setDraft((current) => ({
      ...current,
      country: place.country,
      state: place.state,
      city: place.name,
      scope: 'city',
      lat: place.lat,
      lng: place.lng,
      source: 'manual',
      label: place.name,
      precision: place.note?.includes('IBGE') ? 'state' : 'exact',
    }));
  };

  const applyState = (code: string) => {
    const center = stateCentroid(code);
    setDraft((current) => ({
      ...current,
      state: code,
      city: null,
      scope: 'state',
      lat: center.lat,
      lng: center.lng,
      source: 'manual',
      label: code,
      precision: 'state',
    }));
  };

  const apply = () => {
    const next: LocationFilter = { ...draft };
    if (next.scope === 'city') {
      if (!next.city) {
        toast.show('Escolha uma praça, cidade ou município.');
        return;
      }
      const place = findPlace(next.city, next.state, next.country);
      if (place) {
        next.lat = place.lat;
        next.lng = place.lng;
        next.precision = 'exact';
      } else if (next.state) {
        const center = stateCentroid(next.state);
        next.lat = center.lat;
        next.lng = center.lng;
        next.precision = 'state';
      }
      next.label = next.city;
    } else if (next.scope === 'state') {
      if (!next.state) {
        toast.show('Escolha um estado ou departamento.');
        return;
      }
      const center = stateCentroid(next.state);
      next.lat = center.lat;
      next.lng = center.lng;
      next.city = null;
      next.label = next.state;
      next.precision = 'state';
    } else if (next.scope === 'near') {
      if (next.source !== 'gps') {
        toast.show('Toque em “Usar GPS atual” ou escolha uma praça.');
        return;
      }
      next.label = 'GPS atual';
      next.precision = 'exact';
    } else {
      next.label = 'Todas as praças';
      next.city = null;
      next.precision = 'default';
    }
    next.source = next.scope === 'near' && next.source === 'gps' ? 'gps' : 'manual';
    setLocation(next);
    toast.show(`Praça atualizada: ${next.city ?? next.state ?? next.label}`);
    onClose();
  };

  const useGps = async () => {
    setLocating(true);
    try {
      const coords = await requestGps();
      setDraft((current) => ({
        ...current,
        scope: 'near',
        lat: coords.lat,
        lng: coords.lng,
        source: 'gps',
        label: 'GPS atual',
        precision: 'exact',
      }));
      toast.show('GPS capturado. Ajuste o raio e aplique.');
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Falha ao obter GPS.');
    } finally {
      setLocating(false);
    }
  };

  const stateOptions = statesFor(draft.country).filter((option) => {
    const q = normalize(query);
    return !q || normalize(option.name).includes(q) || normalize(option.code).includes(q);
  });

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Praça e país"
      subtitle="Busque por cidade, município IBGE, estado ou use o GPS. A distância é calculada a partir da praça ativa."
      tall
    >
      <div className="space-y-3.5 pb-2">
        <section>
          <p className="label mb-1.5">País</p>
          <div className="grid grid-cols-3 gap-1.5">
            {COUNTRIES.map((country) => (
              <button
                key={country.key}
                type="button"
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    country: country.key,
                    state: null,
                    city: null,
                    scope: current.scope === 'near' ? 'near' : 'city',
                    source: 'manual',
                    label: country.label,
                    precision: 'default',
                  }))
                }
                className={`rounded-xl border px-2 py-2 text-[10.5px] font-medium ${
                  draft.country === country.key
                    ? 'border-transparent bg-invert text-ink-invert'
                    : 'border-line text-muted'
                }`}
              >
                {country.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <p className="label mb-1.5">Como filtrar</p>
          <div className="grid grid-cols-4 gap-1.5">
            {SCOPES.map((scope) => (
              <button
                key={scope.key}
                type="button"
                onClick={() => setDraft((current) => ({ ...current, scope: scope.key }))}
                className={`rounded-xl border px-1 py-2 text-[9.5px] font-medium ${
                  draft.scope === scope.key
                    ? 'border-transparent bg-invert text-ink-invert'
                    : 'border-line text-muted'
                }`}
              >
                {scope.label}
              </button>
            ))}
          </div>
        </section>


        {draft.scope !== 'near' ? (
          <section>
            <p className="label mb-1.5">
              {draft.scope === 'state' ? 'Buscar estado / departamento' : 'Buscar praça, cidade ou município'}
            </p>
            <div className="relative">
              <SearchIcon
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="field pl-8 text-[12px]"
                placeholder={
                  draft.scope === 'state'
                    ? 'Ex.: MS, Mato Grosso, Concepción…'
                    : 'Ex.: Pedro Juan Caballero, Uberaba, Ribas…'
                }
                autoComplete="off"
              />
            </div>
            {draft.scope === 'city' && draft.country !== 'PY' && !draft.state ? (
              <p className="mt-1 text-[9.5px] text-faint">
                Dica: escolha o estado para buscar qualquer município do IBGE (cache local).
              </p>
            ) : null}
            {ibgeLoading ? (
              <p className="mt-1 text-[9.5px] text-muted">Consultando municípios do IBGE…</p>
            ) : null}
            {ibgeError ? <p className="mt-1 text-[9.5px] text-muted">{ibgeError}</p> : null}
          </section>
        ) : null}

        {draft.scope === 'state' ? (
          <section>
            <ul className="max-h-56 space-y-1 overflow-y-auto pr-0.5">
              {stateOptions.map((option) => (
                <li key={`${draft.country}-${option.code}`}>
                  <button
                    type="button"
                    onClick={() => applyState(option.code)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left ${
                      draft.state === option.code
                        ? 'border-transparent bg-invert text-ink-invert'
                        : 'border-line bg-surface text-ink'
                    }`}
                  >
                    <span className="text-[11.5px] font-medium">{option.name}</span>
                    <span className="text-[9px] opacity-70">{option.code}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {draft.scope === 'city' || draft.scope === 'all' ? (
          <section>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="label">Resultados</p>
              <button
                type="button"
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    city: null,
                    scope: 'all',
                    label: 'Todas as praças',
                    precision: 'default',
                  }))
                }
                className="text-[9.5px] text-faint underline-offset-2 hover:underline"
              >
                Todas as praças
              </button>
            </div>
            <ul className="max-h-60 space-y-1 overflow-y-auto pr-0.5">
              {results.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    onClick={() => applyPlace(place)}
                    className={`w-full rounded-lg border px-2.5 py-2 text-left ${
                      draft.city === place.name && draft.state === place.state
                        ? 'border-ink bg-surface-2'
                        : 'border-line bg-surface'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="min-w-0">
                        <span className="block truncate text-[11.5px] font-semibold">
                          {place.name}
                        </span>
                        <span className="block text-[9.5px] text-muted">
                          {place.state} • {place.country === 'BR' ? 'Brasil' : 'Paraguai'}
                          {place.note ? ` • ${place.note}` : ''}
                        </span>
                      </span>
                      <span className="shrink-0 rounded border border-line px-1 py-0.5 text-[8px] uppercase tracking-wide text-faint">
                        {LOCATION_KIND_LABEL[place.kind]}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
              {!results.length ? (
                <li className="rounded-lg border border-dashed border-line px-3 py-3 text-center text-[10px] text-muted">
                  Nenhuma praça encontrada. Tente outro nome ou escolha o estado.
                </li>
              ) : null}
            </ul>
          </section>
        ) : null}


        {draft.scope === 'near' ? (
          <section>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="label">Raio</p>
              <span className="text-[11px] font-semibold">{draft.radiusKm} km</span>
            </div>
            <input
              type="range"
              min={25}
              max={1200}
              step={25}
              value={draft.radiusKm}
              onChange={(event) =>
                setDraft((current) => ({ ...current, radiusKm: Number(event.target.value) }))
              }
              aria-label="Raio em quilômetros"
              className="w-full accent-[var(--text)]"
            />
            <button
              type="button"
              onClick={() => void useGps()}
              disabled={locating}
              className="btn-secondary mt-2 w-full text-[11.5px]"
            >
              <CrosshairIcon size={14} />
              {locating ? 'Obtendo GPS…' : 'Usar GPS atual'}
            </button>
            <p className="mt-1.5 text-[10px] text-faint">
              GPS do navegador sob demanda. Sem permissão, mantemos a última praça escolhida.
            </p>
          </section>
        ) : null}

        <div className="rounded-xl border border-line px-3 py-2 text-[10.5px] text-muted">
          <span className="flex items-center gap-1.5">
            <MapPinIcon size={13} />
            Praça selecionada:{' '}
            <strong className="min-w-0 truncate font-semibold text-ink">
              {draft.city ?? draft.state ?? draft.label}
            </strong>
          </span>
          <span className="mt-1 block text-[10px] text-faint">
            {draft.country === 'ALL' ? 'Brasil + Paraguai' : draft.country} •{' '}
            {draft.scope === 'near'
              ? `raio ${draft.radiusKm} km`
              : draft.scope === 'state'
                ? 'estado/departamento'
                : draft.scope === 'city'
                  ? 'cidade/município'
                  : 'todas as praças'}
            {draft.precision === 'state' ? ' • coordenada aproximada' : ''}
          </span>
        </div>

        <p className="text-[9.5px] leading-relaxed text-faint">
          Aceita anúncios de 1 cabeça a lotes fechados, venda direta, leilão e PO, em BRL, PYG ou
          USD. O Arroboi não intermedeia pagamentos, escrow nem emissão de GTA/SENACSA.
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setDraft(DEFAULT_LOCATION);
              setLocation(DEFAULT_LOCATION);
              toast.show('Padrão restaurado: Campo Grande (MS) • BR + PY');
            }}
            className="btn-secondary flex-1 text-[11px]"
          >
            Restaurar padrão
          </button>
          <button type="button" onClick={apply} className="btn-primary flex-1 text-[11px]">
            Aplicar
          </button>
        </div>
      </div>
    </Sheet>
  );
}

