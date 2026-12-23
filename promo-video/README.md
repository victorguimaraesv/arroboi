# promo-video — Arroboi no curral (vídeo promocional 9:16)

Vídeo vertical **1080×1920**, **30 fps**, **66,3 s**, em três blocos: esquete ilustrada no
curral (Tião e Nivaldo), showcase real do PWA <https://arroboi.pages.dev> dentro de um
celular e cartela final com URL, QR code e instalação.

Saída: `out/arroboidivulgação.mp4` (H.264 High, AAC 192 kbps). Apenas esse arquivo é
copiado para `~/Downloads/`.

## O que aparece no vídeo

- **Curral ao fim de tarde:** cerca de madeira, boiada Nelore passando, poeira dourada,
  plano aberto, close no rosto e plano do celular na mão do Nivaldo.
- **Tela real do app** (capturas 430×932 @3x, sem logs e sem o banner antigo da Fazenda
  Guimarães): lotes BR/PY com moeda local + ≈BRL, genética (touro, matriz, sêmen), leite,
  notícias, filtro dinâmico, Assistente Arroboi IA, leilão ao vivo, WhatsApp, favoritos,
  comparador de praça com histórico e instalação do PWA.
- **Encerramento:** os dois na cerca, `arroboi.pages.dev`, “instale como app”, QR code.

## Estrutura

```
promo-video/
├── script.json          # storyboard + falas + tempos mínimos + vozes
├── script.build.json    # gerado: planos com duração final (sincronizada à locução)
├── roteiro.md           # gerado: tabela de cenas, arcos e direção de legendas
├── voiceover-guia.txt   # gerado: vozes, pronúncia, mix e time codes das falas
├── qa.md                # resultados de QA (capturas, áudio, frames e mp4)
├── stage/
│   ├── stage.html       # palco 1080×1920 (SVG + celular + balões + cartela)
│   ├── stage.css        # balões, celular, cartela, acabamento
│   ├── art.js           # arte SVG original: cenário, boiada e personagens
│   └── sheet.html       # folha de elenco para QA de arte
├── scripts/
│   ├── capture.mjs      # captura o PWA real (sem publicidade)
│   ├── narration.mjs    # locução edge-tts + montagem da linha do tempo
│   ├── audio.py         # trilha, SFX, ducking e mix
│   ├── render.mjs       # composição frame a frame (determinística)
│   ├── make-video.mjs   # H.264/AAC + QA + cópia para ~/Downloads
│   ├── report.mjs       # gera roteiro.md e voiceover-guia.txt
│   ├── preview.mjs      # stills rápidos de um plano qualquer
│   ├── qa-captures.mjs  # confere se os textos do app estão na tela
│   ├── qa-audio.py      # níveis de fala/trilha e clipping
│   └── qa-video.py      # luminância por plano, bordas e cartela
├── audio/               # vo/, vo.json, timeline.json, music.wav, sfx.wav, mix.wav
├── captures/app/        # telas reais do PWA (PNG 1290×2796)
├── frames/              # _render/ (frames JPEG) e _stills/ (QA)
└── out/                 # arroboidivulgação.mp4 + probe.txt
```

## Como regerar

```bash
cd promo-video
npm install                 # playwright-core
npm run captures            # telas reais do PWA (~2 min)
npm run narration           # vozes + script.build.json (~1 min)
npm run audio               # trilha + SFX + mix com ducking
npm run render              # ~2.010 frames (~8 min)
npm run build               # mp4 + QA + cópia para ~/Downloads
```

Stills de um plano (sem gerar o vídeo):

```bash
node scripts/render.mjs --stills --only=a4-nivaldo,s-feed-py,b3-cartela
```

## Como o palco funciona

- `stage/art.js` desenha o cenário em SVG: céu de fim de tarde, serras, boiada Nelore em
  silhueta com poeira, curral de madeira e os dois personagens (contorno de tinta, duas
  águas de sombra, luz de contorno). Tudo é função pura de constantes: nada de assets
  externos além do logo e do QR.
- `stage/stage.js` expõe `window.STAGE`:
  - `setup(shots)` guarda o storyboard;
  - `enter(i)` troca o modo (`corral`, `showcase`, `endcard`), posiciona os personagens,
    monta o balão e a captura do app;
  - `frame(t, dur)` calcula câmera (zoom/pan/roll), poses, boca, piscadas, boiada, poeira,
    cartão e cartela **a partir do tempo** — cada frame é determinístico.
- A câmera é limitada para nunca revelar a borda do desenho (sem faixas pretas).
- O celular do showcase mostra o PNG real capturado do app; o toque é um anel animado.

## Áudio

- **Locução:** `edge-tts` (PT-BR, `pt-BR-AntonioNeural`) em duas configurações — Nivaldo
  mais grave e pausado, Tião mais agudo e rápido — com EQ, compressão e corte de silêncio.
- **Trilha:** viola caipira ponteada (Karplus-Strong), baixo, pad e shaker, em D–A–Bm–G.
- **SFX:** vento, boiada, cascos, whoosh de corte, sino nos flashes, toques de UI.
- **Ducking:** a trilha cai para ~30% sob a fala (ataque 160 ms, retorno 320 ms) e os SFX
  para 55%. RMS global ≈ −18,8 dBFS, pico ≈ −1,3 dBFS, sem clipping.

## Requisitos

- Node 18 + `playwright-core` (Chromium em `~/.cache/ms-playwright`);
- Python 3.12 + `numpy` e `edge-tts` instalado (`python3 -m edge_tts`);
- `ffmpeg` com libx264/aac em `~/.local/bin/ffmpeg`.

