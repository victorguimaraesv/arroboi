import type { SVGProps } from 'react';

/** Marca oficial: cabeça de Nelore integrada ao @ (monocromática, herda a cor do texto). */
export function NeloreMark({ size = 40, ...rest }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      role="img"
      aria-label="Arroboi"
      {...rest}
    >
      <circle cx="256" cy="256" r="150" fill="none" stroke="currentColor" strokeWidth="20" />
      <path
        d="M 366 336 C 402 344 416 364 407 388"
        stroke="currentColor"
        strokeWidth="20"
        strokeLinecap="round"
      />
      <g transform="translate(256 256) scale(1.05) translate(-256 -256)">
        <path d="M 216 204 C 194 196 174 178 166 154" stroke="currentColor" strokeWidth="25" strokeLinecap="round" />
        <path d="M 296 204 C 318 196 338 178 346 154" stroke="currentColor" strokeWidth="25" strokeLinecap="round" />
        <path
          d="M 212 252 C 187 246 162 252 150 265 C 143 274 151 283 165 283 C 185 283 202 270 213 260 Z"
          fill="currentColor"
        />
        <path
          d="M 300 252 C 325 246 350 252 362 265 C 369 274 361 283 347 283 C 327 283 310 270 299 260 Z"
          fill="currentColor"
        />
        <path
          d="M 256 172 C 234 172 218 180 212 196 C 206 210 206 226 212 240 C 205 254 204 274 211 288 C 217 302 226 314 236 322 C 242 327 248 329 256 329 C 264 329 270 327 276 322 C 286 314 295 302 301 288 C 308 274 307 254 300 240 C 306 226 306 210 300 196 C 294 180 278 172 256 172 Z"
          fill="currentColor"
        />
        <ellipse cx="228" cy="236" rx="9.5" ry="6" fill="var(--bg-app)" transform="rotate(-13 228 236)" />
        <ellipse cx="284" cy="236" rx="9.5" ry="6" fill="var(--bg-app)" transform="rotate(13 284 236)" />
        <path
          d="M 256 262 C 252 268 252 274 254 279"
          stroke="var(--bg-app)"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.85"
        />
        <ellipse cx="241" cy="298" rx="8" ry="6" fill="var(--bg-app)" transform="rotate(-16 241 298)" />
        <ellipse cx="271" cy="298" rx="8" ry="6" fill="var(--bg-app)" transform="rotate(16 271 298)" />
        <path
          d="M 241 315 C 250 318 262 318 271 315"
          stroke="var(--bg-app)"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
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
      <NeloreMark size={36} />
      <div className="leading-none">
        <div className="text-[19px] font-bold tracking-tight">Arroboi</div>
        <div className="mt-1 whitespace-nowrap text-[9px] tracking-wide text-muted">{subtitle}</div>
      </div>
    </div>
  );
}
