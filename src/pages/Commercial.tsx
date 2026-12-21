import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandMark } from '../components/Brand';
import { SponsorSlot } from '../components/SponsorSlot';
import { LegalNotice } from '../components/LegalNotice';
import { PixCheckoutSheet } from '../components/PixCheckoutSheet';
import { useToast } from '../components/Toast';
import {
  COMMERCIAL_PLANS,
  FAZENDA_GUIMARAES,
  HOUSE_SLOTS,
  PRICING_PLANS,
  type PricePlan,
} from '../data/sponsors';
import { trackLead } from '../lib/actions';
import {
  COMMERCIAL_EMAIL,
  COMMERCIAL_WHATSAPP,
  commercialMailtoUrl,
  commercialWhatsAppUrl,
  sendCommercialInquiry,
  type CommercialInquiry,
} from '../lib/commercial';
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
  const requestedSegment = query.get('segmento');
  const [segment, setSegment] = useState(
    SEGMENTS.some((item) => item.key === requestedSegment) ? requestedSegment! : SEGMENTS[0].key,
  );
  const [company, setCompany] = useState('');
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [message, setMessage] = useState('');
  const [selectedPlan, setSelectedPlan] = useState(
    PRICING_PLANS.find((plan) => plan.id === query.get('plano'))?.name ?? PRICING_PLANS[1].name,
  );
  const [checkoutPlan, setCheckoutPlan] = useState<PricePlan | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [channels, setChannels] = useState({ whatsapp: false, email: false });

  const currentInquiry = (): CommercialInquiry => ({
    company: company.trim(),
    name: name.trim(),
    segment: SEGMENTS.find((item) => item.key === segment)?.label ?? segment,
    phone: whatsapp.trim(),
    plan: selectedPlan,
    message: message.trim(),
  });

  const copy = (value: string, label: string) => {
    void navigator.clipboard?.writeText(value);
    toast.show(`${label} copiado.`);
  };

  const send = () => {
    if (company.trim().length < 2 || name.trim().length < 2) {
      toast.show('Informe empresa e nome do contato.');
      return;
    }
    const payload = currentInquiry();
    trackLead('commercial_interest', {});
    window.open(commercialWhatsAppUrl(payload), '_blank', 'noopener,noreferrer');
    window.open(commercialMailtoUrl(payload), '_blank', 'noopener,noreferrer');
    void sendCommercialInquiry(payload).then((emailSent) => {
      setChannels({ whatsapp: true, email: emailSent });
    });
    setSubmitted(true);
    toast.show('WhatsApp e e-mail preparados com os dados do interesse.');
  };

  const selectPlan = (plan: PricePlan) => {
    setSelectedPlan(plan.name);
    if (plan.mode === 'free') {
      navigate('/anunciar');
      return;
    }
    if (plan.mode === 'pix') {
      setCheckoutPlan(plan);
      return;
    }
    document.getElementById('comercial-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  if (submitted) {
    const payload = currentInquiry();
    return (
      <>
        <CommercialTopBar onBack={() => navigate(-1)} />
        <main className="scroll-area px-4">
          <section className="card mt-4 p-4">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-line-strong">
              <TagIcon size={17} />
            </span>
            <h1 className="mt-2 text-center text-[15px] font-semibold">Contato preparado</h1>
            <p className="mt-1 text-center text-[11.5px] leading-relaxed text-muted">
              Abrimos WhatsApp e e-mail com todos os dados. Se o e-mail não abriu, use o botão
              abaixo ou copie o endereço.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a
                href={commercialWhatsAppUrl(payload)}
                target="_blank"
                rel="noreferrer"
                className="btn-primary text-[10.5px]"
              >
                Abrir WhatsApp
              </a>
              <a href={commercialMailtoUrl(payload)} className="btn-secondary text-[10.5px]">
                Abrir e-mail
              </a>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => copy(COMMERCIAL_WHATSAPP, 'WhatsApp')}
                className="btn-secondary text-[10px]"
              >
                Copiar número
              </button>
              <button
                type="button"
                onClick={() => copy(COMMERCIAL_EMAIL, 'E-mail')}
                className="btn-secondary text-[10px]"
              >
                Copiar e-mail
              </button>
            </div>
            <p className="mt-2 rounded-xl border border-line p-2 text-[9.5px] leading-relaxed text-muted">
              WhatsApp: <strong>{COMMERCIAL_WHATSAPP}</strong>
              <br />
              E-mail: <strong>{COMMERCIAL_EMAIL}</strong>
              <br />
              {channels.whatsapp ? 'WhatsApp disparado. ' : ''}
              {channels.email
                ? 'Edge Function de e-mail acionada.'
                : 'E-mail via cliente de e-mail (mailto).'}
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
          <p className="text-[10px] uppercase tracking-[0.16em] text-faint">Mídia kit e planos</p>
          <h1 className="text-[18px] font-bold tracking-tight">Anuncie no Arroboi</h1>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            Venda comum grátis, destaque de lote e kits para leiloeiras, confinamentos, frete,
            nutrição e marcas. Pix com liberação automática quando o backend está configurado.
          </p>
        </div>

        <section className="mt-3">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-faint">
            Exemplo de criativo
          </p>
          <SponsorSlot slot="feed_inline" creative={FAZENDA_GUIMARAES} />
        </section>

        <section className="card mt-3 overflow-hidden">
          <div className="border-b border-line px-3 py-2.5">
            <p className="text-[12px] font-semibold">Tabela de preços</p>
            <p className="mt-0.5 text-[9px] text-muted">
              Valores em BRL. Kits e destaques self-service usam checkout Pix.
            </p>
          </div>
          <div className="divide-y divide-line">
            {PRICING_PLANS.map((item) => (
              <div key={item.id} className="px-3 py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold leading-snug">{item.name}</p>
                    <p className="mt-0.5 text-[9px] text-muted">{item.cadence}</p>
                  </div>
                  <p className="shrink-0 text-[12px] font-bold">{item.priceLabel}</p>
                </div>
                <p className="mt-1 text-[9.5px] leading-relaxed text-muted">{item.summary}</p>
                <button
                  type="button"
                  onClick={() => selectPlan(item)}
                  className={`mt-1.5 text-[9.5px] font-semibold underline underline-offset-2 ${
                    item.mode === 'interest' ? 'text-muted' : 'text-ink'
                  }`}
                >
                  {item.cta} <ChevronRightIcon size={9} className="inline" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="card mt-3 p-3">
          <p className="text-[11px] font-semibold">Formatos de banner</p>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {COMMERCIAL_PLANS.map((item) => (
              <div key={item.id} className="rounded-lg border border-line px-2 py-1.5">
                <p className="text-[9.5px] font-semibold">{item.name}</p>
                <p className="mt-0.5 text-[8.5px] text-faint">{item.priceLabel}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="comercial-form" className="card mt-3 space-y-2.5 p-3">
          <p className="text-[12px] font-semibold">Falar com comercial</p>
          <p className="text-[9.5px] leading-relaxed text-muted">
            Ao enviar, abrimos WhatsApp e e-mail com empresa, contato, segmento, plano e mensagem.
            Você também pode copiar os canais abaixo.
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
              <span className="label mb-1 block">Telefone / WhatsApp</span>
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
            <span className="label mb-1 block">Plano de interesse</span>
            <select
              value={selectedPlan}
              onChange={(event) => setSelectedPlan(event.target.value)}
              className="field"
            >
              {PRICING_PLANS.map((item) => (
                <option key={item.id} value={item.name}>
                  {item.name} — {item.priceLabel}
                </option>
              ))}
            </select>
          </label>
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
            Enviar para WhatsApp e e-mail <ChevronRightIcon size={12} />
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => copy(COMMERCIAL_WHATSAPP, 'WhatsApp')}
              className="btn-secondary text-[9.5px]"
            >
              Copiar WhatsApp
            </button>
            <button
              type="button"
              onClick={() => copy(COMMERCIAL_EMAIL, 'E-mail')}
              className="btn-secondary text-[9.5px]"
            >
              Copiar e-mail
            </button>
          </div>
        </section>

        <div className="mt-3">
          <LegalNotice variant="footer" />
        </div>
      </main>

      <PixCheckoutSheet
        open={Boolean(checkoutPlan)}
        onClose={() => setCheckoutPlan(null)}
        plan={checkoutPlan}
      />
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

