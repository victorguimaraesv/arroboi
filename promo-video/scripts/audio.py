"""
Trilha, SFX e mixagem do vídeo do Arroboi.

- lê audio/timeline.json (falas com start/dur) e script.build.json (planos)
- sintetiza trilha caipira (viola ponteada, baixo, pad, shaker), vento, boiada,
  cascos, transições e toques de interface
- mixa a locução (edge-tts) com ducking na trilha e nos SFX
- grava audio/music.wav, audio/sfx.wav e audio/mix.wav (48 kHz, mono)
"""
import json
import os
import wave

import numpy as np

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

with open(os.path.join(ROOT, "audio", "timeline.json"), encoding="utf-8") as fh:
    timeline = json.load(fh)
with open(os.path.join(ROOT, "script.build.json"), encoding="utf-8") as fh:
    build = json.load(fh)

TOTAL = float(build.get("total") or timeline["total"])
N = int(round(TOTAL * SR)) + SR // 2
rng = np.random.default_rng(20261221)


def read_wav(path):
    with wave.open(path, "rb") as fh:
        assert fh.getnchannels() == 1 and fh.getsampwidth() == 2
        data = np.frombuffer(fh.readframes(fh.getnframes()), dtype=np.int16)
        return data.astype(np.float32) / 32768.0


def write_wav(path, data):
    peak = np.max(np.abs(data)) or 1.0
    if peak > 0.98:
        data = data / peak * 0.98
    pcm = np.clip(data, -1, 1)
    pcm = (pcm * 32767).astype(np.int16)
    with wave.open(path, "wb") as fh:
        fh.setnchannels(1)
        fh.setsampwidth(2)
        fh.setframerate(SR)
        fh.writeframes(pcm.tobytes())


def add(buf, sig, at, gain=1.0):
    start = int(round(at * SR))
    if start >= len(buf):
        return
    end = min(len(buf), start + len(sig))
    if end > start:
        buf[start:end] += sig[: end - start] * gain


def env_adsr(n, attack, decay, sustain, release):
    a = max(1, int(attack * SR))
    d = max(1, int(decay * SR))
    r = max(1, int(release * SR))
    s = max(0, n - a - d - r)
    parts = [
        np.linspace(0, 1, a, endpoint=False),
        np.linspace(1, sustain, d, endpoint=False),
        np.full(s, sustain),
        np.linspace(sustain, 0, r),
    ]
    env = np.concatenate(parts)[:n]
    if len(env) < n:
        env = np.pad(env, (0, n - len(env)))
    return env


def pluck(freq, dur, bright=0.5, damp=0.9965):
    """Karplus-Strong simples (viola/baixo)."""
    n = int(dur * SR)
    period = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, period)
    for _ in range(int((1 - bright) * 6)):
        buf = np.convolve(buf, [0.5, 0.5], mode="same")
    out = np.empty(n, dtype=np.float32)
    idx = 0
    prev = 0.0
    for i in range(n):
        val = buf[idx]
        nxt = damp * 0.5 * (val + prev)
        prev = val
        buf[idx] = nxt
        out[i] = val
        idx = (idx + 1) % period
    body = env_adsr(n, 0.004, 0.08, 0.55, min(0.4, dur * 0.5))
    return out * body


def sine_tone(freq, dur, attack=0.01, release=0.2, harmonics=(1.0,)):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for k, amp in enumerate(harmonics, start=1):
        sig += amp * np.sin(2 * np.pi * freq * k * t)
    peak = np.max(np.abs(sig)) or 1.0
    return (sig / peak) * env_adsr(n, attack, 0.05, 0.7, release)


def noise_burst(dur, lo, hi, shape=1.0):
    n = int(dur * SR)
    noise = rng.normal(0, 1, n)
    spectrum = np.fft.rfft(noise)
    freqs = np.fft.rfftfreq(n, 1 / SR)
    mask = ((freqs >= lo) & (freqs <= hi)).astype(float)
    mask *= 1 / (1 + (lo / np.maximum(freqs, 1)) ** 3)
    shaped = np.fft.irfft(spectrum * mask, n)
    peak = np.max(np.abs(shaped)) or 1.0
    return (shaped / peak) * (np.linspace(1, 0, n) ** shape)


