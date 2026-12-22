import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Lot } from '../types';
import { useAppState } from '../hooks/useAppState';
import { useToast } from '../components/Toast';
import { Sheet } from '../components/Sheet';
import { LegalNotice } from '../components/LegalNotice';
import { Avatar, PriceSparkline } from '../components/PriceSparkline';
import { EngagementBar } from '../components/EngagementBar';
import { MediaImage } from '../components/MediaImage';
import { SponsorSlot } from '../components/SponsorSlot';
import {
  addComment,
  commentCount,
  commentsFor,
  incrementView,
  likeCount,
  startConversation,
  toggleLike,
  trackLead,
} from '../lib/actions';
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
import { OFFICIAL_WHATSAPP_LABEL, quoteWhatsAppUrl } from '../lib/commercial';
import { eventLabel, isClosed, isExpired } from '../lib/lotStatus';
import {
  ChevronLeftIcon,
  CommentIcon,
  FlagIcon,
  PlayIcon,
  ShieldIcon,
  TagIcon,
  TruckIcon,
  WhatsAppIcon,
} from '../components/Icons';

export default function LotDetail() {
  const { id } = useParams();
  const state = useAppState();
  const navigate = useNavigate();
  const toast = useToast();
  const lot = state.lots.find((item) => item.id === id);
  const viewed = useRef<string | null>(null);
  const [bidOpen, setBidOpen] = useState(false);
  const [commentBody, setCommentBody] = useState('');
  const [activeMedia, setActiveMedia] = useState(0);

  useEffect(() => {
    if (lot && viewed.current !== lot.id) {
      viewed.current = lot.id;
      incrementView(lot);
    }
  }, [lot]);

  const priceHistory = useMemo(() => {
    if (!lot) return [];
    return state.priceHistory
      .filter(
        (point) =>
          point.country_code === lot.country_code &&
          point.state === lot.state &&
          point.category === lot.category,
      )
      .slice(-12);
  }, [state.priceHistory, lot]);

  if (!lot) {
    return (
      <>
        <DetailTopBar title="Lote não encontrado" onBack={() => navigate(-1)} />
        <main className="scroll-area px-4">
          <p className="mt-6 text-center text-[12px] text-muted">
            Este anúncio pode ter sido removido pelo anunciante ou saído do catálogo.
          </p>
          <Link to="/" className="btn-secondary mt-3 w-full">
            Voltar ao feed
          </Link>
        </main>
      </>
    );
  }

  const distance = lotDistanceKm(lot, state.location);
  const isAuction = lot.source_type === 'leilao';
  const genetic = geneticTypeOf(lot);
  const liked = Boolean(state.liked[lot.id]);
  const comments = commentsFor(lot.id);
  const seller = state.profiles.find((profile) => profile.id === lot.owner_profile_id);
  const similar = state.lots
    .filter(
      (item) =>
        item.id !== lot.id &&
        item.is_active &&
        (item.category === lot.category || item.state === lot.state),
    )
    .slice(0, 3);

  const openWhatsApp = () => {
    const url = openLotWhatsApp(lot);
    toast.show(url ? 'Abrindo WhatsApp…' : 'WhatsApp não informado neste anúncio.');
  };

  // URL síncrona: o clique abre direto no wa.me oficial, sem modal/await.
  const quoteUrl = quoteWhatsAppUrl({
    lot: {
      id: lot.id,
      title: lot.title,
      city: lot.city,
      state: lot.state,
      priceLabel: lot.price_on_request
        ? 'a combinar'
        : `${formatMoney(lot.price, lot.currency)} / ${priceUnitLabel(lot.price_unit)}`,
    },
  });

  const openChat = () => {
    const conversation = startConversation(lot);
    navigate(`/mensagens/${conversation.id}`);
  };

  const submitComment = () => {
    const clean = commentBody.trim();
    if (clean.length < 3) {
      toast.show('Escreva ao menos 3 caracteres.');
      return;
    }
    void addComment(lot.id, clean);
    setCommentBody('');
    toast.show('Comentário publicado.');
  };

  return (
    <>
      <DetailTopBar
        title={`Lote ${lot.lot_number ? `#${lot.lot_number}` : ''}`.trim()}
        onBack={() => navigate(-1)}
      />

      <main className="scroll-area px-4">
        <div id="midia" className="relative -mx-4">
          <div className="flex snap-x snap-mandatory overflow-x-auto no-scrollbar">
            {lot.media_urls.map((url, index) => (
              <MediaImage
                key={`${url}-${index}`}
                src={url}
                alt={`${lot.title} — mídia ${index + 1}`}
                loading={index === 0 ? 'eager' : 'lazy'}
                className="aspect-[16/10] w-full shrink-0 snap-center object-cover"
                onLoad={() => setActiveMedia(index)}
              />
            ))}
          </div>
          <div className="absolute inset-x-0 top-0 flex items-center gap-1.5 px-3 py-2">
            <span className="rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-white backdrop-blur">
              <FlagIcon size={8} className="mr-1 inline" />
              {lot.country_code} • {isAuction ? 'LEILÃO' : 'VENDA DIRETA'}
            </span>
            {lot.is_sponsored ? (
              <span className="rounded border border-white/40 bg-black/50 px-1.5 py-0.5 text-[8.5px] uppercase tracking-wide text-white backdrop-blur">
                Patrocinado
              </span>
            ) : null}
            {lot.is_featured ? (
              <span className="rounded bg-white px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide text-black">
                Destaque
              </span>
            ) : null}
          </div>
          {lot.media_urls.length > 1 ? (
            <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1">
              {lot.media_urls.map((url, index) => (
                <span
                  key={`${url}-dot`}
                  className={`h-1.5 w-1.5 rounded-full ${
                    index === activeMedia ? 'bg-white' : 'bg-white/40'
                  }`}
                />
              ))}
            </div>
          ) : null}
          {lot.video_url ? (
            <span className="absolute bottom-2 right-3 flex items-center gap-1 rounded-full bg-black/65 px-2 py-1 text-[9px] text-white backdrop-blur">
              <PlayIcon size={10} /> vídeo &amp; laudo
            </span>
          ) : null}
        </div>

        <div className="mt-3">
          <p className="text-[10px] text-muted">
            {isAuction
              ? `${lot.auction_status === 'live' ? 'AO VIVO' : 'Próximo'} • Leilão ${lot.auction_house}`
              : `Venda Direta • ${lot.farm_name}`}
          </p>
          <h1 className="mt-1 text-[18px] font-bold leading-tight tracking-tight">{lot.title}</h1>
          <p className="mt-1 text-[11px] text-muted">
            {lot.city}, {countryLabel(lot.country_code)} • {formatNumber(distance)} km de você •{' '}
            {lot.farm_name}
          </p>
          {geneticBadge(lot) ? (
            <span className="mt-1.5 inline-flex rounded border border-line px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-muted">
              {geneticBadge(lot)}
            </span>
          ) : null}
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-line p-3">
          {genetic === 'semen' ? (
            <>
              <DetailMetric label="Doses" value={`${formatNumber(lot.semen_doses ?? lot.quantity)}`} />
              <DetailMetric
                label="Tipo"
                value={SEMEN_TYPE_LABEL[lot.semen_type ?? 'convencional']}
              />
              <DetailMetric label="Doador" value={lot.semen_bull ?? 'consultar'} />
              <DetailMetric label="Envio" value={lot.semen_shipping ? 'Botijão' : 'Retirada'} />
              <DetailMetric label="Raça" value={lot.breed} />
              <DetailMetric
                label="Documentação"
                value={lot.country_code === 'BR' ? 'Registro + laudo' : 'Registro + SENACSA'}
              />
            </>
          ) : (
            <>
              <DetailMetric label="Quantidade" value={`${formatNumber(lot.quantity)} cabeças`} />
              <DetailMetric label="Peso médio" value={formatWeight(lot.avg_weight_kg)} />
              <DetailMetric label="Idade" value={formatAge(lot.age_months)} />
              <DetailMetric label="Raça / sexo" value={`${lot.breed} • ${sexLabel(lot.sex)}`} />
              {genetic === 'touro' && lot.registration ? (
                <DetailMetric label="Registro / CEIP" value={lot.registration} />
              ) : genetic === 'matriz' && lot.reproductive_status ? (
                <DetailMetric
                  label="Status reprodutivo"
                  value={REPRODUCTIVE_STATUS_LABEL[lot.reproductive_status]}
                />
              ) : (
                <DetailMetric
                  label="Frete estimado"
                  value={`${formatMoney(lot.freight_brl_per_head ?? 18, 'BRL')}/cab.`}
                />
              )}
              <DetailMetric
                label="Documentação"
                value={lot.country_code === 'BR' ? 'GTA + exames' : 'Guias + SENACSA'}
              />
            </>
          )}
        </dl>
        {genetic === 'matriz' && lot.dg_note ? (
          <p className="mt-1.5 text-[10px] leading-relaxed text-faint">DG: {lot.dg_note}</p>
        ) : null}

        <div className="mt-3 rounded-xl border border-line-strong p-3">
          <p className="text-[10px] text-muted">
            {isAuction
              ? lot.auction_status === 'live'
                ? 'Lance atual'
                : 'Lance inicial'
              : 'Preço pedido'}
          </p>
          <p className="mt-0.5 text-[22px] font-bold leading-none">
            {lot.price_on_request ? 'A combinar' : formatMoney(lot.price, lot.currency)}
            {lot.price_on_request ? null : (
              <span className="ml-1 text-[11px] font-medium text-muted">
                / {priceUnitLabel(lot.price_unit)}
              </span>
            )}
          </p>
          <p className="mt-1 text-[10.5px] text-muted">
            {lot.price_on_request
              ? 'Preço combinado direto com o vendedor'
              : `Total do lote ${formatLotTotal(lot)}`}
            {!lot.price_on_request && lot.currency !== 'BRL'
              ? ` • ≈ ${formatMoney(lot.price_brl_est * lot.quantity, 'BRL')} (câmbio estimado)`
              : ''}
          </p>
          {lot.source_type === 'leilao' && eventLabel(lot) ? (
            <p className="mt-1 text-[10.5px] font-medium text-ink">Leilão: {eventLabel(lot)}</p>
          ) : null}
          {isExpired(lot) ? (
            <p className="mt-2 rounded-lg border border-line px-2 py-1.5 text-[10px] text-muted">
              {isClosed(lot) ? 'Leilão encerrado.' : 'Anúncio vencido.'} Fica fora do feed e da
              agenda principal; confirme a disponibilidade no contato.
            </p>
          ) : null}
          {isAuction && lot.next_lot_minutes ? (
            <p className="mt-2 inline-flex rounded-md border border-line px-2 py-1 text-[10px] text-muted">
              Próximo lote em aproximadamente {lot.next_lot_minutes} min
            </p>
          ) : null}

          <div className="mt-3 grid grid-cols-2 gap-2">
            {isAuction ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setBidOpen(true);
                    trackLead('bid_intent', { lotId: lot.id });
                  }}
                  className="btn-primary text-[11px] leading-tight"
                >
                  Dar Lance / Ver Transmissão
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/ia?lot=${lot.id}`)}
                  className="btn-secondary"
                >
                  Consultar IA
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={isUsableWhatsApp(lot.whatsapp) ? openWhatsApp : openChat}
                  className="btn-primary"
                >
                  {isUsableWhatsApp(lot.whatsapp) ? (
                    <>
                      <WhatsAppIcon size={14} /> WhatsApp
                    </>
                  ) : (
                    <>
                      <CommentIcon size={14} /> Chat no App
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={isUsableWhatsApp(lot.whatsapp) ? openChat : () => void toggleLike(lot)}
                  className="btn-secondary"
                >
                  <CommentIcon size={14} /> {isUsableWhatsApp(lot.whatsapp) ? 'Chat no App' : 'Salvar lote'}
                </button>
              </>
            )}
            <a
              href={quoteUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                try {
                  trackLead('whatsapp_click', { lotId: lot.id, countryCode: lot.country_code });
                } catch {
                  /* tracking nunca bloqueia a abertura */
                }
              }}
              className="col-span-2 flex min-h-11 touch-manipulation items-center justify-center gap-2 rounded-xl border border-line-strong px-3 text-[11.5px] font-semibold active:scale-[0.985]"
            >
              <WhatsAppIcon size={14} /> Cotar no WhatsApp • {OFFICIAL_WHATSAPP_LABEL}
            </a>
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] text-muted">
            <button
              type="button"
              onClick={() => void toggleLike(lot)}
              className="flex items-center gap-1"
            >
              <TagIcon size={12} />
              {state.liked[lot.id] ? 'Salvo nos favoritos' : 'Salvar lote'}
            </button>
            <span className="flex items-center gap-1">
              <TruckIcon size={12} /> Frete combinado direto
            </span>
          </div>
        </div>

        <EngagementBar
          likes={likeCount(lot)}
          comments={commentCount(lot)}
          views={lot.views_count}
          liked={liked}
          onLike={() => void toggleLike(lot)}
          onComments={() => {
            document.getElementById('comentarios')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        <SponsorSlot slot="lot_detail_banner" />

        <section className="mt-4">
          <h2 className="text-[12.5px] font-semibold">Sobre o lote</h2>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{lot.description}</p>
          <div className="mt-2 flex gap-2 rounded-xl border border-line bg-surface-2 p-2.5">
            <ShieldIcon size={15} className="mt-0.5 shrink-0 text-muted" />
            <div>
              <p className="text-[10.5px] font-semibold">Sanidade &amp; documentação</p>
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{lot.health_notes}</p>
              <p className="mt-1 text-[9.5px] leading-relaxed text-faint">
                {lot.country_code === 'BR'
                  ? 'No Brasil: GTA, exames e laudos são emitidos e conferidos entre as partes/leiloeira.'
                  : 'No Paraguai: guias e trâmites do SENACSA são fechados entre as partes/consignatária.'}
              </p>
            </div>
          </div>
        </section>

        <section className="mt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[12.5px] font-semibold">Preço médio da praça</h2>
            <span className="text-[9.5px] text-faint">últimos 12 meses</span>
          </div>
          <div className="mt-1.5 rounded-xl border border-line p-2.5">
            {priceHistory.length ? (
              <PriceSparkline points={priceHistory} />
            ) : (
              <p className="py-3 text-center text-[10.5px] text-faint">
                Sem série histórica para {lot.state} • {lot.category_label}.
              </p>
            )}
            <p className="mt-1.5 text-[9px] leading-relaxed text-faint">
              Média estimada a partir dos lotes agregados. Não é cotação oficial de mercado.
            </p>
          </div>
        </section>

        <section id="comentarios" className="mt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[12.5px] font-semibold">Comentários</h2>
            <span className="text-[9.5px] text-faint">{comments.length} públicos</span>
          </div>
          <ul className="mt-1.5 space-y-2">
            {comments.map((comment) => (
              <li key={comment.id} className="rounded-xl border border-line p-2.5">
                <div className="flex items-center gap-1.5 text-[10.5px]">
                  <span className="font-semibold">{comment.author_name}</span>
                  <span className="rounded border border-line px-1 text-[8px] text-faint">
                    {comment.author_country}
                  </span>
                  <span className="ml-auto text-[9px] text-faint">
                    {timeAgo(comment.created_at)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed">{comment.body}</p>
              </li>
            ))}
            {comments.length === 0 ? (
              <li className="rounded-xl border border-dashed border-line p-3 text-center text-[10.5px] text-faint">
                Seja o primeiro a comentar neste lote.
              </li>
            ) : null}
          </ul>
          <div className="mt-2 flex items-end gap-2">
            <textarea
              value={commentBody}
              onChange={(event) => setCommentBody(event.target.value.slice(0, 480))}
              rows={2}
              placeholder="Pergunte sobre vídeo, frete ou documentação"
              className="field min-h-[44px] resize-none text-[11.5px]"
            />
            <button type="button" onClick={submitComment} className="btn-primary h-[42px] px-3">
              Enviar
            </button>
          </div>
          <p className="mt-1 text-[9px] text-faint">
            Filtro anti-spam ativo. Comentários com 3 denúncias são ocultados.
          </p>
        </section>

        <section className="mt-4 flex items-center gap-2.5 rounded-xl border border-line p-3">
          <Avatar
            name={seller?.name ?? lot.owner_name}
            country={lot.country_code}
            size={40}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold">{seller?.name ?? lot.owner_name}</p>
            <p className="text-[10px] text-muted">
              {seller?.type ?? 'produtor'} • {lot.city}/{lot.state}
              {seller?.is_verified ? ' • verificado' : ''}
            </p>
          </div>
          {isUsableWhatsApp(lot.whatsapp) ? (
            <button
              type="button"
              onClick={openWhatsApp}
              className="btn-secondary px-3 text-[10.5px]"
            >
              <WhatsAppIcon size={13} /> WhatsApp
            </button>
          ) : null}
          <button type="button" onClick={openChat} className="btn-secondary px-3 text-[10.5px]">
            Chat
          </button>
        </section>

        <div className="mt-4">
          <LegalNotice variant="detail" />
        </div>

        {similar.length ? (
          <section className="mt-4 pb-2">
            <h2 className="text-[12.5px] font-semibold">Lotes parecidos</h2>
            <div className="mt-1.5 space-y-1.5">
              {similar.map((item) => (
                <Link
                  key={item.id}
                  to={`/lote/${item.id}`}
                  className="flex items-center gap-2 rounded-xl border border-line bg-surface p-2"
                >
                  <MediaImage
                    src={item.media_urls[0]}
                    alt=""
                    loading="lazy"
                    className="h-11 w-14 rounded-lg object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-semibold">{item.title}</span>
                    <span className="block text-[9.5px] text-muted">
                      {item.city}/{item.state} • {item.quantity} cab.
                    </span>
                  </span>
                  <span className="shrink-0 text-[10.5px] font-semibold">
                    {formatMoney(item.price, item.currency)}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <BidSheet
        open={bidOpen}
        onClose={() => setBidOpen(false)}
        lot={lot}
        onChat={() => {
          setBidOpen(false);
          openChat();
        }}
      />
    </>
  );
}

function DetailTopBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="z-20 flex shrink-0 items-center gap-2 border-b border-line bg-app px-3 py-2.5 backdrop-blur">
      <button
        type="button"
        onClick={onBack}
        aria-label="Voltar"
        className="rounded-full border border-line p-1.5"
      >
        <ChevronLeftIcon size={16} />
      </button>
      <p className="text-[12.5px] font-semibold">{title}</p>
      <span className="ml-auto flex items-center gap-1 text-[9px] text-faint">
        <ShieldIcon size={12} /> Arroboi
      </span>
    </header>
  );
}

function DetailMetric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd className="text-[11.5px] font-medium leading-tight">{value}</dd>
    </div>
  );
}

function sexLabel(sex: 'macho' | 'femea' | 'misto'): string {
  if (sex === 'macho') return 'machos';
  if (sex === 'femea') return 'fêmeas';
  return 'misto';
}

function validLiveUrl(value?: string): string | null {
  const url = (value ?? '').trim();
  if (!/^https?:\/\//i.test(url)) return null;
  if (/example\.com|arroboi\.app\/anuncio/i.test(url)) return null;
  return url;
}

function BidSheet({
  open,
  onClose,
  lot,
  onChat,
}: {
  open: boolean;
  onClose: () => void;
  lot: Lot;
  onChat: () => void;
}) {
  const liveUrl = validLiveUrl(lot.live_url);
  const auctionHouse = lot.auction_house ?? 'leiloeira oficial';
  const status =
    lot.auction_status === 'live'
      ? 'Ao vivo'
      : lot.auction_status === 'closed'
        ? 'Encerrado'
        : 'Próximo';

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Transmissão e lances"
      subtitle={`${lot.title}${lot.lot_number ? ` • lote #${lot.lot_number}` : ''}`}
    >
      <div className="space-y-3">
        <p className="text-[11.5px] leading-relaxed text-muted">
          O Arroboi agrega a agenda e o chat do lote; não é casa de leilão e não recebe lances. O
          lance, o pagamento e o arremate são feitos diretamente na{' '}
          <strong className="text-ink">{auctionHouse}</strong>, com a transmissão e o regulamento
          oficiais.
        </p>

        <div className="rounded-xl border border-line bg-surface-2 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold">{auctionHouse}</p>
            <span className="rounded-full border border-line px-2 py-0.5 text-[9px] uppercase tracking-wide text-muted">
              {status}
            </span>
          </div>
          <p className="mt-1 text-[10px] leading-relaxed text-muted">
            {liveUrl
              ? 'A leiloeira informou a URL oficial desta transmissão. Confirme o regulamento, a comissão e a retirada antes de dar lance.'
              : 'A leiloeira ainda não informou a URL oficial desta transmissão. Fale com a leiloeira pelo WhatsApp ou chat para receber o link e as condições.'}
          </p>
        </div>

        {liveUrl ? (
          <a
            href={liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackLead('broadcast_click', { lotId: lot.id })}
            className="btn-primary w-full"
          >
            Abrir transmissão oficial
          </a>
        ) : (
          <div className="rounded-xl border border-dashed border-line px-3 py-2 text-center text-[10px] text-muted">
            Transmissão oficial não informada neste anúncio.
          </div>
        )}

        {isUsableWhatsApp(lot.whatsapp) ? (
          <button
            type="button"
            onClick={() => void openLotWhatsApp(lot)}
            className="btn-secondary w-full"
          >
            WhatsApp da leiloeira
          </button>
        ) : null}

        <button type="button" onClick={onChat} className="btn-secondary w-full">
          Tirar dúvida no chat do lote
        </button>
        <p className="text-[10px] leading-relaxed text-faint">
          Documentação sanitária (GTA/laudos no BR, guias/SENACSA no PY), frete e pagamento também
          são tratados com a leiloeira ou o vendedor. O Arroboi não intermedeia valores nem emite
          documentos.
        </p>
      </div>
    </Sheet>
  );
}
