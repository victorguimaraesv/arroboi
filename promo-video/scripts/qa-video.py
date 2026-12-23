"""QA dos frames renderizados: barras pretas, quadros apagados/estourados e brilho por plano."""
import glob
import json
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
frames = sorted(glob.glob(os.path.join(ROOT, 'frames/_render/*.jpg')))
build = json.load(open(os.path.join(ROOT, 'script.build.json'), encoding='utf-8'))

if not frames:
    raise SystemExit('sem frames')

fps = build['fps']
starts = []
for shot in build['shots']:
    starts.append((shot['id'], int(round(shot['start'] * fps)), int(round((shot['start'] + shot['dur']) * fps))))

problems = []
rows = []
for name, a, b in starts:
    idx = [a + int((b - a) * p) for p in (0.2, 0.5, 0.8)]
    idx = [min(len(frames) - 1, max(0, i)) for i in idx]
    lums = []
    for i in idx:
        img = np.asarray(Image.open(frames[i]).convert('L'), dtype=np.float32) / 255.0
        lum = float(img.mean())
        left = float(img[:, :6].mean())
        right = float(img[:, -6:].mean())
        top = float(img[:6, :].mean())
        bottom = float(img[-6:, :].mean())
        edge = min(left, right, top, bottom)
        lums.append(lum)
        if lum < 0.04:
            problems.append(f'{name}: quadro {i} muito escuro ({lum:.3f})')
        if edge < 0.02 and lum > 0.12:
            problems.append(f'{name}: borda preta no quadro {i} (borda {edge:.3f})')
        if lum > 0.93:
            problems.append(f'{name}: quadro {i} estourado ({lum:.3f})')
    rows.append((name, sum(lums) / len(lums)))

print('%-18s %s' % ('plano', 'luminância média'))
for name, lum in rows:
    print('%-18s %.2f' % (name, lum))

# cartela: precisa ter texto claro no terço superior
end = [s for s in starts if s[0] == 'b3-cartela']
if end:
    name, a, b = end[0]
    i = min(len(frames) - 1, int((a + b) / 2))
    img = np.asarray(Image.open(frames[i]).convert('L'), dtype=np.float32) / 255.0
    top = img[: int(img.shape[0] * 0.45)]
    bright = float((top > 0.75).mean())
    print(f'cartela: {bright * 100:.1f}% de pixels claros no topo')
    if bright < 0.005:
        problems.append('cartela sem texto claro no topo')

print('\n' + ('OK: nenhum problema de luminância' if not problems else 'PROBLEMAS:\n- ' + '\n- '.join(problems)))
