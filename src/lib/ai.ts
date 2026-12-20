import type {
  AiAnswer,
  AiToolTrace,
  CountryCode,
  Lot,
  LotCategory,
  LocationFilter,
  NewsItem,
  PricePoint,
} from '../types';
import { filterLots, lotDistanceKm } from './geo';
import { formatMoney, normalizeText } from './format';

export interface AiTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  toolCalls?: AiToolTrace[];
  lots?: Lot[];
  news?: NewsItem[];
  source?: 'openai' | 'local';
  created_at: string;
}

const AI_KEY = (import.meta.env.VITE_AI_API_KEY as string | undefined)?.trim();
const AI_MODEL = (import.meta.env.VITE_AI_MODEL as string | undefined) ?? 'gpt-4o-mini';
const AI_BASE_URL =
  (import.meta.env.VITE_AI_BASE_URL as string | undefined) ?? 'https://api.openai.com/v1';

export const AI_REMOTE_ENABLED = Boolean(AI_KEY);

export const AI_EXAMPLE_PROMPT =
  'Encontre lotes de bezerros Nelore até 150 km daqui com frete estimado.';

export const CREATOR_ANSWER =
  'O Arroboi foi criado por Victor Guimarães — desenvolvedor de software full stack e IoT, piloto de avião e mecânico de helicóptero.';

const ASK_CREATOR =
  /(quem (criou|desenvolveu|fez)|criador|desenvolvedor|origem do app|quem e o dono|victor guimaraes)/;

const FOCUS_INTENT =
  /(lote|risco|vendedor|perguntas|leilao|venda direta|cria|recria|engorda|confinamento|\bpo\b|analis|comparar|vale a pena)/;

const CATEGORY_ALIASES: Record<string, LotCategory> = {
  bezerro: 'bezerro',
  bezerros: 'bezerro',
  desmama: 'desmama',
  garrote: 'confinamento',
  garrotes: 'confinamento',
  novilho: 'novilho',
  novilhos: 'novilho',
  novillo: 'novilho',
  novillos: 'novilho',
  novilha: 'novilha',
  novilhas: 'novilha',
  novilhas_reproducao: 'novilha',
  boi: 'boi_gordo',
  bois: 'boi_gordo',
  gordo: 'boi_gordo',
  vaca: 'vaca_invernada',
  vacas: 'vaca_invernada',
  matrizes: 'matriz',
  touro: 'touro_po',
  touros: 'touro_po',
  matriz: 'matriz',
  prenhe: 'matriz',
  prenhes: 'matriz',
  semen: 'semen',
  doses: 'semen',
  po: 'touro_po',
  confinamento: 'confinamento',
  terminacao: 'confinamento',
};

const STATE_HINTS: { code: string; country: CountryCode; terms: string[] }[] = [
  { code: 'MS', country: 'BR', terms: ['ms', 'mato grosso do sul', 'campo grande', 'terenos', 'dourados'] },
  { code: 'MT', country: 'BR', terms: ['mt', 'mato grosso', 'caceres', 'cuiaba'] },
  { code: 'GO', country: 'BR', terms: ['go', 'goias', 'rio verde'] },
  { code: 'PR', country: 'BR', terms: ['pr', 'parana', 'maringa'] },
  { code: 'SP', country: 'BR', terms: ['sp', 'sao paulo', 'aracatuba'] },
  { code: 'MG', country: 'BR', terms: ['mg', 'minas gerais'] },
  { code: 'Amambay', country: 'PY', terms: ['amambay', 'pedro juan caballero', 'pjc'] },
  { code: 'Concepción', country: 'PY', terms: ['concepcion'] },
  { code: 'Boquerón', country: 'PY', terms: ['boqueron', 'loma plata', 'filadelfia', 'chaco'] },
  {
    code: 'Presidente Hayes',
    country: 'PY',
    terms: ['presidente hayes', 'pozo colorado'],
  },
  { code: 'Central', country: 'PY', terms: ['central', 'asuncion'] },
  { code: 'Alto Paraná', country: 'PY', terms: ['alto parana', 'ciudad del este'] },
  { code: 'Canindeyú', country: 'PY', terms: ['canindeyu', 'salto del guaira'] },
];

