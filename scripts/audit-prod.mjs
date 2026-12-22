/**
 * Smoke test de produção (Cloudflare Pages). Uso:
 *   BASE_URL=https://arroboi.pages.dev node scripts/audit-prod.mjs
 *
 * Cobre: tema claro padrão + toggle persistente, notificações (X/backdrop/Esc/sino/aba),
 * "Limpar" sem item fantasma após reload, botão de cotação no WhatsApp oficial e
 * ausência de texto comercial residual no innerText renderizado.
 */
import { chromium } from 'playwright-core';

const EXE = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const BASE = process.env.BASE_URL ?? 'https://arroboi.pages.dev';

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
const context = await browser.newContext({
  viewport: { width: 430, height: 932 },
  locale: 'pt-BR',
  timezoneId: 'America/Campo_Grande',
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`);
});
page.on('popup', (p) => p.close().catch(() => {}));

const results = [];
const check = (name, ok, extra = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ` — ${extra}` : ''}`);
};
const sleep = (ms) => page.waitForTimeout(ms);
const theme = () => page.evaluate(() => document.documentElement.dataset.theme);

await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
await sleep(2200);
check('produção no ar', /anúncios|anuncios/i.test(await page.locator('body').innerText()));
check('tema claro por padrão', (await theme()) === 'light', await theme());

const toggle = page.getByRole('button', { name: /Ativar modo (claro|escuro)/ });
const box = await toggle.boundingBox();
check(
  'toggle 44x44 ao lado do sino',
  Boolean(box && box.width >= 44 && box.height >= 44),
  box ? `${Math.round(box.width)}x${Math.round(box.height)}` : 'sem botão',
);
await toggle.click();
await sleep(300);
check('toggle → escuro', (await theme()) === 'dark');
await page.reload({ waitUntil: 'networkidle' });
await sleep(1200);
check('reload mantém escuro', (await theme()) === 'dark', await theme());
await page.getByRole('button', { name: /Ativar modo claro/ }).click();
await sleep(300);
check('volta ao claro', (await theme()) === 'light');

const dialog = page.locator('[role="dialog"][aria-label="Notificações"]');
const bell = page.getByRole('button', { name: /^Notificações/ });
await bell.click();
await sleep(350);
check('notificações abrem como overlay', await dialog.isVisible());
await page.getByRole('button', { name: 'Fechar painel' }).click();
await sleep(250);
check('fecha no X', (await dialog.count()) === 0);
await bell.click();
await sleep(300);
await page.keyboard.press('Escape');
await sleep(250);
check('fecha no Esc', (await dialog.count()) === 0);
await bell.click();
await sleep(300);
await page.mouse.click(215, 250);
await sleep(300);
check('fecha no backdrop', (await dialog.count()) === 0);
await bell.click();
await sleep(300);
await bell.click();
await sleep(250);
check('fecha no sino', (await dialog.count()) === 0);
await bell.click();
await sleep(300);
await page.getByRole('link', { name: 'Leilões', exact: true }).click();
await sleep(800);
check('fecha ao trocar de aba', (await dialog.count()) === 0 && page.url().includes('/leiloes'));

await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
await sleep(1200);
await bell.click();
await sleep(350);
await page.getByRole('button', { name: 'Limpar' }).click();
await sleep(400);
await page.reload({ waitUntil: 'networkidle' });
await sleep(1500);
await bell.click();
await sleep(400);
check(
  'reload sem item fantasma',
  (await page.locator('body').innerText()).includes('Nenhuma notificação por aqui'),
);
await page.keyboard.press('Escape');
await sleep(200);

