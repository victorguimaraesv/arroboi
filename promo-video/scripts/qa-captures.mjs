/* QA das capturas: repete o enquadramento de cada cena e confere se os textos
 * essenciais estão de fato dentro da tela (430×932). */
import { chromium } from 'playwright-core';

const EXE = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const SITE = 'https://arroboi.pages.dev';
const W = 430;
const H = 932;
const CLEAN = `aside[data-sponsor-slot]{display:none!important}`;

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--hide-scrollbars'] });
const ctx = await browser.newContext({
  viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  locale: 'pt-BR', timezoneId: 'America/Campo_Grande', colorScheme: 'dark'
});
const page = await ctx.newPage();
await ctx.route('**/*', (r) => (/wa\.me|whatsapp/i.test(r.request().url()) ? r.abort() : r.continue()));
const sleep = (ms) => page.waitForTimeout(ms);

async function boot(path = '/') {
  await page.goto(`${SITE}${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#root', { state: 'attached' });
  await page.addStyleTag({ content: CLEAN }).catch(() => {});
  await sleep(2200);
  await page.waitForLoadState('networkidle').catch(() => {});
}

async function scrollTo(selector, text, offset) {
  await page.evaluate(({ selector, text, offset }) => {
    const box = document.querySelector('.scroll-area');
    const rx = text ? new RegExp(text, 'i') : null;
    const el = [...document.querySelectorAll(selector)].find((n) => !rx || rx.test(n.textContent || ''));
    if (!box || !el) return;
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    box.scrollTop = Math.max(0, top - offset);
  }, { selector, text, offset });
  await sleep(600);
}

async function visible(tokens) {
  return page.evaluate((list) => {
    const out = {};
    for (const token of list) {
      const nodes = [...document.querySelectorAll('body *')].filter((el) => {
        const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ');
        return own.includes(token);
      });
      const hit = nodes.find((el) => {
        const r = el.getBoundingClientRect();
        return r.top < innerHeight - 4 && r.bottom > 60 && r.left < innerWidth && r.right > 0;
      });
      out[token] = hit
        ? (() => { const r = hit.getBoundingClientRect(); return `${Math.round(r.top)}..${Math.round(r.bottom)}`; })()
        : false;
    }
    return out;
  }, tokens);
}

const checks = [];
async function check(name, tokens) {
  const res = await visible(tokens);
  checks.push({ name, res });
  console.log(name, JSON.stringify(res));
}

await boot('/');
await scrollTo('article', 'AO VIVO', 200);
await check('feed-br', ['AO VIVO', 'Lance', 'R$']);

await boot('/');
await scrollTo('article', 'Estancia San José', 180);
await check('feed-py', ['US$', '≈', 'Paraguai']);

await boot('/');
await scrollTo('p', 'Genética em destaque', 300);
await check('genetica', ['Genética em destaque', 'Nelore', 'R$']);

await boot('/');
await scrollTo('h3', 'Vacas Girolando', 300);
await check('leite', ['Girolando', 'Leite', 'Falar no WhatsApp']);

await boot('/noticias');
await scrollTo('h2', 'Notícias do Agro', 90);
await check('noticias', ['Notícias do Agro', 'Leite', 'Genética']);

await boot('/');
const filterFound = await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => /^\s*Filtros/.test(b.textContent || ''));
  if (!btn) return false;
  btn.click();
  return true;
});
await sleep(700);
await check('filtro', ['Categoria', 'Modalidade', 'Aplicar filtros']);

await boot('/ia');
await check('ia', ['Assistente Arroboi IA', 'Média boi gordo MS']);

await boot('/leiloes');
await scrollTo('article', 'AO VIVO', 420);
await check('leilao', ['AO VIVO', 'Lance Atual', 'Leilões']);

await boot('/mais');
await scrollTo('span', 'Instalar App \\(PWA\\)', 300);
await check('install', ['Instalar App', 'PWA']);

await browser.close();
const bad = checks.filter((c) => Object.values(c.res).some((v) => v === false));
console.log(bad.length ? `\nATENÇÃO: ${bad.length} cena(s) com texto fora da tela` : '\nTodas as cenas com os textos visíveis');
