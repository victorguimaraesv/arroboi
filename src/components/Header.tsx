import { useState, type ReactNode } from 'react';
import { BrandLockup } from './Brand';
import { BellIcon, ChevronDownIcon } from './Icons';
import { Sheet } from './Sheet';
import { useAppState } from '../hooks/useAppState';
import { useOnlinePresence } from '../hooks/useOnlinePresence';
import { markNotificationsRead } from '../lib/actions';
import { locationSummary } from '../lib/geo';
import { timeAgo } from '../lib/format';

export function OnlinePill() {
  const { onlineCount, connected } = useOnlinePresence();
  return (
    <div
      className="flex items-center gap-1 rounded-full border border-line px-1.5 py-[5px] text-[9px] font-medium text-muted"
      title={
        connected
          ? 'Pessoas online agora (Supabase Realtime Presence)'
          : 'Modo demo: sem Supabase conectado, não exibimos número de produção'
      }
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          connected ? 'bg-ink animate-live' : 'bg-faint'
        }`}
      />
      {connected ? `${onlineCount ?? 0}` : 'demo'}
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
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const unread = state.notifications.filter((notification) => !notification.read).length;

  return (
    <header className="relative z-20 shrink-0 border-b border-line bg-app px-4 pb-2.5 pt-3 backdrop-blur">
      <div className="flex items-center justify-between gap-2">
        <BrandLockup />

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen(true);
              markNotificationsRead();
            }}
            aria-label={`Notificações${unread ? ` (${unread} não lidas)` : ''}`}
            className="relative rounded-full border border-line p-2 text-ink"
          >
            <BellIcon size={16} />
            {unread > 0 ? (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-ink" />
            ) : null}
          </button>

          <OnlinePill />

          <button
            type="button"
            onClick={onOpenLocation}
            className="flex max-w-[150px] items-center gap-1 rounded-full border border-line px-2 py-[5px] text-[10px] font-medium text-ink"
            aria-label="Alterar praça e país"
          >
            <span className="truncate">{locationSummary(state.location)}</span>
            <ChevronDownIcon size={11} className="shrink-0 text-muted" />
          </button>
        </div>
      </div>

      {children}

      <Sheet
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        title="Notificações"
        subtitle="Leilões, mensagens e alertas de preço."
        tall
      >
        <ul className="space-y-2">
          {state.notifications.length === 0 ? (
            <li className="rounded-xl border border-line p-4 text-center text-[12px] text-muted">
              Nenhuma notificação por aqui.
            </li>
          ) : null}
          {state.notifications.map((notification) => (
            <li
              key={notification.id}
              className={`rounded-xl border p-3 ${
                notification.read ? 'border-line' : 'border-line-strong bg-surface-2'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12.5px] font-semibold">{notification.title}</p>
                <span className="text-[10px] text-faint">{timeAgo(notification.created_at)}</span>
              </div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{notification.body}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[10.5px] leading-relaxed text-faint">
          Notificações locais de demonstração. Com Supabase conectado, os alertas podem ser
          entregues pelo banco/realtime.
        </p>
      </Sheet>
    </header>
  );
}
