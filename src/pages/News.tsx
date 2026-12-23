import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { CountryScope, NewsTheme } from '../types';
import { Header } from '../components/Header';
import { LocationSheet } from '../components/LocationSheet';
import { NEWS, NEWS_THEME_LABEL } from '../data/news';
import { countryFlag, formatDateTime, timeAgo } from '../lib/format';
import { InfoIcon } from '../components/Icons';
import { useNow } from '../hooks/useNow';

const THEMES: { key: NewsTheme | 'all'; label: string }[] = [
  { key: 'all', label: 'Todas' },
  ...(Object.keys(NEWS_THEME_LABEL) as NewsTheme[]).map((theme) => ({
    key: theme,
    label: NEWS_THEME_LABEL[theme],
  })),
];

const COUNTRIES: { key: CountryScope; label: string }[] = [
  { key: 'ALL', label: 'Todos' },
  { key: 'BR', label: 'Brasil' },
  { key: 'PY', label: 'Paraguai' },
];

export default function News() {
  const [params, setParams] = useSearchParams();
  const initialTheme = params.get('tema') as NewsTheme | null;
  const initialCountry = params.get('pais') as CountryScope | null;
  const [theme, setTheme] = useState<NewsTheme | 'all'>(
    initialTheme && initialTheme in NEWS_THEME_LABEL ? initialTheme : 'all',
  );
  const [country, setCountry] = useState<CountryScope>(
    initialCountry === 'BR' || initialCountry === 'PY' ? initialCountry : 'ALL',
  );
  const [locationOpen, setLocationOpen] = useState(false);
  const now = useNow();

  const items = useMemo(
    () =>
      NEWS.filter(
        (item) =>
          (theme === 'all' || item.theme === theme) &&
          (country === 'ALL' || item.country_code === country),
      ),
    [theme, country],
  );

  const syncQuery = (nextTheme: NewsTheme | 'all', nextCountry: CountryScope) => {
    const query = new URLSearchParams(params);
    if (nextTheme === 'all') query.delete('tema');
    else query.set('tema', nextTheme);
    if (nextCountry === 'ALL') query.delete('pais');
    else query.set('pais', nextCountry);
    setParams(query, { replace: true });
  };

  const selectTheme = (next: NewsTheme | 'all') => {
    setTheme(next);
    syncQuery(next, country);
  };

  const selectCountry = (next: CountryScope) => {
    setCountry(next);
    syncQuery(theme, next);
  };

  return (
    <>
      <Header onOpenLocation={() => setLocationOpen(true)} />

      <main className="scroll-area px-4">
        <div className="mt-3">
          <h1 className="text-[18px] font-bold tracking-tight">Notícias do Agro</h1>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Mercado, genética, leite, tecnologia e sanidade no Brasil e no Paraguai. Leitura
            completa com fonte e curadoria local.
          </p>
        </div>

        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {COUNTRIES.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => selectCountry(option.key)}
              className={`chip ${country === option.key ? 'chip-active' : ''}`}
              aria-pressed={country === option.key}
            >
              {option.key === 'ALL' ? '🌎' : countryFlag(option.key)} {option.label}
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

        <div className="mt-2 flex gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-[9.5px] leading-relaxed text-muted">
          <InfoIcon size={12} className="mt-0.5 shrink-0" />
          <span>
            Curadoria Arroboi com base em fontes públicas do setor. Não é recomendação de compra,
            venda ou investimento.
          </span>
        </div>

        <ul className="mt-3 space-y-2 pb-3">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                to={`/noticias/${item.slug}`}
                className="card block p-3 transition-colors hover:bg-surface-2"
              >
                <div className="flex items-center gap-1.5 text-[9px] text-faint">
                  <span className="rounded border border-line px-1 py-0.5 uppercase tracking-wide">
                    {NEWS_THEME_LABEL[item.theme]}
                  </span>
                  <span>{countryFlag(item.country_code === 'ALL' ? 'BR' : item.country_code)}</span>
                  <span>{item.country_code === 'ALL' ? 'BR + PY' : item.country_code}</span>
                  <span className="ml-auto">{timeAgo(item.published_at, now)}</span>
                </div>
                <h2 className="mt-1.5 text-[13px] font-semibold leading-snug">{item.title}</h2>
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{item.summary}</p>
                <p className="mt-1.5 text-[8.5px] text-faint">
                  {item.source_name} •{' '}
                  {formatDateTime(
                    item.published_at,
                    item.country_code === 'ALL' ? 'BR' : item.country_code,
                  )}{' '}
                  • {item.reading_minutes} min de leitura
                </p>
              </Link>
            </li>
          ))}
        </ul>

        {items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-4 text-center text-[10.5px] text-muted">
            Nenhuma notícia nesta combinação de país e tema.
          </p>
        ) : null}
      </main>

      <LocationSheet open={locationOpen} onClose={() => setLocationOpen(false)} />
    </>
  );
}