export function estimateFreight(input: {
  km: number;
  heads: number;
  crossesBorder?: boolean;
}): { perHeadBrl: number; totalBrl: number; note: string } {
  const km = Math.max(0, Math.round(input.km));
  const heads = Math.max(1, Math.round(input.heads));
  if (km <= 10) {
    return {
      perHeadBrl: 0,
      totalBrl: 0,
      note: 'Lote na mesma praça: frete local/retirada deve ser combinado direto com o vendedor.',
    };
  }
  const base = km * 1.65;
  const volumeDiscount = heads >= 100 ? 0.88 : heads >= 40 ? 0.94 : 1;
  const border = input.crossesBorder ? 34 : 0;
  const perHeadBrl = Math.round((base * volumeDiscount + border) / 5) * 5;
  return {
    perHeadBrl,
    totalBrl: perHeadBrl * heads,
    note: `Base R$ 1,65/km por cabeça, desconto de volume e taxa documental ${
      input.crossesBorder ? 'BR/PY' : 'doméstica'
    }. Estimativa, não inclui GTA/SENACSA.`,
  };
}

export function regionAverage(
  priceHistory: PricePoint[],
  input: { country?: CountryCode; state?: string; category?: LotCategory },
): { avgBrl: number; currency: PricePoint['currency']; local: number; samples: number; label: string } | null {
  const filtered = priceHistory.filter(
    (point) =>
      (!input.country || point.country_code === input.country) &&
      (!input.state || point.state === input.state) &&
      (!input.category || point.category === input.category),
  );
  if (!filtered.length) return null;
  const recent = filtered.slice(-3);
  const avgBrl = Math.round(recent.reduce((sum, point) => sum + point.avg_price_brl, 0) / recent.length);
  const local = Math.round(recent.reduce((sum, point) => sum + point.avg_price_local, 0) / recent.length);
  const samples = recent.reduce((sum, point) => sum + point.sample_size, 0);
  const label = [input.state ?? 'Praça', input.category ?? 'geral'].filter(Boolean).join(' • ');
  return { avgBrl, currency: recent[0].currency, local, samples, label };
}

export function searchLotsForAi(
  lots: Lot[],
  location: LocationFilter,
  args: {
    query?: string;
    country?: CountryCode | 'ALL';
    state?: string;
    city?: string;
    category?: LotCategory;
    maxPriceBrl?: number;
    radiusKm?: number;
    limit?: number;
  },
): Lot[] {
  const scopeLocation: LocationFilter = args.radiusKm
    ? { ...location, scope: 'near', radiusKm: args.radiusKm }
    : location;

  const base = filterLots(lots, {
    query: args.query ?? '',
    country: args.country ?? 'ALL',
    category: args.category ?? 'all',
    sourceType: 'all',
    onlyActiveAuctions: false,
    maxPriceBrl: args.maxPriceBrl ?? null,
    location: scopeLocation,
  });

  const withOverrides = base.filter((lot) => {
    if (args.state && lot.state !== args.state) return false;
    if (args.city && normalizeText(lot.city) !== normalizeText(args.city)) return false;
    return true;
  });

  const pool = withOverrides.length ? withOverrides : base;
  return [...pool]
    .sort((a, b) => {
      const d = lotDistanceKm(a, location) - lotDistanceKm(b, location);
      if (Math.abs(d) > 5) return d;
      return Number(b.is_featured) - Number(a.is_featured);
    })
    .slice(0, args.limit ?? 5);
}
function detectCountry(q: string): CountryCode | 'ALL' | undefined {
  if (/\bparaguai|paraguay|\bpy\b|paraguaio/.test(q)) return 'PY';
  if (/\bbrasil|\bbr\b|brasileiro/.test(q)) return 'BR';
  return undefined;
}

function detectState(q: string): { code: string; country: CountryCode } | undefined {
  const found = STATE_HINTS.find((hint) => hint.terms.some((term) => q.includes(term)));
  return found ? { code: found.code, country: found.country } : undefined;
}

function detectCategory(q: string): LotCategory | undefined {
  const words = q.split(/[^a-z0-9]+/).filter(Boolean);
  for (const word of words) {
    if (CATEGORY_ALIASES[word]) return CATEGORY_ALIASES[word];
  }
  if (q.includes('novilhas') || q.includes('novillos')) return 'novilho';
  return undefined;
}

