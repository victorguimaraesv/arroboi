/**
 * Arroboi — leitura ao vivo das notícias da pecuária (ABCZ + portais do setor).
 *
 * Módulo puro (sem dependências): parsing de RSS/Atom, da listagem da ABCZ e
 * das páginas de matéria. Usado por `functions/api/news.js` (Cloudflare Pages
 * Function) e testável direto no Node (`node scripts/check-news-feed.mjs`).
 *
 * Regra: nada de dado inventado. Se um portal falhar/limitar, o item não entra
 * e a falha vai em `failures` para a UI mostrar estado honesto de erro/recarga.
 */

const MONTHS = {
  janeiro: 1,
  fevereiro: 2,
  marco: 3,
  'março': 3,
  abril: 4,
  maio: 5,
  junho: 6,
  julho: 7,
  agosto: 8,
  setembro: 9,
  outubro: 10,
  novembro: 11,
  dezembro: 12,
};

const ENTITIES = {
  amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', hellip: '…',
  ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', ndash: '–', mdash: '—',
  ordm: 'º', ordf: 'ª', deg: '°', middot: '·', bull: '•', laquo: '«', raquo: '»',
  aacute: 'á', agrave: 'à', acirc: 'â', atilde: 'ã', eacute: 'é', ecirc: 'ê',
  iacute: 'í', oacute: 'ó', ocirc: 'ô', otilde: 'õ', uacute: 'ú', ccedil: 'ç',
  Aacute: 'Á', Agrave: 'À', Acirc: 'Â', Atilde: 'Ã', Eacute: 'É', Ecirc: 'Ê',
  Iacute: 'Í', Oacute: 'Ó', Ocirc: 'Ô', Otilde: 'Õ', Uacute: 'Ú', Ccedil: 'Ç',
};

export function decodeEntities(input) {
  return String(input ?? '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try {
        return String.fromCodePoint(parseInt(hex, 16));
      } catch {
        return ' ';
      }
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      try {
        return String.fromCodePoint(Number(dec));
      } catch {
        return ' ';
      }
    })
    .replace(/&([a-zA-Z]+);/g, (match, name) => ENTITIES[name] ?? ENTITIES[name.toLowerCase()] ?? match);
}

export function stripHtml(input) {
  let text = String(input ?? '');
  text = text.replace(/<!\[CDATA\[/g, '').replace(/\]\]>/g, '');
  text = text.replace(/<span[^>]*class="[^"]*excerpt-hellip[^"]*"[^>]*>[\s\S]*?<\/span>/gi, ' ');
  text = text.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  text = text.replace(/<br\s*\/?>/gi, ' ');
  text = text.replace(/<\/p>/gi, '. ');
  text = text.replace(/<[^>]+>/g, ' ');
  text = decodeEntities(text);
  return text
    .replace(/\[(…|\.\.\.)\]/g, ' ')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/([.,;:!?])(?=[A-Za-zÀ-ÿ])/g, '$1 ')
    .replace(/\s+/g, ' ')
    .replace(/(\.\s*){2,}/g, '. ')
    .trim();
}

/**
 * Corta para N frases / N caracteres preservando o começo (fato principal).
 * A quebra de frase exige espaço depois da pontuação, então "R$ 394,60" e
 * "698.777" (decimal com ponto) nunca partem a frase no meio.
 */
