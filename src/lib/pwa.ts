import type { ThemeMode } from './store';

export function applyTheme(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0A0A0A' : '#FAFAFA');
}

export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (import.meta.env.DEV) return;

  /**
   * Um deploy novo assume o controle na hora (`skipWaiting` + `clients.claim`
   * no service worker). Recarregar uma única vez evita a aba instalada ficar
   * presa no bundle antigo — era o caso da tela com "Fazenda Demo" e
   * "voce@exemplo.com" depois da correção já publicada.
   */
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    window.location.reload();
  });

  const register = () => {
    navigator.serviceWorker.register('/service-worker.js').catch(() => {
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