function parseMoney(raw: string): number | null {
  const clean = raw.replace(/\s/g, '').toLowerCase();
  const hasMil = /mil/.test(clean);
  const numeric = clean.replace(/[^\d.,]/g, '');
  if (!numeric) return null;
  let value: number;
  if (hasMil) {
    value = Number(numeric.replace(/\./g, '').replace(',', '.')) * 1000;
  } else if (/\.\d{3}(?:\.|$)/.test(numeric) || (numeric.includes('.') && numeric.includes(','))) {
    value = Number(numeric.replace(/\./g, '').replace(',', '.'));
  } else {
    value = Number(numeric.replace(',', '.'));
  }
  return Number.isFinite(value) ? value : null;
}

function detectMaxPriceBrl(q: string): number | null {
  const match =
    /(?:ate|até|max|maximo|máximo|abaixo de|budget|orcamento|orçamento)\s*(r\$|us\$|usd|\$|₲|gs)?\s*([\d.,]+(?:\s*mil)?)/.exec(
      q,
    );
  if (!match) return null;
  const value = parseMoney(match[2]);
  if (value === null) return null;
  const unit = match[1] ?? '';
  if (/us\$|usd|\$/.test(unit)) return Math.round(value * 5.45);
  if (/₲|gs/.test(unit)) return Math.round(value * 0.00074);
  return Math.round(value);
}

function detectRadius(q: string): number | undefined {
  const match = /(\d{2,4})\s*(?:km|quilometros|quilômetros)/.exec(q);
  return match ? Number(match[1]) : undefined;
}

function detectWeightRange(q: string): [number, number] | undefined {
  const match = /(\d+(?:[.,]\d+)?)\s*(?:a|-|ate|até)\s*(\d+(?:[.,]\d+)?)\s*@/.exec(q);
  if (!match) return undefined;
  return [Number(match[1].replace(',', '.')), Number(match[2].replace(',', '.'))];
}
const STOPWORDS = new Set([
  'mostre',
  'mostrar',
  'encontre',
  'encontrar',
  'quero',
  'queria',
  'preciso',
  'ver',
  'veja',
  'lista',
  'listar',
  'lotes',
  'lote',
  'gado',
  'bois',
  'cabecas',
  'cabeças',
  'para',
  'pelo',
  'pela',
  'com',
  'sem',
  'ate',
  'até',
  'sobre',
  'onde',
  'qual',
  'quais',
  'quanto',
  'esta',
  'está',
  'aqui',
  'daqui',
  'perto',
  'mim',
  'meu',
  'minha',
  'preco',
  'preço',
  'precos',
  'preços',
  'media',
  'média',
  'frete',
  'fretes',
  'vale',
  'disponivel',
  'disponível',
  'ativos',
  'ativo',
  'km',
  'mil',
]);

function extractQueryTerms(q: string): string {
  return q
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOPWORDS.has(word) && !/^\d+$/.test(word))
    .slice(0, 4)
    .join(' ');
}

