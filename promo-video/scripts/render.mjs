/*
 * Render determinístico: compõe cada frame do palco (SVG/CSS) com as capturas
 * reais do PWA dentro do celular e grava frames/_render/#####.jpg.
 * Uso: node scripts/render.mjs [--stills] [--only=id1,id2]
 */
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const EXE = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const FPS = 30;
const FRAMES = resolve('frames/_render');
const STILLS = process.argv.includes('--stills');
const ONLY = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1];

const build = JSON.parse(readFileSync(resolve('script.build.json'), 'utf8'));
const shots = build.shots.filter((s) => !ONLY || ONLY.split(',').includes(s.id));
const total = build.total;
console.log(`planos ${shots.length} • ${total.toFixed(2)}s • ~${Math.round(total * FPS)} frames`);

if (!STILLS) {
  rmSync(FRAMES, { recursive: true, force: true });
  mkdirSync(FRAMES, { recursive: true });
} else {
  mkdirSync(resolve('frames/_stills'), { recursive: true });
}

const browser = await chromium.launch({
  executablePath: EXE,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-color-profile=srgb']
});
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('pageerror', (err) => console.log('[stage error]', err.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.log('[console]', msg.text());
});

await page.goto(`file://${resolve('stage/stage.html')}`, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);

// pré-carrega as capturas do app
const captures = [...new Set(shots.filter((s) => s.capture).map((s) => s.capture))];
await page.evaluate(async (names) => {
  await Promise.all(
    names.map(
      (name) =>
        new Promise((done) => {
          const img = new Image();
          img.onload = done;
          img.onerror = done;
          img.src = `../captures/app/${name}.png`;
        })
    )
  );
}, captures);

await page.evaluate((list) => window.STAGE.setup(list), shots);
const cdp = await page.context().newCDPSession(page);

let global = 0;
let lastLog = 0;

for (let i = 0; i < shots.length; i += 1) {
  const shot = shots[i];
  const count = Math.max(1, Math.round(shot.dur * FPS));
  console.log(`> ${shot.id} (${shot.dur.toFixed(2)}s, ${count} frames) ${shot.mode}`);
  await page.evaluate((idx) => window.STAGE.enter(idx), i);
  if (shot.mode === 'showcase') {
    await page.evaluate(async () => {
      const img = document.getElementById('shot');
      if (img.decode) await img.decode().catch(() => {});
      else if (!img.complete) await new Promise((done) => (img.onload = done));
    });
  }
  await page.waitForTimeout(120);

  const times = STILLS
    ? [0.2, 0.5, 0.82].map((p) => Math.min(shot.dur - 0.05, shot.dur * p))
    : Array.from({ length: count }, (_, n) => n / FPS);

  for (const t of times) {
    await page.evaluate(({ tt, dd }) => window.STAGE.frame(tt, dd), { tt: t, dd: shot.dur });
    if (STILLS) {
      await page.waitForTimeout(40);
      await page.screenshot({
        path: resolve(`frames/_stills/${String(i).padStart(2, '0')}-${shot.id}-${t.toFixed(2).replace('.', '_')}.png`)
      });
    } else {
      const data = await cdp.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 92,
        fromSurface: true,
        optimizeForSpeed: true
      });
      writeFileSync(`${FRAMES}/${String(global + 1).padStart(5, '0')}.jpg`, Buffer.from(data.data, 'base64'));
      global += 1;
      if (global - lastLog >= 120) {
        lastLog = global;
        console.log(`   ${global} frames (${(global / FPS).toFixed(1)}s)`);
      }
    }
  }
}

if (!STILLS) {
  writeFileSync(`${FRAMES}/index.json`, JSON.stringify({ fps: FPS, frames: global, duration: global / FPS }, null, 2));
  console.log(`\nframes: ${global} • ${(global / FPS).toFixed(2)}s`);
}
await browser.close();
