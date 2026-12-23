import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Lot, LocationFilter } from '../types';
import {
  commentCount,
  incrementView,
  likeCount,
  startConversation,
  toggleLike,
} from '../lib/actions';
import { useAppState } from '../hooks/useAppState';
import { useNow } from '../hooks/useNow';
import { lotCover } from '../lib/media';
import { useToast } from './Toast';
import { EngagementBar } from './EngagementBar';
import { MediaImage } from './MediaImage';
import { LotTips } from './LotTips';
import { PriceReference } from './PriceReference';
import {
  countryLabel,
  formatAge,
  formatLotTotal,
  formatMoney,
  formatNumber,
  formatWeight,
  priceUnitLabel,
  timeAgo,
} from '../lib/format';
import { lotDistanceKm } from '../lib/geo';
import {
  geneticBadge,
  geneticTypeOf,
  REPRODUCTIVE_STATUS_LABEL,
  SEMEN_TYPE_LABEL,
} from '../data/categories';
import { isUsableWhatsApp, openLotWhatsApp } from '../lib/whatsapp';
import { eventLabel, isClosed, isFeaturedActive } from '../lib/lotStatus';
import {
  CommentIcon,
  FlagIcon,
  PlayIcon,
  ShieldIcon,
  TruckIcon,
  WhatsAppIcon,
} from './Icons';

function useNextLotCountdown(initialMinutes: number | undefined) {
  const [target] = useState(() =>
    initialMinutes ? Date.now() + initialMinutes * 60_000 : null,
  );
  const [label, setLabel] = useState(() => (initialMinutes ? `${initialMinutes} min` : ''));

  useEffect(() => {
    if (!target) return;
    const tick = () => {
      const remaining = Math.max(0, target - Date.now());
      const minutes = Math.floor(remaining / 60_000);
      const seconds = Math.floor((remaining % 60_000) / 1000);
      setLabel(minutes > 0 ? `${minutes} min` : `${seconds}s`);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [target]);

  return label;
}

function CountryBadge({ country }: { country: Lot['country_code'] }) {
  return (
    <span className="inline-flex items-center gap-1 rounded border border-line-strong px-1 py-0.5 text-[9px] font-semibold tracking-wider text-ink">
      <FlagIcon size={9} />
      {country}
    </span>
  );
}

export function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd className="text-[11px] font-medium leading-tight text-ink">{value}</dd>
    </div>
  );
}

