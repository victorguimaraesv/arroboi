import type { ThemeMode } from './store';

export function applyTheme(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0A0A0A' : '#FAFAFA');
}

/** Registro único por carregamento (StrictMode/remontagem não duplica listeners). */
let registered = false;
const RELOAD_ONCE_KEY = 'arroboi.sw.reloaded';

export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (import.meta.env.DEV) return;
  if (registered) return;
  registered = true;

  /**
   * O deploy novo assume o controle na hora (`skipWaiting` + `clients.claim`).
   *
   * Recarregar no `controllerchange` **enquanto a tela está visível** causava o
   * "pisca" relatado no celular (app -> reload -> splash -> app). Agora:
   *  - primeira instalação não recarrega nada;
   *  - no máximo **um** reload por sessão (flag em `sessionStorage`);
   *  - o reload só acontece quando o app já está em segundo plano, então o
   *    usuário nunca vê a tela piscar.
   */
  const hadController = Boolean(navigator.serviceWorker.controller);
  const reloadWhenHidden = () => {
    if (document.visibilityState !== 'hidden') return;
    document.removeEventListener('visibilitychange', reloadWhenHidden);
    window.location.reload();
  };

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    try {
      if (window.sessionStorage.getItem(RELOAD_ONCE_KEY) === '1') return;
      window.sessionStorage.setItem(RELOAD_ONCE_KEY, '1');
    } catch {
      return; // storage indisponível: não recarrega (evita qualquer loop)
    }
    if (document.visibilityState === 'hidden') {
      window.location.reload();
      return;
    }
    document.addEventListener('visibilitychange', reloadWhenHidden);
  });

  const register = () => {
    navigator.serviceWorker
      .register('/service-worker.js')
      // Checa atualização já no boot; a troca é aplicada sem reload visível.
      .then((registration) => registration.update().catch(() => undefined))
      .catch(() => {
        /* SW falhou: app segue funcionando online */
      });
  };

  // Se o load já aconteceu (navegação rápida/reload), registra imediatamente.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

export function isOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine;
}

