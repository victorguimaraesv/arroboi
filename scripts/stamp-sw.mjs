import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

/**
 * Troca `__BUILD_ID__` no service worker publicado por um identificador único do
 * build (`AAAAMMDD-HHmmss-<hash do index.html>`). Assim cada deploy muda o nome do
 * cache do shell e o anterior é descartado no `activate` — nenhum usuário fica
 * preso em bundle antigo por causa do cache versionado.
 *
 * Roda automaticamente no `postbuild` (depois do `vite build`, que copia `public/`).
 */
const SW_PATH = 'dist/service-worker.js';
const INDEX_PATH = 'dist/index.html';
const PLACEHOLDER = '__BUILD_ID__';

if (!existsSync(SW_PATH)) {
  console.warn(`[stamp-sw] ${SW_PATH} não encontrado — rode o build antes.`);
  process.exit(0);
}

const source = readFileSync(SW_PATH, 'utf8');
if (!source.includes(PLACEHOLDER)) {
  const current = /arroboi-shell-([\w.-]+)/.exec(source)?.[1] ?? 'desconhecido';
  console.log(`[stamp-sw] service worker já versionado (${current}) — nada a fazer.`);
  process.exit(0);
}

const indexHtml = existsSync(INDEX_PATH) ? readFileSync(INDEX_PATH) : Buffer.from('');
const hash = createHash('sha256').update(indexHtml).digest('hex').slice(0, 8);
const now = new Date();
const pad = (value) => String(value).padStart(2, '0');
const stamp =
  `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}` +
  `-${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`;
const buildId = `${stamp}-${hash}`;

writeFileSync(SW_PATH, source.split(PLACEHOLDER).join(buildId), 'utf8');
console.log(`[stamp-sw] service worker versionado: arroboi-shell-${buildId}`);
