import json
import wave

import numpy as np

SR = 48000


def load(path):
    with wave.open(path, 'rb') as fh:
        return np.frombuffer(fh.readframes(fh.getnframes()), dtype=np.int16).astype(np.float32) / 32768


mix = load('audio/mix.wav')
mus = load('audio/music.wav')
tl = json.load(open('audio/timeline.json'))
print('mix %.2fs  music %.2fs  total %.2fs' % (len(mix) / SR, len(mus) / SR, tl['total']))


def rms_db(a, b):
    s = mix[int(a * SR):int(b * SR)]
    m = mus[int(a * SR):int(b * SR)]
    f = lambda x: 20 * np.log10(max(1e-9, float(np.sqrt(np.mean(x ** 2)))))
    return f(s), f(m)


print('%-6s %-8s %-9s %s' % ('t', 'mix dB', 'music dB', 'fala'))
for line in tl['lines']:
    a, b = line['start'], line['start'] + line['dur']
    mm, mu = rms_db(a + 0.05, b - 0.05)
    print('%5.1f  %6.1f  %6.1f    %s %s' % (a, mm, mu, line['id'], line['text'][:26]))

print('\n%s' % 'picos/clipping:', int(np.sum(np.abs(mix) > 0.99)))
win = 0.5
t = 0.0
quiet = []
while t + win < len(mix) / SR:
    seg = mix[int(t * SR):int((t + win) * SR)]
    if np.sqrt(np.mean(seg ** 2)) < 0.01:
        quiet.append(round(t, 1))
    t += win
print('janelas < -40 dB:', quiet[:30])
print('RMS global %.1f dB' % (20 * np.log10(float(np.sqrt(np.mean(mix ** 2))))))
