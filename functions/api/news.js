import { buildNewsPayload } from '../_lib/news.js';

/**
 * GET /api/news — notícias da pecuária no Brasil e no Paraguai, lidas ao vivo
 * (ABCZ, Canal Rural, ABIEC, Compre Rural, Portal do Agronegócio e Valor Agro).
 *
 * - Cada item sai com `country_code` (BR/PY) e `credit: "Redação Arroboi"`.
 * - Cache de 10 minutos no edge (`caches.default`) para não bater nos portais
 *   a cada abertura do app (respeita rate-limit e mantém o feed rápido).
 * - Falha de portal não derruba o endpoint: vai em `failures` e o app mostra o
 *   estado honesto (curadoria verificada + botão de atualizar).
 * - Sem nenhum item: `{ ok: false, items: [] }` (nunca preenche com dado fake).
 */

const CACHE_TTL_SECONDS = 600;
const EDGE_CACHE_MS = 20_000;

async function cachedPayload(origin) {
  if (typeof caches === 'undefined' || !caches.default) return null;
  try {
    const key = new Request(`${origin}/api/news?edge-cache=1`, { method: 'GET' });
    const hit = await caches.default.match(key);
    if (!hit) return null;
    const payload = await hit.json();
    return payload;
  } catch {
    return null;
  }
}

async function storePayload(origin, payload) {
  if (typeof caches === 'undefined' || !caches.default) return;
  try {
    const key = new Request(`${origin}/api/news?edge-cache=1`, { method: 'GET' });
    await caches.default.put(
      key,
      new Response(JSON.stringify(payload), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': `public, max-age=${EDGE_CACHE_MS / 1000}`,
        },
      }),
    );
  } catch {
    /* cache é otimização: falha aqui não afeta a resposta */
  }
}

export async function onRequestGet(context) {
  const { request } = context;
  const origin = new URL(request.url).origin;

  const cached = await cachedPayload(origin);
  if (cached) {
    return new Response(JSON.stringify(cached), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}, stale-while-revalidate=120`,
        'X-News-Cache': 'hit',
      },
    });
  }

  let payload;
  try {
    payload = await buildNewsPayload({ fetchImpl: fetch, now: new Date() });
  } catch (error) {
    payload = {
      ok: false,
      fetched_at: new Date().toISOString(),
      items: [],
      failures: [
        {
          source_id: 'api',
          badge: 'Arroboi',
          error: error instanceof Error ? error.message : String(error),
        },
      ],
    };
  }

  await storePayload(origin, payload);

  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}, stale-while-revalidate=120`,
      'X-News-Cache': 'miss',
    },
  });
}
