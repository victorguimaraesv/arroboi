import { useEffect, type ReactNode } from 'react';
import { XIcon } from './Icons';

export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  tall,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  tall?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 h-full w-full cursor-default"
        onClick={onClose}
      />
      <div
        className={`sheet-panel relative z-10 flex flex-col ${
          tall ? 'max-h-[88dvh]' : 'max-h-[78dvh]'
        }`}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold leading-tight">{title}</h2>
            {subtitle ? <p className="mt-1 text-[11.5px] text-muted">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-full border border-line p-1.5 text-muted"
          >
            <XIcon size={15} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto no-scrollbar">{children}</div>
      </div>
    </div>
  );
}
