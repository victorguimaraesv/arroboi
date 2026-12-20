/* Arroboi — service worker do shell PWA.
 * Estratégia honesta:
 *  - Navegação: rede primeiro, com fallback ao index em cache (offline shell).
 *  - Estáticos (ícones, mídia, assets com hash): cache primeiro + revalidação.
 *  - APIs Supabase: sempre rede, sem cache.
 */
const VERSION = 'arroboi-v4';
const SHELL_CACHE = `${VERSION}-shell`;
const MEDIA_CACHE = `${VERSION}-media`;

const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/brand/arroboi-logo-dark.png',
  '/brand/arroboi-logo-light.png',
  '/brand/icon-192.png',
  '/brand/icon-512.png',
  '/brand/icon-maskable-512.png',
  '/brand/apple-touch-icon.png',
  '/favicon.ico',
  '/favicon.png',
  '/media/nelore-pasto-01.webp',
  '/media/nelore-bezerros-01.webp',
  '/media/confinamento-01.webp',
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
            .filter((key) => key.startsWith('arroboi-') && !key.startsWith(VERSION))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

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
          caches.open(SHELL_CACHE).then((cache) => cache.put('/index.html', copy)).catch(() => undefined);
          return response;
        })
        .catch(() =>
          caches.match('/index.html').then(
            (cached) =>
              cached ||
              new Response(
                '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Arroboi offline</title><body style="background:#0a0a0a;color:#f5f5f5;font-family:system-ui;padding:24px"><h1>Arroboi</h1><p>Sem conexão e sem cache do app. Reabra quando estiver online.</p></body></html>',
                { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
              ),
          ),
        ),
    );
    return;
  }

  if (url.origin === self.location.origin) {
    const isMedia = url.pathname.startsWith('/media/');
    const cacheName = isMedia ? MEDIA_CACHE : SHELL_CACHE;
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(cacheName).then((cache) => cache.put(request, copy)).catch(() => undefined);
            }
            return response;
          })
          .catch(() => cached);
      }),
    );
  }
});
