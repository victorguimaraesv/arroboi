import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { NewsTheme } from '../types';
import { Header } from '../components/Header';
import { LocationSheet } from '../components/LocationSheet';
import { NEWS, NEWS_THEME_LABEL } from '../data/news';
import { countryFlag, formatDateTime, timeAgo } from '../lib/format';
import { InfoIcon } from '../components/Icons';

const THEMES: { key: NewsTheme | 'all'; label: string }[] = [
  { key: 'all', label: 'Todas' },
  ...(Object.keys(NEWS_THEME_LABEL) as NewsTheme[]).map((theme) => ({
    key: theme,
    label: NEWS_THEME_LABEL[theme],
  })),
];

export default function News() {
  const [params, setParams] = useSearchParams();
  const initial = params.get('tema') as NewsTheme | null;
  const [theme, setTheme] = useState<NewsTheme | 'all'>(
    initial && initial in NEWS_THEME_LABEL ? initial : 'all',
  );
  const [locationOpen, setLocationOpen] = useState(false);

  const items = useMemo(
    () => NEWS.filter((item) => theme === 'all' || item.theme === theme),
    [theme],
  );

  const selectTheme = (next: NewsTheme | 'all') => {
    setTheme(next);
    const query = new URLSearchParams(params);
    if (next === 'all') query.delete('tema');
    else query.set('tema', next);
    setParams(query, { replace: true });
  };

  return (
    <>
      <Header onOpenLocation={() => setLocationOpen(true)} />

      <main className="scroll-area px-4">
        <div className="mt-3">
          <h1 className="text-[18px] font-bold tracking-tight">Notícias da pecuária</h1>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Leitura rápida sobre mercado, arroba, genética, sanidade, leilões e praças no Brasil e
            no Paraguai.
          </p>
        </div>

        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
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
            Conteúdo local demonstrativo (seed) até conectar uma fonte editorial real. Não é
            recomendação de compra, venda ou investimento.
          </span>
        </div>

        <ul className="mt-3 space-y-2 pb-3">
          {items.map((item) => (
            <li key={item.id} className="card p-3">
              <div className="flex items-center gap-1.5 text-[9px] text-faint">
                <span className="rounded border border-line px-1 py-0.5 uppercase tracking-wide">
                  {NEWS_THEME_LABEL[item.theme]}
                </span>
                <span>{countryFlag(item.country_code === 'ALL' ? 'BR' : item.country_code)}</span>
                <span>{item.country_code === 'ALL' ? 'BR + PY' : item.country_code}</span>
                <span className="ml-auto">{timeAgo(item.published_at)}</span>
              </div>
              <h2 className="mt-1.5 text-[13px] font-semibold leading-snug">{item.title}</h2>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{item.summary}</p>
              <p className="mt-1.5 text-[8.5px] text-faint">
                {item.source_name} • {formatDateTime(item.published_at)} • {item.reading_minutes}{' '}
                min de leitura
                {item.is_demo ? ' • demo' : ''}
              </p>
            </li>
          ))}
        </ul>

        {items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-4 text-center text-[10.5px] text-muted">
            Nenhuma notícia neste tema.
          </p>
        ) : null}
      </main>

      <LocationSheet open={locationOpen} onClose={() => setLocationOpen(false)} />
    </>
  );
}