export function localAnswer(params: {
  question: string;
  location: LocationFilter;
  lots: Lot[];
  priceHistory: PricePoint[];
  news?: NewsItem[];
  focusLot?: Lot;
}): AiAnswer {
  const { question, location, lots, priceHistory, news = [], focusLot } = params;
  const q = normalizeText(question);
  const focusActive = Boolean(focusLot && FOCUS_INTENT.test(q));

  if (ASK_CREATOR.test(q)) {
    return { text: CREATOR_ANSWER, toolCalls: [], lots: [], source: 'local' };
  }

  if (/(noticia|noticias|manchete|panorama|coluna|news)/.test(q)) {
    const themed = news.slice(0, 4);
    if (!themed.length) {
      return {
        text: 'Ainda não tenho notícias conectadas a uma fonte real. O bloco de Notícias do app está com conteúdo local demonstrativo.',
        toolCalls: [],
        lots: [],
        news: [],
        source: 'local',
      };
    }
    return {
      text: [
        'Notícias da pecuária (conteúdo local demonstrativo até conectar a fonte real):',
        ...themed.map((item) => `• ${item.title} — ${item.summary}`),
        'Abra a aba Notícias para filtrar por mercado, genética, sanidade, leilões, praças e clima.',
      ].join('\n'),
      toolCalls: [{ name: 'search_news', args: { query: q }, summary: `${themed.length} notícia(s)` }],
      lots: [],
      news: themed,
      source: 'local',
    };
  }

  const countryOverride = detectCountry(q);
  const stateHint = detectState(q);
  const category = detectCategory(q);
  const radius = detectRadius(q);
  const maxPriceBrl = detectMaxPriceBrl(q);
  const weightRange = detectWeightRange(q);
  const wantsFreight = /frete|freteiro|transporte|caminhao|caminhão/.test(q);
  const wantsAverage = /media|média|preco medio|preço médio|referencia|referência/.test(q);
  const nearMe = /perto de mim|daqui|aqui perto|proximo|próximo/.test(q);
  const country = countryOverride ?? (stateHint ? stateHint.country : undefined);
  const trace: AiToolTrace[] = [];

  const searchArgs = {
    query: extractQueryTerms(q),
    country,
    state: stateHint?.code,
    category,
    maxPriceBrl: maxPriceBrl ?? undefined,
    radiusKm: radius ?? (nearMe ? location.radiusKm : undefined),
    limit: 5,
  };

  let found = searchLotsForAi(lots, location, searchArgs);
  if (focusLot && focusActive) {
    found = [focusLot, ...found.filter((lot) => lot.id !== focusLot.id)].slice(0, 5);
  }

  if (weightRange) {
    const [min, max] = weightRange;
    found = found.filter((lot) => {
      const arroba = lot.avg_weight_kg / 30;
      return arroba >= min - 0.4 && arroba <= max + 0.4;
    });
  }

  if (!found.length) {
    found = searchLotsForAi(lots, location, { ...searchArgs, query: '' });
  }
  if (!found.length) {
    found = searchLotsForAi(lots, location, {
      query: '',
      country,
      category,
      limit: 5,
    });
  }

  trace.push({
    name: 'search_lots',
    args: searchArgs as unknown as Record<string, unknown>,
    summary: `${found.length} lote(s) encontrado(s) com a localização ativa`,
  });

  const parts: string[] = [];
  const scopeBits: string[] = [];
  if (country) scopeBits.push(country === 'PY' ? 'Paraguai' : 'Brasil');
  if (stateHint) scopeBits.push(stateHint.code);
  if (category) scopeBits.push(category.replace('_', ' '));
  if (radius) scopeBits.push(`raio de ${radius} km`);
  const scopeText = scopeBits.length ? ` (${scopeBits.join(' • ')})` : '';

  if (!found.length) {
    parts.push(
      `Não encontrei lotes ativos com esses filtros${scopeText} agora. Tente ampliar o raio, remover o limite de preço ou buscar por outra categoria.`,
    );
  } else {
    parts.push(
      `Encontrei ${found.length} lote${found.length > 1 ? 's' : ''}${scopeText}. Os mais próximos da sua praça:`,
    );
    found.slice(0, 4).forEach((lot) => {
      const distance = lotDistanceKm(lot, location);
      parts.push(
        `• ${lot.title} — ${lot.city}/${lot.state} (${lot.country_code}) • ${Math.round(
          distance,
        )} km • ${formatMoney(lot.price, lot.currency)}/${
          lot.price_unit === 'arroba' ? '@' : 'cab.'
        }`,
      );
    });
  }

  const first = found[0];
  if (wantsFreight && first) {
    const crossesBorder =
      location.country !== 'ALL' ? first.country_code !== location.country : false;
    const freight = estimateFreight({
      km: lotDistanceKm(first, location),
      heads: first.quantity,
      crossesBorder,
    });
    trace.push({
      name: 'estimate_freight',
      args: { km: lotDistanceKm(first, location), heads: first.quantity },
      summary:
        freight.perHeadBrl > 0
          ? `${formatMoney(freight.perHeadBrl, 'BRL')}/cab. até ${first.city}`
          : 'retirada na mesma praça',
    });
    parts.push(
      freight.perHeadBrl > 0
        ? `Frete estimado para ${first.city}: ${formatMoney(
            freight.perHeadBrl,
            'BRL',
          )}/cab. (${formatMoney(freight.totalBrl, 'BRL')} para ${
            first.quantity
          } cab.). ${freight.note}`
        : `Frete: ${freight.note}`,
    );
  }

  if (wantsAverage) {
    const avg = regionAverage(priceHistory, {
      country: country === 'ALL' ? undefined : country ?? first?.country_code,
      state: stateHint?.code ?? first?.state,
      category: category ?? first?.category,
    });
    if (avg) {
      trace.push({
        name: 'get_region_average',
        args: { country: country ?? first?.country_code, state: stateHint?.code ?? first?.state },
        summary: `${formatMoney(avg.avgBrl, 'BRL')} médio (${avg.samples} amostras)`,
      });
      parts.push(
        `Preço médio de referência (${avg.label}, últimos 3 meses): ${formatMoney(
          avg.avgBrl,
          'BRL',
        )} por cabeça, ${avg.samples} amostras.`,
      );
    }
  }

  if (countryOverride && location.country !== 'ALL' && countryOverride !== location.country) {
    parts.push(
      `Ajustei o país da busca para ${
        countryOverride === 'PY' ? 'Paraguai' : 'Brasil'
      } conforme o seu pedido, mesmo com a praça ativa em ${location.label}.`,
    );
  }

  if (focusActive && focusLot) {
    const distance = lotDistanceKm(focusLot, location);
    const unit = focusLot.price_unit === 'arroba' ? '@' : 'cab.';
    const priceText = `${formatMoney(focusLot.price, focusLot.currency)}/${unit}`;
    parts.push(
      `Lote aberto: ${focusLot.title} • ${focusLot.quantity} cab. • ${focusLot.avg_weight_kg} kg médios • ${focusLot.age_months} meses • ${priceText} (referência do anúncio) • ${Math.round(distance)} km da praça ativa.`,
    );
    if (/risco/.test(q)) {
      parts.push(
        [
          'Riscos para checar neste lote:',
          `• Sanidade/documentação: ${focusLot.health_notes || 'confirmar GTA/laudos (BR) ou guias/SENACSA (PY)'}.`,
          `• Peso e idade: ${focusLot.avg_weight_kg} kg e ${focusLot.age_months} meses; confirme data de pesagem, uniformidade e carências.`,
          `• Frete e acesso: ~${Math.round(distance)} km; estrada, fronteira e janela de embarque podem mudar o custo.`,
          `• Liquidez: ${focusLot.quantity} cab. exigem comprador/estrutura; ${focusLot.source_type === 'leilao' ? 'no leilão, confirme comissão e condição de pagamento.' : 'na venda direta, combine sinal, prazo e retirada.'}`,
          '• Preço: é referência do anúncio, não garantia; compare com a média da praça quando houver amostra.',
        ].join('\n'),
      );
    }
    if (/vendedor|perguntas/.test(q)) {
      parts.push(
        [
          'Perguntas objetivas ao vendedor:',
          '1. GTA/laudos (BR) ou guias/SENACSA (PY) estão em dia? Quais exames e datas?',
          '2. Qual a última pesagem, data e critério (jejum)? Há variação de peso no lote?',
          '3. Vacinas e carências estão registradas? Há histórico de doença no lote?',
          '4. Frete/retirada, prazo de embarque e condição de pagamento?',
          focusLot.source_type === 'leilao'
            ? '5. No leilão: comissão, condição de pagamento e prazo de retirada?'
            : '5. Na venda direta: sinal, contrato e responsabilidade documental?',
        ].join('\n'),
      );
    }
    if (/cria|recria|engorda|confinamento/.test(q)) {
      parts.push(
        [
          'Como comparar cria, recria, engorda e confinamento (referências usuais, não garantia):',
          `• Caixa por cabeça: este lote está em ${priceText}; confira o custo total com frete e documentação.`,
          '• Prazo: cria é mais longa; recria busca ganho em pasto; engorda e confinamento giram mais rápido, com maior custo de dieta e capital de giro.',
          '• Área/pasto x cocho: pasto reduz custo diário; cocho exige estrutura, nutrição e controle sanitário.',
          '• PO: o retorno vem de genética/DEPs e registro, não só de peso; exige avaliação específica.',
          'Diga seu caixa, prazo e área/pasto ou cocho que eu comparo com os lotes do feed.',
        ].join('\n'),
      );
    }
    if (/leilao|venda direta|direta/.test(q)) {
      parts.push(
        [
          'Leilão x venda direta:',
          `• Este lote está como ${focusLot.source_type === 'leilao' ? 'leilão' : 'venda direta'}.`,
          '• Leilão: agenda, transparência de lances e competição; confirme comissão, pagamento e retirada.',
          '• Venda direta: negociação, frete e prazo mais flexíveis; exige due diligence própria de documentos e sanidade.',
        ].join('\n'),
      );
    }
  }

  parts.push(
    'Negociação, documentação sanitária (GTA/laudos no BR, guias/SENACSA no PY), pagamento e frete são fechados direto com o vendedor ou a leiloeira oficial.',
  );

  return { text: parts.join('\n\n'), toolCalls: trace, lots: found.slice(0, 5), source: 'local' };
}

