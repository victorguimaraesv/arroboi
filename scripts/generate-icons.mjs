import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(process.cwd());
const iconsDir = path.join(root, 'public', 'icons');
await mkdir(iconsDir, { recursive: true });

const markSvg = await readFile(path.join(iconsDir, 'arroboi-mark.svg'), 'utf8');
const inner = markSvg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

const appIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" rx="112" fill="#0A0A0A"/>
  <rect x="33" y="33" width="446" height="446" rx="88" fill="none" stroke="#FFFFFF" stroke-width="5"/>
  ${inner}
</svg>`;

const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#0A0A0A"/>
  <g transform="translate(256 256) scale(0.74) translate(-256 -256)">${inner}</g>
</svg>`;

await writeFile(path.join(iconsDir, 'app-icon.svg'), appIcon, 'utf8');

const jobs = [
  { file: 'icon-192.png', size: 192, svg: appIcon },
  { file: 'icon-512.png', size: 512, svg: appIcon },
  { file: 'apple-touch-icon.png', size: 180, svg: appIcon },
  { file: 'favicon-32.png', size: 32, svg: appIcon },
  { file: 'maskable-512.png', size: 512, svg: maskable },
];

for (const job of jobs) {
  await sharp(Buffer.from(job.svg))
    .resize(job.size, job.size, { fit: 'contain' })
    .png({ compressionLevel: 9 })
    .toFile(path.join(iconsDir, job.file));
  console.log('generated', job.file);
}

const invert = (svg) =>
  svg.replace(/#(FFFFFF|0A0A0A)/gi, (m) =>
    m.toUpperCase() === '#FFFFFF' ? '#0A0A0A' : '#FAFAFA',
  );

// Preview composto (claro/escuro) para inspeção visual no desenvolvimento.
const preview = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 512" width="1024" height="512">
  <rect width="512" height="512" fill="#0A0A0A"/>
  <rect x="512" width="512" height="512" fill="#FAFAFA"/>
  <g>${inner}</g>
  <g transform="translate(512 0)">${invert(inner)}</g>
</svg>`;
await sharp(Buffer.from(preview)).png().toFile(path.join(root, 'scripts', '_icon-preview.png'));
console.log('generated scripts/_icon-preview.png');
