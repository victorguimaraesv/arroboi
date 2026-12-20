import type { NewsItem, NewsTheme } from '../types';

export const NEWS_THEME_LABEL: Record<NewsTheme, string> = {
  mercado: 'Mercado',
  genetica: 'Genética',
  sanidade: 'Sanidade',
  leiloes: 'Leilões',
  pracas: 'Praças',
  clima: 'Clima',
};

const now = Date.now();
const hoursAgo = (hours: number) => new Date(now - hours * 3600 * 1000).toISOString();

/**
 * Conteúdo local estruturado. `is_demo: true` é exibido na UI até existir
 * uma fonte editorial real conectada (RSS/API/wordpress etc.).
 */
export const NEWS: NewsItem[] = [
  {
    id: 'news-boi-gordo-semana',
    title: 'Boi gordo: o que acompanhar na semana',
    summary:
      'Escala de abate, condições de pasto e câmbio são os três pontos que mais mexem com a referência da arroba. Compare a oferta regional antes de fixar preço.',
    theme: 'mercado',
    country_code: 'BR',
    source_name: 'Arroboi Conteúdo (demo)',
    published_at: hoursAgo(2),
    reading_minutes: 2,
    is_demo: true,
  },
  {
    id: 'news-py-cambio-bezerros',
    title: 'Paraguai: câmbio e bezerros na fronteira',
    summary:
      'Negociações em PYG/USD pedem atenção ao câmbio e à logística de fronteira. Confirme guias, SENACSA e janela de embarque antes de comparar com praças brasileiras.',
    theme: 'mercado',
    country_code: 'PY',
    source_name: 'Arroboi Conteúdo (demo)',
    published_at: hoursAgo(5),
    reading_minutes: 2,
    is_demo: true,
  },
  {
    id: 'news-touros-deps',
    title: 'Touros PO: como ler DEPs e CEIP antes do remate',
    summary:
      'DEPs ajudam a comparar crescimento, precocidade e fertilidade, mas precisam de contexto: grupo contemporâneo, idade e condições de criação. Registro e avaliação andrológica vêm antes do preço.',
    theme: 'genetica',
    country_code: 'BR',
    source_name: 'Arroboi Conteúdo (demo)',
    published_at: hoursAgo(8),
    reading_minutes: 3,
    is_demo: true,
  },
  {
    id: 'news-semen-sexado',
    title: 'Sêmen sexado: dose, botijão e taxa de concepção',
    summary:
      'Doses sexadas exigem protocolo e manejo mais finos. Confirme touro doador, registro, tipo de sêmen, validade, transporte em botijão e suporte técnico da central.',
    theme: 'genetica',
    country_code: 'ALL',
    source_name: 'Arroboi Conteúdo (demo)',
    published_at: hoursAgo(11),
    reading_minutes: 3,
    is_demo: true,
  },
  {
    id: 'news-gta-senacsa',
    title: 'GTA e SENACSA: checklist antes de fechar',
    summary:
      'No Brasil, GTA, exames e laudos caminham com a negociação. No Paraguai, guias e trâmites do SENACSA são exigidos no transporte. O Arroboi não emite esses documentos.',
    theme: 'sanidade',
    country_code: 'ALL',
    source_name: 'Arroboi Conteúdo (demo)',
    published_at: hoursAgo(15),
    reading_minutes: 2,
    is_demo: true,
  },
  {
    id: 'news-leilao-ao-vivo',
    title: 'Leilão ao vivo: comissão, retirada e transmissão oficial',
    summary:
      'Antes de dar lance, confirme comissão, condição de pagamento, prazo de retirada e regulamento da leiloeira. A transmissão oficial é sempre da leiloeira, não do Arroboi.',
    theme: 'leiloes',
    country_code: 'ALL',
    source_name: 'Arroboi Conteúdo (demo)',
    published_at: hoursAgo(20),
    reading_minutes: 2,
    is_demo: true,
  },
  {
    id: 'news-corredores-ms-mt-go',
    title: 'MS, MT e GO: corredores de escoamento',
    summary:
      'Distância até frigorífico, condição de estrada e disponibilidade de frete mudam o custo por cabeça. Compare a praça de origem com o destino antes de fechar o lote.',
    theme: 'pracas',
    country_code: 'BR',
    source_name: 'Arroboi Conteúdo (demo)',
    published_at: hoursAgo(26),
    reading_minutes: 3,
    is_demo: true,
  },
  {
    id: 'news-chuva-pasto',
    title: 'Chuva e pasto: planejamento de recria',
    summary:
      'Volume e regularidade de chuva definem oferta de pasto e ganho diário. Ajuste taxa de lotação, suplementação e época de compra de bezerros ao calendário regional.',
    theme: 'clima',
    country_code: 'BR',
    source_name: 'Arroboi Conteúdo (demo)',
    published_at: hoursAgo(30),
    reading_minutes: 2,
    is_demo: true,
  },
];
