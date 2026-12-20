import { useEffect, useState } from 'react';
import type { CountryScope, LocationFilter, LocationScope } from '../types';
import { Sheet } from './Sheet';
import { DEFAULT_LOCATION, PLACES, findPlace, placesFor, requestGps, statesFor } from '../lib/geo';
import { setLocation } from '../lib/actions';
import { useAppState } from '../hooks/useAppState';
import { useToast } from './Toast';
import { CrosshairIcon, MapPinIcon } from './Icons';

const COUNTRIES: { key: CountryScope; label: string }[] = [
  { key: 'ALL', label: 'Todos' },
  { key: 'BR', label: 'Brasil' },
  { key: 'PY', label: 'Paraguai' },
];

const SCOPES: { key: LocationScope; label: string }[] = [
  { key: 'near', label: 'Perto de mim' },
  { key: 'state', label: 'Estado / Depto' },
  { key: 'city', label: 'Cidade' },
  { key: 'all', label: 'Tudo' },
];

export function LocationSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const state = useAppState();
  const toast = useToast();
  const [draft, setDraft] = useState<LocationFilter>(state.location);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (open) setDraft(state.location);
  }, [open, state.location]);

  const apply = () => {
    const next: LocationFilter = { ...draft };
    if (next.scope === 'city' && next.city) {
      const place = findPlace(next.city, next.state, next.country);
      if (place) {
        next.lat = place.lat;
        next.lng = place.lng;
        next.label = place.name;
        if (!next.state) next.state = place.state;
      }
    }
    if (next.scope === 'state' && next.state) next.label = next.state;
    if (next.scope === 'near' && next.source === 'gps') next.label = 'GPS atual';
    if (next.scope === 'all') next.label = next.city ?? next.label;
    if (next.source !== 'gps' && next.city) {
      const place = findPlace(next.city, next.state, next.country);
      if (place) {
        next.lat = place.lat;
        next.lng = place.lng;
      }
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
      }));
      toast.show('GPS capturado. Ajuste o raio e aplique.');
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Falha ao obter GPS.');
    } finally {
      setLocating(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Praça e país"
      subtitle="Prioridade: local manual, depois GPS sob demanda, depois Campo Grande (MS)."
      tall
    >
      <div className="space-y-4 pb-2">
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
                    city:
                      country.key === 'ALL'
                        ? current.city
                        : (placesFor(country.key)[0]?.name ?? null),
                  }))
                }
                className={`rounded-xl border px-2 py-2 text-[11.5px] font-medium ${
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
          <p className="label mb-1.5">Escopo</p>
          <div className="grid grid-cols-4 gap-1.5">
            {SCOPES.map((scope) => (
              <button
                key={scope.key}
                type="button"
                onClick={() => setDraft((current) => ({ ...current, scope: scope.key }))}
                className={`rounded-xl border px-1 py-2 text-[10.5px] font-medium ${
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

        {draft.scope === 'near' ? (
          <section>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="label">Raio</p>
              <span className="text-[11px] font-semibold">{draft.radiusKm} km</span>
            </div>
            <input
              type="range"
              min={25}
              max={1000}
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

        {draft.scope === 'state' || draft.scope === 'city' ? (
          <section>
            <p className="label mb-1.5">Estado / Departamento</p>
            <select
              value={draft.state ?? ''}
              onChange={(event) => {
                const value = event.target.value || null;
                setDraft((current) => ({
                  ...current,
                  state: value,
                  city:
                    current.scope === 'city'
                      ? (PLACES.find(
                          (place) =>
                            place.state === value &&
                            (current.country === 'ALL' || place.country === current.country),
                        )?.name ?? current.city)
                      : current.city,
                }));
              }}
              className="field"
            >
              <option value="">Todos</option>
              {statesFor(draft.country).map((option) => (
                <option key={option.code} value={option.code}>
                  {option.name}
                </option>
              ))}
            </select>
          </section>
        ) : null}

        {draft.scope === 'city' ? (
          <section>
            <p className="label mb-1.5">Cidade</p>
            <select
              value={draft.city ?? ''}
              onChange={(event) =>
                setDraft((current) => {
                  const place = PLACES.find((item) => item.name === event.target.value);
                  return {
                    ...current,
                    city: event.target.value,
                    state: place?.state ?? current.state,
                    lat: place?.lat ?? current.lat,
                    lng: place?.lng ?? current.lng,
                  };
                })
              }
              className="field"
            >
              <option value="">Selecione</option>
              {placesFor(draft.country).map((place) => (
                <option key={`${place.country}-${place.name}`} value={place.name}>
                  {place.name} — {place.state} ({place.country})
                </option>
              ))}
            </select>
          </section>
        ) : null}

        <div className="rounded-xl border border-line px-3 py-2 text-[10.5px] text-muted">
          <span className="flex items-center gap-1.5">
            <MapPinIcon size={13} />
            Praça atual: <strong className="font-semibold text-ink">{draft.label}</strong>
          </span>
          <span className="mt-1 block text-[10px] text-faint">
            Coordenadas {draft.lat.toFixed(3)}, {draft.lng.toFixed(3)} • fonte:{' '}
            {draft.source === 'gps' ? 'GPS' : draft.source === 'default' ? 'padrão' : 'manual'}
          </span>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setDraft(DEFAULT_LOCATION);
              setLocation(DEFAULT_LOCATION);
              toast.show('Padrão restaurado: Campo Grande (MS) • BR/PY');
            }}
            className="btn-secondary flex-1 text-[11.5px]"
          >
            Restaurar padrão
          </button>
          <button type="button" onClick={apply} className="btn-primary flex-1 text-[11.5px]">
            Aplicar
          </button>
        </div>
      </div>
    </Sheet>
  );
}
