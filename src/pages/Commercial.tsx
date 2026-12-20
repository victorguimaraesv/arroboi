import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandMark } from '../components/Brand';
import { SponsorSlot } from '../components/SponsorSlot';
import { LegalNotice } from '../components/LegalNotice';
import { useToast } from '../components/Toast';
import {
  BOOST_PLANS,
  COMMERCIAL_PLANS,
  FAZENDA_GUIMARAES,
  HOUSE_SLOTS,
  type SponsorSlot as SponsorSlotKind,
} from '../data/sponsors';
import { trackLead } from '../lib/actions';
import { supportWhatsAppUrl } from '../lib/whatsapp';
import { ChevronLeftIcon, ChevronRightIcon, TagIcon } from '../components/Icons';

const SEGMENTS = HOUSE_SLOTS.map((slot) => ({
  key: slot.category,
  label: slot.advertiser.replace(/^Sua |^Seu /, ''),
}));

export default function Commercial() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const query = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const requestedPlan = query.get('plano') as SponsorSlotKind | null;
  const requestedSegment = query.get('segmento');
  const [plan, setPlan] = useState<SponsorSlotKind>(
    COMMERCIAL_PLANS.some((item) => item.id === requestedPlan) ? requestedPlan! : 'feed_inline',
  );
  const [segment, setSegment] = useState(
    SEGMENTS.some((item) => item.key === requestedSegment) ? requestedSegment! : SEGMENTS[0].key,
  );
  const [company, setCompany] = useState('');
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const send = () => {
    if (company.trim().length < 2 || name.trim().length < 2) {
      toast.show('Informe empresa e nome do contato.');
      return;
    }
    trackLead('commercial_interest', {});
    const planName = COMMERCIAL_PLANS.find((item) => item.id === plan)?.name ?? plan;
    const note = message.trim() ? ` Mensagem: ${message.trim()}` : '';
    const phone = whatsapp.trim() ? ` WhatsApp: ${whatsapp.trim()}.` : '';
    const support = supportWhatsAppUrl(
      `Olá! Tenho interesse no Arroboi para ${company.trim()} (${SEGMENTS.find((item) => item.key === segment)?.label ?? segment}). Plano: ${planName}. Contato: ${name.trim()}.${phone}${note}`,
    );
    if (support) window.open(support, '_blank', 'noopener,noreferrer');
    setSubmitted(true);
    toast.show('Interesse registrado. Nenhuma cobrança foi feita.');
  };

  if (submitted) {
    return (
      <>
        <CommercialTopBar onBack={() => navigate(-1)} />
        <main className="scroll-area px-4">
          <section className="card mt-4 p-4 text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-line-strong">
              <TagIcon size={17} />
            </span>
            <h1 className="mt-2 text-[15px] font-semibold">Interesse registrado</h1>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              Recebemos seu interesse na pré-venda de visibilidade. O contato comercial usa o
              WhatsApp de suporte quando configurado; não há cobrança nem escrow dentro do app.
            </p>
            <Link to="/mais" className="btn-secondary mt-3 w-full text-[11.5px]">
              Voltar para Mais
            </Link>
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <CommercialTopBar onBack={() => navigate(-1)} />
      <main className="scroll-area px-4">
        <div className="mt-3">
          <p className="text-[10px] uppercase tracking-[0.16em] text-faint">Mídia kit</p>
          <h1 className="text-[18px] font-bold tracking-tight">Anuncie no Arroboi</h1>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            Slots de marca para leiloeiras, confinamentos, frete e nutrição mineral. O feed
            aceita no máximo 1 banner a cada 6 lotes e o usuário pode ocultar anúncios nesta
            sessão.
          </p>
        </div>

        <section className="mt-3">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-faint">
            Exemplo de criativo
          </p>
          <SponsorSlot slot="feed_inline" creative={FAZENDA_GUIMARAES} />
        </section>

        <section className="card mt-3 p-3">
          <p className="text-[12px] font-semibold">Formatos</p>
          <div className="mt-2 space-y-1.5">
            {COMMERCIAL_PLANS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPlan(item.id)}
                className={`flex w-full items-center gap-2 rounded-xl border p-2 text-left ${
                  plan === item.id ? 'border-ink bg-surface-2' : 'border-line'
                }`}
                aria-pressed={plan === item.id}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold">{item.name}</span>
                  <span className="mt-0.5 block text-[9.5px] leading-relaxed text-muted">
                    {item.description}
                  </span>
                </span>
                <span className="shrink-0 text-[9px] text-faint">{item.priceLabel}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="card mt-3 p-3">
          <p className="text-[12px] font-semibold">Planos de destaque para anunciantes</p>
          <div className="mt-2 space-y-1.5">
            {BOOST_PLANS.map((item) => (
              <div key={item.id} className="rounded-xl border border-line p-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold">{item.name}</p>
                  <span className="text-[9px] text-faint">{item.priceLabel}</span>
                </div>
                <p className="mt-0.5 text-[9.5px] leading-relaxed text-muted">{item.summary}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="card mt-3 space-y-2.5 p-3">
          <p className="text-[12px] font-semibold">Falar com comercial</p>
          <p className="text-[9.5px] leading-relaxed text-muted">
            Deixe o interesse para a pré-venda. Sem checkout, sem cobrança e sem intermediação de
            pagamento de lote.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="label mb-1 block">Empresa / fazenda</span>
              <input
                value={company}
                onChange={(event) => setCompany(event.target.value)}
                className="field"
                placeholder="Nome da empresa"
              />
            </label>
            <label className="block">
              <span className="label mb-1 block">Seu nome</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="field"
                placeholder="Contato"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="label mb-1 block">Segmento</span>
              <select
                value={segment}
                onChange={(event) => setSegment(event.target.value)}
                className="field"
              >
                {SEGMENTS.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label mb-1 block">WhatsApp</span>
              <input
                value={whatsapp}
                onChange={(event) => setWhatsapp(event.target.value)}
                className="field"
                inputMode="tel"
                placeholder="DDI + DDD + número"
              />
            </label>
          </div>
          <label className="block">
            <span className="label mb-1 block">Mensagem (opcional)</span>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={2}
              className="field resize-none"
              placeholder="Objetivo, praça e período de veiculação"
            />
          </label>
          <button type="button" onClick={send} className="btn-primary w-full text-[11.5px]">
            Registrar interesse <ChevronRightIcon size={12} />
          </button>
          <p className="text-[9px] leading-relaxed text-faint">
            {whatsapp.trim()
              ? 'O número informado fica apenas nesta sessão; o contato comercial usa o suporte configurado.'
              : 'Se o WhatsApp de suporte estiver configurado, o botão abre a conversa com os dados do interesse.'}
          </p>
        </section>

        <div className="mt-3">
          <LegalNotice variant="footer" />
        </div>
      </main>
    </>
  );
}

function CommercialTopBar({ onBack }: { onBack: () => void }) {
  return (
    <header className="flex shrink-0 items-center gap-2 border-b border-line bg-app px-3 py-2.5 backdrop-blur">
      <button
        type="button"
        onClick={onBack}
        aria-label="Voltar"
        className="rounded-full border border-line p-1.5"
      >
        <ChevronLeftIcon size={16} />
      </button>
      <BrandMark size={22} />
      <div>
        <p className="text-[12.5px] font-semibold">Comercial Arroboi</p>
        <p className="text-[9px] text-muted">Mídia kit e parcerias</p>
      </div>
    </header>
  );
}

