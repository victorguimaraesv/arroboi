import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BrandMark } from '../components/Brand';
import { LegalNotice } from '../components/LegalNotice';
import { useToast } from '../components/Toast';
import {
  OFFICIAL_EMAIL,
  OFFICIAL_WHATSAPP_LABEL,
  OFFICIAL_WHATSAPP_MASKED,
  highlightMailtoUrl,
  highlightWhatsAppUrl,
  type ContactIntent,
} from '../lib/commercial';
import { trackLead } from '../lib/actions';
import { ChevronLeftIcon, ChevronRightIcon, CommentIcon, InfoIcon, TagIcon } from '../components/Icons';

const SEGMENTS = [
  { key: 'leiloeira', label: 'Leiloeira / consignatária' },
  { key: 'confinamento', label: 'Confinamento' },
  { key: 'frete', label: 'Frete / logística' },
  { key: 'nutricao mineral', label: 'Nutrição / saúde animal' },
  { key: 'fazenda', label: 'Fazenda / genética' },
];

const INTENTS: { key: ContactIntent; label: string; hint: string }[] = [
  { key: 'destaque', label: 'Destacar anúncio', hint: 'Sobe um lote/venda no feed' },
  { key: 'patrocinio', label: 'Ser patrocinador', hint: 'Marca fixa no feed e na agenda' },
  { key: 'suporte', label: 'Ajuda / outro assunto', hint: 'Dúvida sobre publicação' },
];

