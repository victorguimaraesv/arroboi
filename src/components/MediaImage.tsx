import { useEffect, useState, type ImgHTMLAttributes } from 'react';

const DEFAULT_FALLBACK = '/media/fallback-gado.webp';

/** Estado antigo (localStorage/Supabase) pode ter os SVGs removidos; remapeia para fotos reais. */
const LEGACY_MEDIA: Record<string, string> = {
  '/media/herd-nelore-1.svg': '/media/nelore-bezerros-01.webp',
  '/media/herd-nelore-2.svg': '/media/nelore-lote-01.webp',
  '/media/herd-nelore-3.svg': '/media/nelore-vacas-02.webp',
  '/media/herd-nelore-4.svg': '/media/nelore-touro-01.webp',
  '/media/herd-nelore-5.svg': '/media/nelore-vacas-03.webp',
  '/media/herd-nelore-6.svg': '/media/bezerros-01.webp',
};

type MediaImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src?: string | null;
  fallback?: string;
};

/**
 * Foto de lote com carregamento preguiçoso e fallback local.
 * Se a URL falhar, tenta /media/fallback-gado.webp; se o fallback também falhar,
 * mostra um bloco neutro (nunca o ícone de imagem quebrada do navegador).
 */
export function MediaImage({
  src,
  alt = '',
  fallback = DEFAULT_FALLBACK,
  className = '',
  loading = 'lazy',
  ...rest
}: MediaImageProps) {
  const pick = (value?: string | null) => {
    const clean = value && value.trim() ? value : fallback;
    return LEGACY_MEDIA[clean] ?? clean;
  };
  const [current, setCurrent] = useState(() => pick(src));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCurrent(pick(src));
    setFailed(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, fallback]);

  if (failed) {
    return (
      <span
        role="img"
        aria-label={alt || 'Foto indisponível'}
        className={`flex items-center justify-center bg-surface-2 text-[10px] text-faint ${className}`}
      >
        Foto indisponível
      </span>
    );
  }

  return (
    <img
      {...rest}
      src={current}
      alt={alt}
      loading={loading}
      decoding="async"
      draggable={false}
      className={className}
      onError={() => {
        if (current !== fallback) setCurrent(fallback);
        else setFailed(true);
      }}
    />
  );
}
