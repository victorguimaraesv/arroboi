import { useState } from 'react';
import type { Lot } from '../types';
import { lotTips } from '../lib/tips';
import { ChevronDownIcon, InfoIcon } from './Icons';

/**
 * Dicas práticas do lote. `compact` = uma linha por dica dentro do card do
 * feed (abre/fecha, sem navegar). `expanded` = cartões completos no detalhe,
 * com as perguntas sugeridas para a leiloeira/vendedor.
 */
export function LotTips({
  lot,
  variant = 'expanded',
}: {
  lot: Lot;
  variant?: 'compact' | 'expanded';
}) {
  const [open, setOpen] = useState(false);
  const tips = lotTips(lot);

  if (variant === 'compact') {
    return (
      <div className="border-t border-line px-3 py-1.5">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          className="flex w-full items-center gap-1.5 text-left text-[10px] font-medium text-muted"
        >
          <InfoIcon size={12} className="shrink-0" />
          <span className="flex-1">Dicas do lote</span>
          <ChevronDownIcon
            size={12}
            className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </button>
        {open ? (
          <ul className="mt-1.5 space-y-1">
            {tips.map((tip) => (
              <li key={tip.id} className="flex gap-1.5 text-[9.5px] leading-snug">
                <span className="w-[74px] shrink-0 font-semibold">{tip.title}</span>
                <span className="text-muted">{tip.short}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    );
  }

  return (
    <section className="mt-4" aria-label="Dicas do lote">
      <div className="flex items-center justify-between">
        <h2 className="text-[12.5px] font-semibold">Dicas antes de negociar</h2>
        <span className="text-[9.5px] text-faint">{tips.length} dicas</span>
      </div>
      <ul className="mt-1.5 space-y-2">
        {tips.map((tip) => (
          <li key={tip.id} className="rounded-xl border border-line p-2.5">
            <p className="text-[11px] font-semibold">{tip.title}</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{tip.body}</p>
            {tip.questions ? (
              <ul className="mt-1.5 space-y-1">
                {tip.questions.map((question) => (
                  <li
                    key={question}
                    className="flex gap-1.5 text-[10.5px] leading-snug text-ink"
                  >
                    <span aria-hidden="true" className="text-faint">
                      •
                    </span>
                    {question}
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
