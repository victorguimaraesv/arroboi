import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';

const EXE = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4173';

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
  results.push({ name, ok, extra });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ` — ${extra}` : ''}`);
};
const sleep = (ms) => page.waitForTimeout(ms);

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAGQAAABkCAIAAAD/gAIDAAAAT0lEQVR4nO3BMQEAAADCoPVPbQwfoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfg3wAAABlKz3nQAAAABJRU5ErkJggg==',
  'base64',
);
const photoPath = '/tmp/arroboi-e2e-photo.png';
writeFileSync(photoPath, png);

async function goto(path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
  await sleep(700);
}

await goto('/');
const body = await page.locator('body').innerText();
check('feed carregou', /anúncios|anuncios/.test(body));
check(
  'primeira abertura no modo claro',
  (await page.evaluate(() => document.documentElement.dataset.theme)) === 'light',
  await page.evaluate(() => document.documentElement.dataset.theme),
);

check('bloco de notícias no feed', body.includes('Notícias do gado'));
check('leilão encerrado fora do feed', !body.includes('Leilão encerrado'));
check('anúncio vencido fora do feed', !body.includes('Anúncio vencido'));

await goto('/leiloes');
await page.getByRole('button', { name: 'Encerrados' }).click();
await sleep(700);
check('histórico lista leilão encerrado', /encerrado/i.test(await page.locator('body').innerText()));
await page.getByRole('button', { name: 'Ao vivo' }).click();
await sleep(400);

// Publicar venda
await goto('/publicar?kind=venda');
await page.locator('input.field').first().fill('40 Novilhas Nelore Teste E2E');
await page.locator('input[type="file"]').first().setInputFiles(photoPath);
await sleep(500);
await page.getByLabel('WhatsApp (com DDI)').fill('(67) 99830-3131');
await page.getByRole('button', { name: /Publicar grátis no feed/i }).click();
await sleep(1000);
check('publicou venda', (await page.locator('body').innerText()).includes('Seu anúncio está no ar'));

// Publicar leilão
await goto('/publicar?kind=leilao');
await page.locator('input.field').first().fill('Lote 77 Touros Nelore • E2E');
await page.getByLabel('Leiloeira / organizadora').fill('Leilões Teste');
await page.locator('input[type="datetime-local"]').fill('2027-03-10T20:00');
await page.locator('input[type="file"]').first().setInputFiles(photoPath);
await sleep(400);
await page.getByRole('button', { name: /Publicar grátis no feed/i }).click();
await sleep(1000);
check('publicou leilão', (await page.locator('body').innerText()).includes('Seu anúncio está no ar'));

// Publicar aviso
await goto('/publicar?kind=aviso');
await page.locator('input.field').first().fill('Aviso E2E de pesagem');
await page.getByLabel('Mensagem').fill('Pesagem do lote confirmada para sábado às 8h, na fazenda.');
await page.getByRole('button', { name: /Publicar grátis no feed/i }).click();
await sleep(1000);
check('publicou comunicado', (await page.locator('body').innerText()).includes('Comunicado publicado'));

// Feed sincronizado
await goto('/');
const feed = await page.locator('body').innerText();
check('venda no feed', feed.includes('40 Novilhas Nelore Teste E2E'));
check('leilão no feed', feed.includes('Lote 77 Touros Nelore • E2E'));
check('aviso no feed', feed.includes('Aviso E2E de pesagem'));

// Perfil e validação
await goto('/perfil');
const profile = await page.locator('body').innerText();
check('perfil lista publicações', profile.includes('Publicações no feed') && profile.includes('Aviso E2E de pesagem'));
check(
  'perfil sem dados de demo',
  !/fazenda demo|conta demo|demonstra|5567999990000|99999-0000/i.test(profile),
);

await page.getByLabel('WhatsApp (não exibido na tela)').fill('1234');
await page.getByRole('button', { name: 'Vincular' }).click();
await sleep(500);
check('validação de WhatsApp inválido', /inválido/i.test(await page.locator('body').innerText()));

await page.getByLabel('WhatsApp (não exibido na tela)').fill('(67) 99830-3131');
await page.getByRole('button', { name: 'Vincular' }).click();
await sleep(700);
const afterWhats = await page.locator('body').innerText();
check('WhatsApp vinculado', afterWhats.includes('WhatsApp vinculado'));
check(
  'WhatsApp oculto na tela',
  !afterWhats.includes('99830-3131') && !afterWhats.includes('5567998303131'),
);
check(
  'WhatsApp só como link wa.me',
  (await page.locator('a[href="https://wa.me/5567998303131"]').count()) > 0,
);

// E-mail + @handle único
await page.getByLabel('E-mail da conta').fill('produtor.e2e@arroboi.com');
await page.getByRole('button', { name: /Entrar \/ criar conta/ }).click();
await sleep(600);
check('login por e-mail', (await page.locator('body').innerText()).includes('produtor.e2e@arroboi.com'));

await page.getByLabel('Nome de exibição').fill('Produtor E2E');
const handleField = page.getByLabel('@usuario');
await handleField.fill('boavista');
await sleep(250);
check('@handle duplicado bloqueado', /já está em uso/i.test(await page.locator('body').innerText()));

await handleField.fill('produtor.e2e');
await sleep(250);
await page.getByRole('button', { name: 'Salvar perfil' }).click();
await sleep(800);
check('@handle único salvo', (await page.locator('body').innerText()).includes('@produtor.e2e'));

// Conexões
await page.getByRole('button', { name: /Conexões/ }).first().click();
await sleep(500);
check(
  'modal de conexões abre',
  await page.getByRole('dialog', { name: 'Conexões' }).isVisible(),
);
await page.getByLabel('Adicionar conexão por @usuario').fill('@boavista');
await page.getByRole('button', { name: 'Conectar' }).first().click();
await sleep(600);
check(
  'conexão adicionada',
  (await page.locator('[role="dialog"]').innerText()).includes('Fazenda Boa Vista'),
);
await page.keyboard.press('Escape');
await sleep(500);
check('contador de conexões = 1', /1\s*Conexões/.test(await page.locator('body').innerText()));

// Grupos + fórum (tópico + resposta)
await goto('/grupos');
await page.getByRole('button', { name: 'Grupo', exact: true }).click();
await sleep(400);
await page.getByLabel('Nome').fill('Nelore MS — E2E');
await page.getByLabel('Descrição').fill('Grupo de teste para validar tópicos e respostas do fórum.');
await page.getByRole('button', { name: /Criar grupo grátis/ }).click();
await sleep(1000);
check('grupo criado e aberto', (await page.locator('body').innerText()).includes('Nelore MS — E2E'));
check('contador de membros', /1 membros/i.test(await page.locator('body').innerText()));

await page.getByRole('button', { name: /Novo tópico/ }).click();
await sleep(400);
await page.getByLabel('Título').fill('Melhor época para vender bezerro em MS');
await page.getByLabel('Mensagem').fill('Estou com 120 bezerros desmamados e quero comparar praça e frete.');
await page.getByRole('button', { name: /Publicar tópico/ }).click();
await sleep(800);
const topicText = await page.locator('body').innerText();
check('tópico criado no fórum', topicText.includes('Melhor época para vender bezerro em MS'));
check('tópico com autor @handle', topicText.includes('@produtor.e2e'));

await page.getByPlaceholder('Responder no tópico').fill('Vale comparar Campo Grande e Dourados antes de fechar.');
await page.getByRole('button', { name: 'Responder', exact: true }).click();
await sleep(700);
check(
  'resposta na thread',
  (await page.locator('body').innerText()).includes('Vale comparar Campo Grande e Dourados'),
);

// Contador de grupos no perfil
await goto('/perfil');
check('contador de grupos = 1', /1\s*Grupos/.test(await page.locator('body').innerText()));

// Editar, pausar, encerrar e excluir publicações
page.on('dialog', (dialog) => dialog.accept());
const editLink = page.getByRole('link', { name: 'Editar' }).first();
await editLink.click();
await sleep(800);
const editTitle = page.locator('input.field').first();
check('edição pré-carrega título', /Novilhas|Lote 77/.test(await editTitle.inputValue()));
await editTitle.fill('40 Novilhas Nelore Teste E2E (editado)');
await page.getByRole('button', { name: /Salvar alterações/i }).click();
await sleep(900);
await goto('/');
check('edição reflete no feed', (await page.locator('body').innerText()).includes('(editado)'));
check(
  'card de leilão mostra data',
  /Leilão:\s*\d{2}\/\d{2}/.test(await page.locator('body').innerText()),
);

await goto('/perfil');
await page.getByRole('button', { name: 'Pausar', exact: true }).first().click();
await sleep(700);
check('pausar publicação', /pausado/i.test(await page.locator('body').innerText()));
await page.getByRole('button', { name: 'Reativar', exact: true }).first().click();
await sleep(600);

await page.getByRole('button', { name: 'Encerrar', exact: true }).first().click();
await sleep(700);
check('encerrar publicação', /encerrado/i.test(await page.locator('body').innerText()));

const deleteButtons = page.getByRole('button', { name: 'Excluir', exact: true });
const before = await deleteButtons.count();
if (before > 0) {
  await deleteButtons.first().click();
  await sleep(600);
}
check('excluir publicação', (await deleteButtons.count()) < before || before === 0);

// Comercial
await goto('/comercial');
const comercial = await page.locator('body').innerText();
const waLinks = await page.locator('a[href^="https://wa.me/"]').evaluateAll((els) =>
  els.map((el) => el.getAttribute('href')),
);
const mailLinks = await page.locator('a[href^="mailto:"]').evaluateAll((els) =>
  els.map((el) => el.getAttribute('href')),
);
check('comercial sem mídia kit/preço', !/mídia kit|midia kit|R\$ ?\d/i.test(comercial));
check('WhatsApp oficial presente', comercial.includes('(67) 99830-3131'));
check('e-mail oficial presente', comercial.includes('arroboi.brasil@gmail.com'));
check(
  'links wa.me normalizados',
  waLinks.length > 0 && waLinks.every((href) => /^https:\/\/wa\.me\/\d{11,13}\?text=/.test(href ?? '')),
  `${waLinks.length} links`,
);
check('wa.me usa número oficial', waLinks.every((href) => (href ?? '').includes('5567998303131')));
check(
  'mailto com assunto Destaque',
  mailLinks.some((href) => decodeURIComponent(href ?? '').includes('Destaque / Patrocínio - Arroboi')),
);

// Rotas antigas
await goto('/planos');
check('/planos redireciona', page.url().includes('/comercial'));
await goto('/midia-kit');
check('/midia-kit redireciona', page.url().includes('/comercial'));

// Copy residual e links íntegros
for (const path of ['/', '/perfil', '/mais', '/leiloes']) {
  await goto(path);
  const text = await page.locator('body').innerText();
  const bad = /\b(mídia kit|assinatura|assinar|Pix|R\$ ?59|R\$ ?149|desconto|checkout)\b/i.exec(text);
  check(`sem cobrança residual em ${path}`, !bad, bad ? `achei “${bad[0]}”` : '');
}
for (const path of ['/', '/perfil']) {
  await goto(path);
  const hrefs = await page.locator('a[href*="wa.me"]').evaluateAll((els) =>
    els.map((el) => el.getAttribute('href') ?? ''),
  );
  check(
    `wa.me íntegro em ${path}`,
    hrefs.every((href) => /wa\.me\/\d{11,13}/.test(href)),
    `${hrefs.length} links`,
  );
}

// --- Tema (toggle do header + persistência) ---
await goto('/');
await sleep(1600); // splash inicial libera cliques
const themeOf = () => page.evaluate(() => document.documentElement.dataset.theme);
const themeToggle = page.getByRole('button', { name: /Ativar modo (claro|escuro)/ });
check('toggle de tema no header', (await themeToggle.count()) === 1);
await themeToggle.click();
await sleep(250);
check('troca rápida alterna para escuro', (await themeOf()) === 'dark', await themeOf());
await page.reload({ waitUntil: 'networkidle' });
await sleep(900);
check('reload mantém a escolha (escuro)', (await themeOf()) === 'dark', await themeOf());
await page.getByRole('button', { name: /Ativar modo claro/ }).click();
await sleep(250);
check('alterna de volta para claro', (await themeOf()) === 'light', await themeOf());

// Toggle com alvo de toque 44x44, feedback de toque e rótulo explícito.
const themeBox = await page.locator('[data-theme-toggle]').boundingBox();
const themeClass = (await page.locator('[data-theme-toggle]').getAttribute('class')) ?? '';
check(
  'toggle de tema 44x44 + touch-manipulation',
  Boolean(themeBox && themeBox.width >= 44 && themeBox.height >= 44) &&
    themeClass.includes('touch-manipulation'),
  themeBox ? `${Math.round(themeBox.width)}x${Math.round(themeBox.height)}` : 'sem botão',
);

// --- Cotação no WhatsApp oficial (link síncrono, sem modal) ---
await goto('/lote/lot_br_touros_po');
const quote = page.getByRole('link', { name: /Cotar no WhatsApp/ }).first();
const quoteHref = (await quote.getAttribute('href')) ?? '';
const quoteRel = (await quote.getAttribute('rel')) ?? '';
const quoteBox = await quote.boundingBox();
check(
  'cotação abre wa.me oficial',
  quoteHref.startsWith('https://wa.me/5567998303131?text=') &&
    decodeURIComponent(quoteHref).includes('Quero uma cotação'),
  quoteHref.slice(0, 48),
);
check(
  'cotação com rel noopener noreferrer + 44px',
  quoteRel.includes('noopener') &&
    quoteRel.includes('noreferrer') &&
    Boolean(quoteBox && quoteBox.height >= 44),
  `${quoteRel} • h=${Math.round(quoteBox?.height ?? 0)}`,
);

// Volta ao feed: o sino só existe em páginas com Header.
await goto('/');
await sleep(900);


// --- Vitrine de publicidade: contraste invertido + master rotativo ---
const adMaster = page.locator('[data-ad-surface="master"]');
const adCard = page.locator('[data-ad-surface="card"]').first();
check('banner master visível', await adMaster.isVisible());
check('grid 2x2 presente', (await page.locator('[data-ad-surface="card"]').count()) === 4);

const adPaint = () =>
  page.evaluate(() => {
    const master = document.querySelector('[data-ad-surface="master"]');
    const card = document.querySelector('[data-ad-surface="card"]');
    const cta = master?.querySelector('a.bg-ad-cta');
    const title = master?.querySelector('.text-ad-ink');
    const bg = (el) => (el ? getComputedStyle(el).backgroundColor : null);
    const fg = (el) => (el ? getComputedStyle(el).color : null);
    return {
      master: bg(master),
      card: bg(card),
      cta: bg(cta),
      ctaText: fg(cta),
      title: fg(title),
    };
  });

const lightPaint = await adPaint();
check(
  'claro → superfície escura #111214',
  lightPaint.master === 'rgb(17, 18, 20)' && lightPaint.card === 'rgb(17, 18, 20)',
  JSON.stringify(lightPaint),
);
check(
  'claro → texto branco + CTA invertido',
  lightPaint.title === 'rgb(255, 255, 255)' &&
    lightPaint.cta === 'rgb(255, 255, 255)' &&
    lightPaint.ctaText === 'rgb(17, 18, 20)',
);
check(
  'CTA master → /comercial?intent=patrocinio',
  (await adMaster.locator('a').first().getAttribute('href')) === '/comercial?intent=patrocinio',
);

await page.getByRole('tab', { name: 'Transporte' }).click();
await sleep(260);
check('chip Transporte troca o exemplo', /Transporte Arroboi/.test(await adMaster.innerText()));
await page.getByRole('tab', { name: 'Vaga disponível' }).click();
await sleep(260);
check('chip Vaga disponível', /Sua marca aqui/.test(await adMaster.innerText()));

await page.getByRole('button', { name: /Ativar modo escuro/ }).click();
await sleep(320);
const darkPaint = await adPaint();
check(
  'escuro → superfície clara #F4F5F7',
  darkPaint.master === 'rgb(244, 245, 247)' && darkPaint.card === 'rgb(244, 245, 247)',
  JSON.stringify(darkPaint),
);
check(
  'escuro → texto escuro + CTA invertido',
  darkPaint.title === 'rgb(17, 18, 20)' &&
    darkPaint.cta === 'rgb(17, 18, 20)' &&
    darkPaint.ctaText === 'rgb(255, 255, 255)',
);

const hideSession = page.getByRole('button', { name: 'Ocultar nesta sessão' }).first();
const hideDark = await hideSession.boundingBox();
check('“Ocultar nesta sessão” clicável no escuro', Boolean(hideDark && hideDark.height >= 30));
await page.getByRole('button', { name: /Ativar modo claro/ }).click();
await sleep(320);
const hideLight = await hideSession.boundingBox();
check('“Ocultar nesta sessão” clicável no claro', Boolean(hideLight && hideLight.height >= 30));
check(
  '“Destacar/patrocinar” visível',
  await page.getByRole('link', { name: 'Destacar/patrocinar' }).first().isVisible(),
);
check('card do grid visível', await adCard.isVisible());

// --- Marca: emblema sem moldura + ícones PWA sem cantos embutidos ---
const brandProbe = () =>
  page.evaluate(() => {
    const style = (el) => {
      const s = getComputedStyle(el);
      return { border: s.borderTopWidth, radius: s.borderTopLeftRadius };
    };
    const header = document.querySelector('header img');
    const master = document.querySelector('[data-brand-mark="inverse"]');
    const mono = document.querySelector('.sponsor-monogram');
    return {
      header: header ? header.currentSrc.split('/').pop() : null,
      headerStyle: header ? style(header) : null,
      master: master ? master.currentSrc.split('/').pop() : null,
      masterStyle: master ? style(master) : null,
      monoBorder: mono ? getComputedStyle(mono).borderTopWidth : null,
      legacyAssets: [...document.querySelectorAll('img')].filter((img) =>
        img.src.includes('arroboi-logo-'),
      ).length,
    };
  });

const brandLight = await brandProbe();
check(
  'header sem moldura (claro)',
  brandLight.header === 'arroboi-mark-dark.png' &&
    brandLight.headerStyle?.border === '0px' &&
    brandLight.headerStyle?.radius === '0px',
  JSON.stringify(brandLight.headerStyle),
);
check(
  'vitrine com emblema invertido (claro)',
  brandLight.master === 'arroboi-mark-light.png' && brandLight.masterStyle?.border === '0px',
  brandLight.master ?? 'sem emblema',
);
check('monograma sem moldura', brandLight.monoBorder === '0px', String(brandLight.monoBorder));
check('sem ativos antigos arroboi-logo-*', brandLight.legacyAssets === 0);

await page.getByRole('button', { name: /Ativar modo escuro/ }).click();
await sleep(340);
const brandDark = await brandProbe();
check(
  'header sem moldura (escuro)',
  brandDark.header === 'arroboi-mark-light.png' && brandDark.headerStyle?.border === '0px',
  brandDark.header ?? 'sem emblema',
);
check(
  'vitrine com emblema invertido (escuro)',
  brandDark.master === 'arroboi-mark-dark.png' && brandDark.masterStyle?.border === '0px',
  brandDark.master ?? 'sem emblema',
);
await page.getByRole('button', { name: /Ativar modo claro/ }).click();
await sleep(280);

const iconsOk = await page.evaluate(async () => {
  const list = [
    '/brand/icon-192.png',
    '/brand/icon-512.png',
    '/brand/icon-maskable-512.png',
    '/brand/apple-touch-icon.png',
    '/favicon.png',
  ];
  for (const src of list) {
    const response = await fetch(src, { cache: 'no-store' });
    if (response.status !== 200) return false;
    const blob = await response.blob();
    if (blob.type !== 'image/png') return false;
    const bitmap = await createImageBitmap(blob);
    if (bitmap.width !== bitmap.height) return false;
  }
  return true;
});
check('ícones PWA quadrados e PNG', iconsOk);

const dialog = page.locator('[role="dialog"][aria-label="Notificações"]');
const bell = page.getByRole('button', { name: /^Notificações/ });
const mainBox = () => page.locator('main.scroll-area').first().boundingBox();
const heightBefore = (await mainBox())?.height ?? 0;

await bell.click();
await sleep(350);
check('painel de notificações abre', await dialog.isVisible());
const panel = await page.locator('.sheet-panel').boundingBox();
check(
  'painel é overlay na parte inferior',
  Boolean(panel && panel.y > 300 && panel.height > 120),
  panel ? `y=${Math.round(panel.y)} h=${Math.round(panel.height)}` : 'sem painel',
);
const heightDuring = (await mainBox())?.height ?? 0;
check(
  'painel não empurra o feed',
  Math.abs(heightDuring - heightBefore) < 1,
  `${Math.round(heightBefore)} → ${Math.round(heightDuring)}`,
);

await page.getByRole('button', { name: 'Fechar painel' }).click();
await sleep(250);
check('fecha pelo X', (await dialog.count()) === 0);

await bell.click();
await sleep(300);
await page.keyboard.press('Escape');
await sleep(250);
check('fecha com Esc', (await dialog.count()) === 0);

await bell.click();
await sleep(300);
await bell.click();
await sleep(250);
check('fecha clicando no sino de novo', (await dialog.count()) === 0);

await bell.click();
await sleep(300);
await page.mouse.click(215, 250); // backdrop, entre o header e o painel
await sleep(300);
check('fecha clicando fora', (await dialog.count()) === 0);

await bell.click();
await sleep(300);
await page.getByRole('link', { name: 'Leilões', exact: true }).click();
await sleep(700);
check(
  'fecha ao trocar de aba',
  (await dialog.count()) === 0 && page.url().includes('/leiloes'),
);

await goto('/');
await sleep(1200);
await bell.click();
await sleep(300);
await page.getByRole('button', { name: 'Limpar' }).click();
await sleep(300);
check(
  'limpar notificações',
  (await page.locator('body').innerText()).includes('Nenhuma notificação por aqui'),
);

// Item fantasma: recarregar não pode ressuscitar o que foi limpo.
const clearedAt = await page.evaluate(() => {
  const raw = window.localStorage.getItem('arroboi.state.v1');
  return raw ? (JSON.parse(raw).notificationsClearedAt ?? null) : null;
});
check('limpar persiste notificationsClearedAt', typeof clearedAt === 'string' && clearedAt.length > 10);

await page.reload({ waitUntil: 'networkidle' });
await sleep(1400);
await bell.click();
await sleep(350);
check(
  'reload sem item fantasma',
  (await dialog.count()) === 1 &&
    (await page.locator('body').innerText()).includes('Nenhuma notificação por aqui'),
);
await page.keyboard.press('Escape');
await sleep(200);

check('sem erros de runtime', errors.length === 0, errors.slice(0, 2).join(' | '));


const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} verificações OK`);
if (failed.length) {
  console.log('FALHAS:', failed.map((f) => f.name).join(' | '));
}
await browser.close();
process.exitCode = failed.length ? 1 : 0;