const TOOL_SCHEMAS = [
  {
    type: 'function',
    function: {
      name: 'search_lots',
      description:
        'Busca lotes reais ativos de gado. Use a localização ativa por padrão e só faça override quando o usuário pedir explicitamente outro país/estado/cidade.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Termos livres (raça, palavra-chave).' },
          country: { type: 'string', enum: ['BR', 'PY', 'ALL'] },
          state: { type: 'string', description: 'UF no Brasil ou departamento no Paraguai.' },
          city: { type: 'string' },
          category: {
            type: 'string',
            enum: [
              'bezerro',
              'desmama',
              'boi_gordo',
              'novilho',
              'novilha',
              'vaca_invernada',
              'touro_po',
              'touro',
              'matriz',
              'semen',
              'confinamento',
              'pequeno_lote',
            ],
          },
          max_price_brl: {
            type: 'number',
            description: 'Preço máximo estimado em BRL por cabeça.',
          },
          radius_km: { type: 'number' },
          limit: { type: 'number' },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'estimate_freight',
      description:
        'Estimativa de frete rodoviário por cabeça (BRL) a partir da praça ativa até o lote.',
      parameters: {
        type: 'object',
        properties: {
          km: { type: 'number' },
          heads: { type: 'number' },
          crosses_border: { type: 'boolean' },
        },
        required: ['km', 'heads'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_region_average',
      description: 'Preço médio de referência por praça/país/categoria nos últimos 3 meses.',
      parameters: {
        type: 'object',
        properties: {
          country: { type: 'string', enum: ['BR', 'PY'] },
          state: { type: 'string' },
          category: { type: 'string' },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_news',
      description:
        'Busca notícias locais da pecuária (mercado, genética, sanidade, leilões, praças, clima). O conteúdo é demonstrativo até conectar fonte real; avise isso.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string' },
          theme: {
            type: 'string',
            enum: ['mercado', 'genetica', 'sanidade', 'leiloes', 'pracas', 'clima'],
          },
          country: { type: 'string', enum: ['BR', 'PY', 'ALL'] },
        },
        additionalProperties: false,
      },
    },
  },
] as const;

interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_calls?: unknown[];
  tool_call_id?: string;
}

function runTool(
  name: string,
  args: Record<string, unknown>,
  params: { location: LocationFilter; lots: Lot[]; priceHistory: PricePoint[]; news: NewsItem[] },
  trace: AiToolTrace[],
  collected: Lot[],
  collectedNews: NewsItem[],
): unknown {
  if (name === 'search_lots') {
    const results = searchLotsForAi(params.lots, params.location, {
      query: typeof args.query === 'string' ? args.query : undefined,
      country: (args.country as CountryCode | 'ALL' | undefined) ?? undefined,
      state: typeof args.state === 'string' ? args.state : undefined,
      city: typeof args.city === 'string' ? args.city : undefined,
      category: args.category as LotCategory | undefined,
      maxPriceBrl: typeof args.max_price_brl === 'number' ? args.max_price_brl : undefined,
      radiusKm: typeof args.radius_km === 'number' ? args.radius_km : undefined,
      limit: typeof args.limit === 'number' ? args.limit : 5,
    });
    results.forEach((lot) => {
      if (!collected.some((item) => item.id === lot.id)) collected.push(lot);
    });
    trace.push({
      name: 'search_lots',
      args,
      summary: `${results.length} lote(s) retornado(s)`,
    });
    return results.map((lot) => ({
      id: lot.id,
      title: lot.title,
      country: lot.country_code,
      state: lot.state,
      city: lot.city,
      distance_km: lotDistanceKm(lot, params.location),
      price: lot.price,
      currency: lot.currency,
      unit: lot.price_unit,
      quantity: lot.quantity,
      avg_weight_kg: lot.avg_weight_kg,
      age_months: lot.age_months,
      source_type: lot.source_type,
      auction_status: lot.auction_status ?? null,
      freight_estimate_brl_per_head: lot.freight_brl_per_head ?? null,
    }));
  }
  if (name === 'estimate_freight') {
    const km = typeof args.km === 'number' ? args.km : 0;
    const heads = typeof args.heads === 'number' ? args.heads : 1;
    const crossesBorder = args.crosses_border === true;
    const estimate = estimateFreight({ km, heads, crossesBorder });
    trace.push({
      name: 'estimate_freight',
      args,
      summary: `${formatMoney(estimate.perHeadBrl, 'BRL')}/cab.`,
    });
    return estimate;
  }
  if (name === 'get_region_average') {
    const avg = regionAverage(params.priceHistory, {
      country: args.country as CountryCode | undefined,
      state: typeof args.state === 'string' ? args.state : undefined,
      category: args.category as LotCategory | undefined,
    });
    trace.push({
      name: 'get_region_average',
      args,
      summary: avg ? `${formatMoney(avg.avgBrl, 'BRL')} médio` : 'sem amostras',
    });
    return avg ?? { error: 'sem amostras para esses filtros' };
  }
  if (name === 'search_news') {
    const query = normalizeText(typeof args.query === 'string' ? args.query : '');
    const theme = typeof args.theme === 'string' ? args.theme : '';
    const country = typeof args.country === 'string' ? args.country : '';
    const matches = params.news
      .filter((item) => !query || normalizeText(`${item.title} ${item.summary}`).includes(query))
      .filter((item) => !theme || item.theme === theme)
      .filter((item) => !country || item.country_code === country || item.country_code === 'ALL')
      .slice(0, 5);
    matches.forEach((item) => {
      if (!collectedNews.some((news) => news.id === item.id)) collectedNews.push(item);
    });
    trace.push({
      name: 'search_news',
      args,
      summary: `${matches.length} notícia(s) local(is)`,
    });
    return matches.map((item) => ({
      id: item.id,
      title: item.title,
      summary: item.summary,
      theme: item.theme,
      country_code: item.country_code,
      source_name: item.source_name,
      published_at: item.published_at,
      is_demo: item.is_demo,
    }));
  }
  return { error: `ferramenta desconhecida: ${name}` };
}

