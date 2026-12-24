import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { BrandLockup } from './Brand';
import { BellIcon, ChevronDownIcon, MapPinIcon, MoonIcon, SunIcon } from './Icons';
import { NotificationsSheet } from './NotificationsSheet';
import { useAppState } from '../hooks/useAppState';
import { useOnlinePresence } from '../hooks/useOnlinePresence';
import { markNotificationsRead, toggleTheme } from '../lib/actions';
import { onCloseOverlays } from '../lib/overlayEvents';
import { locationSummary } from '../lib/geo';
import { isSupabaseConfigured } from '../lib/supabase';

export function OnlinePill() {
  const { onlineCount, connected } = useOnlinePresence();
  if (!connected) return null;
  return (
    <div
      className="flex items-center gap-1 rounded-full border border-line px-1.5 py-[5px] text-[9px] font-medium text-muted"
      title="Pessoas online agora"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-ink animate-live" />
      {onlineCount ?? 0}
    </div>
  );
}

export function Header({
  onOpenLocation,
  children,
}: {
  onOpenLocation: () => void;
  children?: ReactNode;
}) {
  const state = useAppState();
  const { pathname } = useLocation();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const unread = state.notifications.filter((notification) => !notification.read).length;
  // Selo `demo` explícito: fallback de banco vazio (diagnóstico), build sem
  // Supabase (catálogo local) ou prévia/staging populada com `database/seed.sql`
  // (raw_source_url em arroboi.example). Dado real de ingestão nunca recebe o selo.
  const demoCatalog =
    state.diagnostics.demoCatalog ||
    !isSupabaseConfigured ||
    state.lots.some((lot) => (lot.raw_source_url ?? '').includes('arroboi.example'));

  const closeNotifications = useCallback(() => {
    setNotificationsOpen(false);
    // Marca como lidas ao fechar: o destaque de "não lida" continua visível
    // enquanto o painel está aberto. `markNotificationsRead` é idempotente.
    markNotificationsRead();
  }, []);

  // Troca de rota (bottom nav, links, voltar) fecha o painel.
  useEffect(() => {
    setNotificationsOpen(false);
  }, [pathname]);

  // Tocar na aba que já está ativa não muda a rota: a bottom nav avisa aqui.
  useEffect(() => onCloseOverlays(() => setNotificationsOpen(false)), []);

  return (
    <header className="relative z-20 shrink-0 border-b border-line bg-app px-4 pb-2.5 pt-3 backdrop-blur">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <BrandLockup />
          {demoCatalog ? (
            <span
              className="shrink-0 rounded-full border border-dashed border-line-strong px-1.5 py-[2px] text-[8px] font-semibold uppercase tracking-wide text-muted"
              title="Catálogo de demonstração — não são anúncios reais"
            >
              demo
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              state.theme === 'dark'
                ? 'Ativar modo claro (tema claro é o padrão)'
                : 'Ativar modo escuro'
            }
            title={state.theme === 'dark' ? 'Mudar para o modo claro' : 'Mudar para o modo escuro'}
            data-theme-toggle={state.theme}
            className="flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full border border-line-strong bg-surface text-ink transition-colors hover:bg-surface-2 active:scale-95"
          >
            {state.theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
          </button>

          <button
            type="button"
            onClick={() => (notificationsOpen ? closeNotifications() : setNotificationsOpen(true))}
            aria-label={`Notificações${unread ? ` (${unread} não lidas)` : ''}`}
            aria-expanded={notificationsOpen}
            title={notificationsOpen ? 'Fechar notificações' : 'Abrir notificações'}
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-ink"
          >
            <BellIcon size={16} />
            {unread > 0 ? (
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-ink" />
            ) : null}
          </button>

          <OnlinePill />
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenLocation}
        className="mt-2 flex w-full items-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 py-2 text-[10.5px] font-medium text-ink"
        aria-label="Alterar praça e país"
        title={locationSummary(state.location)}
      >
        <MapPinIcon size={13} className="shrink-0 text-muted" />
        <span className="min-w-0 flex-1 truncate text-left">{locationSummary(state.location)}</span>
        <ChevronDownIcon size={12} className="shrink-0 text-muted" />
      </button>

      {children}

      <NotificationsSheet
        open={notificationsOpen}
        onClose={closeNotifications}
        notifications={state.notifications}
      />
    </header>
  );
}

