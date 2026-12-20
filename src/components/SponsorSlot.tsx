import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useSponsorVisibility } from '../hooks/useSponsorVisibility';
import { trackLead } from '../lib/actions';
import {
  HOUSE_SLOTS,
  sponsorForSlot,
  type SponsorCreative,
  type SponsorSlot as SponsorSlotKind,
} from '../data/sponsors';
import { ChevronRightIcon } from './Icons';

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
      rel="noreferrer"
      className={className}
      onClick={onClick}
    >
      {children}
    </a>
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

  const isExample = Boolean(creative.isFictional);
  const handleClick = () => {
    trackLead(isExample ? 'banner_click' : 'commercial_interest', { bannerId: null });
  };

  if (compact || slot === 'commercial_card') {
    return (
      <aside
        className={`card flex h-full flex-col p-3 ${isExample ? 'sponsor-iron text-white' : ''}`}
        aria-label={`Publicidade: ${creative.title}`}
        data-sponsor-slot={slot}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[8.5px] uppercase tracking-[0.16em] text-faint">
            Publicidade
          </span>
          <span className="rounded border border-line px-1 py-0.5 text-[8px] uppercase tracking-wide text-muted">
            {CATEGORY_LABEL[creative.category]}
          </span>
        </div>
        <SponsorLink
          creative={creative}
          onClick={handleClick}
          className="mt-2 block min-h-0 flex-1"
        >
          <div className="flex items-center gap-2">
            <span className="sponsor-monogram flex h-9 w-9 shrink-0 items-center justify-center text-[12px] font-bold tracking-tight">
              {creative.monogram}
            </span>
            <p className="min-w-0 text-[11.5px] font-semibold leading-tight">{creative.title}</p>
          </div>
          <p className="mt-1.5 line-clamp-3 text-[9.5px] leading-relaxed text-muted">
            {creative.description}
          </p>
          <span className="mt-2 inline-flex items-center gap-0.5 text-[9.5px] font-semibold">
            {creative.cta}
            <ChevronRightIcon size={10} />
          </span>
        </SponsorLink>
      </aside>
    );
  }

  return (
    <aside
      className="overflow-hidden rounded-2xl border border-line-strong bg-surface"
      aria-label={`Publicidade: ${creative.title}`}
      data-sponsor-slot={slot}
      data-feed-index={slot === 'feed_inline' ? index : undefined}
    >
      <div className="flex items-center gap-1.5 border-b border-line px-3 py-1.5">
        <span className="text-[8.5px] uppercase tracking-[0.16em] text-faint">Publicidade</span>
        {creative.badge ? (
          <span className="rounded border border-line-strong px-1 py-0.5 text-[8px] font-semibold uppercase tracking-wide">
            {creative.badge}
          </span>
        ) : null}
        <button
          type="button"
          onClick={hide}
          className="ml-auto text-[8.5px] text-faint underline underline-offset-2"
        >
          Ocultar nesta sessão
        </button>
      </div>
      <SponsorLink creative={creative} onClick={handleClick} className="block p-2.5">
        {creative.visual === 'iron_leather' ? (
          <IronLeatherCreative creative={creative} />
        ) : (
          <HouseCreative creative={creative} />
        )}
      </SponsorLink>
    </aside>
  );
}

function IronLeatherCreative({ creative }: { creative: SponsorCreative }) {
  return (
    <div className="sponsor-iron sponsor-brushed relative overflow-hidden rounded-xl border border-white/25 p-3 text-white">
      <div className="relative flex items-center gap-3">
        <span className="sponsor-monogram flex h-12 w-12 shrink-0 items-center justify-center text-[15px] font-bold tracking-tight text-white">
          {creative.monogram}
        </span>
        <div className="min-w-0">
          <p className="text-[8px] uppercase tracking-[0.2em] text-white/55">
            {CATEGORY_LABEL[creative.category]} • couro &amp; algodão
          </p>
          <p className="mt-0.5 truncate text-[15px] font-semibold tracking-tight">
            {creative.title}
          </p>
          {creative.advertiser !== creative.title ? (
            <p className="mt-0.5 text-[9px] uppercase tracking-[0.14em] text-white/65">
              {creative.advertiser}
            </p>
          ) : null}
        </div>
      </div>
      <p className="relative mt-2 text-[10px] leading-relaxed text-white/75">
        {creative.description}
      </p>
      <div className="relative mt-2 flex items-center justify-between gap-2">
        <span className="text-[8px] uppercase tracking-[0.14em] text-white/50">
          {creative.note ?? 'Marca em destaque'}
        </span>
        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-white/40 px-2 py-1 text-[9.5px] font-semibold text-white">
          {creative.cta}
          <ChevronRightIcon size={10} />
        </span>
      </div>
    </div>
  );
}

function HouseCreative({ creative }: { creative: SponsorCreative }) {
  return (
    <div className="sponsor-house-grid relative overflow-hidden rounded-xl border border-dashed border-line-strong p-3">
      <div className="flex items-center gap-2.5">
        <span className="sponsor-monogram flex h-10 w-10 shrink-0 items-center justify-center text-[12px] font-bold">
          {creative.monogram}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[8px] uppercase tracking-[0.18em] text-faint">
            Parceria • {CATEGORY_LABEL[creative.category]}
          </p>
          <p className="truncate text-[13px] font-semibold">{creative.title}</p>
        </div>
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-muted">{creative.description}</p>
      <span className="mt-2 inline-flex items-center gap-0.5 text-[9.5px] font-semibold">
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
          <p className="text-[10px] uppercase tracking-[0.16em] text-faint">Publicidade</p>
          <h2 className="text-[12.5px] font-semibold">Sua empresa aqui</h2>
        </div>
        <div className="flex items-center gap-2">
          {hidden ? null : (
            <button type="button" onClick={hide} className="text-[9px] text-faint underline underline-offset-2">
              Ocultar
            </button>
          )}
          <Link to="/comercial" className="text-[9.5px] underline underline-offset-2">
            Mídia kit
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
      )}
    </section>
  );
}

