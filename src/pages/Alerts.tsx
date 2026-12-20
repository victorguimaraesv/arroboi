import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { CountryCode, LotCategory } from '../types';
import { useAppState } from '../hooks/useAppState';
import { useToast } from '../components/Toast';
import { createAlert, removeAlert, toggleAlert } from '../lib/actions';
import { statesFor } from '../lib/geo';
import { ChevronLeftIcon } from '../components/Icons';

const CATEGORY_OPTIONS: { key: LotCategory | 'all'; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'desmama', label: 'Bezerros / desmama' },
  { key: 'boi_gordo', label: 'Boi gordo' },
  { key: 'novilho', label: 'Novilhos' },
  { key: 'novilha', label: 'Novilhas' },
  { key: 'touro_po', label: 'Touros PO' },
  { key: 'touro', label: 'Touros' },
  { key: 'matriz', label: 'Matrizes' },
  { key: 'semen', label: 'Sêmen' },
  { key: 'confinamento', label: 'Confinamento' },
];

export default function Alerts() {
  const state = useAppState();
  const navigate = useNavigate();
  const toast = useToast();
  const [label, setLabel] = useState('Bezerros Nelore perto de mim');
  const [query, setQuery] = useState('bezerro nelore');
  const [country, setCountry] = useState<CountryCode | 'ALL'>('ALL');
  const [uf, setUf] = useState<string>('');
  const [radius, setRadius] = useState<number>(state.location.radiusKm);
  const [category, setCategory] = useState<LotCategory | 'all'>('desmama');
  const [maxPrice, setMaxPrice] = useState('');

  const submit = () => {
    if (label.trim().length < 3) {
      toast.show('Dê um nome ao alerta.');
      return;
    }
    createAlert({
      label: label.trim(),
      query: query.trim(),
      countryCode: country,
      state: uf || null,
      radiusKm: radius,
      category: category === 'all' ? null : category,
      maxPrice: maxPrice ? Number(maxPrice) : null,
    });
    toast.show('Alerta criado. Você verá os lotes compatíveis no feed.');
  };

  return (
    <>
      <header className="flex shrink-0 items-center gap-2 border-b border-line bg-app px-3 py-2.5 backdrop-blur">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Voltar"
          className="rounded-full border border-line p-1.5"
        >
          <ChevronLeftIcon size={16} />
        </button>
        <h1 className="text-[13.5px] font-semibold">Alertas e favoritos</h1>
        <span className="ml-auto text-[9px] text-faint">{state.alerts.length} salvos</span>
      </header>

      <main className="scroll-area px-4">
        <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
          Alertas são regras de busca salvas. Você vê os alertas aqui e pode aplicá-los ao feed.
        </p>

        <ul className="mt-3 space-y-2">
          {state.alerts.map((alert) => (
            <li key={alert.id} className="rounded-xl border border-line bg-surface p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-semibold">{alert.label}</p>
                <button
                  type="button"
                  onClick={() => toggleAlert(alert.id)}
                  aria-pressed={alert.is_active}
                  className={`rounded-full border px-2 py-0.5 text-[9px] ${
                    alert.is_active
                      ? 'border-transparent bg-invert font-semibold text-ink-invert'
                      : 'border-line text-muted'
                  }`}
                >
                  {alert.is_active ? 'Ativo' : 'Pausado'}
                </button>
              </div>
              <p className="mt-1 text-[10px] text-muted">
                “{alert.query}” • {alert.country_code === 'ALL' ? 'BR + PY' : alert.country_code}
                {alert.state ? ` • ${alert.state}` : ''}
                {alert.radius_km ? ` • ${alert.radius_km} km` : ''}
                {alert.max_price ? ` • até R$ ${alert.max_price.toLocaleString('pt-BR')}` : ''}
              </p>
              <button
                type="button"
                onClick={() => {
                  removeAlert(alert.id);
                  toast.show('Alerta removido.');
                }}
                className="mt-1.5 text-[9.5px] text-faint underline-offset-2 hover:underline"
              >
                Remover
              </button>
            </li>
          ))}
          {state.alerts.length === 0 ? (
            <li className="rounded-xl border border-dashed border-line p-4 text-center text-[10.5px] text-muted">
              Nenhum alerta ativo. Crie o primeiro abaixo.
            </li>
          ) : null}
        </ul>

        <section className="card mt-3 space-y-2.5 p-3">
          <p className="text-[12px] font-semibold">Novo alerta</p>
          <label className="block">
            <span className="label mb-1 block">Nome do alerta</span>
            <input
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              className="field"
            />
          </label>
          <label className="block">
            <span className="label mb-1 block">Palavras-chave</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="field"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="label mb-1 block">País</span>
              <select
                value={country}
                onChange={(event) => setCountry(event.target.value as CountryCode | 'ALL')}
                className="field"
              >
                <option value="ALL">Brasil + Paraguai</option>
                <option value="BR">Brasil</option>
                <option value="PY">Paraguai</option>
              </select>
            </label>
            <label className="block">
              <span className="label mb-1 block">Estado / Depto</span>
              <select value={uf} onChange={(event) => setUf(event.target.value)} className="field">
                <option value="">Todos</option>
                {statesFor(country).map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="label mb-1 block">Categoria</span>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value as LotCategory | 'all')}
                className="field"
              >
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label mb-1 block">Preço máx. (R$/cab.)</span>
              <input
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value.replace(/\D/g, ''))}
                className="field"
                inputMode="numeric"
                placeholder="Opcional"
              />
            </label>
          </div>
          <label className="block">
            <span className="label mb-1 flex items-center justify-between">
              <span>Raio a partir da praça</span>
              <span className="text-[10px] text-ink">{radius} km</span>
            </span>
            <input
              type="range"
              min={25}
              max={1000}
              step={25}
              value={radius}
              onChange={(event) => setRadius(Number(event.target.value))}
              className="w-full accent-[var(--text)]"
            />
          </label>
          <button type="button" onClick={submit} className="btn-primary w-full text-[12px]">
            Criar alerta
          </button>
        </section>

        <p className="mt-3 pb-2 text-[9px] leading-relaxed text-faint">
          Os alertas usam a sua praça ativa ({state.location.label}) como referência de distância.
        </p>
      </main>
    </>
  );
}
