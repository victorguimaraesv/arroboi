/* Arroboi — service worker do shell PWA.
 * Estratégia honesta:
 *  - Navegação: rede primeiro, com fallback ao index em cache (offline shell).
 *  - `/assets/*` (nome com hash do Vite): cache primeiro, imutável.
 *  - Demais estáticos do app (marca, manifesto, favicon, mídia): stale-while-revalidate,
 *    então logo/ícone/manifest novos chegam na visita seguinte sem quebrar o offline.
 *  - APIs Supabase: sempre rede, sem cache.
 *
 * `__BUILD_ID__` é trocado por `scripts/stamp-sw.mjs` no `postbuild`: cada deploy muda
 * o nome do cache do shell e o anterior é descartado no `activate` (sem servir bundle velho).
 */
const BUILD_ID = '__BUILD_ID__';
const SHELL_PREFIX = 'arroboi-shell-';
const SHELL_CACHE = `${SHELL_PREFIX}${BUILD_ID}`;
/** Cache de imagens é estável: um deploy novo não obriga baixar tudo de novo. */
const MEDIA_CACHE = 'arroboi-media-v1';
/** Caches de versões antigas (`arroboi-v4-shell` etc.) são limpos no activate. */
const LEGACY_PREFIXES = ['arroboi-v'];

const SHELL_ASSETS = [
  // `/` é o shell canônico servido pelo Pages (`/index.html` responde 308 → `/`).
  // Precachear `/index.html` podia falhar no `addAll` e deixar o app sem shell
  // offline — em rede instável a navegação caía no aviso offline (pisca-pisca).
  '/',
  '/manifest.webmanifest',
  '/brand/arroboi-mark-dark.png',
  '/brand/arroboi-mark-light.png',
  '/brand/icon-192.png',
  '/brand/icon-512.png',
  '/brand/icon-maskable-512.png',
  '/brand/apple-touch-icon.png',
  '/favicon.ico',
  '/favicon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => {
              if (key === SHELL_CACHE || key === MEDIA_CACHE) return false;
              return (
                key.startsWith(SHELL_PREFIX) ||
                LEGACY_PREFIXES.some((prefix) => key.startsWith(prefix))
              );
            })
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

const OFFLINE_HTML =
  '<!doctype html><html lang="pt-BR"><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1">' +
  '<meta name="color-scheme" content="light dark">' +
  '<title>Arroboi offline</title>' +
  '<body style="margin:0;display:flex;min-height:100vh;align-items:center;justify-content:center;' +
  'background:#fafafa;color:#0a0a0a;font-family:system-ui,sans-serif;padding:24px">' +
  '<main><h1 style="margin:0 0 8px;font-size:20px">Arroboi</h1>' +
  '<p style="margin:0;font-size:14px;line-height:1.5;color:#5c5c5c">' +
  'Sem conexão e sem cache do app. Reabra quando estiver online.</p></main></body></html>';

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    if (cached) return cached;
    throw error;
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone()).catch(() => undefined);
      return response;
    })
    .catch(() => cached);
  return cached || network;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin.includes('supabase.co') || url.pathname.startsWith('/api/')) {
    return; // deixa a rede cuidar de dados dinâmicos
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches
            .open(SHELL_CACHE)
            .then((cache) => cache.put('/', copy))
            .catch(() => undefined);
          return response;
        })
        .catch(() =>
          caches
            .match('/')
            .then((cached) => cached || new Response(OFFLINE_HTML, {
              headers: { 'Content-Type': 'text/html; charset=utf-8' },
            })),
        ),
    );
    return;
  }

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/assets/')) {
      event.respondWith(cacheFirst(request, SHELL_CACHE));
      return;
    }
    const cacheName = url.pathname.startsWith('/media/') ? MEDIA_CACHE : SHELL_CACHE;
    event.respondWith(staleWhileRevalidate(request, cacheName));
  }
});