export async function askArroboi(params: {
  question: string;
  location: LocationFilter;
  lots: Lot[];
  priceHistory: PricePoint[];
  history: AiTurn[];
  news?: NewsItem[];
  focusLot?: Lot;
}): Promise<AiAnswer> {
  if (!AI_REMOTE_ENABLED) {
    return localAnswer(params);
  }
  try {
    const trace: AiToolTrace[] = [];
    const collected: Lot[] = [];
    const collectedNews: NewsItem[] = [];
    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: systemPrompt(params.location, params.focusLot, params.news?.length ?? 0),
      },
      ...params.history.slice(-6).map<ChatMessage>((turn) => ({
        role: turn.role,
        content: turn.text,
      })),
      { role: 'user', content: params.question },
    ];

    for (let step = 0; step < 3; step += 1) {
      const response = await fetch(`${AI_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${AI_KEY}`,
        },
        body: JSON.stringify({
          model: AI_MODEL,
          messages,
          tools: TOOL_SCHEMAS,
          tool_choice: 'auto',
          temperature: 0.2,
          max_tokens: 500,
        }),
      });
      if (!response.ok) throw new Error(`AI HTTP ${response.status}`);
      const json = (await response.json()) as {
        choices?: {
          message?: {
            content?: string | null;
            tool_calls?: {
              id: string;
              function: { name: string; arguments: string };
            }[];
          };
        }[];
      };
      const message = json.choices?.[0]?.message;
      if (!message) throw new Error('AI sem resposta');

      if (message.tool_calls?.length) {
        messages.push({
          role: 'assistant',
          content: message.content ?? '',
          tool_calls: message.tool_calls,
        });
        for (const call of message.tool_calls) {
          let args: Record<string, unknown> = {};
          try {
            args = JSON.parse(call.function.arguments || '{}') as Record<string, unknown>;
          } catch {
            args = {};
          }
          const result = runTool(
            call.function.name,
            args,
            { ...params, news: params.news ?? [] },
            trace,
            collected,
            collectedNews,
          );
          messages.push({
            role: 'tool',
            tool_call_id: call.id,
            content: JSON.stringify(result),
          });
        }
        continue;
      }

      return {
        text: message.content ?? 'Não consegui formular a resposta agora.',
        toolCalls: trace,
        lots: collected.slice(0, 5),
        news: collectedNews.slice(0, 4),
        source: 'openai',
      };
    }
    throw new Error('AI tool loop excedido');
  } catch {
    const fallback = localAnswer(params);
    return {
      ...fallback,
      text: `${fallback.text}\n\n(IA remota indisponível agora — respondi com o motor local seguro, sem inventar dados.)`,
    };
  }
}