# ─────────────────────────────── trilha ────────────────────────────────
music = np.zeros(N, dtype=np.float32)
BPM = 74.0
beat = 60.0 / BPM

# progressão D – A – Bm – G (viola caipira ponteada, sem pressa)
PROG = [
    (73.42, [146.83, 220.00, 293.66, 369.99]),
    (55.00, [110.00, 164.81, 220.00, 277.18]),
    (61.74, [123.47, 185.00, 246.94, 293.66]),
    (49.00, [98.00, 146.83, 196.00, 246.94]),
]
PATTERN = [0, 2, 1, 3, 2, 1, 3, 2]

bar = 0.0
i = 0
while bar < TOTAL + 1:
    root, notes = PROG[i % len(PROG)]
    for k in range(2):
        add(music, pluck(root, beat * 1.9, bright=0.25, damp=0.997), bar + k * beat * 2, 0.30)
    for step in range(8):
        t = bar + step * beat / 2
        note = notes[PATTERN[step]] * (2 if step % 4 == 3 else 1)
        add(music, pluck(note, beat * 0.9, bright=0.62), t, 0.16)
    for freq, amp in ((notes[0] / 2, 0.06), (notes[2], 0.035)):
        pad = sine_tone(freq, beat * 3.6, attack=0.5, release=0.9, harmonics=(1.0, 0.18))
        add(music, pad, bar, amp)
    bar += beat * 4
    i += 1


def groove(start, end):
    t = start
    while t < end - 0.1:
        add(music, noise_burst(0.07, 3800, 12000, 2.2), t, 0.05)
        if abs((t - start) % (beat * 2)) < 0.02:
            add(music, noise_burst(0.22, 60, 220, 2.6), t, 0.10)
        t += beat / 2


showcase_start = next((s["start"] for s in timeline["shots"] if s["mode"] == "showcase"), TOTAL)
showcase_end = next((s["start"] for s in reversed(timeline["shots"]) if s["mode"] == "showcase"), TOTAL)
groove(showcase_start, showcase_end + 1.2)

intensity = np.ones(N, dtype=np.float32)
for s in timeline["shots"]:
    a = int(s["start"] * SR)
    b = int((s["start"] + s["dur"]) * SR)
    gain = 0.85 if s["mode"] == "corral" else 1.0
    if s["id"].startswith("a1"):
        gain = 0.72
    intensity[a:b] = gain
music *= np.clip(intensity, 0, 1)
fade_in = np.linspace(0, 1, int(1.2 * SR))
fade_out = np.linspace(1, 0, int(1.2 * SR))
curve = np.concatenate([fade_in, np.ones(max(0, N - len(fade_in) - len(fade_out))), fade_out])[:N]
music *= curve

# ─────────────────────────────── SFX ───────────────────────────────────
sfx = np.zeros(N, dtype=np.float32)

wind = rng.normal(0, 1, N)
spec = np.fft.rfft(wind)
fr = np.fft.rfftfreq(N, 1 / SR)
wind_mask = ((fr > 180) & (fr < 1400)).astype(float) * (1 / (1 + (240 / np.maximum(fr, 1)) ** 2))
wind = np.fft.irfft(spec * wind_mask, N)
wind /= max(1e-6, np.max(np.abs(wind)))
lfo = 0.55 + 0.45 * np.sin(2 * np.pi * 0.09 * np.arange(N) / SR)
sfx += (wind * lfo * 0.05).astype(np.float32)

for t in (0.4, 2.2, 6.9, 22.4, 40.6, 58.0):
    moo = sine_tone(96 + rng.uniform(-8, 10), 0.85, attack=0.12, release=0.5,
                    harmonics=(1.0, 0.45, 0.22, 0.12))
    moo *= np.linspace(1.0, 0.4, len(moo))
    add(sfx, moo, t, 0.10)
    add(sfx, noise_burst(0.5, 180, 900, 1.6), t, 0.03)

