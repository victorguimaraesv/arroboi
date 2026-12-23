# QA — vídeo promocional do Arroboi

## 1. Capturas do app (tela real)

`scripts/qa-captures.mjs` repete o enquadramento de cada cena e verifica se o texto
essencial está dentro da tela de 430×932:

| cena | textos conferidos | resultado |
| --- | --- | --- |
| feed-br | AO VIVO, “Lance”, R$ | ✔ dentro da tela |
| feed-py | US$, ≈, “Paraguai” | ✔ |
| leite | Girolando, Leite, “Falar no WhatsApp” | ✔ |
| noticias | “Notícias do Agro”, Leite, Genética | ✔ |
| filtro | Categoria, Modalidade, “Aplicar filtros” | ✔ |
| ia | “Assistente Arroboi IA”, “Média boi gordo MS” | ✔ |
| leilao | AO VIVO, “Lance Atual” | ✔ |
| install | “Instalar App”, PWA | ✔ |
| genetica | “Genética em destaque” | ✔ (reenquadrado) |

Todas as capturas são feitas com `aside[data-sponsor-slot] { display:none }` — o banner
antigo da Fazenda Guimarães não aparece em nenhuma cena, e não há painel de log/ingestão.

## 2. Áudio

`scripts/qa-audio.py` (mix final, 48 kHz mono):

- fala entre **−15,5 e −18,1 dBFS** e trilha entre **−28 e −32 dBFS** durante as falas
  (ducking de ~30%);
- **0 amostras** acima de 0,99 (sem clipping);
- nenhuma janela de 0,5 s abaixo de −40 dB (o vídeo não fica mudo);
- RMS global **−18,8 dBFS**, pico **−1,4 dBFS**.

## 3. Frames

`scripts/qa-video.py` (3 amostras por plano):

- luminância média 0,42–0,51 no curral, 0,09–0,15 nas telas do app (UI escura) e 0,26 na
  cartela;
- **nenhuma borda preta** (a câmera é limitada para não revelar o fim do desenho);
- nenhum quadro apagado ou estourado;
- cartela com 11,7% de pixels claros no terço superior (logo, nome, URL e cartões visíveis).

## 4. Vídeo final

- **1080×1920**, **30 fps**, H.264 High (yuv420p, bt709) + AAC 48 kHz mono 192 kbps;
- **66,27 s**, **21,7 MB**, faststart;
- volume médio **−18,8 dB**, pico **−1,4 dB** (ffmpeg `volumedetect`);
- `scripts/make-video.mjs` valida duração (55–68 s), resolução e presença/nível do áudio
  antes de copiar; o probe completo fica em `out/probe.txt`;
- cópia **somente** do arquivo final em `~/Downloads/arroboidivulgação.mp4`.