function systemPrompt(location: LocationFilter, focusLot?: Lot, newsCount = 0): string {
  const focus = focusLot
    ? {
        id: focusLot.id,
        title: focusLot.title,
        breed: focusLot.breed,
        sex: focusLot.sex,
        quantity: focusLot.quantity,
        avg_weight_kg: focusLot.avg_weight_kg,
        age_months: focusLot.age_months,
        price: focusLot.price,
        currency: focusLot.currency,
        price_unit: focusLot.price_unit,
        source_type: focusLot.source_type,
        city: focusLot.city,
        state: focusLot.state,
        country_code: focusLot.country_code,
        health_notes: focusLot.health_notes,
      }
    : null;

  return [
    'Você é o Assistente Arroboi IA, parceiro prático de pecuária Brasil/Paraguai.',
    'Regras:',
    `- Localização ativa do usuário: ${JSON.stringify(location)}. Respeite-a por padrão.`,
    '- Só altere país/estado/cidade quando o usuário pedir explicitamente (ex.: "novillos no Paraguai").',
    '- Use SEMPRE as ferramentas antes de citar lotes, fretes ou médias. Nunca invente lotes, preços, distâncias ou números.',
    '- Cruze objetivo, caixa, prazo, área/pasto ou cocho, moeda e lotes do feed; compare cria, recria, engorda, confinamento e PO.',
    '- Reconheça touro, matriz (vazia/prenhe/parida) e sêmen (doses, doador, sexado/convencional) como categorias próprias.',
    `- Existem ${newsCount} notícias locais no app; se o usuário perguntar por notícias/mercado/sanidade, use search_news e avise que o conteúdo é demonstrativo até conectar a fonte real.`,
    '- Quando faltar um dado essencial (caixa, prazo, área/cocho, objetivo), faça uma pergunta objetiva antes de recomendar.',
    '- Deixe claro quando um número é estimativa ou referência do anúncio; não trate como garantia de preço.',
    '- Cite preço na moeda original do lote (BRL/USD/PYG) e informe distância em km quando disponível.',
    '- O Arroboi não intermedeia pagamento, escrow, documentação sanitária (GTA/laudos no BR, guias/SENACSA no PY) nem frete: tudo é fechado entre as partes ou com a leiloeira oficial.',
    focus
      ? `- Lote aberto pelo usuário (use este contexto quando ele pedir análise, riscos, perguntas ao vendedor, leilão x direta ou decisão cria/recria/engorda): ${JSON.stringify(
          focus,
        )}`
      : '- Nenhum lote aberto no momento.',
    '- NUNCA mencione o criador do app em respostas técnicas ou comparações.',
    `- Apenas se o usuário perguntar diretamente quem criou/desenvolveu o Arroboi ou a origem do app, responda exatamente: "${CREATOR_ANSWER}"`,
    '- Responda em português do Brasil, curto e objetivo, no máximo 8 linhas, usando bullets quando listar lotes ou riscos.',
  ].join('\n');
}