for t in np.arange(0.6, 4.2, 0.34):
    add(sfx, noise_burst(0.06, 90, 520, 2.4), float(t), 0.06)

for s in timeline["shots"][1:]:
    add(sfx, noise_burst(0.34, 420, 5200, 1.4), s["start"] - 0.22, 0.07)
    if s["id"].startswith(("s-feed-br", "b1-")):
        chime = sine_tone(659.25, 1.1, attack=0.01, release=0.9, harmonics=(1.0, 0.3, 0.12))
        add(sfx, chime, s["start"] + 0.02, 0.07)

for s in build["shots"]:
    if s.get("tapPoint") and s["mode"] == "showcase":
        add(sfx, sine_tone(1760, 0.05, attack=0.002, release=0.03), s["start"] + 0.62, 0.035)
        add(sfx, sine_tone(2637, 0.03, attack=0.002, release=0.02), s["start"] + 0.68, 0.02)

for t in (1.6, 3.1, 57.4):
    for k in range(3):
        add(sfx, noise_burst(0.05, 3200, 9000, 2.0), t + k * 0.12, 0.05)


# ─────────────────────────── locução + ducking ─────────────────────────
vo = np.zeros(N, dtype=np.float32)
regions = []
for line in timeline["lines"]:
    sig = read_wav(line["file"])
    add(vo, sig, line["start"], 0.95)
    regions.append((line["start"], line["start"] + line["dur"]))

duck_music = np.ones(N, dtype=np.float32)
duck_sfx = np.ones(N, dtype=np.float32)
for start, end in regions:
    a = int(max(0, start - 0.16) * SR)
    b = int(min(TOTAL, start + 0.18) * SR)
    c = int(min(TOTAL, end + 0.02) * SR)
    d = int(min(TOTAL, end + 0.32) * SR)
    if b > a:
        duck_music[a:b] = np.minimum(duck_music[a:b], np.linspace(1, 0.30, b - a))
    duck_music[b:c] = np.minimum(duck_music[b:c], 0.30)
    if d > c:
        duck_music[c:d] = np.minimum(duck_music[c:d], np.linspace(0.30, 1, d - c))
    if b > a:
        duck_sfx[a:b] = np.minimum(duck_sfx[a:b], np.linspace(1, 0.55, b - a))
    duck_sfx[b:c] = np.minimum(duck_sfx[b:c], 0.55)
    if d > c:
        duck_sfx[c:d] = np.minimum(duck_sfx[c:d], np.linspace(0.55, 1, d - c))


def smooth_env(env, ms=30):
    k = max(1, int(ms / 1000 * SR))
    kernel = np.ones(k, dtype=np.float32) / k
    return np.convolve(env, kernel, mode="same")


duck_music = smooth_env(duck_music).astype(np.float32)
duck_sfx = smooth_env(duck_sfx).astype(np.float32)

mix = music * 0.62 * duck_music + sfx * 0.85 * duck_sfx + vo * 1.0
mix = np.tanh(mix * 1.35) / 1.35
mix *= curve
rms = float(np.sqrt(np.mean(mix[: int(TOTAL * SR)] ** 2))) or 1.0
mix *= min(3.0, 0.115 / rms)
peak = float(np.max(np.abs(mix))) or 1.0
if peak > 0.95:
    mix *= 0.95 / peak

out_dir = os.path.join(ROOT, "audio")
write_wav(os.path.join(out_dir, "music.wav"), music * 0.9 * curve)
write_wav(os.path.join(out_dir, "sfx.wav"), sfx * 0.9)
write_wav(os.path.join(out_dir, "mix.wav"), mix)

print(f"trilha: {TOTAL:.2f}s • falas: {len(regions)} • pico: {float(np.max(np.abs(mix))):.2f}")
print("gravado audio/music.wav, audio/sfx.wav e audio/mix.wav")
