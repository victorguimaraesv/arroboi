import { useEffect, useRef, useState } from 'react';
import { Sheet } from './Sheet';
import { ImageIcon } from './Icons';

export type CropKind = 'avatar' | 'cover';

export const CROP_ASPECT: Record<CropKind, number> = { avatar: 1, cover: 3 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Editor de enquadramento antes do upload: arrastar para posicionar, zoom por
 * slider e prévia no formato final (círculo no avatar, retângulo na capa).
 * O recorte é aplicado no canvas — o arquivo enviado já sai no enquadramento.
 */
export function ImageCropSheet({
  open,
  file,
  kind,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  file: File | null;
  kind: CropKind;
  onCancel: () => void;
  onConfirm: (blob: Blob) => void;
}) {
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const frameRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const aspect = CROP_ASPECT[kind];
  const isAvatar = kind === 'avatar';

  useEffect(() => {
    if (!open || !file) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    setBitmap(null);
    setUrl(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setError('');

    void (async () => {
      try {
        const decoded = await createImageBitmap(file);
        if (cancelled) return;
        objectUrl = URL.createObjectURL(file);
        setBitmap(decoded);
        setUrl(objectUrl);
      } catch {
        if (!cancelled) setError('Não foi possível abrir esta imagem. Escolha outra foto.');
      }
    })();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [open, file]);

  useEffect(() => {
    if (!open) return;
    const measure = () => {
      const element = frameRef.current;
      if (!element) return;
      setBox({ width: element.clientWidth, height: element.clientHeight });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open, url]);

  const baseScale =
    bitmap && box.width && box.height
      ? Math.max(box.width / bitmap.width, box.height / bitmap.height)
      : 0;
  const scale = baseScale * zoom;
  const drawW = bitmap ? bitmap.width * scale : 0;
  const drawH = bitmap ? bitmap.height * scale : 0;
  const maxX = Math.max(0, (drawW - box.width) / 2);
  const maxY = Math.max(0, (drawH - box.height) / 2);
  const positionX = clamp(offset.x, -maxX, maxX);
  const positionY = clamp(offset.y, -maxY, maxY);
  const left = (box.width - drawW) / 2 + positionX;
  const top = (box.height - drawH) / 2 + positionY;

  const confirm = async () => {
    if (!bitmap || !box.width || !box.height) return;
    setBusy(true);
    setError('');
    try {
      const targetWidth = isAvatar ? 512 : 1200;
      const targetHeight = Math.round(targetWidth / aspect);
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('canvas');
      // Área visível do frame convertida para coordenadas da imagem original.
      const sx = -left / scale;
      const sy = -top / scale;
      const sw = box.width / scale;
      const sh = box.height / scale;
      context.fillStyle = '#0a0a0a';
      context.fillRect(0, 0, targetWidth, targetHeight);
      context.drawImage(bitmap, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.9),
      );
      if (!blob) throw new Error('blob');
      onConfirm(blob);
    } catch {
      setError('Não foi possível recortar a imagem. Tente outra foto.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onCancel}
      title={isAvatar ? 'Ajustar foto de perfil' : 'Ajustar capa do perfil'}
      subtitle="Arraste para posicionar e use o zoom para enquadrar"
      tall
    >
      <div className="space-y-3">
        <div
          ref={frameRef}
          className={`relative w-full touch-none select-none overflow-hidden bg-surface-2 ${
            isAvatar ? 'rounded-full' : 'rounded-2xl'
          }`}
          style={{ aspectRatio: String(aspect) }}
          onPointerDown={(event) => {
            if (!bitmap) return;
            event.currentTarget.setPointerCapture?.(event.pointerId);
            dragRef.current = {
              pointerId: event.pointerId,
              startX: event.clientX,
              startY: event.clientY,
              originX: positionX,
              originY: positionY,
            };
          }}
          onPointerMove={(event) => {
            const drag = dragRef.current;
            if (!drag || drag.pointerId !== event.pointerId) return;
            setOffset({
              x: clamp(drag.originX + (event.clientX - drag.startX), -maxX, maxX),
              y: clamp(drag.originY + (event.clientY - drag.startY), -maxY, maxY),
            });
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
          onPointerCancel={() => {
            dragRef.current = null;
          }}
          role="img"
          aria-label={isAvatar ? 'Prévia circular da foto de perfil' : 'Prévia retangular da capa'}
        >
          {url && bitmap ? (
            <img
              src={url}
              alt=""
              draggable={false}
              className="absolute max-w-none select-none"
              style={{ width: drawW, height: drawH, left, top }}
            />
          ) : (
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-[10px] text-faint">
              <ImageIcon size={18} />
              {error || 'Carregando imagem…'}
            </span>
          )}
          {isAvatar ? (
            <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/30" />
          ) : null}
        </div>

        <label className="block">
          <span className="label mb-1 block">Zoom</span>
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(event) => {
              const next = Number(event.target.value);
              setZoom(next);
              setOffset((current) => ({ x: current.x * 0.6, y: current.y * 0.6 }));
            }}
            className="w-full accent-current"
            aria-label="Zoom do recorte"
          />
        </label>

        {error ? <p className="text-[10px] text-muted">{error}</p> : null}

        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onCancel} className="btn-secondary text-[11px]">
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void confirm()}
            disabled={!bitmap || busy}
            className="btn-primary text-[11px] disabled:opacity-60"
          >
            {busy ? 'Recortando…' : 'Usar foto'}
          </button>
        </div>
        <p className="text-[9px] leading-relaxed text-faint">
          {isAvatar
            ? 'A prévia é circular, como no cabeçalho do perfil.'
            : 'A prévia é retangular, como no topo do perfil.'}{' '}
          A imagem é comprimida no aparelho antes de subir.
        </p>
      </div>
    </Sheet>
  );
}
