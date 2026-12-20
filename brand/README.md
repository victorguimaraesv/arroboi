# Marca Arroboi — fonte oficial

Fonte única de verdade: **o PNG oficial enviado pelo autor**, com o Nelore gravado
dentro do @.

| Arquivo | Origem |
| --- | --- |
| `brand/arroboi-logo-source.png` | arquivo original 1024×1024, intocado (sha256 `973fedaebec8f88a0dd3044baac5ebbc97bf4d8978eb6abd4306bc14286783c5`) |
| `public/brand/arroboi-logo-dark.png` | arte oficial com **apenas** a matte branca externa transparente |
| `public/brand/arroboi-logo-light.png` | negativo de luminância da arte oficial (mesmos traços), para fundo claro |
| `public/brand/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | derivados do oficial sobre `#0A0A0A` |
| `public/brand/apple-touch-icon.png`, `public/favicon.png`, `public/favicon.ico` | derivados do oficial |

Regras:

- **Não** criar SVG, path, emoji ou ícone de biblioteca para representar a marca.
- **Não** redesenhar/simplificar o Nelore: qualquer novo tamanho sai do PNG oficial.
- Para trocar a arte: substitua `brand/arroboi-logo-source.png` e rode `npm run brand`.
  O `prebuild` executa esse passo automaticamente antes de `npm run build`.

O script `scripts/build-brand-assets.mjs` usa flood-fill a partir das bordas para
remover só a matte externa (o branco interno dos chifres/pelo/borda não é conectado à
borda e permanece intacto) e `sharp().negate()` para a variante clara.
