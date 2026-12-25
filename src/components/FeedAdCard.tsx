import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MediaImage } from './MediaImage';
import {
  ChevronRightIcon,
  FlagIcon,
  GavelIcon,
  PlusIcon,
  TagIcon,
  TrendingIcon,
  TruckIcon,
} from './Icons';
import { trackLead } from '../lib/actions';
import { useSponsorVisibility } from '../hooks/useSponsorVisibility';
import {
  AD_SLOT_CATEGORY_LABEL,
  AD_SLOT_KICKER,
  PROFILE_AD_SLOTS,
  type AdSlot,
  type AdSlotCategory,
} from '../data/sponsors';

const ROTATE_MS = 6500;

const CATEGORY_ICON: Record<AdSlotCategory, typeof TagIcon> = {
  anuncie_aqui: PlusIcon,
  leiloeiras: GavelIcon,
  fazendas: FlagIcon,
  compra_gado: TrendingIcon,
  venda_gado: TagIcon,
  transporte: TruckIcon,
};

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

/** Caixa com o ícone da categoria — espaço vago, sem marca nem logo. */
export function AdSlotMark({ slot, size = 36 }: { slot: AdSlot; size?: number }) {
  const Icon = CATEGORY_ICON[slot.category] ?? PlusIcon;
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface-2 text-ink"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Icon size={Math.round(size * 0.45)} />
    </span>
  );
}

/** Cabeçalho do espaço: kicker "Espaço para anúncio" + categoria + selo "Publicidade". */
function AdSlotHeader({ slot }: { slot: AdSlot }) {
  return (
    <div className="flex items-center gap-2 px-3 pt-2.5">
      <AdSlotMark slot={slot} />
      <div className="min-w-0 flex-1">
        <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-muted">
          {AD_SLOT_KICKER}
        </p>
        <p className="truncate text-[12px] font-bold leading-tight">
          {AD_SLOT_CATEGORY_LABEL[slot.category]}
        </p>
      </div>
      <span className="shrink-0 rounded-full border border-line-strong px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-[0.14em] text-ink">
        Publicidade
      </span>
    </div>
  );
}

/**
 * Cartão de publicidade nativa dentro do feed: espaço vago, sem marca
 * inventada. Mesma pele do `card` do app, sempre rotulado — "Publicidade" no
 * topo e "Espaço para anúncio" na linha de cima.
 */
export function FeedAdCard({
  ad,
  className = '',
}: {
  ad: AdSlot | null;
  className?: string;
}) {
  const { hidden, hide } = useSponsorVisibility();
  if (!ad || hidden) return null;
  const category = AD_SLOT_CATEGORY_LABEL[ad.category];
  return (
    <aside
      className={`card overflow-hidden ${className}`}
      aria-label={`Publicidade: ${AD_SLOT_KICKER} — ${category}`}
      data-ad-slot={ad.id}
      data-ad-category={ad.category}
    >
      <AdSlotHeader slot={ad} />

      <Link
        to={ad.href}
        onClick={() => trackLead('commercial_interest', { bannerId: null })}
        className="mt-2 block"
      >
        <MediaImage src={ad.image} alt="" className="h-24 w-full object-cover" />
        <div className="px-3 pb-3 pt-2.5">
          <p className="text-[11px] leading-relaxed text-ink/80">{ad.description}</p>
          <span className="btn-primary mt-2 inline-flex min-h-8 items-center px-3 py-1.5 text-[10.5px]">
            {ad.cta}
            <ChevronRightIcon size={11} />
          </span>
        </div>
      </Link>

      <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-1.5">
        <span className="truncate text-[8px] uppercase tracking-[0.14em] text-faint">
          {AD_SLOT_KICKER} • {category}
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
 * Banner de espaço publicitário do perfil / Mais: mesma pele do `card`, rótulo
 * "Publicidade" e "Espaço para anúncio", alternando entre as categorias
 * (Leiloeiras, Fazendas, Compra de gado, Transporte). Sem marca inventada.
 */
export function ProfileSponsorBanner({ className = '' }: { className?: string }) {
  const { hidden, hide } = useSponsorVisibility();
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion || pinned || hidden) return;
    const timer = window.setInterval(
      () => setActive((current) => (current + 1) % PROFILE_AD_SLOTS.length),
      ROTATE_MS,
    );
    return () => window.clearInterval(timer);
  }, [reducedMotion, pinned, hidden]);

  if (hidden) return null;

  const ad = PROFILE_AD_SLOTS[active] ?? PROFILE_AD_SLOTS[0];
  const category = AD_SLOT_CATEGORY_LABEL[ad.category];

  return (
    <section
      className={`card mt-3 overflow-hidden ${className}`}
      aria-label={`Publicidade: ${AD_SLOT_KICKER} — ${category}`}
      data-ad-slot={ad.id}
      data-ad-category={ad.category}
      data-ad-surface="profile"
    >
      <AdSlotHeader slot={ad} />

      <Link
        to={ad.href}
        onClick={() => trackLead('commercial_interest', { bannerId: null })}
        className="block px-3 pb-2 pt-2.5"
      >
        <div className="overflow-hidden rounded-xl border border-line">
          <MediaImage src={ad.image} alt="" className="h-24 w-full object-cover" />
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-ink/80">{ad.description}</p>
        <span className="btn-primary mt-2 inline-flex min-h-8 items-center px-3 py-1.5 text-[10.5px]">
          {ad.cta}
          <ChevronRightIcon size={11} />
        </span>
      </Link>

      <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-1.5">
        <div className="flex items-center gap-1" role="tablist" aria-label="Espaços de anúncio">
          {PROFILE_AD_SLOTS.map((item, position) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={position === active}
              aria-label={`Ver espaço: ${AD_SLOT_CATEGORY_LABEL[item.category]}`}
              onClick={() => {
                setPinned(true);
                setActive(position);
              }}
              className={`min-h-6 rounded-full px-2 text-[8.5px] font-semibold transition-colors ${
                position === active
                  ? 'bg-invert text-ink-invert'
                  : 'border border-line text-muted'
              }`}
            >
              {AD_SLOT_CATEGORY_LABEL[item.category]}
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