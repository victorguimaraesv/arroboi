import type { SVGProps } from 'react';
import { useAppState } from '../hooks/useAppState';
import type { ThemeMode } from '../lib/store';

/**
 * Assets oficiais da marca (bitmap derivado do PNG oficial pelo `npm run brand`).
 * `dark` = emblema escuro (para fundo claro) · `light` = emblema branco (fundo escuro).
 * Nunca recriar em SVG.
 */
export const BRAND_LOGO = {
  dark: '/brand/arroboi-mark-dark.png',
  light: '/brand/arroboi-mark-light.png',
} as const;

/**
 * Cor do emblema para o tema atual. `invert` serve para superfícies que já são
 * invertidas (vitrine comercial): no claro a superfície é escura → emblema claro.
 */
export function brandMarkSrc(theme: ThemeMode, invert = false): string {
  const wantsLightMark = (theme === 'dark') !== invert;
  return BRAND_LOGO[wantsLightMark ? 'light' : 'dark'];
}

/** Símbolo oficial: Nelore dentro do @, sem caixa/moldura, só o bitmap. */
export function BrandMark({
  size = 40,
  className = '',
  tone = 'auto',
}: {
  size?: number;
  className?: string;
  /** `inverse` troca a cor do emblema para superfícies com contraste invertido. */
  tone?: 'auto' | 'inverse';
}) {
  const { theme } = useAppState();
  return (
    <img
      src={brandMarkSrc(theme, tone === 'inverse')}
      alt="Arroboi — Nelore no @"
      width={size}
      height={size}
      draggable={false}
      data-brand-mark={tone}
      className={`shrink-0 select-none object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

/** Ícone do Assistente: cabeça de Nelore falando (ondas sonoras discretas). */
export function AiBullIcon({ size = 22, ...rest }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label="Assistente Arroboi IA"
      {...rest}
    >
      <path d="M 11.2 6.4 C 10.2 3.4 11.8 1.6 14.4 1.4 C 12.9 2.9 12.8 4.8 13.6 6.3" />
      <path
        d="M 3.6 14.6 C 3.6 9.9 6.5 6.7 10.7 6.7 C 13 6.7 14.9 7.7 16.1 9.3 L 21.4 10.3 C 23.5 10.7 24.5 12.3 24.3 14 C 24.1 15.6 22.8 16.6 21 16.6 L 17.5 16.2 C 17 19 14.6 20.7 11.5 20.7 C 7 20.7 3.6 18.1 3.6 14.6 Z"
      />
      <path
        d="M 9.5 11.3 C 7.3 10.5 5.3 11.4 4.7 13 C 4.3 14.3 5.4 15.1 6.9 15.1 C 8.4 15.1 9.5 13.6 9.5 11.3 Z"
        fill="currentColor"
        stroke="none"
      />
      <circle cx="12.7" cy="11.1" r="0.95" fill="currentColor" stroke="none" />
      <circle cx="20.8" cy="13.3" r="0.9" fill="currentColor" stroke="none" />
      <path d="M 26.4 11.8 A 3.2 3.2 0 0 1 26.4 16.8" />
      <path d="M 28.4 9.9 A 5.8 5.8 0 0 1 28.4 18.7" />
      <path d="M 30.3 8.1 A 8.4 8.4 0 0 1 30.3 20.5" opacity="0.75" />
    </svg>
  );
}

export function BrandLockup({ subtitle = 'Leilões & Mercado de Gado' }: { subtitle?: string }) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <BrandMark size={40} />
      <div className="leading-none">
        <div className="text-[19px] font-bold tracking-tight">Arroboi</div>
        <div className="mt-1 whitespace-nowrap text-[9px] tracking-wide text-muted">{subtitle}</div>
      </div>
    </div>
  );
}
