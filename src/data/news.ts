import type { NewsItem } from '../types';
import { NEWS_CREDIT, NEWS_SOURCES, NEWS_THEME_LABEL } from './newsSources';

export { NEWS_THEME_LABEL };

const SOURCE = Object.fromEntries(NEWS_SOURCES.map((source) => [source.id, source]));

/** Data da última revisão manual desta curadoria (usada como rótulo honesto). */
export const NEWS_CURATED_AT = '2026-12-25T12:00:00.000Z';

/**
 * Curadoria verificada — Brasil + Paraguai. Cada item resume a matéria em
 * português, com data de publicação, selo do portal e crédito "Redação
 * Arroboi"; o link para o portal original é opcional e discreto.
 * O feed também é atualizado ao vivo por `lib/newsFeed.ts` (`/api/news`).
 */
const CURATED: NewsItem[] = [
  {
    id: 'news-abcz-rgd-digital',
    slug: 'abcz-rgd-digital-sem-custo',
    title: 'ABCZ passa a emitir o Registro Genealógico Definitivo (RGD) digital e sem custo',
    summary:
      'A ABCZ liberou a emissão digital do Registro Genealógico Definitivo (RGD) para criadores associados a partir de 7 de dezembro de 2026, sem nenhum custo. O próprio pecuarista emite o certificado pelo banco de dados oficial no site da entidade, com validação digital, quantas vezes precisar. A mudança foi aprovada pelo Conselho Deliberativo Técnico das Raças Zebuínas (CDT) e homologada pelo Ministério da Agricultura e Pecuária (Mapa), seguindo o modelo do RGN digital, que já funciona desde o fim de 2022. O pecuarista deixa de pedir, pagar e esperar a segunda via: o certificado fica disponível para impressão já no encerramento do serviço na propriedade.',
    theme: 'genetica',
    country_code: 'BR',
    source_id: 'abcz',
    source_badge: SOURCE.abcz.badge,
    source_name: SOURCE.abcz.name,
    source_url:
      'https://www.abcz.org.br/noticias/noticia/31621/certificados-de-registro-genealogico-definitivo--rgd--passam-a-ser-emitidos-digitalmente-e-sem-custo',
    published_at: '2026-12-02T12:00:00.000Z',
    reading_minutes: 3,
    body: [
      'Como emitir: o criador entra no banco de dados oficial no site da ABCZ com a mesma senha usada para as comunicações eletrônicas e o RGN, abre “Animal > Registros” e gera o certificado com validação digital.',
      'Segundo o superintendente técnico da ABCZ, Luiz Antônio Josahkian, o sistema já está disponível a qualquer momento e quantas vezes for necessário, sem comprometer a qualidade do registro genealógico.',
    ],
  },
  {
    id: 'news-abcz-exposicoes-2027',
    slug: 'abcz-exposicoes-2027-natal-no-parque',
    title: 'ABCZ anuncia 92ª ExpoZebu, 20ª ExpoGenética e 5ª ExpoLeite para 2027',
    summary:
      'Em coletiva nesta quinta-feira (10), a ABCZ apresentou as três exposições que vão compor o calendário de 2027: a 92ª ExpoZebu, a 20ª ExpoGenética e a 5ª ExpoLeite. A entidade também divulgou a programação do Natal no Parque, evento gratuito no Parque Fernando Costa, em Uberaba (MG), que abre na segunda-feira (14). O presidente Arnaldo Manuel de Souza Machado Borges destacou o crescimento do quadro de associados e os milhares de zebuínos registrados no país ao longo de 2026. A coletiva reuniu a diretoria, associações promocionais das raças zebuínas e imprensa regional.',
    theme: 'leiloes',
    country_code: 'BR',
    source_id: 'abcz',
    source_badge: SOURCE.abcz.badge,
    source_name: SOURCE.abcz.name,
    source_url:
      'https://www.abcz.org.br/noticias/noticia/31631/em-coletiva-de-imprensa--abcz-apresenta-as-tres-exposicoes-de-2027-e-a-programacao-do-natal-no-parque',
    published_at: '2026-12-10T12:00:00.000Z',
    reading_minutes: 3,
  },
  {
    id: 'news-abcz-jovem-leilao',
    slug: 'abcz-jovem-leilao-nova-sede-125-milhao',
    title: 'Leilão da ABCZ Jovem arrecada R$ 1,254 milhão para a primeira sede',
    summary:
      'O Leilão Virtual Nova Sede ABCZ Jovem arrecadou R$ 1.254.000,00 na noite de sexta-feira (4), com 18 lotes de prenhezes e aspirações Nelore e média de R$ 69.666,67 por lote. A mobilização envolveu mais de 40 criatórios doadores e compradores, com transmissão pelo Canal do Criador e Lance Rural e realização da Programa Leilões. O valor será aplicado integralmente na primeira sede própria da ABCZ Jovem, espaço para formação de lideranças, capacitação e sucessão familiar no campo. A Fortgen Biotech doou os serviços de produção de embriões para os lotes que precisaram do procedimento.',
    theme: 'leiloes',
    country_code: 'BR',
    source_id: 'abcz',
    source_badge: SOURCE.abcz.badge,
    source_name: 'ABCZ Jovem — ExpoZebu',
    source_url:
      'https://www.expozebu.com.br/noticias/noticia/31629/abcz-jovem-escreve-novo-capitulo-de-sua-historia-com-leilao-que-arrecada-mais-de-r--1-25-milhao-para-construcao-de-sua-primeira-sede',
    published_at: '2026-12-07T12:00:00.000Z',
    reading_minutes: 3,
  },
  {
    id: 'news-abcz-semiarido',
    slug: 'abcz-bovinocultura-semiarido-sempas',
    title: 'ABCZ leva genética zebuína ao debate da bovinocultura no Semiárido',
    summary:
      'A ABCZ participou do III Seminário sobre Produção Animal no Semiárido (III SEMPAS), entre 1º e 3 de dezembro, no INSA/MCTI, em Campina Grande (PB). O técnico Luciano Bezerra defendeu o uso do solo e a viabilidade de atividades produtivas nas propriedades rurais, ao lado de frigoríficos, veterinários e agrônomos. O encontro debateu genética, reprodução, manejo, sanidade e nutrição como caminhos para ampliar leite e carne no Nordeste. As raças zebuínas Sindi e Guzerá foram citadas pela rusticidade e adaptação ao clima da região.',
    theme: 'pracas',
    country_code: 'BR',
    source_id: 'abcz',
    source_badge: SOURCE.abcz.badge,
    source_name: SOURCE.abcz.name,
    source_url: 'https://www.abcz.org.br/noticias/noticia/31628/bovinocultura-no-semiarido-pauta-participacao-tecnica-da-abcz',
    published_at: '2026-12-04T12:00:00.000Z',
    reading_minutes: 2,
  },
  {
    id: 'news-dbo-boran-registro',
    slug: 'mapa-autoriza-abcz-registro-boran',
    title: 'Mapa autoriza ABCZ a iniciar os registros genealógicos da raça Boran',
    summary:
      'O Ministério da Agricultura e Pecuária (Mapa) autorizou a ABCZ, pelo Ofício nº 42/2026/SERG/CGIPE/DSA/SDA/Mapa, de 15 de dezembro, a iniciar os registros genealógicos da raça Boran no Brasil. A ABCBoran contabiliza seis criadores de animais puros, cerca de 100 animais nascidos no país e mais de 50 mil doses de sêmen importado. O presidente do CDT, Célio Arantes Heim, explica que a homologação do Mapa é a etapa final, depois da aprovação técnica. O superintendente técnico da ABCZ, Luiz Antonio Josahkian, prevê os primeiros registros para 2027.',
    theme: 'genetica',
    country_code: 'BR',
    source_id: 'portaldbo',
    source_badge: SOURCE.portaldbo.badge,
    source_name: SOURCE.portaldbo.name,
    source_url: 'https://portaldbo.com.br/mapa-autoriza-abcz-a-iniciar-os-registros-genealogicos-da-raca-boran-no-brasil/',
    published_at: '2026-12-18T12:00:00.000Z',
    reading_minutes: 3,
  },
  {
    id: 'news-dbo-cfm-touros',
    slug: 'agro-pecuaria-cfm-1146-touros-nelore',
    title: 'Agro-Pecuária CFM vende 1.146 touros Nelore e fatura R$ 17,2 milhões em 2026',
    summary:
      'A Agro-Pecuária CFM encerrou a temporada de leilões de 2026 com 1.146 touros Nelore comercializados e faturamento total de R$ 17,2 milhões. Todos os remates da temporada registraram 100% de liquidez, segundo o Portal DBO. O resultado fecha o calendário de remates de genética da raça antes da pausa de fim de ano.',
    theme: 'leiloes',
    country_code: 'BR',
    source_id: 'portaldbo',
    source_badge: SOURCE.portaldbo.badge,
    source_name: SOURCE.portaldbo.name,
    source_url:
      'https://portaldbo.com.br/agro-pecuaria-cfm-encerra-temporada-de-leiloes-de-2026-comercializando-1-146-touros-nelore/',
    published_at: '2026-12-01T12:00:00.000Z',
    reading_minutes: 2,
  },
  {
    id: 'news-globorural-boi-semana',
    slug: 'boi-gordo-semana-poucos-negocios-precos-baixa',
    title: 'Boi gordo fecha a semana com poucos negócios e preços em baixa',
    summary:
      'O mercado do boi gordo encerrou a semana com pouca fluidez nos negócios na sexta-feira (18/12); as escalas de abate estão entre cinco e nove dias úteis na média nacional, segundo a Safras & Mercado. O indicador Cepea/Esalq para São Paulo ficou em R$ 393,55 a arroba, queda de 0,16% no dia, 0,37% na semana e 1,14% em dezembro. Das 33 regiões monitoradas pela Scot Consultoria, 27 não tiveram alteração no preço na comparação diária. A expectativa é de negócios ainda mais fracos até o fim do mês, com as festas e a escala 5x2 reduzindo os dias de abate, enquanto as exportações seguem como variável-chave para a cota chinesa de 2027.',
    theme: 'mercado',
    country_code: 'BR',
    source_id: 'globorural',
    source_badge: SOURCE.globorural.badge,
    source_name: SOURCE.globorural.name,
    source_url:
      'https://globorural.globo.com/pecuaria/boi/noticia/2026/12/mercado-do-boi-gordo-encerra-a-semana-com-poucos-negocios-e-precos-em-baixa.ghtml',
    published_at: '2026-12-19T09:50:00.000Z',
    reading_minutes: 3,
    body: [
      '“Exportações seguem como a variável-chave do mercado, com a indústria habilitada concentrada na preparação para a cota chinesa de 2027”, afirma Fernando Iglesias, analista da Safras & Mercado.',
    ],
  },
  {
    id: 'news-pdoagro-boi-dezembro',
    slug: 'boi-gordo-recua-dezembro-arroba-394-60-reposicao',
    title: 'Boi gordo recua em dezembro: arroba a R$ 394,60 e reposição mais cara',
    summary:
      'O indicador Cepea/Esalq encerrou a segunda-feira (21) em R$ 394,60 a arroba, alta de 0,27% no dia, mas queda de 0,88% no acumulado de dezembro. Enquanto o boi gordo perde força com a baixa liquidez típica das festas, o boi magro subiu 2,13% e o bezerro também avança, reduzindo o poder de compra de recria e engorda. O mercado futuro registra desvalorização de 3,25% na B3. A demanda doméstica depois das festas é o próximo teste para as cotações.',
    theme: 'mercado',
    country_code: 'BR',
    source_id: 'pdoagro',
    source_badge: SOURCE.pdoagro.badge,
    source_name: SOURCE.pdoagro.name,
    source_url:
      'https://www.portaldoagronegocio.com.br/pecuaria/bovinos-de-corte/noticias/boi-gordo-recua-em-dezembro-arroba-fica-em-r-394-60-e-alta-da-reposicao-reduz-poder-de-compra-do-pecuarista',
    published_at: '2026-12-22T16:00:00.000Z',
    reading_minutes: 3,
  },
  {
    id: 'news-pdoagro-cepea-17-regioes',
    slug: 'arroba-recua-17-de-28-regioes-cepea',
    title: 'Arroba recua em 17 das 28 regiões monitoradas pelo Cepea',
    summary:
      'O Indicador do Boi Gordo Cepea/Esalq/USP fechou a terça-feira (15) a R$ 394,50 a arroba, queda de 0,01% no dia e de 0,90% em dezembro, com recuo em 17 das 28 regiões acompanhadas. Em Rondônia, negócios a prazo saíram entre R$ 370 e R$ 375 a arroba, com escalas para o início de janeiro; em Sorriso (MT), o boi gordo ficou entre R$ 365 e R$ 375; em Rio Verde (GO), entre R$ 375 e R$ 380. Na contramão, a reposição subiu: bezerro a R$ 3.696,35 por cabeça em Mato Grosso do Sul e boi magro a R$ 4.824,44 em São Paulo. O contrato futuro de dezembro na B3 encerrou a R$ 391,25, com baixa de 4,29% no mês.',
    theme: 'mercado',
    country_code: 'BR',
    source_id: 'pdoagro',
    source_badge: SOURCE.pdoagro.badge,
    source_name: 'Portal do Agronegócio (Canal Rural)',
    source_url: 'https://portaldoagronegocio.com/arroba-do-boi-gordo-recua-em-17-das-28-regioes-monitoradas-pelo-cepea/',
    published_at: '2026-12-16T12:53:00.000Z',
    reading_minutes: 3,
  },
  {
    id: 'news-abiec-novembro',
    slug: 'exportacoes-carne-bovina-novembro-2026',
    title: 'Exportações de carne bovina sobem 26,6% em novembro e somam 2,96 milhões de t no ano',
    summary:
      'As exportações brasileiras de carne bovina somaram 292,8 mil toneladas em novembro, com receita de US$ 1,91 bilhão — alta de 26,6% em volume e 39,3% em valor na comparação com outubro, o maior volume mensal desde junho. A China recebeu 140,1 mil toneladas (+207,3%) e voltou a representar 47,9% do volume embarcado, com a retomada das compras para o novo ciclo da cota de 2027. De janeiro a novembro, o Brasil exportou 2,96 milhões de toneladas e US$ 17,46 bilhões (-6,5% em volume, +7,8% em receita). Estados Unidos (29 mil t em novembro), Egito, Chile, Arábia Saudita e México completaram a lista dos principais destinos.',
    theme: 'mercado',
    country_code: 'BR',
    source_id: 'abiec',
    source_badge: SOURCE.abiec.badge,
    source_name: SOURCE.abiec.name,
    source_url:
      'https://abiec.com.br/exportacoes-brasileiras-de-carne-bovina-crescem-266-em-relacao-a-outubro-e-somam-296-milhoes-de-toneladas-no-ano/',
    published_at: '2026-12-07T12:34:00.000Z',
    reading_minutes: 4,
    body: [
      'A carne in natura liderou a recuperação: passou de 195,3 mil toneladas em outubro para 259,2 mil toneladas (+32,7%), com receita de US$ 1,77 bilhão e 88,5% do volume do mês.',
      'No ano, a China segue como principal destino, com 1,10 milhão de toneladas e US$ 6,86 bilhões (-27,9% em volume e -15,1% em valor). Estados Unidos (381,9 mil t) e Chile (153,7 mil t) avançaram e compensaram 52% da queda para o mercado chinês, segundo a ABIEC.',
    ],
  },
  {
    id: 'news-comprerural-aftosa',
    slug: 'brasil-um-ano-livre-febre-aftosa-sem-vacinacao',
    title: 'Brasil completa primeiro ano livre de febre aftosa sem vacinação',
    summary:
      'O Brasil completou em 2026 seu primeiro ano de reconhecimento internacional como país livre de febre aftosa sem vacinação, status oficializado pela OMSA em 29 de maio de 2025. Em 2026, a China reconheceu a condição sanitária brasileira (em 2 de junho) e foi entregue o Banco Nacional de Antígenos, estrutura para responder a emergências sanitárias. Com o fim da vacinação, a vigilância passou a ser o centro do PNEFA: o produtor deve notificar suspeitas, mesmo sem diagnóstico confirmado, pelo SISBRAVET. A conquista abre espaço para miúdos, carne com osso e novos mercados, mas amplia a responsabilidade de quem cria.',
    theme: 'sanidade',
    country_code: 'BR',
    source_id: 'comprerural',
    source_badge: SOURCE.comprerural.badge,
    source_name: SOURCE.comprerural.name,
    source_url:
      'https://www.comprerural.com/brasil-completa-primeiro-ano-livre-de-febre-aftosa-sem-vacinacao-o-que-mudou-para-a-pecuaria-em-2026/',
    published_at: '2026-12-08T17:38:00.000Z',
    reading_minutes: 4,
  },
  {
    id: 'news-iagro-declaracao-rebanho',
    slug: 'iagro-declaracao-rebanho-prazo-30-novembro',
    title: 'Declaração de Rebanho em MS termina em 30 de novembro, alerta IAGRO',
    summary:
      'A segunda etapa de 2026 da Declaração de Rebanho e Atualização Cadastral em Mato Grosso do Sul terminou em 30 de novembro, sem prorrogação, alertou o diretor-presidente da IAGRO, Daniel Ingold. Até 12 de novembro, 18.181 fichas haviam sido declaradas, 26,34% do total esperado. O produtor precisa informar nascimentos, mortes e o efetivo da propriedade, além de dados cadastrais, aves e vacas leiteiras. Quem não declara está sujeito a multa e restrição para movimentar animais, e a declaração é exigida para emitir documento de transporte e comercializar o rebanho.',
    theme: 'sanidade',
    country_code: 'BR',
    source_id: 'iagro',
    source_badge: SOURCE.iagro.badge,
    source_name: 'IAGRO — via Jota FM',
    source_url:
      'https://www.radiojotafm.com.br/geral/2026/11/12/declaracao-de-rebanho-termina-dia-30-e-nao-tera-prorrogacao-alerta-iagro.html',
    published_at: '2026-11-12T15:43:00.000Z',
    reading_minutes: 3,
  },
  {
    id: 'news-comprerural-pastagem-incendio',
    slug: 'pecuaria-pastagem-recria-premio-nacional-incendio',
    title: 'Pecuarista recupera 40% das pastagens após incêndio e supera renda do arrendamento',
    summary:
      'A criadora Bruna Silva Soares Queiroz começou na pecuária sem experiência de campo, perdeu 40% das pastagens em um incêndio e, mesmo assim, transformou a fazenda herdada do avô em um negócio mais rentável que arrendar as terras para cana-de-açúcar. O trabalho de reconstrução do pasto e de ajuste do manejo do rebanho rendeu reconhecimento nacional no setor. O caso reforça o argumento econômico da recria e da engorda bem manejadas frente à renda fixa do arrendamento, com foco em recuperação de pastagem, divisão de piquetes e controle de lotação.',
    theme: 'manejo',
    country_code: 'BR',
    source_id: 'comprerural',
    source_badge: SOURCE.comprerural.badge,
    source_name: SOURCE.comprerural.name,
    source_url:
      'https://www.comprerural.com/pecuarista-transforma-fazenda-herdada-do-avo-e-conquista-premio-nacional-apos-incendio/',
    published_at: '2026-12-24T13:23:16.000Z',
    reading_minutes: 2,
  },
  {
    id: 'news-pdoagro-abate-goias',
    slug: 'abate-bovinos-goias-cai-10-6-retencao-matrizes',
    title: 'Abate de bovinos cai 10,6% em Goiás com retenção de matrizes e oferta curta',
    summary:
      'Goiás abateu cerca de 1 milhão de bovinos no terceiro trimestre de 2026, queda de 10,6% na comparação com o mesmo período do ano anterior. A retenção de matrizes para recompor o rebanho explica boa parte da menor oferta de gado terminado, movimento que sustenta os preços da arroba e encarece a reposição. No mesmo levantamento, a captação de leite atingiu o menor volume para o período em 22 anos, pressionando a indústria de laticínios do estado.',
    theme: 'mercado',
    country_code: 'BR',
    source_id: 'pdoagro',
    source_badge: SOURCE.pdoagro.badge,
    source_name: SOURCE.pdoagro.name,
    source_url:
      'https://www.portaldoagronegocio.com.br/pecuaria/bovinos-de-corte/noticias/abate-de-bovinos-cai-10-6-em-goias-e-suinos-frangos-e-ovos-batem-recordes',
    published_at: '2026-12-23T21:00:00.000Z',
    reading_minutes: 2,
  },
  {
    id: 'news-valoragro-senacsa-4-milhoes-risco',
    slug: 'senacsa-4-milhoes-bovinos-risco-inundacoes',
    title: 'SENACSA: 4,05 milhões de bovinos em risco no Paraguai, mais de 30% do rebanho',
    summary:
      'O último informe do Servicio Nacional de Calidad y Salud Animal (SENACSA) contabiliza 4.050.752 cabeças de gado afetadas ou em situação de risco no Paraguai por causa das chuvas intensas e da cheia dos rios — mais de 30% do rebanho nacional. A emergência climática atinge principalmente Misiones, Ñeembucú, Concepción e Itapúa, com estradas vicinais interditadas, perda de pastagem e animais deslocados para áreas altas. Para o produtor brasileiro que compra ou vende reprodutores e garrotes no mercado paraguaio, o efeito direto é oferta menor, frete mais caro e negócios mais lentos no curto prazo.',
    theme: 'clima',
    country_code: 'PY',
    source_id: 'valoragro',
    source_badge: SOURCE.valoragro.badge,
    source_name: SOURCE.valoragro.name,
    source_url:
      'https://www.valoragro.com.py/ganaderia/emergencia-climatica-mas-de-4-millones-de-bovinos-estan-en-riesgo-en-paraguay-mas-del-30-del-stock/',
    published_at: '2026-12-23T14:57:28.000Z',
    reading_minutes: 2,
  },
  {
    id: 'news-valoragro-frigorificos-boi-gordo',
    slug: 'frigorificos-paraguai-voltam-comprar-boi-gordo-janeiro',
    title: 'Frigoríficos do Paraguai retomam a compra de boi gordo para a 2ª quinzena de janeiro',
    summary:
      'Depois de dias de pouco movimento, a indústria frigorífica paraguaia voltou às compras de gado gordo para montar as escalas de abate da segunda quinzena de janeiro, segundo levantamento do Valor Agro. A retomada vem em um mercado de oferta apertada: parte dos lotes está ilhada pelas inundações e o produtor pede preço acima do que as plantas vinham pagando. O movimento é o primeiro sinal de recomposição do preço da arroba no Paraguai depois da paralisação provocada pela emergência climática.',
    theme: 'mercado',
    country_code: 'PY',
    source_id: 'valoragro',
    source_badge: SOURCE.valoragro.badge,
    source_name: SOURCE.valoragro.name,
    source_url:
      'https://www.valoragro.com.py/ganaderia/la-industria-frigorifica-reactiva-las-compras-de-ganado-gordo-para-la-segunda-quincena-de-enero/',
    published_at: '2026-12-22T01:25:04.000Z',
    reading_minutes: 2,
  },
  {
    id: 'news-valoragro-frigonorte-ramax',
    slug: 'frigonorte-grupo-ramax-carne-exportacao',
    title: 'FrigoNorte incorpora o Grupo Ramax e mira produção e exportação de carne',
    summary:
      'A FrigoNorte começa 2027 com o Grupo Ramax como sócio estratégico do projeto industrial, integração que reforça a estrutura do negócio e a comercialização de carne bovina na planta de Pedro Juan Caballero, no departamento de Amambay, na divisa com Mato Grosso do Sul. A operação preserva a rotina de abate e amplia o acesso a mercados de exportação, tema sensível para o pecuarista paraguaio e para o brasileiro que negocia animais na fronteira.',
    theme: 'mercado',
    country_code: 'PY',
    source_id: 'valoragro',
    source_badge: SOURCE.valoragro.badge,
    source_name: SOURCE.valoragro.name,
    source_url:
      'https://www.valoragro.com.py/ganaderia/frigonorte-suma-al-grupo-ramax-para-fortalecer-su-estructura-vamos-a-impulsar-la-produccion-y-exportacion-de-carne/',
    published_at: '2026-12-23T21:17:27.000Z',
    reading_minutes: 2,
  },
  {
    id: 'news-valoragro-arp-campos-reubicacao',
    slug: 'arp-campos-reubicar-ganado-inundacoes',
    title: 'ARP abre campanha para achar campos e realocar gado de produtores atingidos',
    summary:
      'A Asociación Rural del Paraguay (ARP) iniciou uma campanha para conseguir campos que permitam realocar temporariamente o gado de produtores afetados pelas inundações, sobretudo em Ñeembucú, onde o avanço das águas compromete a atividade. O vice-presidente segundo da entidade, Ceferino Méndez, informou que a procura é urgente e envolve também apoio logístico e sanitário. A prática interessa a criadores dos dois países: transferir lotes para áreas secas é a alternativa imediata para conter perda de peso e de matrizes.',
    theme: 'manejo',
    country_code: 'PY',
    source_id: 'valoragro',
    source_badge: SOURCE.valoragro.badge,
    source_name: SOURCE.valoragro.name,
    source_url:
      'https://www.valoragro.com.py/ganaderia/arp-busca-con-urgencia-campos-para-reubicar-ganado-de-productores-damnificados-por-inundaciones/',
    published_at: '2026-12-23T02:05:03.000Z',
    reading_minutes: 2,
  },
  {
    id: 'news-valoragro-bcp-refinanciamento',
    slug: 'bcp-refinanciamento-credito-produtores-maio-2027',
    title: 'Banco Central do Paraguai permite refinanciar crédito rural até maio de 2027',
    summary:
      'O Banco Central do Paraguai (BCP) autorizou medidas excepcionais e transitórias para que produtores atingidos pelas inundações renovem, refinanciem ou reestruturem seus créditos junto às instituições financeiras. A decisão de 18 de dezembro responde à queda de liquidez causada pela emergência climática e alcança vencimentos até maio de 2027. Para o pecuarista, o alívio dá fôlego no fluxo de caixa e evita venda forçada de matrizes com o rebanho ainda em recuperação.',
    theme: 'mercado',
    country_code: 'PY',
    source_id: 'valoragro',
    source_badge: SOURCE.valoragro.badge,
    source_name: SOURCE.valoragro.name,
    source_url:
      'https://www.valoragro.com.py/politica/bcp-habilita-la-refinanciacion-de-creditos-para-productores-afectados-por-las-inundaciones-hasta-mayo-de-2027/',
    published_at: '2026-12-23T01:57:27.000Z',
    reading_minutes: 2,
  },
  {
    id: 'news-valoragro-itapua-refugio',
    slug: 'itapua-refugio-gado-misiones-neembucu',
    title: 'Itapúa recebe gado de Misiones e Ñeembucú e vira refúgio das inundações',
    summary:
      'Produtores de Itapúa abriram as portas de suas propriedades para receber gado deslocado de Misiones e Ñeembucú, dois dos departamentos mais castigados pelas chuvas no Paraguai. O criador Juan Quevedo, da região de General Artigas, relata a chegada de lotes inteiros e o esforço para garantir água, pasto e sal mineral na nova área. A movimentação expõe o desafio sanitário e logístico do período: guia de trânsito, controle de vacinação e registro no SENACSA para cada partida transferida.',
    theme: 'manejo',
    country_code: 'PY',
    source_id: 'valoragro',
    source_badge: SOURCE.valoragro.badge,
    source_name: SOURCE.valoragro.name,
    source_url:
      'https://www.valoragro.com.py/ganaderia/itapua-se-convierte-en-refugio-para-el-ganado-de-misiones-y-neembucu-ante-el-avance-de-las-inundaciones/',
    published_at: '2026-12-24T13:00:30.000Z',
    reading_minutes: 2,
  },
];

/** Curadoria publicada: todo item sai com o crédito da redação do app. */
export const NEWS: NewsItem[] = CURATED.map((item) => ({
  ...item,
  credit: item.credit ?? NEWS_CREDIT,
}));
