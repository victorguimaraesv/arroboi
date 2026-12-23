import type { AppNotification } from '../types';
import { Sheet } from './Sheet';
import { clearNotifications, markNotificationsRead } from '../lib/actions';
import { timeAgo } from '../lib/format';
import { useNow } from '../hooks/useNow';

/**
 * Painel de notificações (bottom sheet em portal).
 * Tem X, fecha no backdrop/Esc/sino/aba, trava o scroll do feed e mantém a
 * própria lista com scroll interno — não empurra Assistente IA nem filtros.
 */
export function NotificationsSheet({
  open,
  onClose,
  notifications,
}: {
  open: boolean;
  onClose: () => void;
  notifications: AppNotification[];
}) {
  const unread = notifications.filter((notification) => !notification.read).length;
  const now = useNow();

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Notificações"
      subtitle={
        notifications.length
          ? `${notifications.length} no painel • ${unread} não ${unread === 1 ? 'lida' : 'lidas'}`
          : 'Leilões, mensagens e alertas de preço.'
      }
      // Altura máxima que nunca alcança o header e sobra o espaço da bottom nav
      // (os dois continuam acima do backdrop para o sino e as abas seguirem clicáveis).
      aboveChrome
      panelClassName="max-h-[calc(100dvh-236px)] pb-[calc(76px+env(safe-area-inset-bottom))]"
      footer={
        notifications.length ? (
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
            <button
              type="button"
              onClick={markNotificationsRead}
              disabled={unread === 0}
              className="text-[10.5px] font-medium underline underline-offset-2 disabled:opacity-40"
            >
              Marcar todas como lidas
            </button>
            <button
              type="button"
              onClick={clearNotifications}
              className="text-[10.5px] font-medium text-muted underline underline-offset-2"
            >
              Limpar
            </button>
          </div>
        ) : null
      }
    >
      <ul className="space-y-2">
        {notifications.length === 0 ? (
          <li className="rounded-xl border border-line p-4 text-center text-[12px] text-muted">
            Nenhuma notificação por aqui.
          </li>
        ) : null}
        {notifications.map((notification) => (
          <li
            key={notification.id}
            className={`rounded-xl border p-3 ${
              notification.read ? 'border-line' : 'border-line-strong bg-surface-2'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12.5px] font-semibold">{notification.title}</p>
              <span className="shrink-0 text-[10px] text-faint">
                {timeAgo(notification.created_at, now)}
              </span>
            </div>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{notification.body}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[10.5px] leading-relaxed text-faint">
        Notificações do Arroboi: leilões, mensagens e alertas de preço.
      </p>
    </Sheet>
  );
}
