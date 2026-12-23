import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const EXE = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const OUT = resolve('frames/_stills');
mkdirSync(OUT, { recursive: true });

const file = process.argv.find((a) => a.startsWith('--script='))?.split('=')[1] || 'script.build.json';
const script = JSON.parse(readFileSync(resolve(file), 'utf8'));
const only = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1];
const shots = script.shots.filter((s) => !only || only.split(',').includes(s.id));

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('pageerror', (err) => console.log('[erro]', err.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.log('[console]', msg.text());
});
await page.goto(`file://${resolve('stage/stage.html')}`, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);
await page.evaluate((list) => window.STAGE.setup(list), shots);

for (let i = 0; i < shots.length; i += 1) {
  const shot = shots[i];
  await page.evaluate((idx) => window.STAGE.enter(idx), i);
  if (shot.mode === 'showcase' && shot.capture) {
    await page.evaluate(() => {
      const img = document.getElementById('shot');
      return img.complete ? true : new Promise((done) => (img.onload = () => done(true)));
    });
    await page.waitForTimeout(150);
  }
  const times = shot.stills || [shot.dur * 0.45];
  for (const t of times) {
    await page.evaluate(({ tt, dd }) => window.STAGE.frame(tt, dd), { tt: t, dd: shot.dur });
    await page.waitForTimeout(60);
    const name = `${String(i).padStart(2, '0')}-${shot.id}-${t.toFixed(2).replace('.', '_')}.png`;
    await page.screenshot({ path: `${OUT}/${name}` });
    console.log(`stills: ${name}`);
  }
}
await browser.close();
