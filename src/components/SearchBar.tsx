import { useCallback } from 'react';
import { MicIcon, SearchIcon } from './Icons';
import { useSpeech } from '../hooks/useSpeech';

export function SearchBar({
  value,
  onChange,
  placeholder = 'Buscar lotes, leilões, raças, fazendas...',
  onSubmit,
  autoFocusMic,
  onListeningChange,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
  autoFocusMic?: boolean;
  onListeningChange?: (listening: boolean) => void;
}) {
  const handleTranscript = useCallback(
    (text: string) => {
      onChange(text);
      onSubmit?.();
    },
    [onChange, onSubmit],
  );
  const speech = useSpeech(handleTranscript);

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
      className="relative flex items-center"
    >
      <SearchIcon size={16} className="pointer-events-none absolute left-3 text-muted" />
      <input
        value={speech.listening && speech.interim ? speech.interim : value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={speech.listening ? 'Ouvindo...' : placeholder}
        aria-label="Buscar lotes, leilões, raças e fazendas"
        className="h-10 w-full rounded-full border border-line bg-surface pl-9 pr-11 text-[12.5px] outline-none placeholder:text-faint focus:border-line-strong"
      />
      <button
        type="button"
        onClick={() => {
          if (speech.listening) {
            speech.stop();
            onListeningChange?.(false);
            return;
          }
          if (autoFocusMic === false) return;
          speech.start();
          onListeningChange?.(true);
        }}
        aria-label={speech.listening ? 'Parar ditado' : 'Buscar por voz'}
        className={`absolute right-2 flex h-8 w-8 items-center justify-center rounded-full ${
          speech.listening ? 'bg-invert text-ink-invert' : 'text-muted'
        }`}
      >
        <MicIcon size={16} />
      </button>
      {speech.error ? (
        <p className="absolute -bottom-5 left-2 text-[10px] text-muted">{speech.error}</p>
      ) : null}
      {speech.listening ? (
        <span className="absolute -bottom-4 right-3 flex items-end gap-[2px]" aria-hidden="true">
          {[0, 1, 2, 3].map((index) => (
            <span
              key={index}
              className="h-2 w-[2px] origin-bottom animate-wave rounded-full bg-ink"
              style={{ animationDelay: `${index * 120}ms` }}
            />
          ))}
        </span>
      ) : null}
    </form>
  );
}
