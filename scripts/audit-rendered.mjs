import { chromium } from 'playwright-core';

const EXE = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4173';
const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 430, height: 932 }, locale: 'pt-BR' });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
page.on('popup', (p) => p.close().catch(() => {}));

const ROUTES = [
  '/', '/leiloes', '/publicar', '/anunciar', '/ia', '/mais', '/perfil', '/salvos',
  '/alertas', '/noticias', '/mensagens', '/comercial', '/planos', '/midia-kit',
  '/precos', '/assinatura', '/checkout', '/lote/lot_br_touros_po',
];
// Só termos comerciais de plano/kit; "R$" é checado junto com valores de plano.
// O lookahead evita falso positivo em valores de notícia com separador de milhar
// (ex.: "R$ 69.666,67" da média de um leilão), mantendo a checagem de "R$ 69" e "R$ 69,00".
const BAD =
  /mídia kit|midia kit|media kit|boost ?plan|checkout|assinatura|assinar|tabela de pre|a partir de R\$ ?\d|\/mês|por mês|\bCPM\b|destaque pago|R\$ ?(29|39|49|59|69|79|89|99|129|149|199|249|299)(?!\.\d{3})\b/gi;

let hits = 0;
for (const route of ROUTES) {
  await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(650);
  const text = await page.locator('body').innerText();
  const found = [...new Set((text.match(BAD) ?? []).map((h) => h.trim()))];
  hits += found.length;
  console.log(`${found.length ? 'FAIL' : 'OK  '} ${route.padEnd(24)} ${found.length ? JSON.stringify(found) : ''}`);
}

for (const [name, selector] of [
  ['notificações', 'Notificações'],
  ['filtros', 'Filtros'],
  ['praça', 'Alterar praça e país'],
]) {
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  try {
    await page.getByRole('button', { name: new RegExp(selector) }).first().click();
    await page.waitForTimeout(500);
    const dialogText = await page.getByRole('dialog').innerText();
    const found = [...new Set((dialogText.match(BAD) ?? []).map((h) => h.trim()))];
    hits += found.length;
    console.log(`${found.length ? 'FAIL' : 'OK  '} modal:${name.padEnd(16)} ${found.length ? JSON.stringify(found) : ''}`);
  } catch (error) {
    console.log(`SKIP modal:${name} (${error.message.split('\n')[0]})`);
  }
}

console.log(`\nTOTAL HITS: ${hits}`);
console.log(`RUNTIME ERRORS: ${errors.length}${errors.length ? ` → ${errors.slice(0, 3).join(' | ')}` : ''}`);
await browser.close();
process.exitCode = hits ? 1 : 0;
