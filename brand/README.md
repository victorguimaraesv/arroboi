# Marca Arroboi — fonte oficial

Fonte única de verdade: **o PNG oficial enviado pelo autor**, com o Nelore gravado
dentro do @.

| Arquivo | Origem |
| --- | --- |
| `brand/arroboi-logo-source.png` | arquivo original 1024×1024, intocado (sha256 `973fedaebec8f88a0dd3044baac5ebbc97bf4d8978eb6abd4306bc14286783c5`) |
| `public/brand/arroboi-mark-light.png` | **só o emblema** (@ + Nelore) em branco, fundo transparente, sem tile/moldura |
| `public/brand/arroboi-mark-dark.png` | mesmo emblema em `#0A0A0A`, fundo transparente (para superfícies claras) |
| `public/brand/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | emblema branco sobre `#0A0A0A`, margem segura, **sem cantos arredondados** |
| `public/brand/apple-touch-icon.png`, `public/favicon.png`, `public/favicon.ico` | derivados do mesmo emblema |

Regras:

- **Não** criar SVG, path, emoji ou ícone de biblioteca para representar a marca.
- **Não** redesenhar/simplificar o Nelore: qualquer novo tamanho sai do PNG oficial.
- O tile escuro do arquivo original **não** é usado na interface: o script isola o
  emblema por máscara de luminância e recorte circular (o anel do tile é descartado).
- Para trocar a arte: substitua `brand/arroboi-logo-source.png` e rode `npm run brand`.
  O `prebuild` executa esse passo automaticamente antes de `npm run build`.

O script `scripts/build-brand-assets.mjs` usa flood-fill a partir das bordas para
remover só a matte externa (o branco interno dos chifres/pelo/borda não é conectado à
borda e permanece intacto) e `sharp().negate()` para a variante clara.
