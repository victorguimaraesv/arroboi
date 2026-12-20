import { Link } from 'react-router-dom';
import { NEWS } from '../data/news';
import { timeAgo } from '../lib/format';

export function NewsStrip() {
  const items = NEWS.slice(0, 2);
  return (
    <section className="card mt-3 p-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[12px] font-semibold">Notícias da pecuária</p>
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
            to={`/noticias?tema=${item.theme}`}
            className="rounded-xl border border-line bg-surface-2 px-2.5 py-2"
          >
            <p className="text-[10.5px] font-semibold leading-snug">{item.title}</p>
            <p className="mt-0.5 line-clamp-2 text-[9.5px] leading-relaxed text-muted">
              {item.summary}
            </p>
            <p className="mt-1 text-[8.5px] text-faint">
              {item.source_name} • {timeAgo(item.published_at)} • {item.reading_minutes} min
            </p>
          </Link>
        ))}
      </div>
      <p className="mt-2 text-[8.5px] text-faint">
        Conteúdo local demonstrativo até conectar uma fonte editorial real.
      </p>
    </section>
  );
}
