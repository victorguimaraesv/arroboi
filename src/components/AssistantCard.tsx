import { AiBullIcon } from './Brand';
import { MicIcon } from './Icons';
import type { LocationFilter } from '../types';

export function AssistantCard({
  location,
  listening,
  onAsk,
}: {
  location: LocationFilter;
  listening: boolean;
  onAsk: () => void;
}) {
  const scope =
    location.country === 'ALL'
      ? 'Brasil + Paraguai'
      : location.country === 'BR'
        ? 'Brasil'
        : 'Paraguai';

  return (
    <section className="card mt-3 p-3" aria-label="Assistente Arroboi IA">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-2 text-ink">
            <AiBullIcon size={20} />
          </span>
          <div>
            <h2 className="text-[13px] font-semibold leading-tight">Assistente Arroboi IA</h2>
            <p className="mt-0.5 text-[9.5px] text-muted">
              {scope} • praça {location.label}
            </p>
          </div>
        </div>
        <span className="flex items-center gap-1 rounded-full border border-line px-2 py-1 text-[9.5px] text-muted">
          <span
            className={`h-1.5 w-1.5 rounded-full bg-ink ${listening ? 'animate-live' : ''}`}
          />
          {listening ? 'Ouvindo...' : 'Online'}
        </span>
      </div>

      <p className="mt-2.5 text-[11.5px] leading-relaxed text-muted">
        “Encontre lotes de bezerros Nelore até 150 km daqui com frete estimado.”
      </p>

      <button
        type="button"
        onClick={onAsk}
        className="btn-primary mt-2.5 w-full py-2.5 text-[12px]"
      >
        <MicIcon size={15} />
        Perguntar por Áudio ou Texto
      </button>
    </section>
  );
}