await page.goto(`${BASE}/lote/lot_br_touros_po`, { waitUntil: 'networkidle' });
await sleep(900);
const quote = page.getByRole('link', { name: /Cotar no WhatsApp/ }).first();
const href = (await quote.getAttribute('href')) ?? '';
const rel = (await quote.getAttribute('rel')) ?? '';
const quoteBox = await quote.boundingBox();
check(
  'cotação wa.me oficial',
  href.startsWith('https://wa.me/5567998303131?text=') &&
    decodeURIComponent(href).includes('Quero uma cotação'),
  href.slice(0, 44),
);
check(
  'cotação rel/44px',
  rel.includes('noopener') && rel.includes('noreferrer') && (quoteBox?.height ?? 0) >= 44,
  `${rel} • h=${Math.round(quoteBox?.height ?? 0)}`,
);

// Vitrine de publicidade: contraste invertido nos dois temas.
await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
await sleep(1500);
const adPaint = () =>
  page.evaluate(() => {
    const master = document.querySelector('[data-ad-surface="master"]');
    const card = document.querySelector('[data-ad-surface="card"]');
    const title = master?.querySelector('.text-ad-ink');
    return {
      master: master ? getComputedStyle(master).backgroundColor : null,
      card: card ? getComputedStyle(card).backgroundColor : null,
      title: title ? getComputedStyle(title).color : null,
    };
  });
const lightAd = await adPaint();
check('banner master no feed', Boolean(lightAd.master) && Boolean(lightAd.card));
check(
  'claro → vitrine escura #111214',
  lightAd.master === 'rgb(17, 18, 20)' && lightAd.card === 'rgb(17, 18, 20)',
  JSON.stringify(lightAd),
);
await page.getByRole('tab', { name: 'Transporte' }).click();
await sleep(260);
check(
  'chips do master alternam',
  /Transporte Arroboi/.test(await page.locator('[data-ad-surface="master"]').innerText()),
);
await page.getByRole('button', { name: /Ativar modo escuro/ }).click();
await sleep(340);
const darkAd = await adPaint();
check(
  'escuro → vitrine clara #F4F5F7',
  darkAd.master === 'rgb(244, 245, 247)' && darkAd.card === 'rgb(244, 245, 247)',
  JSON.stringify(darkAd),
);
await page.getByRole('button', { name: /Ativar modo claro/ }).click();
await sleep(260);

// Marca: emblema sem moldura + ativos novos.
const brandInfo = await page.evaluate(async () => {
  const img = document.querySelector('header img');
  const master = document.querySelector('[data-brand-mark="inverse"]');
  const style = (el) => (el ? getComputedStyle(el).borderTopWidth : null);
  const icons = ['/brand/icon-192.png', '/brand/icon-512.png', '/brand/icon-maskable-512.png'];
  const ok = [];
  for (const src of icons) {
    const response = await fetch(src, { cache: 'no-store' });
    const blob = await response.blob();
    const bitmap = await createImageBitmap(blob);
    ok.push(response.status === 200 && bitmap.width === bitmap.height);
  }
  return {
    header: img ? img.currentSrc.split('/').pop() : null,
    headerBorder: style(img),
    master: master ? master.currentSrc.split('/').pop() : null,
    masterBorder: style(master),
    iconsOk: ok.every(Boolean),
    legacy: [...document.querySelectorAll('img')].filter((i) => i.src.includes('arroboi-logo-')).length,
  };
});
check(
  'emblema do header sem moldura',
  brandInfo.header === 'arroboi-mark-dark.png' && brandInfo.headerBorder === '0px',
  JSON.stringify({ src: brandInfo.header, border: brandInfo.headerBorder }),
);
check(
  'emblema da vitrine invertido e sem moldura',
  brandInfo.master === 'arroboi-mark-light.png' && brandInfo.masterBorder === '0px',
  brandInfo.master ?? 'sem emblema',
);
check('ícones PWA quadrados', brandInfo.iconsOk);
check('sem ativos arroboi-logo-*', brandInfo.legacy === 0);

// Conta: sem demo, e-mail, @handle, WhatsApp oculto, conexões e fórum.
await page.goto(`${BASE}/perfil`, { waitUntil: 'networkidle' });
await sleep(1200);
const profileText = await page.locator('body').innerText();
check(
  'perfil sem dados de demo',
  !/fazenda demo|conta demo|demonstra|5567999990000|99999-0000/i.test(profileText),
);

