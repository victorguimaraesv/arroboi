/* Gera roteiro.md e voiceover-guia.txt a partir de script.build.json + audio/timeline.json,
 * para que documentação e render nunca saiam de sincronia. */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const build = JSON.parse(readFileSync(resolve('script.build.json'), 'utf8'));
const timeline = JSON.parse(readFileSync(resolve('audio/timeline.json'), 'utf8'));
const script = JSON.parse(readFileSync(resolve('script.json'), 'utf8'));
const vo = JSON.parse(readFileSync(resolve('audio/vo.json'), 'utf8'));

const mmss = (t) => {
  const m = Math.floor(t / 60);
  const s = (t - m * 60).toFixed(2).replace('.', ',');
  return `${m}:${s.padStart(5, '0')}`;
};
const clean = (s) => (s || '').replace(/\n/g, ' ');
const modeLabel = {
  corral: 'curral (esquete)',
  showcase: 'app real (celular)',
  endcard: 'cartela final'
};
const shotTitle = {
  'a1-abertura': 'Plano aberto: curral, boiada e poeira dourada',
  'a2-tiao-chega': 'Tião chega cabisbaixo, olhando o celular',
  'a3-tiao-fala': 'Close no Tião: o lote perdido',
  'a4-nivaldo': 'Nivaldo responde, tereré na mão',
  'a5-cambio': 'Tião pergunta do câmbio',
  'a6-mostra': 'Nivaldo ergue o celular: a tela do Arroboi',
  's-feed-br': 'Feed: leilão ao vivo, lance em R$',
  's-feed-py': 'Lote do Paraguai: moeda local + ≈BRL',
  's-genetica': 'Genética em destaque',
  's-leite': 'Leite e botão do WhatsApp',
  's-noticias': 'Notícias do agro BR + PY',
  's-filtro': 'Filtro dinâmico (categoria, modalidade, preço)',
  's-filtro-2': 'Feed já filtrado',
  's-ia': 'Assistente Arroboi IA respondendo',
  's-favoritos': 'Lotes salvos (favoritos)',
  's-comparador': 'Preço médio da praça + histórico',
  's-install': 'Instalar como app (PWA)',
  'b1-volta': 'Volta ao curral: Nivaldo e Tião na cerca',
  'b2-tiao': 'Tião aliviado',
  'b3-cartela': 'Cartela: Arroboi, URL, QR e PWA'
};

const find = (id) => build.shots.find((s) => s.id === id);

let md = `# Roteiro — Arroboi (vídeo promocional)

- **Formato:** 1080×1920 (9:16), ${build.fps} fps, **${timeline.total.toFixed(2).replace('.', ',')} s**
- **Cenário:** mangueiro/curral ao fim de tarde, cerca de madeira, boiada passando, poeira dourada.
- **Elenco:** **TIÃO** (parceiro de lida, chapéu de feltro, camisa jeans) e **NIVALDO**
  (veterano, chapéu de palha, camisa xadrez, tereré e celular na mão).
- **Som:** locução PT-BR (edge-tts), trilha caipira com viola ponteada, vento, boiada, cascos e UI.
- **Legendas:** balões de HQ no curral e cartões no showcase. Marca sempre **Arroboi**;
  domínio sempre **arroboi.pages.dev**.

## Planos

| # | início | dur | plano | modo | fala / legenda |
| --- | --- | --- | --- | --- | --- |
`;

build.shots.forEach((shot, i) => {
  const lines = (shot.lines || []).map((l) => {
    const v = vo.lines.find((x) => x.id === l.id);
    return `**${l.who === 'nivaldo' ? 'NIVALDO' : 'TIÃO'}:** “${clean(l.text)}” (${v ? v.dur.toFixed(2).replace('.', ',') : '?'} s)`;
  });
  const caption = shot.card ? `${shot.card.kicker} — ${clean(shot.card.title)} ${clean(shot.card.sub)}` : '';
  const bubble = shot.bubble ? `balão: “${clean(shot.bubble.text)}”` : '';
  md += `| ${String(i + 1).padStart(2, '0')} | ${mmss(shot.start)} | ${shot.dur.toFixed(2).replace('.', ',')} s | ${shotTitle[shot.id] || shot.id} | ${modeLabel[shot.mode]} | ${[lines.join('<br>'), caption, bubble].filter(Boolean).join('<br>')} |\n`;
});

