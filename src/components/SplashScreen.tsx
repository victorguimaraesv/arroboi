import { useEffect, useState } from 'react';

const SPLASH_KEY = 'arroboi.splash.v1';
const HOLD_MS = 1350;
const FADE_MS = 320;

/**
 * Decisão tomada uma única vez por carregamento de página.
 * `sessionStorage` evita repetir a splash ao trocar de aba/rota,
 * mas mantém a abertura em uma nova aba/sessão ou ao reabrir o PWA.
 */
let splashDecision: boolean | null = null;

function shouldShowSplash(): boolean {
  if (splashDecision !== null) return splashDecision;
  try {
    splashDecision = window.sessionStorage.getItem(SPLASH_KEY) !== '1';
  } catch {
    splashDecision = true;
  }
  return splashDecision;
}

export function SplashScreen() {
  const [visible, setVisible] = useState(shouldShowSplash);
  const [fading, setFading] = useState(false);
  const [src, setSrc] = useState('/brand/arroboi-logo.png');

  useEffect(() => {
    if (!visible) return undefined;
    try {
      window.sessionStorage.setItem(SPLASH_KEY, '1');
    } catch {
      /* modo privado: mostra apenas nesta navegação */
    }

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hold = reduceMotion ? 650 : HOLD_MS;
    const fade = reduceMotion ? 120 : FADE_MS;

    const fadeTimer = window.setTimeout(() => setFading(true), hold);
    const hideTimer = window.setTimeout(() => setVisible(false), hold + fade);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Abrindo o Arroboi"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-8 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      } transition-opacity ease-out`}
      style={{
        backgroundColor: 'var(--bg-app)',
        transitionDuration: `${FADE_MS}ms`,
      }}
    >
      <img
        src={src}
        alt="Arroboi — Nelore no @"
        width={168}
        height={168}
        className="h-[168px] w-[168px] rounded-[32px] border border-line shadow-float"
        onError={() => setSrc('/icons/icon-512.png')}
      />

      <p className="mt-7 max-w-[300px] text-center text-[14px] font-medium leading-relaxed text-ink">
        Arroboi — aqui você encontra o seu gado
      </p>

      <div className="absolute inset-x-0 bottom-0 pb-[calc(28px+env(safe-area-inset-bottom))] text-center">
        <p className="text-[10px] tracking-wide text-faint">Desenvolvido por Victor Guimarães</p>
      </div>
    </div>
  );
}
