import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MediaImage } from './MediaImage';
import { ChevronRightIcon } from './Icons';
import { trackLead } from '../lib/actions';
import { useSponsorVisibility } from '../hooks/useSponsorVisibility';
import {
  PROFILE_SPONSOR_ADS,
  SIMULATED_AD_SEGMENT_LABEL,
  type SimulatedAd,
} from '../data/sponsors';

const ROTATE_MS = 6500;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(query.matches);
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, []);
  return reduced;
}

function AdMark({ ad }: { ad: SimulatedAd }) {
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-invert text-[11px] font-bold tracking-tight text-ink-invert"
      aria-hidden="true"
    >
      {ad.monogram}
    </span>
  );
}

/**
 * Cartão de publicidade nativa dentro do feed.
 * Nasce com a mesma pele do `card` do app (superfície, borda, tipografia) e sai
 * sempre rotulado — "Publicidade" no topo, "Patrocinado" na linha da marca.
 */
export function FeedAdCard({
  ad,
  className = '',
}: {
  ad: SimulatedAd | null;
  className?: string;
}) {
  const { hidden, hide } = useSponsorVisibility();
  if (!ad || hidden) return null;
  return (
    <aside
      className={`card overflow-hidden ${className}`}
      aria-label={`Publicidade: ${ad.headline}`}
      data-ad-simulated={ad.id}
    >
      <div className="flex items-center gap-2 px-3 pt-2.5">
        <AdMark ad={ad} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold leading-tight">{ad.brand}</p>
          <p className="text-[8px] font-semibold uppercase tracking-[0.16em] text-faint">
            Patrocinado
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-line px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-[0.14em] text-muted">
          Publicidade
        </span>
      </div>

      <Link
        to={ad.href}
        onClick={() => trackLead('commercial_interest', { bannerId: null })}
        className="mt-2 block"
      >
        <MediaImage src={ad.image} alt="" className="h-28 w-full object-cover" />
        <div className="px-3 pb-3 pt-2.5">
          <p className="text-[12.5px] font-semibold leading-snug">{ad.headline}</p>
          <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{ad.description}</p>
          <span className="btn-secondary mt-2 inline-flex min-h-8 items-center px-3 py-1.5 text-[10.5px]">
            {ad.cta}
            <ChevronRightIcon size={11} />
          </span>
        </div>
      </Link>

      <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-1.5">
        <span className="truncate text-[8px] uppercase tracking-[0.14em] text-faint">
          {SIMULATED_AD_SEGMENT_LABEL[ad.segment]}
        </span>
        <button
          type="button"
          onClick={hide}
          className="shrink-0 text-[8.5px] font-medium text-faint underline underline-offset-2"
        >
          Ocultar anúncios
        </button>
      </div>
    </aside>
  );
}

/**
 * Banner de patrocinador do perfil / Mais (ocupa o lugar do antigo diagnóstico).
 * Rotaciona entre peças do estoque, com seletor manual; visual idêntico ao resto
 * do app e rótulo "Publicidade" sempre visível.
 */
export function ProfileSponsorBanner({ className = '' }: { className?: string }) {
  const { hidden, hide } = useSponsorVisibility();
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion || pinned || hidden) return;
    const timer = window.setInterval(
      () => setActive((current) => (current + 1) % PROFILE_SPONSOR_ADS.length),
      ROTATE_MS,
    );
    return () => window.clearInterval(timer);
  }, [reducedMotion, pinned, hidden]);

  if (hidden) return null;

  const ad = PROFILE_SPONSOR_ADS[active] ?? PROFILE_SPONSOR_ADS[0];

  return (
    <section
      className={`card mt-3 overflow-hidden ${className}`}
      aria-label={`Publicidade: ${ad.brand}`}
      data-ad-simulated={ad.id}
      data-ad-surface="profile"
    >
      <div className="flex items-center gap-2 px-3 pt-2.5">
        <AdMark ad={ad} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11.5px] font-semibold leading-tight">{ad.brand}</p>
          <p className="text-[8px] font-semibold uppercase tracking-[0.16em] text-faint">
            Patrocinador • {SIMULATED_AD_SEGMENT_LABEL[ad.segment]}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-line px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-[0.14em] text-muted">
          Publicidade
        </span>
      </div>

      <Link
        to={ad.href}
        onClick={() => trackLead('commercial_interest', { bannerId: null })}
        className="block px-3 pb-2 pt-2.5"
      >
        <div className="overflow-hidden rounded-xl border border-line">
          <MediaImage src={ad.image} alt="" className="h-24 w-full object-cover" />
        </div>
        <p className="mt-2 text-[12.5px] font-semibold leading-snug">{ad.headline}</p>
        <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{ad.description}</p>
        <span className="btn-primary mt-2 inline-flex min-h-8 items-center px-3 py-1.5 text-[10.5px]">
          {ad.cta}
          <ChevronRightIcon size={11} />
        </span>
      </Link>

      <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-1.5">
        <div className="flex items-center gap-1" role="tablist" aria-label="Peças de patrocínio">
          {PROFILE_SPONSOR_ADS.map((item, position) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={position === active}
              aria-label={`Ver anúncio: ${item.brand}`}
              onClick={() => {
                setPinned(true);
                setActive(position);
              }}
              className={`h-5 rounded-full px-2 text-[8.5px] font-semibold transition-colors ${
                position === active
                  ? 'bg-invert text-ink-invert'
                  : 'border border-line text-faint'
              }`}
            >
              {item.monogram}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={hide}
          className="shrink-0 text-[8.5px] font-medium text-faint underline underline-offset-2"
        >
          Ocultar anúncios
        </button>
      </div>
    </section>
  );
}