export function condense(input, maxSentences = 3, maxChars = 420) {
  const clean = String(input ?? '')
    .replace(/<![^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return '';
  const sentences = clean.split(/(?<=[.!?…])\s+/).filter(Boolean);
  let picked = sentences.slice(0, maxSentences);
  let out = picked.join(' ').trim();
  if (!out) out = clean;
  if (out.length > maxChars) {
    // Fecha em frase inteira quando possível; só corta na palavra se não der.
    while (picked.length > 1 && picked.join(' ').length > maxChars) picked = picked.slice(0, -1);
    out = picked.join(' ').trim();
    if (out.length > maxChars) {
      out = `${out.slice(0, maxChars - 1).replace(/\s+\S*$/, '')}…`;
    }
  }
  if (out && !/[.!?…]$/.test(out)) out = `${out}.`;
  return out.trim();
}


export function slugify(input) {
  return String(input ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function readingMinutes(text) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** "23 de dezembro, 2026" -> ISO (meio-dia UTC para não cair no dia anterior). */
export function parseBrazilianDate(text) {
  const match = String(text ?? '')
    .toLowerCase()
    .match(/(\d{1,2})\s+de\s+([a-zç]+)[,\s]+(\d{4})/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = MONTHS[match[2]];
  const year = Number(match[3]);
  if (!day || !month || !year) return null;
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).toISOString();
}

export function safeIso(value) {
  const time = Date.parse(String(value ?? ''));
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

function pick(block, patterns) {
  for (const pattern of patterns) {
    const match = block.match(pattern);
    if (match && match[1]) return match[1];
  }
  return '';
}

/** RSS 2.0 (`<item>`) e Atom (`<entry>`) -> lista normalizada. */
export function parseFeed(xml, limit = 6) {
  const raw = String(xml ?? '');
  const isAtom = /<entry[\s>]/i.test(raw);
  const blocks = (isAtom ? raw.split(/<entry[\s>]/i) : raw.split(/<item[\s>]/i)).slice(1);
  const items = [];
  for (const block of blocks) {
    if (items.length >= limit) break;
    const title = stripHtml(pick(block, [/<title[^>]*>([\s\S]*?)<\/title>/i]));
    let link = pick(block, [/<link[^>]*>([\s\S]*?)<\/link>/i]).trim();
    if (!link) link = pick(block, [/<link[^>]*href="([^"]+)"/i]).trim();
    link = decodeEntities(link).trim();
    const published =
      safeIso(pick(block, [/<pubDate>([\s\S]*?)<\/pubDate>/i, /<published>([\s\S]*?)<\/published>/i, /<updated>([\s\S]*?)<\/updated>/i])) ?? null;
    const contentEncoded = pick(block, [/<content:encoded>([\s\S]*?)<\/content:encoded>/i]);
    const descriptionRaw = pick(block, [
      /<description>([\s\S]*?)<\/description>/i,
      /<summary[^>]*>([\s\S]*?)<\/summary>/i,
    ]);
    // Prefere o primeiro parágrafo do corpo (texto corrido, sem chamada nem
    // "O post ... apareceu primeiro em ..."); o resumo do feed é o reserva.
    const firstParagraph = (contentEncoded.match(/<p[^>]*>([\s\S]*?)<\/p>/i) ?? [])[1] ?? '';
    const description = stripHtml(firstParagraph || descriptionRaw || contentEncoded);
    const categories = [...block.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map((m) => stripHtml(m[1]));
    if (!title || !/^https?:\/\//i.test(link)) continue;
    items.push({ title, url: link, published_at: published, description: description || '', categories });
  }
  return items;
}

/** Listagem pública de notícias da ABCZ (`a.lista-item`). */
export function parseAbczList(html, limit = 6) {
  const out = [];
  const anchors = String(html ?? '').matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi);
  for (const anchor of anchors) {
    if (out.length >= limit) break;
    const attrs = anchor[1] ?? '';
    const inner = anchor[2] ?? '';
    if (!/lista-item/.test(attrs)) continue;
    const href = (attrs.match(/href="([^"]+)"/i) ?? [])[1] ?? '';
    const title = stripHtml((inner.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i) ?? [])[1] ?? '');
    const dateText = stripHtml((inner.match(/class="data"[^>]*>([\s\S]*?)<\/div>/i) ?? [])[1] ?? '');
    if (!title || !href) continue;
    const url = href.startsWith('http') ? href : `https://www.abcz.org.br${href.startsWith('/') ? '' : '/'}${href}`;
    out.push({ title, url, published_at: parseBrazilianDate(dateText) });
  }
  return out;
}

/** `<meta name="description" content="...">` (ordem dos atributos livre). */
export function extractMetaDescription(html) {
  const raw = String(html ?? '');
  const direct = raw.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["'][^>]*>/i);
  if (direct?.[1]) return stripHtml(direct[1]);
  const reverse = raw.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']description["'][^>]*>/i);
  if (reverse?.[1]) return stripHtml(reverse[1]);
  const og = raw.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["'][^>]*>/i);
  return og?.[1] ? stripHtml(og[1]) : '';
}

/**
 * Lede da matéria da ABCZ (`<div class="conteudo-texto">`): linha de apoio em
 * `<em>` + primeiro bloco de texto. A ABCZ separa os blocos com `<br><br>`.
 */
export function extractFirstParagraph(html) {
  const body = String(html ?? '').match(/<div[^>]*class="[^"]*conteudo-texto[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
  if (!body?.[1]) return '';
  const chunks = body[1]
    .split(/<br\s*\/?>\s*<br\s*\/?>|<\/p>/i)
    .map((chunk) => stripHtml(chunk))
    .filter((chunk) => chunk.length > 30);
  return chunks
    .slice(0, 2)
    .map((chunk) => (/[.!?…]$/.test(chunk) ? chunk : `${chunk}.`))
    .join(' ');
}

/** Remove chamadas de rodapé de feed ("O post ... apareceu primeiro em ..."). */
export function cleanBoilerplate(text) {
  return String(text ?? '')
    .replace(/\s*O post\b[\s\S]*?apareceu primeiro em[^.]*\.?\s*$/i, ' ')
    .replace(/\s*The post\b[\s\S]*?appeared first on[^.]*\.?\s*$/i, ' ')
    .replace(/\s*O post\b[\s\S]*$/i, ' ')
    .replace(/\s*The post\b[\s\S]*$/i, ' ')
    .replace(/\s*apareceu primeiro em[\s\S]*$/i, ' ')
    .replace(/\s*Leia (tamb[ée]m|mais)\s*:.*$/i, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}


/** Só entra no feed o que é da pecuária de corte/leite (evita grão, clima solto, política). */
export const LIVESTOCK_KEYWORDS =
  /pecu[aá]ri|boi\b|bois\b|boi gordo|gado|bezerr|novilh|nelore|zebu|arroba|carne bovina|bovinocultura|frigor[íi]fic|leite|leiteir|latic[ií]nio|aftosa|brucelose|sanidade animal|defesa sanit|vigil[âa]ncia|leil[aã]o|remate|abcz|rebanho|confinamento|matrizes?\b|touros?\b|s[êe]men|embri[aã]o|gen[ée]tica|genom|exposta|expozebu|pastagem|recria|engorda|abate|exporta[cç][õo]es de carne|embarques? de (carne|bovinos?)|iagro|ganad|ganader|vacun|vacuno|novill|terner|rodeo|hacienda|faena|senacsa|arp\b|lecher|engorde|invernada|pastura|forraje|abigeato|brangus|braford|hereford|bovinos?\b|producci[óo]n de carne/i;

/**
 * Palavras em espanhol do feed paraguaio: o mesmo filtro cobre BR e PY, então
 * um portal agropecuário paraguaio entra com "ganado", "novillo", "frigorífico"
 * etc. do mesmo jeito que o brasileiro entra com "boi gordo" e "arroba".
 */
export function isLivestockNews(text) {
  return LIVESTOCK_KEYWORDS.test(String(text ?? ''));
}

/**
 * Assuntos que aparecem em portal de agro mas não são pecuária: grão, café,
 * política, salário, animais de outra cadeia. O título manda — se cair aqui, o
 * item não entra, mesmo que o resumo cite "leilão" ou "bovinos" de passagem.
 * O limite usa `(?![A-Za-zÀ-ÿ])` porque `\b` não funciona depois de acento.
 */
export const OFF_TOPIC_KEYWORDS =
  /caf[ée](?![A-Za-zÀ-ÿ])|soja(?![A-Za-zÀ-ÿ])|milho(?![A-Za-zÀ-ÿ])|trigo(?![A-Za-zÀ-ÿ])|algod[ãa]o|arroz(?![A-Za-zÀ-ÿ])|cana-de|a[çc][úu]car|etanol|biodiesel|petr[óo]leo|sal[áa]rio|escala 6|bets(?![A-Za-zÀ-ÿ])|jabuticaba|bis[õo]es|ferrageamento|su[íi]no|suinocultura|frango|avicultura|ovos(?![A-Za-zÀ-ÿ])|c[íi]tricos|feij[ãa]o|mandioca|sorgo|trator|colheitadeira|vegeta[çc][ãa]o nativa/i;

export function isOffTopic(title) {
  return OFF_TOPIC_KEYWORDS.test(String(title ?? ''));
}

const THEME_RULES = [
  ['sanidade', /aftosa|brucelose|sanidade|vacina|vacunaci|doen[cç]a|vigil[âa]ncia|defesa sanit|febre|surto|iagro|notifica|senacsa|abigeato/i],
  ['leiloes', /leil[aã]o|remate|preg[aã]o|expozebu|expo(leite|gen[ée]tica)|martelo|pista|feria(?![A-Za-zÀ-ÿ])/i],
  ['leite', /leite(?![A-Za-zÀ-ÿ])|leiteir|latic[ií]nio|gir leiteiro|lecher|tambo/i],
  ['clima', /chuva|clima|calor|seca(?![A-Za-zÀ-ÿ])|frente fria|tempo seco|previs[aã]o|inundaci|crecida|crecient|lluvia|sequ[íi]a|temporal|el ni[ñn]o|cat[áa]strofe|meteorolog/i],
  ['manejo', /pastag|pastur|forrag|forraj|confinament|engorda|engorde|recria|invernada|bem-estar|bienestar|manejo|piquete|suplement|nutri[cç][aã]o animal|realoca|reubicar/i],
  ['genetica', /gen[ée]tica|genom|s[êe]men|registro|geneal|ceip|embri[aã]o|\bfiv\b|\bpive\b|nelore|zebu|ra[cç]as(?![A-Za-zÀ-ÿ])|tabapu|\bsindi\b|guzer|\bboran\b|melhoramento|brangus|braford|hereford/i],
  ['tecnologia', /tecnolog|digital|software|drone|rastreab|intelig[êe]ncia artificial|\bia(?![A-Za-zÀ-ÿ])|trazabilidad/i],
  [
    'mercado',
    /exporta|embarque|china|d[oó]lar|abiec|frigor[íi]fic|faena|precio|novillo|boi gordo|arroba|cotizaci|cr[ée]dito|financier|inversi|refinanci|mercado/i,
  ],
  ['pracas', /pra[cç]a|regi[aã]o|estado de|mato grosso|goi[aá]s|minas gerais|paran[aá]|rio grande|departamento|itap[úu]a|misiones|ñeembuc|neembuc|concepci[óo]n|amambay/i],
];

export function classifyTheme(title, summary = '') {
  const text = `${title} ${summary}`;
  for (const [theme, rule] of THEME_RULES) {
    if (rule.test(text)) return theme;
  }
  return 'mercado';
}

/**
 * Portais acompanhados ao vivo — Brasil e Paraguai.
 * `feed` = RSS/Atom; `html` = listagem pública; `country` define o selo BR/PY.
 */
export const LIVE_SOURCES = [
  {
    id: 'abcz',
    badge: 'ABCZ',
    name: 'Associação Brasileira de Criadores de Zebu (ABCZ)',
    site_url: 'https://www.abcz.org.br/noticias',
    kind: 'html',
    country: 'BR',
    max_items: 6,
  },
  {
    id: 'canalrural',
    badge: 'Canal Rural',
    name: 'Canal Rural',
    site_url: 'https://www.canalrural.com.br/pecuaria/',
    feed: 'https://www.canalrural.com.br/feed/',
    kind: 'rss',
    country: 'BR',
    max_items: 4,
  },
  {
    id: 'abiec',
    badge: 'ABIEC',
    name: 'ABIEC — Associação Brasileira das Indústrias Exportadoras de Carnes',
    site_url: 'https://abiec.com.br/noticias/',
    feed: 'https://abiec.com.br/feed/',
    kind: 'rss',
    country: 'BR',
    max_items: 4,
  },
  {
    id: 'comprerural',
    badge: 'Compre Rural',
    name: 'Compre Rural',
    site_url: 'https://www.comprerural.com/',
    feed: 'https://www.comprerural.com/feed/',
    kind: 'rss',
    country: 'BR',
    max_items: 4,
  },
  {
    id: 'pdoagro',
    badge: 'Portal do Agronegócio',
    name: 'Portal do Agronegócio',
    site_url: 'https://www.portaldoagronegocio.com.br/pecuaria/bovinos-de-corte',
    feed: 'https://www.portaldoagronegocio.com.br/feed',
    kind: 'rss',
    country: 'BR',
    max_items: 4,
  },
  {
    id: 'valoragro',
    badge: 'Valor Agro',
    name: 'Valor Agro — Primeiro portal de notícias agropecuárias do Paraguai',
    site_url: 'https://www.valoragro.com.py/',
    feed: 'https://www.valoragro.com.py/feed/',
    kind: 'rss',
    country: 'PY',
    max_items: 6,
  },
];

const USER_AGENT = 'ArroboiNewsBot/1.0 (+https://arroboi.pages.dev; leitura de RSS/listagem pública)';
const REQUEST_TIMEOUT_MS = 7000;

async function fetchText(fetchImpl, url, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/html;q=0.9, */*;q=0.5',
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

function toItem(entry, source) {
  const summary = condense(cleanBoilerplate(entry.description ?? entry.summary ?? ''), 3, 440);
  if (!summary || !entry.published_at) return null;
  const slugBase = slugify(entry.title);
  const country = source.country === 'PY' ? 'PY' : 'BR';
  return {
    id: `live-${source.id}-${slugBase.slice(0, 48) || 'materia'}`,
    slug: `${slugBase || 'materia'}-${source.id}`,
    title: entry.title,
    summary,
    theme: classifyTheme(entry.title, summary),
    country_code: country,
    source_id: source.id,
    source_badge: source.badge,
    source_name: source.name,
    source_url: entry.url,
    published_at: entry.published_at,
    reading_minutes: readingMinutes(`${entry.title} ${summary}`),
    credit: 'Redação Arroboi',
    live: true,
  };
}

/**
 * Lê os portais e devolve o payload de `/api/news`.
 * Nada é inventado: portal que falha entra em `failures` e item sem resumo ou
 * sem data fica de fora. Se todos falharem: `{ ok: false, items: [] }`.
 */
export async function buildNewsPayload(options = {}) {
  const fetchImpl = options.fetchImpl ?? ((...args) => fetch(...args));
  const now = options.now ?? new Date();
  const liveSources = options.liveSources ?? LIVE_SOURCES;
  const failures = [];
  const collected = [];

  await Promise.all(
    liveSources.map(async (source) => {
      try {
        if (source.kind === 'html') {
          const html = await fetchText(fetchImpl, source.site_url);
          const list = parseAbczList(html, source.max_items ?? 6);
          if (!list.length) throw new Error('listagem sem matérias reconhecíveis');
          const detailed = await Promise.all(
            list.map(async (entry) => {
              try {
                const page = await fetchText(fetchImpl, entry.url);
                const description = extractFirstParagraph(page) || extractMetaDescription(page);
                return { ...entry, description };
              } catch {
                return { ...entry, description: '' };
              }
            }),
          );
          for (const entry of detailed) {
            const item = toItem(entry, source);
            if (item) collected.push(item);
          }
          return;
        }
        const xml = await fetchText(fetchImpl, source.feed);
        const parsed = parseFeed(xml, 14);
        if (!parsed.length) throw new Error('feed sem itens');
        let count = 0;
        for (const entry of parsed) {
          if (count >= (source.max_items ?? 4)) break;
          if (isOffTopic(entry.title)) continue;
          if (!isLivestockNews(`${entry.title} ${entry.description}`)) continue;
          const description = condense(entry.description, 3, 420);
          const item = toItem({ ...entry, description }, source);
          if (!item) continue;
          collected.push(item);
          count += 1;
        }
      } catch (error) {
        failures.push({
          source_id: source.id,
          badge: source.badge,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }),
  );

  const seen = new Set();
  const unique = [];
  for (const item of collected.sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))) {
    const urlKey = String(item.source_url ?? '').toLowerCase();
    const titleKey = slugify(item.title).slice(0, 60);
    if (!urlKey || seen.has(urlKey) || seen.has(`t:${titleKey}`)) continue;
    seen.add(urlKey);
    seen.add(`t:${titleKey}`);
    unique.push(item);
  }

  // Equilíbrio BR/PY: nenhum país pode ocupar o feed inteiro (12 BR + 8 PY).
  const perCountry = { BR: 12, PY: 8 };
  const balanced = [];
  for (const item of unique) {
    const code = item.country_code === 'PY' ? 'PY' : 'BR';
    if ((perCountry[code] ?? 0) <= 0) continue;
    perCountry[code] -= 1;
    balanced.push(item);
  }

  return {
    ok: balanced.length > 0,
    fetched_at: now.toISOString(),
    items: balanced,
    failures,
    sources: PUBLIC_SOURCES,
  };
}

/** Portais citados na UI (curadoria + leitura ao vivo) — Brasil e Paraguai. */
export const PUBLIC_SOURCES = [
  { id: 'abcz', badge: 'ABCZ', name: 'Associação Brasileira de Criadores de Zebu (ABCZ)', country: 'BR' },
  { id: 'portaldbo', badge: 'Portal DBO', name: 'Portal DBO', country: 'BR' },
  { id: 'globorural', badge: 'Globo Rural', name: 'Globo Rural', country: 'BR' },
  { id: 'pdoagro', badge: 'Portal do Agronegócio', name: 'Portal do Agronegócio', country: 'BR' },
  { id: 'canalrural', badge: 'Canal Rural', name: 'Canal Rural', country: 'BR' },
  { id: 'abiec', badge: 'ABIEC', name: 'ABIEC — Indústrias Exportadoras de Carnes', country: 'BR' },
  { id: 'comprerural', badge: 'Compre Rural', name: 'Compre Rural', country: 'BR' },
  { id: 'iagro', badge: 'IAGRO', name: 'IAGRO — Defesa Sanitária Animal de MS', country: 'BR' },
  { id: 'valoragro', badge: 'Valor Agro', name: 'Valor Agro (Paraguai)', country: 'PY' },
  { id: 'abccolor', badge: 'ABC Color Rural', name: 'ABC Color — ABC Rural (Paraguai)', country: 'PY' },
  { id: 'lanacionpy', badge: 'La Nación PY', name: 'La Nación (Paraguai)', country: 'PY' },
  { id: 'arp', badge: 'ARP', name: 'Asociación Rural del Paraguay (ARP)', country: 'PY' },
  { id: 'senacsa', badge: 'SENACSA', name: 'SENACSA — Calidad y Salud Animal (Paraguai)', country: 'PY' },
];

/** Crédito impresso em cada resumo publicado. */
export const NEWS_CREDIT = 'Redação Arroboi';

