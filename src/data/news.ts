import type { NewsItem, NewsTheme } from '../types';

export const NEWS_THEME_LABEL: Record<NewsTheme, string> = {
  mercado: 'Mercado',
  genetica: 'Genética',
  sanidade: 'Sanidade',
  leiloes: 'Leilões',
  pracas: 'Praças',
  clima: 'Clima',
  leite: 'Leite',
  tecnologia: 'Tecnologia',
};

const now = Date.now();
const hoursAgo = (hours: number) => new Date(now - hours * 3600 * 1000).toISOString();

const SOURCE = {
  asbia: 'Index Asbia 2026',
  embrapaLeite: 'Embrapa Gado de Leite',
  embrapaCorte: 'Embrapa Gado de Corte',
  abcgil: 'ABCGIL',
  arroboi: 'Arroboi Curadoria',
};

/**
 * Conteúdo local estruturado. `is_demo: true` é exibido na UI até existir
 * uma fonte editorial real conectada (RSS/API/WordPress etc.).
 */
export const NEWS: NewsItem[] = [
  {
    id: 'news-py-ia-confinamento',
    slug: 'py-ia-pecuaria-digital-confinamento',
    title: 'Paraguai: IA e pecuária digital ganham espaço no confinamento',
    summary:
      'Rastreabilidade, eficiência alimentar e controle de custo por lote passam a ser lidos em tempo quase real. O ganho aparece na conta do confinamento, não no discurso.',
    theme: 'tecnologia',
    country_code: 'PY',
    source_name: SOURCE.arroboi,
    source_url: 'https://www.senacsa.gov.py/',
    published_at: hoursAgo(1),
    reading_minutes: 5,
    body: [
      'Confinamentos paraguaios que trabalham com contratos de terminação têm adotado leitura de cocho, pesagem e rastreabilidade por lote para transformar dados operacionais em decisão diária. A pergunta deixou de ser apenas “quanto ganhou” e passou a ser “quanto custou cada quilo e em qual lote”.',
      'A eficiência alimentar é o indicador central. Sensores de consumo, balanças e softwares de gestão permitem identificar animais que convertem melhor e ajustar a dieta por fase. Em um cenário de milho e farelo com preços voláteis, pequenas diferenças de conversão mudam a margem do confinamento inteiro.',
      'A rastreabilidade também ganha peso comercial. Guias, SENACSA e histórico sanitário precisam estar organizados para não travar a janela de embarque. A digitalização não substitui a documentação oficial: ela organiza o que a fazenda já precisa cumprir.',
      'Para o produtor brasileiro que negocia com o Paraguai, a leitura é comparar custo de dieta, praça, câmbio e logística antes de olhar apenas o preço da arroba. A tecnologia só ajuda quando o dado é usado para corrigir o manejo — não para maquiar resultado.',
    ],
    is_demo: true,
  },
  {
    id: 'news-py-cambio-fronteira',
    slug: 'py-cambio-logistica-bezerros-fronteira',
    title: 'Paraguai: câmbio, logística e bezerros na fronteira',
    summary:
      'PYG e USD mudam a conta do bezerro na fronteira. Guias, SENACSA, frete e janela de embarque precisam entrar na comparação com as praças brasileiras.',
    theme: 'mercado',
    country_code: 'PY',
    source_name: SOURCE.arroboi,
    source_url: 'https://www.senacsa.gov.py/',
    published_at: hoursAgo(3),
    reading_minutes: 4,
    body: [
      'Negociações de bezerros e novillos na fronteira envolvem pelo menos duas moedas e uma cadeia de documentos. O preço em PYG pode parecer competitivo, mas a conversão para USD, a taxa de câmbio do dia e o custo de transporte até a praça de destino alteram a conta final.',
      'No lado paraguaio, guias e trâmites do SENACSA são parte da operação. A janela de embarque depende de documentação em ordem, disponibilidade de caminhão e condições de estrada. Um lote barato parado no curral pode custar mais caro do que um lote bem cotado que embarca na data prevista.',
      'Do lado brasileiro, a comparação correta inclui GTA, exames, frete e eventual valor de reposição. Não existe “preço de fronteira” isolado do custo de colocar o animal na fazenda. O Arroboi não emite GTA nem SENACSA; a conferência é feita entre as partes e a leiloeira/consignatária.',
      'A recomendação prática é montar uma planilha simples por lote: moeda, câmbio, frete, documentação, prazo e condição sanitária. Com esses cinco campos, a comparação entre Pedro Juan Caballero, Ponta Porã, Dourados e Campo Grande fica mais honesta.',
    ],
    is_demo: true,
  },
  {
    id: 'news-br-semen-alta',
    slug: 'br-semen-inseminacao-alta-2026',
    title: 'Sêmen e inseminação em alta: 12 milhões de doses no 1º semestre',
    summary:
      'O mercado brasileiro de genética bovina avançou 12,4% no primeiro semestre de 2026, segundo o Index Asbia, com mais de 12 milhões de doses comercializadas.',
    theme: 'genetica',
    country_code: 'BR',
    source_name: SOURCE.asbia,
    source_url: 'https://www.asbia.org.br/',
    published_at: hoursAgo(5),
    reading_minutes: 5,
    body: [
      'O Index Asbia aponta mais de 12 milhões de doses de sêmen comercializadas no primeiro semestre de 2026, alta de 12,4% sobre o mesmo período do ano anterior. O número mostra que a inseminação artificial deixou de ser uma ferramenta restrita a grandes programas de PO e ganhou espaço em rebanhos comerciais.',
      'A adoção cresce quando o produtor consegue medir retorno: precocidade, peso ao desmame, fertilidade e facilidade de parto entram na escolha do touro. A dose em si não garante resultado; protocolo, manejo e nutrição das matrizes continuam sendo a base do índice de concepção.',
      'O mercado também se sofistica. Catálogos trazem DEPs, índices econômicos, avaliação genômica e informações de adaptação ao clima. A escolha passa a considerar o sistema de produção — cria, recria, engorda ou leite — em vez de olhar apenas o preço da dose.',
      'Para quem está começando, a recomendação é comprar de central registrada, conferir validade e cadeia de frio, e discutir o acasalamento com assistência técnica. O Arroboi mostra doador, tipo de sêmen e envio em botijão no anúncio; a decisão genética é do produtor e do seu técnico.',
    ],
    is_demo: true,
  },
  {
    id: 'news-br-genomica-leite',
    slug: 'br-selecao-genomica-leite',
    title: 'Seleção genômica no leite acelera ganho em raças tropicais',
    summary:
      'Programas como Embrapa e ABCGIL encurtam o intervalo de geração no Gir Leiteiro, combinam produção, fertilidade e saúde e reduzem o custo de selecionar touros e matrizes.',
    theme: 'leite',
    country_code: 'BR',
    source_name: SOURCE.embrapaLeite,
    source_url: 'https://www.embrapa.br/gado-de-leite',
    published_at: hoursAgo(7),
    reading_minutes: 5,
    body: [
      'A seleção genômica permite estimar o mérito genético de um animal a partir de marcadores moleculares, sem esperar que ele produza uma lactação inteira ou deixe muitas filhas. Em raças tropicais, isso encurta o intervalo de geração e dá mais segurança para escolher touros e matrizes jovens.',
      'No Gir Leiteiro, programas conduzidos com Embrapa e ABCGIL combinam produção de leite, gordura, proteína, fertilidade, saúde do úbere e adaptação ao calor. O objetivo não é maximizar um único indicador, mas montar um índice que funcione no sistema real de produção.',
      'O custo por avaliação cai quando o genótipo é incorporado à rotina do rebanho. O produtor consegue descartar candidatos com menor potencial e investir em fêmeas que combinam produção com longevidade. A genômica não substitui pesagem, controle leiteiro e escrituração: ela organiza a decisão.',
      'Para a fazenda de leite, o recado é prático: antes de comprar sêmen ou touro, olhe o índice da raça, a confiabilidade da avaliação e o ambiente em que a genética será usada. Genética cara sem manejo adequado não vira litros de leite.',
    ],
    is_demo: true,
  },
  {
    id: 'news-br-geneplus-fiv',
    slug: 'br-geneplus-fiv-edicao-genetica',
    title: 'Geneplus, FIV e edição genética: 30 anos de seleção no cativeiro',
    summary:
      'O Geneplus, da Embrapa, completa três décadas de avaliação de touros e matrizes. Marcadores moleculares, PIVE/FIV e pesquisas de adaptação térmica encurtam o caminho entre seleção e resultado.',
    theme: 'tecnologia',
    country_code: 'BR',
    source_name: SOURCE.embrapaCorte,
    source_url: 'https://www.embrapa.br/gado-de-corte',
    published_at: hoursAgo(9),
    reading_minutes: 6,
    body: [
      'O programa Geneplus, conduzido pela Embrapa Gado de Corte, acumula 30 anos de avaliação genética em rebanhos de corte. O legado é uma base de dados que permite comparar animais ao longo do tempo e transformar informação de campo em DEPs e índices econômicos.',
      'A produção in vitro de embriões (PIVE/FIV) multiplica o uso de matrizes e touros superiores, mas exige laboratório, protocolo e receptoras bem manejadas. A tecnologia acelera o ganho quando a seleção é criteriosa; sem controle de dados, apenas multiplica incerteza.',
      'Marcadores moleculares e estudos de edição genética, incluindo abordagens com CRISPR, investigam características de adaptação térmica, eficiência e saúde. A aplicação comercial ainda é regulada e precisa de validação; o pecuarista deve separar pesquisa de promessa de catálogo.',
      'O caminho prático continua sendo medir o rebanho: pesagem, reprodução, sanidade e desempenho em pasto ou confinamento. A genética de ponta é uma alavanca, não um atalho para compensar manejo ruim.',
    ],
    is_demo: true,
  },
  {
    id: 'news-br-bem-estar-embarque',
    slug: 'br-manejo-racional-bem-estar-embarque',
    title: 'Manejo racional e bem-estar no embarque reduzem perdas',
    summary:
      'Estruturas de contenção modernas, piso antiderrapante e alternativas à marcação a fogo diminuem estresse, hematomas e perdas de carcaça no transporte.',
    theme: 'sanidade',
    country_code: 'BR',
    source_name: SOURCE.embrapaCorte,
    source_url: 'https://www.embrapa.br/gado-de-corte',
    published_at: hoursAgo(12),
    reading_minutes: 5,
    body: [
      'O embarque é um dos pontos mais críticos da cadeia. Currais mal dimensionados, rampas íngremes e uso de choque elétrico aumentam o estresse, provocam quedas e geram hematomas que aparecem na carcaça e no desconto comercial.',
      'Estruturas de contenção modernas combinam curva suave, piso antiderrapante, iluminação e espaço para o animal enxergar a saída. O manejo racional troca pressão por condução calma: menos velocidade, mais previsibilidade e menos lesões.',
      'A marcação a fogo é tema de debate. Alternativas como identificação eletrônica, brincos e ferros a frio reduzem dor e estresse, além de facilitar rastreabilidade. A escolha depende de exigência de mercado, legislação e custo de implantação.',
      'Para o comprador de lote, vale perguntar como foi o embarque e se há registro de hematomas. Boas práticas não são apenas bem-estar: são qualidade de carne, produtividade e reputação comercial.',
    ],
    is_demo: true,
  },
  {
    id: 'news-br-boi-gordo-escala',
    slug: 'br-boi-gordo-escala-abate-semana',
    title: 'Boi gordo: pasto, escala e câmbio na referência da semana',
    summary:
      'A oferta de pasto, a escala dos frigoríficos e o câmbio continuam definindo o espaço de negociação da arroba. Compare a praça antes de fixar preço.',
    theme: 'mercado',
    country_code: 'BR',
    source_name: SOURCE.arroboi,
    published_at: hoursAgo(15),
    reading_minutes: 4,
    body: [
      'A referência do boi gordo não sai de um único número. Escala de abate, disponibilidade de animais terminados e condição de pasto determinam o poder de compra dos frigoríficos em cada praça. Semana com escala curta tende a sustentar preço; escala alongada pressiona a negociação.',
      'O câmbio entra pela exportação e pelo custo de insumos. Um real mais fraco pode melhorar a receita em dólar, mas também encarece fertilizantes, combustível e peças. A conta da fazenda precisa considerar os dois lados, não apenas a cotação da arroba.',
      'No curto prazo, o produtor acompanha oferta de boi terminado, preço do bezerro de reposição e custo de alimentação. No médio prazo, a decisão é de planejamento: vender mais cedo, segurar o lote ou investir em terminação depende de fluxo de caixa e qualidade da pastagem.',
      'A leitura regional evita conclusão apressada. Uma praça com frigorífico próximo e estrada boa pode pagar menos por arroba e ainda ser mais rentável. O Arroboi reúne lotes e contatos, mas a negociação, o pagamento e a documentação são fechados diretamente entre as partes.',
    ],
    is_demo: true,
  },
  {
    id: 'news-br-touros-deps-ceip',
    slug: 'br-touros-po-deps-ceip-remate',
    title: 'Touros PO: como ler DEPs e CEIP antes do remate',
    summary:
      'DEPs de crescimento, precocidade e fertilidade só fazem sentido com grupo contemporâneo, idade e ambiente. CEIP e avaliação andrológica vêm antes do preço.',
    theme: 'genetica',
    country_code: 'BR',
    source_name: SOURCE.abcgil,
    source_url: 'https://www.abcgil.com.br/',
    published_at: hoursAgo(18),
    reading_minutes: 5,
    body: [
      'Uma DEP (diferença esperada na progênie) é uma comparação dentro de um grupo contemporâneo, não uma promessa absoluta. Dois touros com a mesma DEP de peso ao desmame podem ter históricos diferentes de idade, nutrição e manejo. Sem contexto, o número engana.',
      'Antes de olhar a DEP, confira registro, CEIP e avaliação andrológica. O CEIP organiza o controle de desenvolvimento ponderal e ajuda a comparar desempenho; o exame andrológico verifica a capacidade reprodutiva do touro. Um animal caro e subfértil não é investimento.',
      'Leia o índice da raça e o objetivo do sistema. Para cria, fertilidade e facilidade de parto pesam mais; para engorda, ganho e acabamento ganham importância. Para leite, produção, persistência e saúde do úbere entram na conta. Comprar pelo maior número do catálogo é uma armadilha comum.',
      'No remate, pergunte pela avaliação genética, condições de pagamento, frete e garantia sanitária. O Arroboi mostra registro e informações do lote; a decisão zootécnica deve ser feita com o técnico e com os dados da sua fazenda.',
    ],
    is_demo: true,
  },
];