export function LotCard({
  lot,
  location,
  onOpenComments,
  coverSrc,
}: {
  lot: Lot;
  location: LocationFilter;
  onOpenComments: (lot: Lot) => void;
  /** Capa já diversificada pelo feed (evita a mesma foto em cards seguidos). */
  coverSrc?: string;
}) {
  const navigate = useNavigate();
  const state = useAppState();
  const toast = useToast();
  // Relógio compartilhado: mantém "há X min" andando sem re-render do feed.
  const now = useNow();
  const liked = Boolean(state.liked[lot.id]);
  const distance = lotDistanceKm(lot, location);
  const isAuction = lot.source_type === 'leilao';
  const isLive = isAuction && lot.auction_status === 'live';
  const countdown = useNextLotCountdown(lot.next_lot_minutes);
  const cover = coverSrc ?? lotCover(lot);
  // "195 kg (6,5 @)" -> "195 kg · 6,5 @" para o selo sobre a foto.
  const weightShort = formatWeight(lot.avg_weight_kg).replace(' (', ' · ').replace(')', '');

  const openDetail = () => {
    incrementView(lot);
    navigate(`/lote/${lot.id}`);
  };

  const genetic = geneticTypeOf(lot);

  const openWhatsApp = () => {
    const url = openLotWhatsApp(lot);
    toast.show(url ? 'Abrindo WhatsApp do anunciante…' : 'WhatsApp não informado neste anúncio.');
  };

  const openChat = () => {
    const conversation = startConversation(lot);
    navigate(`/mensagens/${conversation.id}`);
  };
  return (
    <article className="card overflow-hidden">
      <div className="flex items-center gap-1.5 border-b border-line px-3 py-1.5 text-[10px] text-muted">
        {isAuction ? (
          <>
            {isLive ? (
              <span className="h-1.5 w-1.5 rounded-full bg-ink animate-live" aria-hidden="true" />
            ) : (
              <span className="h-1.5 w-1.5 rounded-full border border-line-strong" aria-hidden="true" />
            )}
            <span className="font-bold tracking-wide text-ink">{isLive ? 'AO VIVO' : 'AGENDA'}</span>
            <span aria-hidden="true">•</span>
            <CountryBadge country={lot.country_code} />
            {lot.lot_number ? (
              <span className="truncate">
                Lote #{lot.lot_number} — Leilão {lot.auction_house}
              </span>
            ) : (
              <span className="truncate">Leilão {lot.auction_house}</span>
            )}
          </>
        ) : (
          <>
            <CountryBadge country={lot.country_code} />
            <span aria-hidden="true">•</span>
            <span className="font-semibold text-ink">Venda Direta</span>
            <span aria-hidden="true">•</span>
            <span className="truncate">
              {lot.farm_name} ({lot.city} - {lot.country_code})
            </span>
          </>
        )}
        <span className="ml-auto flex shrink-0 items-center gap-1">
          {lot.is_sponsored ? (
            <span className="rounded border border-line px-1 py-0.5 text-[8.5px] uppercase tracking-wide">
              Patrocinado
            </span>
          ) : null}
          {isFeaturedActive(lot) ? (
            <span className="rounded bg-invert px-1 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide text-ink-invert">
              Destaque
            </span>
          ) : null}
          {isClosed(lot) ? (
            <span className="rounded border border-line px-1 py-0.5 text-[8.5px] uppercase tracking-wide text-muted">
              Encerrado
            </span>
          ) : null}
        </span>
      </div>

      <button type="button" onClick={openDetail} className="block w-full text-left">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-2">
          <MediaImage
            src={cover}
            alt={`Lote ${lot.title} em ${lot.city}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
          />
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/45 to-transparent" />
          <span className="absolute bottom-2 left-2 rounded-full bg-black/65 px-2 py-0.5 text-[9px] font-medium text-white backdrop-blur">
            {genetic === 'semen'
              ? `${formatNumber(lot.semen_doses ?? lot.quantity)} doses`
              : `${formatNumber(lot.quantity)} cab. · ${weightShort}`}
          </span>
          {lot.video_url ? (
            <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[9px] text-white backdrop-blur">
              <PlayIcon size={9} />
              vídeo
            </span>
          ) : null}
        </div>

        <div className="px-3 pt-2.5">
          <h3 className="text-[14.5px] font-semibold leading-snug tracking-tight">{lot.title}</h3>
          <p className="mt-0.5 text-[10.5px] text-muted">
            {lot.city}, {countryLabel(lot.country_code)} ({formatNumber(distance)} km de você) •{' '}
            {lot.farm_name}
          </p>
          {lot.source_type === 'leilao' && eventLabel(lot) ? (
            <p className="mt-0.5 text-[9.5px] font-medium text-ink">
              Leilão: {eventLabel(lot)} • {lot.auction_house ?? 'leiloeira'}
            </p>
          ) : null}
          {geneticBadge(lot) ? (
            <span className="mt-1 inline-flex rounded border border-line px-1.5 py-0.5 text-[8.5px] uppercase tracking-wide text-muted">
              {geneticBadge(lot)}
            </span>
          ) : null}

          <dl className="mt-2 grid grid-cols-2 gap-y-1">
            {genetic === 'semen' ? (
              <>
                <Metric label="Doses" value={formatNumber(lot.semen_doses ?? lot.quantity)} />
                <Metric
                  label="Tipo"
                  value={SEMEN_TYPE_LABEL[lot.semen_type ?? 'convencional']}
                />
                <Metric label="Doador" value={lot.semen_bull ?? 'consultar'} />
                <Metric label="Envio" value={lot.semen_shipping ? 'botijão' : 'retirada'} />
              </>
            ) : (
              <>
                <Metric label="Quantidade" value={`${formatNumber(lot.quantity)} cab.`} />
                <Metric label="Peso Médio" value={formatWeight(lot.avg_weight_kg)} />
                <Metric label="Idade" value={formatAge(lot.age_months)} />
                {genetic === 'touro' && lot.registration ? (
                  <Metric label="Registro" value={lot.registration} />
                ) : genetic === 'matriz' && lot.reproductive_status ? (
                  <Metric
                    label="Status reprodutivo"
                    value={REPRODUCTIVE_STATUS_LABEL[lot.reproductive_status]}
                  />
                ) : isAuction ? (
                  <Metric
                    label="Frete Est."
                    value={
                      lot.freight_brl_per_head
                        ? `${formatMoney(lot.freight_brl_per_head, 'BRL')}/cab.`
                        : 'consultar'
                    }
                  />
                ) : (
                  <Metric label="Distância" value={`${formatNumber(distance)} km`} />
                )}
              </>
            )}
          </dl>
          {genetic === 'matriz' && lot.dg_note ? (
            <p className="mt-1 text-[9px] leading-relaxed text-faint">DG: {lot.dg_note}</p>
          ) : null}
        </div>
      </button>

      <div className="flex items-center justify-between gap-2 px-3 pt-2">
        <p className="text-[12.5px] leading-tight">
          {lot.price_on_request ? (
            <span className="font-semibold">Preço a combinar</span>
          ) : (
            <>
              <span className="text-[10px] text-muted">
                {isAuction
                  ? lot.auction_status === 'live'
                    ? 'Lance Atual:'
                    : 'Lance Inicial:'
                  : 'Preço:'}
              </span>{' '}
              <span className="font-semibold">{formatMoney(lot.price, lot.currency)}</span>
              <span className="text-[10px] text-muted"> / {priceUnitLabel(lot.price_unit)}</span>
            </>
          )}
          <span className="mt-0.5 block text-[9.5px] text-faint">
            {lot.price_on_request ? 'Valor combinado direto com o vendedor' : `Total do lote ${formatLotTotal(lot)}`}
            {!lot.price_on_request && lot.currency !== 'BRL'
              ? ` • ≈ ${formatMoney(lot.price_brl_est * lot.quantity, 'BRL')}`
              : ''}
          </span>
        </p>
        {isAuction && countdown ? (
          <span className="shrink-0 rounded-md border border-line px-1.5 py-1 text-[9.5px] font-medium text-muted">
            Próximo Lote em {countdown}
          </span>
        ) : (
          <span className="shrink-0 text-[9.5px] text-faint">{timeAgo(lot.created_at, now)}</span>
        )}
      </div>

      <PriceReference
        history={state.priceHistory}
        category={lot.category}
        region={lot.country_code}
      />

      <EngagementBar
        likes={likeCount(lot)}
        comments={commentCount(lot)}
        views={lot.views_count}
        liked={liked}
        onLike={() => void toggleLike(lot)}
        onComments={() => onOpenComments(lot)}
      />

      <div className="flex gap-2 px-3 pb-2.5 pt-2">
        <button
          type="button"
          onClick={isAuction ? openDetail : isUsableWhatsApp(lot.whatsapp) ? openWhatsApp : openChat}
          className="btn-primary flex-1 px-2 text-[11.5px]"
        >
          {isAuction ? (
            isLive ? (
              'Dar Lance / Ver Transmissão'
            ) : (
              'Ver Leilão / Agenda'
            )
          ) : isUsableWhatsApp(lot.whatsapp) ? (
            <>
              <WhatsAppIcon size={13} /> Falar no WhatsApp
            </>
          ) : (
            <>
              <CommentIcon size={13} /> Chat no app
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() =>
            isAuction ? navigate(`/ia?lot=${lot.id}`) : navigate(`/lote/${lot.id}#midia`)
          }
          className="btn-secondary flex-1 px-2 text-[11.5px]"
        >
          {isAuction ? 'Consultar IA' : 'Ver Vídeo & Laudo'}
        </button>
      </div>

      {isAuction && isUsableWhatsApp(lot.whatsapp) ? (
        <div className="px-3 pb-1">
          <button
            type="button"
            onClick={openWhatsApp}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-line px-2 py-1.5 text-[10px] font-medium text-muted"
          >
            <WhatsAppIcon size={12} /> WhatsApp da leiloeira
          </button>
        </div>
      ) : null}

      {!isAuction ? (
        <div className="flex items-center justify-center gap-2.5 border-t border-line px-3 py-1.5 text-[10px] text-muted">
          <button type="button" onClick={openChat} className="flex items-center gap-1 font-medium">
            <CommentIcon size={12} /> Chat no App
          </button>
          <span className="text-faint" aria-hidden="true">
            •
          </span>
          <span className="flex items-center gap-1">
            <TruckIcon size={12} />
            {lot.freight_brl_per_head ? `Frete R$ ${lot.freight_brl_per_head}/cab.` : 'Frete a combinar'}
          </span>
          <span className="flex items-center gap-1">
            <ShieldIcon size={12} />{' '}
            {lot.health_notes.includes('SENACSA') ? 'SENACSA ok' : 'GTA ok'}
          </span>
        </div>
      ) : null}

      <LotTips lot={lot} variant="compact" />
    </article>
  );
}
