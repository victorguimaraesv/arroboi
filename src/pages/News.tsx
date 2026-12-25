import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { CountryCode, NewsTheme } from '../types';
import { Header } from '../components/Header';
import { LocationSheet } from '../components/LocationSheet';
import { NewsCard } from '../components/NewsCard';
import { NEWS_CREDIT, NEWS_SOURCES, NEWS_SOURCE_BY_ID, NEWS_THEME_LABEL } from '../data/newsSources';
import { formatDateTime } from '../lib/format';
import { ExternalIcon, InfoIcon, RefreshIcon } from '../components/Icons';
import { useNow } from '../hooks/useNow';
import { useNewsFeed } from '../hooks/useNewsFeed';

const THEMES: { key: NewsTheme | 'all'; label: string }[] = [
  { key: 'all', label: 'Todas' },
  ...(Object.keys(NEWS_THEME_LABEL) as NewsTheme[]).map((theme) => ({
    key: theme,
    label: NEWS_THEME_LABEL[theme],
  })),
];

const COUNTRIES: { key: CountryCode | 'ALL'; label: string }[] = [
  { key: 'ALL', label: 'BR + PY' },
  { key: 'BR', label: 'Brasil' },
  { key: 'PY', label: 'Paraguai' },
];

export default function News() {
  const [params, setParams] = useSearchParams();
  const initialTheme = params.get('tema') as NewsTheme | null;
  const initialCountry = params.get('pais');
  const initialPortal = params.get('portal');
  const [theme, setTheme] = useState<NewsTheme | 'all'>(
    initialTheme && initialTheme in NEWS_THEME_LABEL ? initialTheme : 'all',
  );
  const [country, setCountry] = useState<CountryCode | 'ALL'>(
    initialCountry === 'BR' || initialCountry === 'PY' ? initialCountry : 'ALL',
  );
  const [portal, setPortal] = useState<string>(
    initialPortal && NEWS_SOURCE_BY_ID[initialPortal] ? initialPortal : 'all',
  );
  const [locationOpen, setLocationOpen] = useState(false);
  const now = useNow();
  const { items, status, checked_at, failures, error, refresh } = useNewsFeed();

  const syncParam = (key: string, value: string | null) => {
    const query = new URLSearchParams(params);
    if (!value || value === 'all') query.delete(key);
    else query.set(key, value);
    setParams(query, { replace: true });
  };

  const selectTheme = (next: NewsTheme | 'all') => {
    setTheme(next);
    syncParam('tema', next);
  };

  const selectCountry = (next: CountryCode | 'ALL') => {
    setCountry(next);
    syncParam('pais', next === 'ALL' ? null : next);
  };

  const selectPortal = (next: string) => {
    const value = portal === next ? 'all' : next;
    setPortal(value);
    syncParam('portal', value);
  };

  const activePortal = portal === 'all' ? null : NEWS_SOURCE_BY_ID[portal] ?? null;

  const filtered = useMemo(
    () =>
      items.filter(
        (item) =>
          (theme === 'all' || item.theme === theme) &&
          (country === 'ALL' || item.country_code === country) &&
          (!activePortal ||
            item.source_id === activePortal.id ||
            item.source_badge === activePortal.badge),
      ),
    [items, theme, country, activePortal],
  );

  return (
    <>
      <Header onOpenLocation={() => setLocationOpen(true)} />

      <main className="scroll-area px-4">
        <div className="mt-3">
          <h1 className="text-[20px] font-bold leading-tight tracking-tight">Notícias do gado</h1>
          <p className="mt-1 text-[11.5px] leading-relaxed text-ink/80">
            Pecuária do Brasil e do Paraguai, assinada pela {NEWS_CREDIT}: preço da arroba,
            exportações, frigoríficos, genética, pastagem, confinamento e sanidade.
          </p>
        </div>

        {/* Portais acompanhados no TOPO: filtro rápido por portal + link para o
            portal original em nova aba. */}
        <section
          className="card mt-3 p-3 shadow-card"
          aria-label="Portais acompanhados"
          id="portais"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold leading-tight">Portais acompanhados</p>
              <p className="mt-0.5 text-[9.5px] leading-relaxed text-muted">
                Brasil e Paraguai • toque para filtrar as notícias por portal
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-line-strong px-2 py-[2px] text-[8.5px] font-bold uppercase tracking-[0.12em] text-ink">
              {NEWS_SOURCES.length} portais
            </span>
          </div>

          <div className="-mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => {
                setPortal('all');
                syncParam('portal', null);
              }}
              aria-pressed={portal === 'all'}
              className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold leading-none ${
                portal === 'all'
                  ? 'border-transparent bg-invert text-ink-invert'
                  : 'border-line-strong bg-surface-2 text-ink'
              }`}
            >
              Todos
            </button>
            {NEWS_SOURCES.map((source) => {
              const selected = portal === source.id;
              return (
                <span key={source.id} className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => selectPortal(source.id)}
                    aria-pressed={selected}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold leading-none ${
                      selected
                        ? 'border-transparent bg-invert text-ink-invert'
                        : 'border-line-strong bg-surface-2 text-ink'
                    }`}
                  >
                    <span
                      className={`text-[8px] font-bold ${
                        selected ? 'text-ink-invert/70' : 'text-muted'
                      }`}
                    >
                      {source.country}
                    </span>
                    {source.badge}
                  </button>
                  <a
                    href={source.site_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Abrir ${source.badge} em nova aba`}
                    title={`Abrir ${source.badge} em nova aba`}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-line-strong text-ink active:scale-95"
                  >
                    <ExternalIcon size={10} />
                  </a>
                </span>
              );
            })}
          </div>

          {activePortal ? (
            <p className="mt-1 text-[9px] leading-relaxed text-muted">
              Filtrando por <span className="font-semibold text-ink">{activePortal.badge}</span> •{' '}
              {activePortal.name}
            </p>
          ) : null}
        </section>

        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {COUNTRIES.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => selectCountry(option.key)}
              className={`chip ${country === option.key ? 'chip-active' : ''}`}
              aria-pressed={country === option.key}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {THEMES.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => selectTheme(option.key)}
              className={`chip ${theme === option.key ? 'chip-active' : ''}`}
              aria-pressed={theme === option.key}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="mt-2 flex items-start gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-[9.5px] leading-relaxed text-ink/80">
          <InfoIcon size={12} className="mt-0.5 shrink-0" />
          <span>
            {status === 'live' && checked_at
              ? `Leitura ao vivo dos portais em ${formatDateTime(checked_at, 'BR')}` +
                (failures.length
                  ? ` • sem resposta agora: ${failures.map((f) => f.badge ?? f.source_id).join(', ')}`
                  : '')
              : status === 'loading'
                ? 'Atualizando a leitura ao vivo dos portais…'
                : status === 'fallback'
                  ? `Leitura ao vivo indisponível agora${error ? ` (${error})` : ''} — exibindo a curadoria do Arroboi.`
                  : 'Nenhuma notícia carregada agora — os portais não responderam ou limitaram a leitura.'}
          </span>
        </div>

        {status === 'fallback' || status === 'empty' ? (
          <button
            type="button"
            onClick={refresh}
            className="btn-secondary mt-2 inline-flex items-center gap-1 px-3 text-[10.5px]"
          >
            <RefreshIcon size={12} /> Atualizar
          </button>
        ) : null}

        <div className="mt-3 flex items-center justify-between gap-2 px-0.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
            {filtered.length} {filtered.length === 1 ? 'matéria' : 'matérias'}
          </p>
          {activePortal || theme !== 'all' || country !== 'ALL' ? (
            <button
              type="button"
              onClick={() => {
                setPortal('all');
                setTheme('all');
                setCountry('ALL');
                setParams(new URLSearchParams(), { replace: true });
              }}
              className="text-[9.5px] font-semibold text-ink underline underline-offset-2"
            >
              Limpar filtros
            </button>
          ) : null}
        </div>

        <ul className="mt-1.5 space-y-2.5 pb-3">
          {filtered.map((item) => (
            <li key={item.id}>
              <NewsCard item={item} now={now} />
            </li>
          ))}
        </ul>

        {filtered.length === 0 && status !== 'loading' ? (
          <p className="rounded-xl border border-dashed border-line-strong p-4 text-center text-[10.5px] text-ink/80">
            Nenhuma notícia nesta combinação agora.{' '}
            <button
              type="button"
              onClick={() => {
                setPortal('all');
                setTheme('all');
                setCountry('ALL');
                setParams(new URLSearchParams(), { replace: true });
              }}
              className="font-semibold text-ink underline underline-offset-2"
            >
              Ver todas
            </button>
          </p>
        ) : null}

        <p className="mt-3 pb-3 text-center text-[9px] leading-relaxed text-muted">
          Resumos assinados pela {NEWS_CREDIT}, com link opcional para a matéria original. Não é
          recomendação de compra, venda ou investimento.
        </p>
      </main>

      <LocationSheet open={locationOpen} onClose={() => setLocationOpen(false)} />
    </>
  );
}
