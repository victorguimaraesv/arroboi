import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { NEWS, NEWS_THEME_LABEL } from '../data/news';
import { diverseNewsPhotos } from '../lib/media';
import { timeAgo } from '../lib/format';
import { useNow } from '../hooks/useNow';
import { MediaImage } from './MediaImage';

/**
 * Bloco de notícias da pecuária dentro do feed.
 * As fotos vêm do acervo local licenciado (`src/lib/media.ts`), sem repetir
 * imagem entre os cards e com fallback limpo se o arquivo falhar.
 */
export function NewsStrip() {
  const items = useMemo(() => NEWS.slice(0, 3), []);
  const photos = useMemo(() => diverseNewsPhotos(items), [items]);
  const now = useNow();

  return (
    <section className="card mt-3 p-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[12px] font-semibold">Notícias do Agro</p>
          <p className="text-[9px] text-faint">Mercado, genética, sanidade e leilões</p>
        </div>
        <Link to="/noticias" className="text-[10px] font-medium underline underline-offset-2">
          Ver todas
        </Link>
      </div>
      <div className="mt-2 grid gap-2">
        {items.map((item) => (
          <Link
            key={item.id}
            to={`/noticias/${item.slug}`}
            className="flex items-start gap-2 rounded-xl border border-line bg-surface-2 p-2"
          >
            <MediaImage
              src={photos[item.id]}
              alt={item.title}
              loading="lazy"
              className="h-16 w-20 shrink-0 rounded-lg object-cover"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-[8px] uppercase tracking-wide text-faint">
                {NEWS_THEME_LABEL[item.theme]} • {item.country_code}
              </span>
              <span className="mt-0.5 block text-[10.5px] font-semibold leading-snug">
                {item.title}
              </span>
              <span className="mt-0.5 line-clamp-2 block text-[9px] leading-relaxed text-muted">
                {item.summary}
              </span>
              <span className="mt-1 block text-[8.5px] text-faint">
                {item.source_name} • {timeAgo(item.published_at, now)} • {item.reading_minutes} min
              </span>
            </span>
          </Link>
        ))}
      </div>
      <p className="mt-2 text-[8.5px] text-faint">
        Curadoria Arroboi com base em fontes públicas do setor.
      </p>
    </section>
  );
}

