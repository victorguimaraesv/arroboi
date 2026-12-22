import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Header } from '../components/Header';
import { LocationSheet } from '../components/LocationSheet';
import { InstallSheet } from '../components/InstallSheet';
import { LegalNotice } from '../components/LegalNotice';
import { Avatar } from '../components/PriceSparkline';
import { BrandMark } from '../components/Brand';
import { CommercialSlots } from '../components/SponsorSlot';
import { useAppState } from '../hooks/useAppState';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { setTheme, trackLead } from '../lib/actions';
import { myGroups } from '../lib/actions';
import { locationSummary } from '../lib/geo';
import { formatDateTime, timeAgo } from '../lib/format';
import { supabaseStatusLabel } from '../lib/supabase';
import { store } from '../lib/store';
import { supportWhatsAppUrl } from '../lib/whatsapp';
import { OFFICIAL_EMAIL, OFFICIAL_WHATSAPP_MASKED, officialMailtoUrl } from '../lib/commercial';
import {
  AlertIcon,
  ChevronRightIcon,
  CommentIcon,
  DownloadIcon,
  HeartIcon,
  InfoIcon,
  MapPinIcon,
  MoonIcon,
  RefreshIcon,
  SunIcon,
  TagIcon,
  TruckIcon,
  UserIcon,
} from '../components/Icons';

