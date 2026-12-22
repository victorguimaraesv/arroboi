/**
 * Evento global para fechar painéis suspensos (notificações) quando o usuário
 * troca de aba na bottom nav — inclusive ao tocar na aba que já está ativa,
 * caso em que a rota não muda e o Header não remonta.
 */
export const CLOSE_OVERLAYS_EVENT = 'arroboi:close-overlays';

export function closeOverlays(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(CLOSE_OVERLAYS_EVENT));
}

export function onCloseOverlays(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  window.addEventListener(CLOSE_OVERLAYS_EVENT, handler);
  return () => window.removeEventListener(CLOSE_OVERLAYS_EVENT, handler);
}
