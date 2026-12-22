import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { XIcon } from './Icons';

/**
 * Quantos sheets estão abertos agora. O lock de scroll só é liberado quando o
 * último fecha (evita destravar o feed por engano em fluxos com dois painéis).
 */
let openSheets = 0;

function lockPageScroll(): () => void {
  if (typeof document === 'undefined') return () => undefined;
  const root = document.documentElement;
  openSheets += 1;
  root.setAttribute('data-sheet-open', 'true');
  const previousBodyOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  return () => {
    openSheets = Math.max(0, openSheets - 1);
    if (openSheets > 0) return;
    root.removeAttribute('data-sheet-open');
    document.body.style.overflow = previousBodyOverflow;
  };
}

/**
 * Bottom sheet do app.
 *
 * Renderiza em portal no `document.body`: o Header usa `backdrop-blur`, e
 * `backdrop-filter` cria containing block para `position: fixed` — sem o portal
 * o painel ficava posicionado/recortado dentro do header (aparecia inline no
 * topo do feed em vez de sobrepor a tela).
 */
export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  tall,
  aboveChrome,
  panelClassName = '',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  tall?: boolean;
  /** Mantém header e bottom nav acima do backdrop (sino/abas continuam clicáveis). */
  aboveChrome?: boolean;
  /** Ajustes finos de layout do painel (ex.: altura máxima abaixo do header). */
  panelClassName?: string;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  // `onClose` costuma ser inline (nova função a cada render): guardar em ref
  // evita reexecutar o efeito (e o lock de scroll) a cada render.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onCloseRef.current();
    };
    document.addEventListener('keydown', onKey);
    const releaseScroll = lockPageScroll();
    const root = document.documentElement;
    if (aboveChrome) root.setAttribute('data-sheet-chrome', 'true');

    const active = document.activeElement;
    restoreFocusRef.current = active instanceof HTMLElement ? active : null;
    const focusTimer = window.setTimeout(() => panelRef.current?.focus(), 0);

    return () => {
      document.removeEventListener('keydown', onKey);
      window.clearTimeout(focusTimer);
      if (aboveChrome) root.removeAttribute('data-sheet-chrome');
      releaseScroll();
      restoreFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [open, aboveChrome]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Fechar"
        tabIndex={-1}
        className="absolute inset-0 h-full w-full cursor-default"
        onClick={() => onCloseRef.current()}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`sheet-panel relative z-10 flex flex-col outline-none ${
          tall ? 'max-h-[88dvh]' : 'max-h-[78dvh]'
        } ${panelClassName}`}
      >
        <div className="mx-auto mb-2 h-1 w-10 shrink-0 rounded-full bg-line-strong" aria-hidden />
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold leading-tight">{title}</h2>
            {subtitle ? <p className="mt-1 text-[11.5px] text-muted">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-muted"
          >
            <XIcon size={15} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain no-scrollbar">
          {children}
        </div>
        {footer ? <div className="shrink-0">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

