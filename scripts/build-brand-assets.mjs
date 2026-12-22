/**
 * Gera TODOS os assets de marca a partir do arquivo oficial
 * brand/arroboi-logo-source.png (PNG quadrado, >= 512x512).
 *
 * Regras:
 *  - Nunca redesenha o símbolo: só deriva do bitmap oficial (máscara de luminância).
 *  - O arquivo oficial é um tile escuro com o Nelore/@ recortado em branco. Aqui o
 *    tile/moldura é descartado: o "mark" sai sem caixa, com fundo transparente, em
 *    duas cores (clara e escura) para os dois temas.
 *  - Ícones PWA: fundo sólido #0A0A0A, emblema centrado com margem segura, SEM
 *    cantos arredondados ou molduras embutidas (o SO aplica a própria máscara).
 *  - favicon.png/favicon.ico derivados do mesmo mark.
 */
import { copyFile, mkdir, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const brandDir = path.resolve('public/brand');
const masterDir = path.resolve('brand');
const master = path.join(masterDir, 'arroboi-logo-source.png');
const legacy = path.join(brandDir, 'arroboi-logo-dark.png');

const ICON_BG = '#0A0A0A';
/** Escala do emblema dentro do ícone (margem segura para qualquer máscara do SO). */
const ICON_SCALE = 0.78;
const MASKABLE_SCALE = 0.62;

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
  return sharp(data, { raw: { width, height, channels } }).png({ compressionLevel: 9 }).toBuffer();
}

/**
 * Deriva o emblema (sem tile) da arte oficial: máscara de luminância do recorte
 * branco, limitada ao círculo do @ para descartar o anel/moldura do tile.
 * Nada é redesenhado — só alpha + cor.
 */
async function extractMark(tileBuffer) {
  const { data, info } = await sharp(tileBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;

  const mask = new Uint8Array(width * height);
  const edge = Math.round(width * 0.12);
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels;
      if (data[i + 3] < 20) continue; // fora do tile
      const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      // tile ~#0A0A0A (luma 10), emblema branco: faixa 55..200 limpa ruído/AA.
      const value = Math.max(0, Math.min(255, Math.round(((luma - 55) / (200 - 55)) * 255)));
      mask[y * width + x] = value;
      const inset = x > edge && y > edge && x < width - edge && y < height - edge;
      if (inset && value > 200) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) throw new Error('não encontrei o emblema no arquivo oficial');

  // O @ é circular: corta o que estiver fora do círculo (anel do tile nos cantos).
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const radius = (Math.max(maxX - minX, maxY - minY) / 2) * 1.04;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      if (!mask[index]) continue;
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy > radius * radius) mask[index] = 0;
    }
  }

  const pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.04);
  const left = Math.max(0, Math.floor(cx - radius) - pad);
  const top = Math.max(0, Math.floor(cy - radius) - pad);
  const size = Math.min(width - left, height - top, Math.ceil(radius * 2) + pad * 2);

  const renderAt = async (color, outputSize) => {
    const rgba = Buffer.alloc(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const source = (top + y) * width + (left + x);
        const target = (y * size + x) * 4;
        rgba[target] = color[0];
        rgba[target + 1] = color[1];
        rgba[target + 2] = color[2];
        rgba[target + 3] = mask[source] ?? 0;
      }
    }
    return sharp(rgba, { raw: { width: size, height: size, channels: 4 } })
      .resize(outputSize, outputSize, { fit: 'contain' })
      .png({ compressionLevel: 9 })
      .toBuffer();
  };

  return { renderAt, size };
}

// 1) Tile oficial com a matte externa transparente (base da máscara).
const tileBuffer = await stripExteriorMatte(master);
const mark = await extractMark(tileBuffer);
const MARK_SIZE = 640;
console.log(`emblema isolado: ${mark.size}x${mark.size}px (sem tile/moldura)`);

// 2) Marks transparentes: claro (para fundo escuro) e escuro (para fundo claro).
const markLight = await mark.renderAt([255, 255, 255], MARK_SIZE);
const markDark = await mark.renderAt([10, 10, 10], MARK_SIZE);
await writeFile(path.join(brandDir, 'arroboi-mark-light.png'), markLight);
await writeFile(path.join(brandDir, 'arroboi-mark-dark.png'), markDark);
console.log('gerado arroboi-mark-light.png / arroboi-mark-dark.png');

/** Emblema branco centralizado em fundo sólido, sem cantos arredondados. */
async function renderIcon(size, scale, file) {
  const inner = Math.max(8, Math.round(size * scale));
  const art = await sharp(markLight).resize(inner, inner, { fit: 'contain' }).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 3, background: ICON_BG } })
    .composite([{ input: art, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile(file);
  console.log(`gerado ${path.basename(file)} ${size}x${size} (fundo ${ICON_BG}, sem moldura)`);
}

// 3) Ícones PWA / Apple touch (fundo sólido, margem segura).
await renderIcon(192, ICON_SCALE, path.join(brandDir, 'icon-192.png'));
await renderIcon(512, ICON_SCALE, path.join(brandDir, 'icon-512.png'));
await renderIcon(512, MASKABLE_SCALE, path.join(brandDir, 'icon-maskable-512.png'));
await renderIcon(180, ICON_SCALE, path.join(brandDir, 'apple-touch-icon.png'));

// 4) Favicon PNG 32x32 na raiz de public/.
await renderIcon(32, 0.86, 'public/favicon.png');

// 5) favicon.ico com PNGs 16 e 32 embutidos (formato ICO), a partir do mark.
const icoSizes = [16, 32];
const pngs = [];
for (const size of icoSizes) {
  const inner = Math.max(8, Math.round(size * 0.86));
  const art = await sharp(markLight).resize(inner, inner, { fit: 'contain' }).png().toBuffer();
  pngs.push(
    await sharp({ create: { width: size, height: size, channels: 3, background: ICON_BG } })
      .composite([{ input: art, gravity: 'center' }])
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
    'arroboi-mark-dark.png',
    'arroboi-mark-light.png',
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
