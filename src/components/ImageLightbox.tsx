import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { XIcon } from './Icons';

/**
 * Lightbox de tela cheia para as fotos do chat direto.
 *
 * Renderiza em portal (mesma razão do `Sheet`: `backdrop-filter` do header cria
 * containing block para `position: fixed`) e fecha com clique, botão ou Esc.
 */
export function ImageLightbox({
  src,
  alt = 'Foto da conversa',
  onClose,
}: {
  src: string | null;
  alt?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!src) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [src, onClose]);

  if (!src || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-3"
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onClick={onClose}
    >
      <img
        src={src}
        alt={alt}
        className="max-h-full max-w-full rounded-xl object-contain"
        onClick={(event) => event.stopPropagation()}
      />
      <button
        type="button"
        onClick={onClose}
        aria-label="Fechar foto"
        className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white"
      >
        <XIcon size={18} />
      </button>
    </div>,
    document.body,
  );
}
