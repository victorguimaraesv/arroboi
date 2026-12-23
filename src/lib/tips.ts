import type { Lot } from '../types';
import { arrobas, formatMoney, formatNumber } from './format';

export interface LotTip {
  id: 'peso' | 'frete' | 'sanidade' | 'perguntas';
  title: string;
  /** Uma linha, para o card do feed. */
  short: string;
  /** Texto completo, para o detalhe do lote. */
  body: string;
  /** Perguntas sugeridas (só no bloco `perguntas`). */
  questions?: string[];
}

/** Rendimento de carcaça usado só para ilustrar a conta de @ de boi gordo. */
const CARCASS_YIELD = 0.52;

function weightTip(lot: Lot): LotTip {
  const live = arrobas(lot.avg_weight_kg);
  const carcass = Math.round(lot.avg_weight_kg * CARCASS_YIELD * 10) / 10;
  const carcassArrobas = Math.round((carcass / 15) * 10) / 10;
  const isFinished = lot.category === 'boi_gordo' || lot.category === 'confinamento';
  const base = `Peso médio de ${formatNumber(Math.round(lot.avg_weight_kg))} kg ≈ ${String(live).replace('.', ',')} @ vivas (30 kg por @).`;

  return {
    id: 'peso',
    title: 'Peso e @',
    short: `${formatNumber(Math.round(lot.avg_weight_kg))} kg ≈ ${String(live).replace('.', ',')} @ vivas`,
    body: isFinished
      ? `${base} No abate, a @ é de carcaça (15 kg): com ~${Math.round(CARCASS_YIELD * 100)}% de rendimento, cada animal rende cerca de ${String(carcassArrobas).replace('.', ',')} @. Confirme o rendimento e o desconto de pesagem com o vendedor.`
      : `${base} Em bezerros e recria o preço costuma ser por cabeça, não por @: compare o valor por kg vivo entre lotes e peça a data e o local da pesagem.`,
  };
}

function freightTip(lot: Lot): LotTip {
  const perHead = lot.freight_brl_per_head;
  const total = perHead ? perHead * lot.quantity : null;
  const base =
    perHead && total
      ? `Frete estimado de ${formatMoney(perHead, 'BRL')}/cab. (≈ ${formatMoney(total, 'BRL')} no lote).`
      : 'Frete a combinar com o vendedor.';

  return {
    id: 'frete',
    title: 'Frete x distância',
    short: perHead ? `Frete ≈ ${formatMoney(perHead, 'BRL')}/cab.` : 'Frete a combinar',
    body: `${base} O custo sobe com a distância, a lotação do caminhão e a espera no embarque: some o frete ao preço do lote antes de comparar com outra praça, inclusive no outro lado da fronteira (BR/PY). Valores estimados, sem contrato de frete.`,
  };
}

function healthTip(lot: Lot): LotTip {
  const isPy = lot.country_code === 'PY';
  return {
    id: 'sanidade',
    title: isPy ? 'Sanidade e SENACSA' : 'Sanidade e GTA',
    short: isPy ? 'Peça guia e SENACSA' : 'Peça GTA e exames',
    body: isPy
      ? 'No Paraguai confirme guia de tránsito, SENACSA e vacinação de aftosa antes de fechar. Para levar ao Brasil, pergunte o prazo da documentação de importação com antecedência.'
      : 'No Brasil confirme a GTA, os exames (brucelose e tuberculose quando exigidos) e a vacinação de aftosa em dia. Documento sai no nome do vendedor: combine quem emite e quando.',
  };
}

function questionsTip(lot: Lot): LotTip {
  const isAuction = lot.source_type === 'leilao';
  const questions = isAuction
    ? [
        'Qual a condição de pagamento e o prazo para retirar?',
        'A comissão da leiloeira está incluída no lance?',
        'Há vídeo atualizado e laudo sanitário do lote?',
        'Quem paga o frete e a GTA/guia?',
      ]
    : [
        'O preço é por cabeça ou por @, e inclui o frete?',
        'Quando foi a última pesagem e em que condição de pasto?',
        'Há vídeo atualizado e laudo sanitário do lote?',
        'Aceita visita antes de fechar?',
      ];

  return {
    id: 'perguntas',
    title: isAuction ? 'Perguntas para a leiloeira' : 'Perguntas para o vendedor',
    short: isAuction ? '4 perguntas antes de dar o lance' : '4 perguntas antes de fechar',
    body: isAuction
      ? 'Leve estas perguntas para o chat ou para a leiloeira antes de dar o lance.'
      : 'Leve estas perguntas para o chat ou para o vendedor antes de fechar.',
    questions,
  };
}

/** As 4 dicas do lote, na ordem de leitura (peso, frete, sanidade, perguntas). */
export function lotTips(lot: Lot): LotTip[] {
  return [weightTip(lot), freightTip(lot), healthTip(lot), questionsTip(lot)];
}