await page.getByLabel('E-mail da conta').fill('produtor@arroboi.com');
await page.getByRole('button', { name: /Entrar \/ criar conta/ }).click();
await sleep(600);
check('login por e-mail', (await page.locator('body').innerText()).includes('produtor@arroboi.com'));

await page.getByLabel('Nome de exibição').fill('Produtor Arroboi');
await page.getByLabel('@usuario').fill('boavista');
await sleep(250);
check('@handle duplicado bloqueado', /já está em uso/i.test(await page.locator('body').innerText()));
await page.getByLabel('@usuario').fill('produtor.prod');
await page.getByRole('button', { name: 'Salvar perfil' }).click();
await sleep(800);
check('@handle único salvo', (await page.locator('body').innerText()).includes('@produtor.prod'));

await page.getByLabel('WhatsApp (não exibido)').fill('(67) 99830-3131');
await page.getByRole('button', { name: 'Vincular' }).click();
await sleep(700);
const whatsText = await page.locator('body').innerText();
check('WhatsApp vinculado e oculto', whatsText.includes('WhatsApp vinculado') && !whatsText.includes('99830-3131'));
check(
  'WhatsApp só como link',
  (await page.locator('a[href="https://wa.me/5567998303131"]').count()) > 0,
);

await page.getByRole('button', { name: /Conexões/ }).first().click();
await sleep(400);
await page.getByLabel('Adicionar conexão por @usuario').fill('@boavista');
await page.getByRole('button', { name: 'Conectar' }).first().click();
await sleep(500);
await page.keyboard.press('Escape');
await sleep(400);
check('contador de conexões = 1', /1\s*Conexões/.test(await page.locator('body').innerText()));

await page.goto(`${BASE}/grupos`, { waitUntil: 'networkidle' });
await sleep(900);
await page.getByRole('button', { name: 'Grupo', exact: true }).click();
await sleep(300);
await page.getByLabel('Nome').fill('Nelore MS — produção');
await page.getByLabel('Descrição').fill('Fórum de teste em produção: tópicos e respostas.');
await page.getByRole('button', { name: /Criar grupo grátis/ }).click();
await sleep(1000);
check('grupo criado', (await page.locator('body').innerText()).includes('Nelore MS — produção'));
await page.getByRole('button', { name: /Novo tópico/ }).click();
await sleep(300);
await page.getByLabel('Título').fill('Cotação de bezerro em Campo Grande');
await page.getByLabel('Mensagem').fill('Alguém fechou lote esta semana para comparar preço e frete?');
await page.getByRole('button', { name: /Publicar tópico/ }).click();
await sleep(800);
check(
  'tópico criado no fórum',
  (await page.locator('body').innerText()).includes('Cotação de bezerro em Campo Grande'),
);
await page.getByPlaceholder('Responder no tópico').fill('Fechei a R$ 2.750/cab em Dourados.');
await page.getByRole('button', { name: 'Responder', exact: true }).click();
await sleep(700);
check('resposta na thread', (await page.locator('body').innerText()).includes('Fechei a R$ 2.750/cab'));

const BAD =
  /mídia kit|midia kit|media kit|boost ?plan|checkout|assinatura|assinar|a partir de R\$ ?\d|\/mês|por mês|\bCPM\b|destaque pago|R\$ ?(29|39|49|59|69|79|89|99|129|149|199|249|299)\b/gi;
for (const route of ['/', '/leiloes', '/perfil', '/mais', '/comercial']) {
  await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
  await sleep(700);
  const found = [...new Set((await page.locator('body').innerText()).match(BAD) ?? [])];
  check(`sem texto comercial em ${route}`, found.length === 0, found.join(', '));
}

check('sem erros de runtime', errors.length === 0, errors.slice(0, 2).join(' | '));

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} verificações OK em ${BASE}`);
if (failed.length) console.log('FALHAS:', failed.map((f) => f.name).join(' | '));
await browser.close();
process.exitCode = failed.length ? 1 : 0;