md += `
## Arcos

1. **O perrengue (0 – ${mmss(find('a6-mostra').start + find('a6-mostra').dur)})** — Tião chega
   lamentando o lote perdido; Nivaldo mostra que no Arroboi o lote tem foto, preço e praça.
2. **A tela real (${mmss(find('s-feed-br').start)} – ${mmss(find('s-install').start + find('s-install').dur)})** —
   capturas de \`https://arroboi.pages.dev\`: lotes BR/PY com moeda local e ≈BRL, genética, leite,
   notícias, filtro dinâmico, Assistente Arroboi IA, favoritos, comparador/histórico e instalação.
3. **Fechamento (${mmss(find('b1-volta').start)} – ${mmss(timeline.total)})** — os dois na cerca ao
   crepúsculo, \`arroboi.pages.dev\` e a cartela com QR + PWA.

## Direção de arte

- Ilustração vetorial original (SVG) em estilo HQ: contorno de tinta, duas águas de sombra e luz de
  contorno vinda do sol; câmera com parallax e micro-tremor.
- Profundidade em três planos: serra, boiada Nelore em silhueta com poeira e curral em primeiro plano.
- Showcase: captura real do app dentro do celular, com brilho de tela e toque animado; legenda em cartão.

## Direção de legendas

- Nomes em caixa alta: **NIVALDO** e **TIÃO**.
- Marca **Arroboi** (nunca quebrada, nunca “@boi”).
- Domínio **arroboi.pages.dev** (sem “https://” e sem “www”).
- Pausas marcadas por quebra de linha no balão.
`;

writeFileSync(resolve('roteiro.md'), md);

let guide = `GUIA DE LOCUÇÃO — ARROBOI (vídeo promocional)
=============================================

Vozes (edge-tts, PT-BR):
  NIVALDO  -> ${script.voice.nivaldo.voice} • rate ${script.voice.nivaldo.rate} • pitch ${script.voice.nivaldo.pitch}
  TIÃO     -> ${script.voice.tiao.voice} • rate ${script.voice.tiao.rate} • pitch ${script.voice.tiao.pitch}
  (mesmo timbre nas duas vozes; o Tião é mais agudo e mais rápido)

Pronúncia:
  Arroboi ............ "a-ro-BÓI"
  arroboi.pages.dev .. "a-ro-bói ponto páges ponto dev"
  Girolando .......... "ji-ro-LÂN-do"
  Nelore ............. "ne-LÓ-ri"
  SENACSA ............ "se-NÁK-sa"

Mix (audio/mix.wav, 48 kHz mono):
  - locução no primeiro plano; trilha com ducking para ~30% sob a fala;
  - SFX (vento, boiada, cascos, UI) a 55% durante a fala;
  - pico ~ -1,3 dBFS, RMS global ~ -18,8 dBFS.

Falas (tempo absoluto no vídeo):
`;

timeline.lines.forEach((l) => {
  guide += `  ${mmss(l.start)}  ${(l.who === 'nivaldo' ? 'NIVALDO' : 'TIÃO   ')}  ${l.dur.toFixed(2).replace('.', ',')} s  "${clean(l.text)}"\n`;
});

guide += `
Observações de direção:
  - Tião fala reclamando, mas sem exagero: é um parceiro de lida, não um personagem de circo.
  - Nivaldo explica com calma de quem já viu muita boiada; sorri nas últimas frases.
  - "arroboi.pages.dev" é a única frase que precisa sair devagar e bem articulada.
`;
writeFileSync(resolve('voiceover-guia.txt'), guide);

console.log(`roteiro.md (${build.shots.length} planos) e voiceover-guia.txt (${timeline.lines.length} falas) atualizados`);
