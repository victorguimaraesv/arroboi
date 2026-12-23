/*
 * Captura as telas reais do PWA (https://arroboi.pages.dev) para o showcase.
 * - viewport 430×932 @ dsf 3 (1290×2796) — nítido dentro da tela do celular do palco
 * - esconde os slots de publicidade (o banner antigo da Fazenda Guimarães não entra no vídeo)
 * - grava captures/app/*.png + captures/app/manifest.json (com o alvo do "toque" de cada cena)
 */
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';

const EXE = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const SITE = 'https://arroboi.pages.dev';
const OUT = 'captures/app';
const W = 430;
const H = 932;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const CLEAN_CSS = `
  aside[data-sponsor-slot] { display: none !important; }
  [aria-label^="Publicidade"] { display: none !important; }
  .sponsor-house-grid, .sponsor-monogram { display: none !important; }
`;

const browser = await chromium.launch({
  executablePath: EXE,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars']
});
const context = await browser.newContext({
  viewport: { width: W, height: H },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  locale: 'pt-BR',
  timezoneId: 'America/Campo_Grande',
  colorScheme: 'dark',
  reducedMotion: 'reduce'
});
const page = await context.newPage();

// nada de abrir WhatsApp/leiloeira de verdade durante a captura
await context.route('**/*', (route) => {
  const url = route.request().url();
  if (/wa\.me|api\.whatsapp\.com|whatsapp:\/\//i.test(url)) return route.abort();
  return route.continue();
});
page.on('popup', (popup) => popup.close().catch(() => {}));

const manifest = [];
const sleep = (ms) => page.waitForTimeout(ms);

async function imagesReady() {
  await page
    .evaluate(
      () =>
        Promise.race([
          Promise.all(
            [...document.images].map((img) =>
              img.complete
                ? Promise.resolve()
                : new Promise((done) => {
                    img.addEventListener('load', done, { once: true });
                    img.addEventListener('error', done, { once: true });
                  })
            )
          ),
          new Promise((done) => setTimeout(done, 3000))
        ])
    )
    .catch(() => {});
}

async function boot(path = '/') {
  await page.goto(`${SITE}${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#root', { state: 'attached', timeout: 30000 });
  await page.addStyleTag({ content: CLEAN_CSS }).catch(() => {});
  await sleep(2200);
  await page.waitForLoadState('networkidle').catch(() => {});
  await imagesReady();
}

async function scrollToTopOf(selector, text, offset = 120) {
  const found = await page.evaluate(
    ({ selector, text, offset }) => {
      const box = document.querySelector('.scroll-area');
      if (!box) return null;
      const rx = text ? new RegExp(text, 'i') : null;
      const el = [...document.querySelectorAll(selector)].find((node) => !rx || rx.test(node.textContent || ''));
      if (!el) return null;
      const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
      box.scrollTop = Math.max(0, top - offset);
      return { y: box.scrollTop, max: box.scrollHeight - box.clientHeight };
    },
    { selector, text, offset }
  );
  await sleep(700);
  await imagesReady();
  await sleep(250);
  return found;
}

async function scrollBy(delta) {
  await page.evaluate((d) => {
    const box = document.querySelector('.scroll-area');
    if (box) box.scrollTop += d;
  }, delta);
  await sleep(500);
  await imagesReady();
  await sleep(200);
}

async function boxOf(selector, text, nth = 0) {
  return page.evaluate(
    ({ selector, text, nth }) => {
      const rx = text ? new RegExp(text, 'i') : null;
      const nodes = [...document.querySelectorAll(selector)].filter((el) => !rx || rx.test(el.textContent || ''));
      const el = nodes[nth];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return null;
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height };
    },
    { selector, text, nth }
  );
}

async function tap(selector, text, nth = 0) {
  const box = await boxOf(selector, text, nth);
  if (!box) return null;
  await page.mouse.click(box.x, box.y);
  await sleep(650);
  return box;
}

async function shot(name, extra = {}) {
  const file = `${OUT}/${name}.png`;
  await page.screenshot({ path: file, clip: { x: 0, y: 0, width: W, height: H } });
  const tapPoint = extra.tap ? { nx: +(extra.tap.x / W).toFixed(4), ny: +(extra.tap.y / H).toFixed(4) } : null;
  manifest.push({ name, file, tap: tapPoint, note: extra.note ?? '' });
  console.log(`  ✓ ${name}`);
}


// ── 1. Feed BR: leilão ao vivo com lance em reais ───────────────────────────
await boot('/');
await scrollToTopOf('article', 'AO VIVO', 200);
await shot('feed-br', { note: 'feed, lote BR ao vivo, R$/cab.' });

// ── 2. Feed PY: moeda local + ≈BRL ──────────────────────────────────────────
await boot('/');
const py = await scrollToTopOf('article', 'Estancia San José', 180);
if (!py) await scrollBy(2600);
await shot('feed-py', { note: 'lote PY, US$ e ≈R$ no total' });

// ── 3. Genética em destaque ─────────────────────────────────────────────────
await boot('/');
await scrollToTopOf('p', 'Genética em destaque', 300);
await shot('genetica', { note: 'touros, matrizes e sêmen' });

// ── 4. Leite + botão WhatsApp no lote ───────────────────────────────────────
await boot('/');
const milk = await scrollToTopOf('h3', 'Vacas Girolando', 300);
if (!milk) await scrollBy(1050);
const waTap = await tap('button', 'Falar no WhatsApp');
await sleep(500);
await shot('leite', { tap: waTap, note: 'leite + Falar no WhatsApp' });

// ── 5. Notícias ─────────────────────────────────────────────────────────────
await boot('/noticias');
await scrollToTopOf('h2', 'Notícias do Agro', 90);
await shot('noticias', { note: 'notícias por país e tema' });

// ── 6/7. Filtro dinâmico: folha aberta e resultado aplicado ─────────────────
await boot('/');
const filterTap = await tap('button', '^Filtros$');
await sleep(500);
await tap('button', '^Boi Gordo$');
await tap('button', '^Leilão$');
await sleep(300);
await shot('filtro-sheet', { tap: filterTap, note: 'folha de filtros: categoria + modalidade' });
await tap('button', 'Aplicar filtros');
await sleep(900);
await scrollToTopOf('p', 'anúncios? •', 160);
await shot('filtro-result', { note: 'feed filtrado' });

// ── 8. Assistente Arroboi IA ────────────────────────────────────────────────
await boot('/ia');
const iaTap = await tap('button', 'Média boi gordo MS');
await sleep(3200);
await page.evaluate(() => {
  const box = document.querySelector('.scroll-area') || document.scrollingElement;
  box.scrollTop = Math.max(0, box.scrollHeight - box.clientHeight - 140);
});
await sleep(700);
await imagesReady();
await shot('ia', { tap: iaTap, note: 'resposta do Assistente Arroboi IA' });

// ── 9. Leilões ao vivo ──────────────────────────────────────────────────────
await boot('/leiloes');
await scrollToTopOf('article', 'AO VIVO', 420);
await shot('leilao', { note: 'agenda de leilões ao vivo' });

// ── 10. Lotes salvos (favoritos) ────────────────────────────────────────────
await boot('/');
await page.evaluate(() => {
  const hearts = [...document.querySelectorAll('button[aria-label="Curtir lote"]')];
  hearts.slice(0, 2).forEach((btn) => btn.click());
});
await sleep(900);
await boot('/salvos');
await scrollToTopOf('p', 'Curtidas e lotes salvos', 140);
await shot('favoritos', { note: 'lotes favoritados' });

// ── 11. Comparador de praça + histórico de preço ────────────────────────────
await boot('/leiloes');
await page.evaluate(() => {
  const card = document.querySelector('article button');
  if (card) card.click();
});
await sleep(2600);
await imagesReady();
const chart = await scrollToTopOf('h2', 'Preço médio da praça', 300);
if (!chart) await scrollBy(1000);
await shot('comparador', { note: 'preço médio da praça (12 meses)' });

// ── 12. Instalar PWA ────────────────────────────────────────────────────────
await boot('/mais');
const installRow = await scrollToTopOf('span', 'Instalar App \\(PWA\\)', 300);
if (!installRow) await scrollBy(700);
const installTap = await tap('button', 'Instalar App \\(PWA\\)');
await sleep(900);
await shot('install', { tap: installTap, note: 'folha de instalação do PWA' });

// ── 13. Topo do app (hero) ──────────────────────────────────────────────────
await boot('/');
await shot('home-top', { note: 'topo do feed' });

writeFileSync(`${OUT}/manifest.json`, JSON.stringify({ site: SITE, width: W, height: H, shots: manifest }, null, 2));
console.log(`\n${manifest.length} capturas em ${OUT}`);
await browser.close();
