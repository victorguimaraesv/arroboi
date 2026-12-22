import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useSponsorVisibility } from '../hooks/useSponsorVisibility';
import { trackLead } from '../lib/actions';
import {
  HOUSE_SLOTS,
  MASTER_BADGE,
  MASTER_CREATIVES,
  sponsorForSlot,
  type SponsorCreative,
  type SponsorSlot as SponsorSlotKind,
} from '../data/sponsors';
import { BrandMark } from './Brand';
import { ChevronRightIcon } from './Icons';

const MASTER_ROTATE_MS = 7000;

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

const CATEGORY_LABEL: Record<SponsorCreative['category'], string> = {
  fazenda: 'Genética e cria',
  leiloeira: 'Leilões',
  confinamento: 'Confinamento',
  frete: 'Logística',
  nutricao_mineral: 'Nutrição mineral',
};

function SponsorLink({
  creative,
  className,
  children,
  onClick,
}: {
  creative: SponsorCreative;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  const internal = creative.href.startsWith('/');
  if (internal) {
    return (
      <Link to={creative.href} className={className} onClick={onClick}>
        {children}
      </Link>
    );
  }
  return (
    <a
      href={creative.href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={onClick}
    >
      {children}
    </a>
  );
}

/**
 * Banner de Patrocinador Master (vitrine/exemplo).
 * Contraste invertido por tema via tokens `--ad-*`: no claro a superfície é
 * escura (#111214/#181A1F); no escuro ela vira clara (#F4F5F7/#FFFFFF).
 */
export function MasterSponsorBanner({ className = '' }: { className?: string }) {
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion || pinned) return;
    const timer = window.setInterval(
      () => setActive((current) => (current + 1) % MASTER_CREATIVES.length),
      MASTER_ROTATE_MS,
    );
    return () => window.clearInterval(timer);
  }, [reducedMotion, pinned]);

  const example = MASTER_CREATIVES[active] ?? MASTER_CREATIVES[0];
  const title = example.vacancy ? 'Sua marca aqui' : `${example.prefix} Arroboi`;
  const eyebrow = example.vacancy ? 'Espaço master' : CATEGORY_LABEL[example.category];

  return (
    <aside
      className={`ad-master overflow-hidden rounded-2xl border ${className}`}
      aria-label={`Patrocinador Master (exemplo): ${title}`}
      data-ad-surface="master"
      data-master-example={example.id}
    >
      <div className="flex items-center justify-between gap-2 border-b border-ad-line px-3 py-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-ad-chip-line bg-ad-chip px-2 py-0.5 text-[7.5px] font-bold uppercase tracking-[0.14em] text-ad-chip-ink">
          <span className="h-1.5 w-1.5 rounded-full bg-ad-cta" aria-hidden />
          {MASTER_BADGE}
        </span>
        <span className="text-[7.5px] font-semibold uppercase tracking-[0.16em] text-ad-muted">
          Vitrine
        </span>
      </div>

      <div className="px-3 pb-3 pt-2.5">
        <div className="flex items-start gap-2.5">
          {/* Emblema oficial integrado à superfície: sem caixa, borda ou recorte. */}
          <BrandMark size={44} tone="inverse" className="mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-[7.5px] font-semibold uppercase tracking-[0.18em] text-ad-muted">
              {eyebrow} • Exemplo
            </p>
            <p className="truncate text-[15px] font-bold leading-tight text-ad-ink">{title}</p>
            <p className="mt-1 text-[10.5px] font-medium leading-snug text-ad-ink">
              {example.tagline}
            </p>
          </div>
        </div>

        <p className="mt-2 text-[10px] leading-relaxed text-ad-muted">{example.description}</p>

        <ul className="mt-2 flex flex-wrap gap-1">
          {example.highlights.map((highlight) => (
            <li
              key={highlight}
              className="rounded-full border border-ad-chip-line bg-ad-chip px-1.5 py-0.5 text-[8.5px] font-semibold text-ad-chip-ink"
            >
              {highlight}
            </li>
          ))}
        </ul>

        <Link
          to="/comercial?intent=patrocinio"
          className="mt-3 flex min-h-10 items-center justify-center gap-1 rounded-xl bg-ad-cta px-3 text-[11px] font-bold text-ad-cta-ink active:scale-[0.99]"
        >
          Ver vitrine / Patrocinar espaço
          <ChevronRightIcon size={12} />
        </Link>

        <div
          role="tablist"
          aria-label="Exemplos de patrocínio master"
          className="mt-2 flex flex-wrap gap-1"
        >
          {MASTER_CREATIVES.map((item, position) => {
            const selected = position === active;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setPinned(true);
                  setActive(position);
                }}
                className={`inline-flex min-h-7 items-center rounded-full border px-2 text-[8.5px] font-bold uppercase tracking-wide transition-colors ${
                  selected
                    ? 'border-ad-cta bg-ad-cta text-ad-cta-ink'
                    : 'border-ad-chip-line bg-ad-chip text-ad-chip-ink'
                }`}
              >
                {item.chip}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

export function SponsorSlot({
  slot,
  index = 0,
  creative: supplied,
  compact = false,
}: {
  slot: SponsorSlotKind;
  index?: number;
  creative?: SponsorCreative;
  compact?: boolean;
}) {
  const { hidden, hide } = useSponsorVisibility();
  const creative = supplied ?? sponsorForSlot(slot, index);
  const tracked = useRef<string | null>(null);

  useEffect(() => {
    if (!creative || hidden) return;
    const key = `${creative.id}:${slot}`;
    if (tracked.current === key) return;
    tracked.current = key;
    trackLead('banner_impression', { bannerId: null });
  }, [creative, hidden, slot]);

  if (!creative || hidden) return null;

  const handleClick = () => {
    trackLead('commercial_interest', { bannerId: null });
  };

  if (compact || slot === 'commercial_card') {
    return (
      <aside
        className="ad-panel flex h-full flex-col rounded-2xl border p-2.5"
        aria-label={`Publicidade: ${creative.title}`}
        data-sponsor-slot={slot}
        data-ad-surface="card"
      >
        <div className="flex items-start justify-between gap-1.5">
          <span className="text-[7.5px] font-bold uppercase tracking-[0.16em] text-ad-muted">
            Publicidade
          </span>
          <span className="rounded-full border border-ad-chip-line bg-ad-chip px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wide text-ad-chip-ink">
            {CATEGORY_LABEL[creative.category]}
          </span>
        </div>
        <SponsorLink
          creative={creative}
          onClick={handleClick}
          className="mt-2 flex min-h-0 flex-1 flex-col"
        >
          <div className="flex items-center gap-2">
            <span className="sponsor-monogram flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ad-chip text-[12px] font-bold tracking-tight text-ad-ink">
              {creative.monogram}
            </span>
            <p className="min-w-0 text-[11.5px] font-bold leading-tight text-ad-ink">
              {creative.title}
            </p>
          </div>
          <p className="mt-1.5 line-clamp-3 text-[9.5px] leading-relaxed text-ad-muted">
            {creative.description}
          </p>
          <span className="mt-2 inline-flex min-h-8 items-center gap-0.5 self-start rounded-full bg-ad-cta px-2.5 text-[9px] font-bold text-ad-cta-ink">
            {creative.cta}
            <ChevronRightIcon size={10} />
          </span>
        </SponsorLink>
      </aside>
    );
  }

  return (
    <aside
      className="ad-panel overflow-hidden rounded-2xl border"
      aria-label={`Publicidade: ${creative.title}`}
      data-sponsor-slot={slot}
      data-ad-surface="inline"
      data-feed-index={slot === 'feed_inline' ? index : undefined}
    >
      <div className="flex items-center gap-1.5 border-b border-ad-line px-3 py-1.5">
        <span className="text-[8.5px] font-bold uppercase tracking-[0.16em] text-ad-muted">
          Publicidade
        </span>
        <button
          type="button"
          onClick={hide}
          className="ml-auto inline-flex min-h-8 items-center rounded-full border border-ad-chip-line bg-ad-chip px-2 text-[8.5px] font-semibold text-ad-chip-ink"
        >
          Ocultar nesta sessão
        </button>
      </div>
      <SponsorLink creative={creative} onClick={handleClick} className="block">
        <HouseCreative creative={creative} />
      </SponsorLink>
    </aside>
  );
}

function HouseCreative({ creative }: { creative: SponsorCreative }) {
  return (
    <div className="sponsor-house-grid relative overflow-hidden rounded-xl border border-dashed border-ad-line-strong p-3 text-ad-ink">
      <div className="flex items-center gap-2.5">
        <span className="sponsor-monogram flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ad-chip text-[12px] font-bold">
          {creative.monogram}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[8px] font-semibold uppercase tracking-[0.18em] text-ad-muted">
            Parceria • {CATEGORY_LABEL[creative.category]}
          </p>
          <p className="truncate text-[13px] font-bold">{creative.title}</p>
        </div>
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-ad-muted">{creative.description}</p>
      <span className="mt-2 inline-flex min-h-8 items-center gap-0.5 rounded-full bg-ad-cta px-2.5 text-[9.5px] font-bold text-ad-cta-ink">
        {creative.cta}
        <ChevronRightIcon size={10} />
      </span>
    </div>
  );
}

export function CommercialSlots({ className = '' }: { className?: string }) {
  const { hidden, hide, show } = useSponsorVisibility();

  return (
    <section className={`mt-4 ${className}`} aria-label="Publicidade e parcerias">
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
            Publicidade
          </p>
          <h2 className="text-[12.5px] font-semibold">Sua empresa aqui</h2>
        </div>
        <div className="flex items-center gap-1.5">
          {hidden ? null : (
            <button
              type="button"
              onClick={hide}
              className="inline-flex min-h-8 items-center rounded-full border border-line bg-surface px-2.5 text-[9px] font-medium text-muted"
            >
              Ocultar
            </button>
          )}
          <Link
            to="/comercial?intent=patrocinio"
            className="inline-flex min-h-8 items-center rounded-full border border-line-strong bg-surface px-2.5 text-[9.5px] font-semibold text-ink"
          >
            Destacar/patrocinar
          </Link>
        </div>
      </div>

      {hidden ? (
        <button
          type="button"
          onClick={show}
          className="mt-2 w-full rounded-xl border border-dashed border-line px-3 py-2 text-left text-[10px] text-muted"
        >
          Anúncios ocultos nesta sessão. Toque para reexibir.
        </button>
      ) : (
        <>
          <MasterSponsorBanner className="mt-2" />
          <div className="mt-2 grid grid-cols-2 gap-2">
            {HOUSE_SLOTS.map((creative) => (
              <SponsorSlot
                key={creative.id}
                slot="commercial_card"
                creative={creative}
                compact
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