export default function Commercial() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const query = useMemo(() => new URLSearchParams(location.search), [location.search]);

  const presetLot = query.get('lot');
  const [intent, setIntent] = useState<ContactIntent>(
    query.get('intent') === 'patrocinio' ? 'patrocinio' : 'destaque',
  );
  const [name, setName] = useState('');
  const [segment, setSegment] = useState(
    SEGMENTS.find((item) => item.key === query.get('segmento'))?.key ?? SEGMENTS[0].key,
  );
  const [lotRef, setLotRef] = useState(presetLot ?? '');
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (value: string, label: string) => {
    void navigator.clipboard?.writeText(value);
    setCopied(label);
    toast.show(`${label} copiado.`);
  };

  const request = () => ({
    intent,
    lot: lotRef.trim() ? { id: lotRef.trim(), title: lotRef.trim() } : undefined,
    name: name.trim() || undefined,
    segment: intent === 'patrocinio' ? segment : undefined,
    note: note.trim() || undefined,
  });

  const openWhatsApp = () => {
    trackLead('commercial_interest', {});
    window.open(highlightWhatsAppUrl(request()), '_blank', 'noopener,noreferrer');
  };

  const openEmail = () => {
    trackLead('commercial_interest', {});
    window.open(highlightMailtoUrl(request()), '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <header className="flex shrink-0 items-center gap-2 border-b border-line bg-app px-3 py-2.5 backdrop-blur">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Voltar"
          className="rounded-full border border-line p-1.5"
        >
          <ChevronLeftIcon size={16} />
        </button>
        <BrandMark size={22} />
        <div>
          <p className="text-[12.5px] font-semibold">Comercial Arroboi</p>
          <p className="text-[9px] text-muted">Destaque e patrocínio direto com a equipe</p>
        </div>
      </header>

      <main className="scroll-area px-4">
        <section className="mt-3">
          <p className="text-[10px] uppercase tracking-[0.16em] text-faint">Publicação gratuita</p>
          <h1 className="text-[18px] font-bold tracking-tight">
            Publicar é grátis. Destaque a gente combina.
          </h1>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            Não existe plano, mensalidade nem cobrança automática. Vendas, leilões e comunicados
            são gratuitos. Se quiser destacar um anúncio ou patrocinar o Arroboi, fale direto com a
            equipe no WhatsApp ou por e-mail.
          </p>
        </section>

        <section className="card mt-3 p-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-line">
              <CommentIcon size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold">WhatsApp oficial</p>
              <p className="text-[10.5px] text-muted">
                {OFFICIAL_WHATSAPP_MASKED} • canal oficial, resposta em horário comercial
              </p>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <a
              href={highlightWhatsAppUrl({
                intent: 'patrocinio',
                segment,
                note: 'Vim pela página Comercial.',
              })}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackLead('commercial_interest', {})}
              className="btn-primary text-[10.5px]"
            >
              Abrir WhatsApp
            </a>
            <button
              type="button"
              onClick={() => copy(OFFICIAL_WHATSAPP_LABEL, 'WhatsApp')}
              className="btn-secondary text-[10.5px]"
            >
              Copiar número
            </button>
          </div>
          <div className="mt-2 flex items-center gap-2 rounded-xl border border-line px-2.5 py-2">
            <InfoIcon size={13} className="shrink-0 text-muted" />
            <p className="text-[9.5px] leading-relaxed text-muted">
              O link do WhatsApp é gerado automaticamente pelo botão. O número não fica exposto na
              tela — use <strong>Abrir WhatsApp</strong> ou <strong>Copiar número</strong>.
            </p>
          </div>
        </section>

        <section className="card mt-3 p-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-line">
              <TagIcon size={15} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold">E-mail oficial</p>
              <p className="truncate text-[10.5px] text-muted">{OFFICIAL_EMAIL}</p>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <a
              href={`mailto:${OFFICIAL_EMAIL}?subject=${encodeURIComponent('Destaque / Patrocínio - Arroboi')}`}
              onClick={() => trackLead('commercial_interest', {})}
              className="btn-primary text-[10.5px]"
            >
              Enviar e-mail
            </a>
            <button
              type="button"
              onClick={() => copy(OFFICIAL_EMAIL, 'E-mail')}
              className="btn-secondary text-[10.5px]"
            >
              Copiar e-mail
            </button>
          </div>
          <p className="mt-1.5 text-[9px] text-faint">
            Assunto sugerido: <strong>Destaque / Patrocínio - Arroboi</strong>
          </p>
        </section>

        <section className="card mt-3 space-y-2.5 p-3">
          <p className="text-[12px] font-semibold">Preparar mensagem</p>
          <p className="text-[9.5px] leading-relaxed text-muted">
            Preencha o essencial. A mensagem sai pronta no WhatsApp ou no e-mail, com o anúncio e o
            segmento.
          </p>

          <div>
            <span className="label mb-1 block">Assunto</span>
            <div className="grid grid-cols-3 gap-1.5">
              {INTENTS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setIntent(option.key)}
                  className={`rounded-lg border px-1.5 py-1.5 text-[9.5px] leading-tight ${
                    intent === option.key
                      ? 'border-transparent bg-invert font-semibold text-ink-invert'
                      : 'border-line text-muted'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="mt-1 text-[9px] text-faint">
              {INTENTS.find((item) => item.key === intent)?.hint}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="label mb-1 block">Nome / fazenda</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="field"
                placeholder="Como te chamamos"
              />
            </label>
            <label className="block">
              <span className="label mb-1 block">Anúncio (título ou ID)</span>
              <input
                value={lotRef}
                onChange={(event) => setLotRef(event.target.value)}
                className="field"
                placeholder="Opcional"
              />
            </label>
          </div>

          {intent === 'patrocinio' ? (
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
          ) : null}

          <label className="block">
            <span className="label mb-1 block">Observação (opcional)</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              className="field resize-none"
              placeholder="Praça, período e o que você quer destacar"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={openWhatsApp} className="btn-primary text-[10.5px]">
              WhatsApp <ChevronRightIcon size={11} />
            </button>
            <button type="button" onClick={openEmail} className="btn-secondary text-[10.5px]">
              E-mail <ChevronRightIcon size={11} />
            </button>
          </div>
          {copied ? (
            <p className="text-[9px] text-faint">{copied} copiado para a área de transferência.</p>
          ) : null}
        </section>

        <div className="mt-3">
          <LegalNotice variant="footer" />
        </div>
      </main>
    </>
  );
}