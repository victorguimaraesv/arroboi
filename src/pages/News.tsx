import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { CountryCode, NewsTheme } from '../types';
import { Header } from '../components/Header';
import { LocationSheet } from '../components/LocationSheet';
import { NewsCard } from '../components/NewsCard';
import { NEWS_CREDIT, NEWS_SOURCES, NEWS_THEME_LABEL } from '../data/newsSources';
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
  const [theme, setTheme] = useState<NewsTheme | 'all'>(
    initialTheme && initialTheme in NEWS_THEME_LABEL ? initialTheme : 'all',
  );
  const [country, setCountry] = useState<CountryCode | 'ALL'>(
    initialCountry === 'BR' || initialCountry === 'PY' ? initialCountry : 'ALL',
  );
  const [locationOpen, setLocationOpen] = useState(false);
  const now = useNow();
  const { items, status, checked_at, failures, error, refresh } = useNewsFeed();

  const selectTheme = (next: NewsTheme | 'all') => {
    setTheme(next);
    const query = new URLSearchParams(params);
    if (next === 'all') query.delete('tema');
    else query.set('tema', next);
    setParams(query, { replace: true });
  };

  const selectCountry = (next: CountryCode | 'ALL') => {
    setCountry(next);
    const query = new URLSearchParams(params);
    if (next === 'ALL') query.delete('pais');
    else query.set('pais', next);
    setParams(query, { replace: true });
  };

  const filtered = useMemo(
    () =>
      items.filter(
        (item) =>
          (theme === 'all' || item.theme === theme) &&
          (country === 'ALL' || item.country_code === country),
      ),
    [items, theme, country],
  );

  return (
    <>
      <Header onOpenLocation={() => setLocationOpen(true)} />

      <main className="scroll-area px-4">
        <div className="mt-3">
          <h1 className="text-[18px] font-bold tracking-tight">Notícias do gado</h1>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Resumos da pecuária do Brasil e do Paraguai, assinados pela {NEWS_CREDIT}: preço da
            arroba, exportações, frigoríficos, genética, pastagem, confinamento e sanidade — com
            selo do país, data de publicação e link discreto para a matéria original.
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

        <div className="mt-2 flex items-start gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-[9.5px] leading-relaxed text-muted">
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

        <ul className="mt-3 space-y-2 pb-3">
          {filtered.map((item) => (
            <li key={item.id}>
              <NewsCard item={item} now={now} />
            </li>
          ))}
        </ul>

        {filtered.length === 0 && status !== 'loading' ? (
          <p className="rounded-xl border border-dashed border-line p-4 text-center text-[10.5px] text-muted">
            Nenhuma notícia nesta combinação agora.{' '}
            <button
              type="button"
              onClick={() => {
                selectTheme('all');
                selectCountry('ALL');
              }}
              className="underline underline-offset-2"
            >
              Ver todas
            </button>
          </p>
        ) : null}

        <section className="card mt-3 p-3" aria-label="Portais acompanhados">
          <p className="text-[12px] font-semibold">Portais acompanhados — Brasil e Paraguai</p>
          <p className="mt-0.5 text-[9.5px] leading-relaxed text-muted">
            A leitura ao vivo consulta os feeds públicos e as listagens dos portais dos dois países.
            Se um portal limitar o acesso, o feed avisa e mantém a curadoria com link para a fonte.
          </p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {NEWS_SOURCES.map((source) => (
              <li key={source.id}>
                <a
                  href={source.site_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-line-strong px-2.5 py-1 text-[10px] font-semibold text-ink"
                  aria-label={`Abrir ${source.badge} em nova aba`}
                >
                  <span className="text-[8px] font-bold text-faint">{source.country}</span>
                  {source.badge}
                  <ExternalIcon size={10} />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-3 pb-3 text-center text-[9.5px] leading-relaxed text-faint">
          Resumos assinados pela {NEWS_CREDIT}, com link opcional para a matéria original. Não é
          recomendação de compra, venda ou investimento.
        </p>
      </main>

      <LocationSheet open={locationOpen} onClose={() => setLocationOpen(false)} />
    </>
  );
}