export default function More() {
  const state = useAppState();
  const routerLocation = useLocation();
  const [locationOpen, setLocationOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const { canInstall, installed } = useInstallPrompt();
  const supportUrl = supportWhatsAppUrl();
  const showIngestion =
    new URLSearchParams(routerLocation.search).get('admin') === '1' ||
    (import.meta.env.VITE_SHOW_INGESTION as string | undefined) === 'true';

  useEffect(() => {
    if (showIngestion) void store.loadIngestionRuns();
  }, [showIngestion]);

  const myLots = state.lots.filter((lot) => lot.origin === 'usuario');
  const saved = state.lots.filter((lot) => state.liked[lot.id]);
  const unread = state.conversations.reduce((sum, conversation) => sum + conversation.unread, 0);

  const shortcuts = [
    { to: '/perfil', label: 'Meu perfil', hint: state.me.handle ? `@${state.me.handle}` : 'conta', Icon: UserIcon },
    {
      to: '/grupos',
      label: 'Grupos e comunidade',
      hint: `${myGroups().length} ${myGroups().length === 1 ? 'grupo' : 'grupos'} • fórum`,
      Icon: CommentIcon,
    },
    {
      to: '/perfil#publicacoes',
      label: 'Minhas publicações',
      hint: `${myLots.length + state.posts.filter((post) => post.author_profile_id === state.me.id).length} no feed`,
      Icon: TagIcon,
    },
    { to: '/salvos', label: 'Lotes salvos', hint: `${saved.length} ${saved.length === 1 ? 'favorito' : 'favoritos'}`, Icon: HeartIcon },
    {
      to: '/mensagens',
      label: 'Mensagens',
      hint: unread ? `${unread} não ${unread === 1 ? 'lida' : 'lidas'}` : 'chat por lote',
      Icon: CommentIcon,
    },
    {
      to: '/alertas',
      label: 'Alertas e favoritos',
      hint: `${state.alerts.filter((alert) => alert.is_active).length} ativos`,
      Icon: AlertIcon,
    },
    {
      to: '/noticias',
      label: 'Notícias do Agro',
      hint: 'mercado e genética',
      Icon: InfoIcon,
    },
    {
      to: '/comercial',
      label: 'Destaque e patrocínio',
      hint: 'contato direto, sem plano',
      Icon: TagIcon,
    },
  ];

  return (
    <>
      <Header onOpenLocation={() => setLocationOpen(true)} />

      <main className="scroll-area px-4">
        <section className="card mt-3 flex items-center gap-2.5 p-3">
          <Avatar name={state.me.name} country={state.me.country_code} size={42} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold">{state.me.name}</p>
            <p className="text-[10.5px] text-muted">
              {state.me.type} • {state.me.city}/{state.me.state} • {state.me.country_code}
            </p>
          </div>
          <Link to="/perfil" className="btn-secondary px-2.5 py-1.5 text-[10.5px]">
            Editar
          </Link>
        </section>

        <section className="card mt-3 p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] font-semibold">Aparência</p>
              <p className="text-[10px] text-muted">
                {state.theme === 'dark' ? 'Modo Escuro ativo' : 'Modo Claro ativo'}
              </p>
            </div>
            <div className="flex overflow-hidden rounded-full border border-line">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center gap-1 px-2.5 py-1.5 text-[10px] ${
                  state.theme === 'dark' ? 'bg-invert font-semibold text-ink-invert' : 'text-muted'
                }`}
                aria-pressed={state.theme === 'dark'}
              >
                <MoonIcon size={12} /> Escuro
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center gap-1 px-2.5 py-1.5 text-[10px] ${
                  state.theme === 'light' ? 'bg-invert font-semibold text-ink-invert' : 'text-muted'
                }`}
                aria-pressed={state.theme === 'light'}
              >
                <SunIcon size={12} /> Claro
              </button>
            </div>
          </div>
          <p className="mt-1.5 text-[9.5px] leading-relaxed text-faint">
            Preferência salva neste dispositivo. O padrão é o Modo Claro — o ícone de sol/lua no
            topo alterna na hora.
          </p>
        </section>

        <section className="card mt-3 p-3">
          <button
            type="button"
            onClick={() => setLocationOpen(true)}
            className="flex w-full items-center gap-2 text-left"
          >
            <MapPinIcon size={16} className="text-muted" />
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold">Praça e país padrão</p>
              <p className="truncate text-[10.5px] text-muted">{locationSummary(state.location)}</p>
            </div>
            <ChevronRightIcon size={14} className="text-muted" />
          </button>
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-[9px] text-muted">
            <span className="rounded-lg border border-line px-1.5 py-1">Cidade / IBGE</span>
            <span className="rounded-lg border border-line px-1.5 py-1">GPS sob demanda</span>
            <span className="rounded-lg border border-line px-1.5 py-1">BR + PY</span>
          </div>
        </section>

        <section className="card mt-3 divide-y divide-line overflow-hidden">
          {shortcuts.map(({ to, label, hint, Icon }) => (
            <Link key={to} to={to} className="flex items-center gap-2.5 px-3 py-2.5">
              <Icon size={16} className="text-muted" />
              <span className="flex-1 text-[12px] font-medium">{label}</span>
              <span className="text-[9.5px] text-faint">{hint}</span>
              <ChevronRightIcon size={13} className="text-faint" />
            </Link>
          ))}
        </section>

        <CommercialSlots />

        {supportUrl ? (
          <a
            href={supportUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackLead('whatsapp_click', {})}
            className="card mt-3 flex w-full items-center gap-2.5 p-3 text-left"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-line">
              <CommentIcon size={15} />
            </span>
            <span className="flex-1">
              <span className="block text-[12px] font-semibold">WhatsApp oficial</span>
              <span className="block text-[10px] text-muted">
                {OFFICIAL_WHATSAPP_MASKED} • canal oficial • anúncio, leilão ou destaque
              </span>
            </span>
            <ChevronRightIcon size={14} className="text-muted" />
          </a>
        ) : null}

        <a
          href={officialMailtoUrl()}
          onClick={() => trackLead('commercial_interest', {})}
          className="card mt-3 flex w-full items-center gap-2.5 p-3 text-left"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-line">
            <InfoIcon size={15} />
          </span>
          <span className="flex-1">
            <span className="block text-[12px] font-semibold">E-mail oficial</span>
            <span className="block text-[10px] text-muted">{OFFICIAL_EMAIL}</span>
          </span>
          <ChevronRightIcon size={14} className="text-muted" />
        </a>

        <section className="card mt-3 p-3">
          <p className="text-[12px] font-semibold">Dúvidas frequentes</p>
          <div className="mt-2 space-y-2">
            {[
              {
                q: 'Publicar é gratuito?',
                a: 'Sim. Venda de gado, leilão e comunicado são gratuitos, sem plano e sem comissão sobre a venda.',
              },
              {
                q: 'Como destaco um anúncio?',
                a: 'Fale com a equipe no WhatsApp oficial (canal direto no app) ou em arroboi.brasil@gmail.com. O destaque é combinado direto, sem cobrança no app.',
              },
              {
                q: 'O que acontece com leilão encerrado?',
                a: 'Sai da agenda principal e do feed; fica só no histórico de encerrados. Vendas diretas valem 60 dias.',
              },
              {
                q: 'Preciso de WhatsApp para anunciar?',
                a: 'Não. Sem número válido o anúncio usa o chat do app. Se informar, o link é normalizado para wa.me com DDI.',
              },
            ].map((item) => (
              <details key={item.q} className="rounded-xl border border-line px-2.5 py-2">
                <summary className="cursor-pointer text-[11px] font-medium">{item.q}</summary>
                <p className="mt-1 text-[10px] leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <button
          type="button"
          onClick={() => setInstallOpen(true)}
          className="card mt-3 flex w-full items-center gap-2.5 p-3 text-left"
        >
          <DownloadIcon size={16} className="text-muted" />
          <span className="flex-1">
            <span className="block text-[12px] font-semibold">Instalar App (PWA)</span>
            <span className="block text-[10px] text-muted">
              {installed
                ? 'App instalado neste dispositivo'
                : canInstall
                  ? 'Instalação disponível agora'
                  : 'Android, Chrome, Edge e guia para iOS'}
            </span>
          </span>
          <ChevronRightIcon size={14} className="text-muted" />
        </button>

        {showIngestion ? (
          <section className="card mt-3 p-3">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold">Painel de ingestão (admin)</p>
              <span className="rounded-full border border-line px-2 py-0.5 text-[9px] text-muted">
                {supabaseStatusLabel()}
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1 text-[10px] text-muted">
              <RefreshIcon size={11} />
              {state.remote ? 'Lendo Supabase/Postgres' : 'Sem conexão ao banco'}
            </p>
            <ul className="mt-2 space-y-1.5">
              {state.ingestionRuns.slice(0, 4).map((run) => (
                <li key={run.id} className="rounded-lg border border-line px-2 py-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="truncate font-mono text-[9.5px]">{run.connector_name}</span>
                    <span
                      className={`rounded px-1 text-[8.5px] uppercase ${
                        run.status === 'success'
                          ? 'border border-line text-muted'
                          : 'bg-invert text-ink-invert'
                      }`}
                    >
                      {run.status === 'success'
                        ? 'ok'
                        : run.status === 'partial'
                          ? 'parcial'
                          : run.status === 'failed'
                            ? 'falhou'
                            : 'rodando'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[9px] text-faint">
                    {run.country_code} • {run.items_found} encontrados • +{run.items_inserted} novos •{' '}
                    {run.items_updated} atualizados • {run.errors_count} erros
                  </p>
                  <p className="text-[8.5px] text-faint">
                    {run.finished_at ? timeAgo(run.finished_at) : 'em execução'} •{' '}
                    {formatDateTime(run.started_at)}
                  </p>
                </li>
              ))}
              {state.ingestionRuns.length === 0 ? (
                <li className="rounded-lg border border-dashed border-line px-2 py-2 text-[9.5px] text-muted">
                  Nenhuma execução visível. Este painel exige credencial de admin no Supabase.
                </li>
              ) : null}
            </ul>
            <p className="mt-2 text-[9px] leading-relaxed text-faint">
              Diagnóstico interno. Não aparece no fluxo do usuário; habilite apenas com ?admin=1 ou
              VITE_SHOW_INGESTION=true.
            </p>
          </section>
        ) : null}

        <p className="mt-3 pb-2 text-center text-[9px] text-faint">
          Leilões e mercado de gado no Brasil e no Paraguai. Negociação direta entre as partes.
        </p>

        <section className="card mt-3 p-3">
          <div className="flex items-center gap-2">
            <BrandMark size={26} />
            <div>
              <p className="text-[12px] font-semibold">Arroboi v1.0 (MVP)</p>
              <p className="text-[9.5px] text-muted">Leilões &amp; Mercado de Gado • BR/PY</p>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[9px] text-muted">
            <span className="flex items-center gap-1 rounded border border-line px-1.5 py-0.5">
              <TruckIcon size={10} /> Marketplace + agregador
            </span>
            <span className="flex items-center gap-1 rounded border border-line px-1.5 py-0.5">
              <InfoIcon size={10} /> Sem escrow
            </span>
          </div>
          <div className="mt-2">
            <LegalNotice variant="footer" />
          </div>
        </section>

        <p className="pt-1 text-center text-[9.5px] tracking-wide text-faint">
          Desenvolvido por Victor Guimarães
        </p>
        <p className="pb-2 text-center text-[9px] text-faint">
          Fotos: Pexels e Wikimedia Commons (CC BY 2.0) —{' '}
          <a
            href="/media/credits.html"
            target="_blank"
            rel="noopener noreferrer"
              className="underline decoration-line-strong underline-offset-2"
            >
              créditos
            </a>
          </p>
      </main>

      <LocationSheet open={locationOpen} onClose={() => setLocationOpen(false)} />
      <InstallSheet open={installOpen} onClose={() => setInstallOpen(false)} />
    </>
  );
}
