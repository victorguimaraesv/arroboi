import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const outDir = path.resolve('public/media');
await mkdir(outDir, { recursive: true });

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cow(x, y, scale, tone, id) {
  const body = tone.body;
  const shade = tone.shade;
  const dark = tone.dark;
  return `
  <g transform="translate(${x} ${y}) scale(${scale})">
    <ellipse cx="0" cy="46" rx="62" ry="9" fill="#000" opacity="0.22" />
    <path d="M -54 2 C -57 -14 -48 -25 -34 -26 L 22 -27 C 36 -28 50 -20 52 -8 L 53 6 C 53 14 46 18 36 18 L -38 18 C -50 18 -56 12 -54 4 Z" fill="${body}" />
    <path d="M -34 -26 C -26 -32 -14 -33 -2 -32 L 14 -27 L -32 -24 Z" fill="${body}" />
    <path d="M -54 8 C -30 16 20 16 52 8 L 52 14 C 24 22 -28 22 -52 16 Z" fill="${shade}" />
    <path d="M 40 -24 C 50 -28 58 -22 59 -12 L 52 -6 L 40 -10 Z" fill="${body}" />
    <ellipse cx="63" cy="-12" rx="17" ry="13" fill="${body}" />
    <path d="M 73 -17 L 86 -14 C 91 -13 91 -6 86 -5 L 73 -4 Z" fill="${shade}" />
    <path d="M 82 -9 C 86 -8 89 -6 88 -4" stroke="${dark}" stroke-width="2" fill="none" stroke-linecap="round" />
    <circle cx="67" cy="-14" r="2.2" fill="${dark}" />
    <path d="M 60 -25 C 57 -33 51 -35 47 -32" stroke="${body}" stroke-width="6" fill="none" stroke-linecap="round" />
    <path d="M 58 -24 C 64 -31 70 -30 73 -26" stroke="${body}" stroke-width="5" fill="none" stroke-linecap="round" />
    <ellipse cx="46" cy="-22" rx="9" ry="5" fill="${shade}" opacity="0.95" />
    <rect x="-42" y="12" width="9" height="36" rx="4" fill="${shade}" />
    <rect x="-28" y="12" width="9" height="34" rx="4" fill="${body}" />
    <rect x="26" y="12" width="9" height="36" rx="4" fill="${shade}" />
    <rect x="40" y="12" width="9" height="34" rx="4" fill="${body}" />
    <path d="M -54 0 C -62 8 -63 22 -57 34" stroke="${shade}" stroke-width="4.5" fill="none" stroke-linecap="round" />
    <ellipse cx="-4" cy="6" rx="36" ry="10" fill="${shade}" opacity="0.4" id="g${id}" />
  </g>`;
}

function scene(seed) {
  const rnd = mulberry32(seed);
  const tones = [
    { body: '#f5f5f5', shade: '#d8d8d8', dark: '#3a3a3a' },
    { body: '#ededed', shade: '#c9c9c9', dark: '#333333' },
    { body: '#fbfbfb', shade: '#dedede', dark: '#404040' },
    { body: '#e2e2e2', shade: '#bcbcbc', dark: '#2f2f2f' },
  ];
  const rows = [
    { y: 462, scale: 0.6, count: 10, opacity: 0.55 },
    { y: 552, scale: 0.92, count: 7, opacity: 0.85 },
    { y: 700, scale: 1.42, count: 4, opacity: 1 },
  ];
  let id = 0;
  const herd = rows
    .map((row) => {
      const items = [];
      const step = 1180 / row.count;
      for (let i = 0; i < row.count; i += 1) {
        const x = step * i + step / 2 + (rnd() - 0.5) * 46;
        const y = row.y + (rnd() - 0.5) * 26;
        const s = row.scale * (0.9 + rnd() * 0.22);
        const tone = tones[Math.floor(rnd() * tones.length)];
        items.push(
          `<g opacity="${row.opacity}">${cow(x, y, s, tone, id++)}</g>`,
        );
      }
      return items.join('');
    })
    .join('');

  const trees = Array.from({ length: 16 }, () => {
    const x = rnd() * 1200;
    const r = 26 + rnd() * 46;
    return `<ellipse cx="${x.toFixed(0)}" cy="${(420 - rnd() * 18).toFixed(0)}" rx="${r.toFixed(0)}" ry="${(r * 0.52).toFixed(0)}" fill="#8f8f8f" opacity="0.55" />`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 750" width="1200" height="750">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#cfcfcf" />
      <stop offset="0.55" stop-color="#b9b9b9" />
      <stop offset="1" stop-color="#9c9c9c" />
    </linearGradient>
    <linearGradient id="field" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8e8e8e" />
      <stop offset="0.45" stop-color="#777777" />
      <stop offset="1" stop-color="#5b5b5b" />
    </linearGradient>
    <radialGradient id="vig" cx="0.5" cy="0.45" r="0.78">
      <stop offset="0.55" stop-color="#000" stop-opacity="0" />
      <stop offset="1" stop-color="#000" stop-opacity="0.45" />
    </radialGradient>
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
      <feComponentTransfer><feFuncA type="linear" slope="0.16" /></feComponentTransfer>
    </filter>
  </defs>
  <rect width="1200" height="750" fill="url(#sky)" />
  ${trees}
  <rect y="404" width="1200" height="346" fill="url(#field)" />
  <rect y="404" width="1200" height="10" fill="#6f6f6f" opacity="0.7" />
  <g stroke="#3f3f3f" stroke-width="7" opacity="0.75">
    <line x1="0" y1="360" x2="1200" y2="352" />
    <line x1="0" y1="392" x2="1200" y2="384" />
    <line x1="80" y1="300" x2="80" y2="430" />
    <line x1="360" y1="302" x2="360" y2="428" />
    <line x1="640" y1="304" x2="640" y2="426" />
    <line x1="920" y1="306" x2="920" y2="424" />
    <line x1="1180" y1="308" x2="1180" y2="422" />
  </g>
  ${herd}
  <rect width="1200" height="750" fill="url(#vig)" />
  <rect width="1200" height="750" filter="url(#grain)" opacity="0.5" />
</svg>`;
}

const files = {
  'herd-nelore-1.svg': 11,
  'herd-nelore-2.svg': 27,
  'herd-nelore-3.svg': 41,
  'herd-nelore-4.svg': 58,
  'herd-nelore-5.svg': 73,
  'herd-nelore-6.svg': 97,
};

for (const [file, seed] of Object.entries(files)) {
  await writeFile(path.join(outDir, file), scene(seed), 'utf8');
  console.log('generated', file);
}
