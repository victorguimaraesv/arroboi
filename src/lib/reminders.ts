import type { SellerPost } from '../types';
import { buildIcsEvent, downloadIcsFile } from './calendar';

/**
 * Lembretes locais de comunicados.
 *
 * Estratégia: tenta a Notification API; se o navegador bloquear (ou não existir),
 * cai no `.ics` do calendário. O lembrete fica salvo no aparelho e o app avisa
 * enquanto estiver aberto (o Arroboi é um PWA, sem push no servidor).
 */

export interface Reminder {
  id: string;
  postId: string;
  title: string;
  body: string;
  /** ISO do momento do aviso. */
  when: string;
  createdAt: string;
}

const STORAGE_KEY = 'arroboi.reminders.v1';
const CHECK_INTERVAL_MS = 30_000;

const uid = () => `rem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export function listReminders(): Reminder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Reminder[]) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item?.id && item?.when) : [];
  } catch {
    return [];
  }
}

function writeReminders(reminders: Reminder[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reminders.slice(-20)));
  } catch {
    /* quota cheia: mantém só em memória na sessão */
  }
}

export function saveReminder(reminder: Reminder): void {
  writeReminders([...listReminders().filter((item) => item.id !== reminder.id), reminder]);
}

export function removeReminder(id: string): void {
  writeReminders(listReminders().filter((item) => item.id !== id));
}

export type NotificationState = 'granted' | 'denied' | 'default' | 'unsupported';

export function notificationState(): NotificationState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission as NotificationState;
}

export async function requestNotificationPermission(): Promise<NotificationState> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission as NotificationState;
  try {
    return (await Notification.requestPermission()) as NotificationState;
  } catch {
    return 'denied';
  }
}

/** Mostra a notificação do sistema quando permitido; nunca lança. */
export function notifyNow(title: string, body: string): boolean {
  if (notificationState() !== 'granted') return false;
  try {
    new Notification(title, { body, icon: '/brand/icon-192.png', tag: 'arroboi-reminder' });
    return true;
  } catch {
    return false;
  }
}

/** Cria o lembrete e devolve o que a UI deve fazer (avisar ou baixar `.ics`). */
export interface ReminderResult {
  ok: boolean;
  mode: 'notification' | 'calendar' | 'failed';
  when: Date;
  message: string;
}

export async function createReminder(post: SellerPost, when: Date): Promise<ReminderResult> {
  const state = await requestNotificationPermission();
  const iso = when.toISOString();
  const timeLabel = when.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  if (state === 'granted') {
    saveReminder({
      id: uid(),
      postId: post.id,
      title: post.title,
      body: post.body.slice(0, 180),
      when: iso,
      createdAt: new Date().toISOString(),
    });
    return {
      ok: true,
      mode: 'notification',
      when,
      message: `Lembrete salvo para ${timeLabel}. O aviso aparece aqui no app enquanto o Arroboi estiver aberto.`,
    };
  }

  const downloaded = downloadIcsFile(
    `arroboi-lembrete-${post.id}.ics`,
    buildIcsEvent({
      uid: `post-${post.id}-${when.getTime()}`,
      title: `Arroboi • ${post.title}`,
      description: `${post.body}\n\n${post.author_name} • ${post.city}/${post.state}\nAberto em: https://arroboi.pages.dev/`,
      location: `${post.city}, ${post.state}`,
      start: when,
      durationMinutes: 30,
      alarmMinutes: 15,
    }),
  );

  if (!downloaded) {
    return {
      ok: false,
      mode: 'failed',
      when,
      message:
        'O navegador bloqueou notificações e o download do calendário. Libere as notificações nas configurações do site e tente de novo.',
    };
  }

  return {
    ok: true,
    mode: 'calendar',
    when,
    message:
      state === 'denied'
        ? 'Notificações bloqueadas neste navegador — baixamos o lembrete (.ics) para o seu calendário.'
        : 'Este navegador não tem notificações — baixamos o lembrete (.ics) para o seu calendário.',
  };
}

/**
 * Observa lembretes vencidos (enquanto o app está aberto). Devolve a função de
 * limpeza para o `useEffect`. `onFire` recebe o lembrete já removido da fila.
 */
export function startReminderWatcher(onFire: (reminder: Reminder) => void): () => void {
  if (typeof window === 'undefined') return () => undefined;

  const check = () => {
    const now = Date.now();
    const due = listReminders().filter((reminder) => Date.parse(reminder.when) <= now);
    if (!due.length) return;
    due.forEach((reminder) => {
      onFire(reminder);
      notifyNow('Arroboi • lembrete', reminder.title);
      removeReminder(reminder.id);
    });
  };

  check();
  const timer = window.setInterval(check, CHECK_INTERVAL_MS);
  return () => window.clearInterval(timer);
}
