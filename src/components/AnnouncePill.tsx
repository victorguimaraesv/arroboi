import { useNavigate } from 'react-router-dom';
import { PlusIcon } from './Icons';

export function AnnouncePill() {
  const navigate = useNavigate();
  return (
    <div className="relative z-30 px-3 pb-2">
      <button
        type="button"
        onClick={() => navigate('/anunciar')}
        className="flex w-full items-center justify-center gap-1.5 rounded-full bg-invert px-4 py-2.5 text-[11.5px] font-bold tracking-tight text-ink-invert shadow-float pressable"
      >
        <PlusIcon size={14} />
        ANUNCIAR MEU GADO (1 a 1000+ cab.) • GRÁTIS
      </button>
    </div>
  );
}
