/**
 * Gera TODOS os assets de marca a partir do arquivo oficial
 * brand/arroboi-logo-source.png (PNG quadrado, >= 512x512).
 *
 * Regras:
 *  - Nunca redesenha o símbolo: só redimensiona/inverte o próprio bitmap oficial.
 *  - A versão clara é o negativo de luminância do arquivo oficial (mesmos traços).
 *  - Gera PWA icons, apple-touch, favicon.png e favicon.ico (PNG embutido no ICO).
 */
import { copyFile, mkdir, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const brandDir = path.resolve('public/brand');
const masterDir = path.resolve('brand');
const master = path.join(masterDir, 'arroboi-logo-source.png');
const legacy = path.join(brandDir, 'arroboi-logo-dark.png');

await mkdir(masterDir, { recursive: true });

if (!existsSync(master)) {
  if (!existsSync(legacy)) {
    console.error(
      '✖ Arquivo oficial ausente: brand/arroboi-logo-source.png\n' +
        '  Coloque o PNG oficial (quadrado, >= 512x512) nesse caminho e rode novamente.',
    );
    process.exit(1);
  }
  // Primeira execução com o arquivo oficial salvo como -dark: preserva o master.
  await copyFile(legacy, master);
}

await mkdir(brandDir, { recursive: true });

const meta = await sharp(master).metadata();
if (!meta.width || !meta.height) throw new Error('não foi possível ler as dimensões do logo oficial');
if (meta.width !== meta.height) {
  throw new Error(`logo oficial precisa ser quadrado (recebido ${meta.width}x${meta.height})`);
}
if (meta.width < 512) console.warn(`⚠ logo oficial com ${meta.width}px; recomendado >= 512px`);

console.log(
  `fonte oficial: ${meta.width}x${meta.height} ${meta.format} (${(await stat(master)).size} bytes)`,
);

/**
 * Remove SOMENTE a matte externa (branca) do PNG oficial, tornando-a transparente.
 * Flood-fill a partir das bordas: nenhum traço do Nelore/@ é redesenhado ou alterado;
 * o branco interno (chifres, pelo, borda interna do tile) não é conectado à borda e fica intacto.
 */
async function stripExteriorMatte(input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const total = width * height;
  const matte = new Uint8Array(total);
  const stack = new Int32Array(total);
  let top = 0;

  const isLight = (index) => {
    const i = index * channels;
    const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    return luma >= 205;
  };

  const push = (index) => {
    if (!matte[index] && isLight(index)) {
      matte[index] = 1;
      stack[top++] = index;
    }
  };

  for (let x = 0; x < width; x++) {
    push(x);
    push((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    push(y * width);
    push(y * width + width - 1);
  }

  while (top > 0) {
    const index = stack[--top];
    const x = index % width;
    const y = (index - x) / width;
    if (x > 0) push(index - 1);
    if (x < width - 1) push(index + 1);
    if (y > 0) push(index - width);
    if (y < height - 1) push(index + width);
  }

  let removed = 0;
  for (let index = 0; index < total; index++) {
    if (matte[index]) {
      data[index * channels + 3] = 0;
      removed++;
    }
  }
  console.log(`matte externa removida: ${removed} px (${((removed / total) * 100).toFixed(1)}%)`);
  return sharp(data, { raw: { width, height, channels } }).png({ compressionLevel: 9 });
}

// 1) Variante escura: arte oficial com a matte externa transparente (sem redesenho).
await (await stripExteriorMatte(master)).toFile(path.join(brandDir, 'arroboi-logo-dark.png'));

// 2) Variante clara: negativo de luminância da arte oficial (mesmos traços, alpha preservado).
await sharp(path.join(brandDir, 'arroboi-logo-dark.png'))
  .negate({ alpha: false })
  .png({ compressionLevel: 9 })
  .toFile(path.join(brandDir, 'arroboi-logo-light.png'));

// 3) Ícones PWA: arte oficial (matte transparente) sobre o fundo do app.
const dark = path.join(brandDir, 'arroboi-logo-dark.png');
const square = [
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
];
for (const { file, size } of square) {
  await sharp(dark)
    .resize(size, size, { fit: 'contain' })
    .flatten({ background: '#0A0A0A' })
    .png({ compressionLevel: 9 })
    .toFile(path.join(brandDir, file));
  console.log('gerado', file);
}

// 4) Apple touch icon (fundo preto, sem transparência).
await sharp(dark)
  .resize(180, 180, { fit: 'contain' })
  .flatten({ background: '#0A0A0A' })
  .png({ compressionLevel: 9 })
  .toFile(path.join(brandDir, 'apple-touch-icon.png'));

// 5) Favicon PNG 32x32 na raiz de public/.
await sharp(dark)
  .resize(32, 32, { fit: 'contain' })
  .flatten({ background: '#0A0A0A' })
  .png({ compressionLevel: 9 })
  .toFile('public/favicon.png');

// 6) Maskable: mesma arte oficial reduzida a 80% (safe-zone) sobre fundo do tema.
const inner = Math.round(512 * 0.8);
const maskable = await sharp(dark).resize(inner, inner, { fit: 'contain' }).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 3, background: '#0A0A0A' } })
  .composite([{ input: maskable, gravity: 'center' }])
  .png({ compressionLevel: 9 })
  .toFile(path.join(brandDir, 'icon-maskable-512.png'));

// 7) favicon.ico com PNGs 16 e 32 embutidos (formato ICO).
const icoSizes = [16, 32];
const pngs = [];
for (const size of icoSizes) {
  pngs.push(
    await sharp(dark)
      .resize(size, size, { fit: 'contain' })
      .flatten({ background: '#0A0A0A' })
      .png()
      .toBuffer(),
  );
}
const headerSize = 6 + 16 * pngs.length;
const header = Buffer.alloc(headerSize);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(pngs.length, 4);
let offset = headerSize;
pngs.forEach((png, index) => {
  const entry = 6 + index * 16;
  const size = icoSizes[index];
  header.writeUInt8(size === 256 ? 0 : size, entry);
  header.writeUInt8(size === 256 ? 0 : size, entry + 1);
  header.writeUInt8(0, entry + 2);
  header.writeUInt8(0, entry + 3);
  header.writeUInt16LE(1, entry + 4);
  header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(png.length, entry + 8);
  header.writeUInt32LE(offset, entry + 12);
  offset += png.length;
});
await writeFile('public/favicon.ico', Buffer.concat([header, ...pngs]));

// 7) Se dist/ existe, mantém em sincronia sem esperar novo build.
if (existsSync('dist')) {
  await mkdir(path.join('dist', 'brand'), { recursive: true });
  for (const file of [
    'arroboi-logo-dark.png',
    'arroboi-logo-light.png',
    'icon-192.png',
    'icon-512.png',
    'icon-maskable-512.png',
    'apple-touch-icon.png',
  ]) {
    await copyFile(path.join(brandDir, file), path.join('dist', 'brand', file));
  }
  await copyFile('public/favicon.png', path.join('dist', 'favicon.png'));
  await copyFile('public/favicon.ico', path.join('dist', 'favicon.ico'));
  console.log('dist/ sincronizado com os assets de marca');
}

console.log('✔ assets de marca gerados a partir do arquivo oficial (sem SVG).');
