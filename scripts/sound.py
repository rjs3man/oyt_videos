"""Original sound design, synthesised from scratch (nothing sampled, nothing to license).

Usage: .venv-chatterbox/bin/python scripts/sound.py
Writes public/sfx/*.wav: a light lo-fi music bed and the effects the scenes trigger.
"""
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
OUT = Path(__file__).resolve().parent.parent / "public" / "sfx"
rng = np.random.default_rng(42)


def t(sec):
    return np.arange(int(sec * SR)) / SR


def env(n, attack=0.005, decay=0.2):
    x = np.arange(n) / SR
    return np.minimum(1, x / attack) * np.exp(-x / decay)


def band(x, lo, hi):
    return sosfilt(butter(2, [lo, hi], btype="band", fs=SR, output="sos"), x)


def hp(x, f):
    return sosfilt(butter(2, f, btype="high", fs=SR, output="sos"), x)


def lp(x, f):
    return sosfilt(butter(2, f, btype="low", fs=SR, output="sos"), x)


def save(name, x, peak=0.9):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    sf.write(OUT / f"{name}.wav", x.astype(np.float32), SR)


def chirp(f0, f1, sec):
    tt = t(sec)
    f = np.geomspace(f0, f1, len(tt))
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


# ---------- effects ----------
def clap():  # film slate: woody snap
    n = int(0.25 * SR)
    noise = band(rng.standard_normal(n), 900, 5000) * env(n, 0.001, 0.025)
    wood = np.sin(2 * np.pi * 1650 * t(0.25)) * env(n, 0.0005, 0.03)
    return noise + 0.6 * wood


def pop():  # bubbles, badges, cards
    return chirp(420, 1100, 0.09) * env(int(0.09 * SR), 0.002, 0.03)


def tick():  # checklist
    n = int(0.05 * SR)
    return np.sin(2 * np.pi * 2400 * t(0.05)) * env(n, 0.0005, 0.008) + 0.3 * hp(rng.standard_normal(n), 4000) * env(n, 0.0005, 0.004)


def flip():  # question card
    n = int(0.35 * SR)
    noise = rng.standard_normal(n)
    sweep = np.concatenate([band(noise[: n // 2], 600, 2500), band(noise[n // 2 :], 1500, 5000)])
    return sweep * np.sin(np.linspace(0, np.pi, n)) ** 2


def rewind():  # tape rewind: fast falling chirps over hiss
    out = np.zeros(int(1.4 * SR))
    for k in range(9):
        start = int(k * 0.15 * SR)
        c = chirp(2600 - k * 120, 700, 0.14) * env(int(0.14 * SR), 0.004, 0.08)
        out[start : start + len(c)] += c[: len(out) - start]
    hiss = band(rng.standard_normal(len(out)), 2000, 7000) * 0.25
    fade = np.minimum(1, np.linspace(0, 6, len(out))) * np.minimum(1, np.linspace(6, 0, len(out)))
    return (out + hiss) * fade


def ice():  # freeze: crackles + shimmer
    n = int(0.9 * SR)
    out = np.zeros(n)
    for _ in range(70):
        i = rng.integers(0, n - 2000)
        out[i : i + 400] += hp(rng.standard_normal(400), 3000) * env(400, 0.0002, 0.002) * rng.uniform(0.3, 1)
    for f in (3100, 4200, 5300, 6900):
        out += 0.12 * np.sin(2 * np.pi * f * t(0.9)) * env(n, 0.05, 0.35)
    return out


def stamp():  # rubber stamp thump
    n = int(0.35 * SR)
    body = chirp(140, 45, 0.35) * env(n, 0.001, 0.09)
    click = band(rng.standard_normal(n), 800, 4000) * env(n, 0.0005, 0.01)
    return body + 0.5 * click


def ding():  # gentle bell (time's up, end card)
    n = int(1.4 * SR)
    tt = t(1.4)
    return sum(a * np.sin(2 * np.pi * f * tt) * env(n, 0.002, d) for f, a, d in [(1320, 1, 0.5), (2640, 0.35, 0.25), (4092, 0.15, 0.12)])


def beep():  # REC on
    n = int(0.16 * SR)
    return np.sin(2 * np.pi * 1000 * t(0.16)) * np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / 300)


def boing():  # sneeze
    n = int(0.5 * SR)
    tt = t(0.5)
    f = 300 + 200 * np.sin(2 * np.pi * 9 * tt) * np.exp(-tt * 6)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.003, 0.18)


# ---------- music bed: original lo-fi loop, 92 bpm, F major ----------
def note(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def keys(freqs, sec):  # soft electric-piano chord
    n = int(sec * SR)
    tt = t(sec)
    trem = 1 + 0.06 * np.sin(2 * np.pi * 4.5 * tt)
    x = sum(np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(4 * np.pi * f * tt) * np.exp(-tt * 3) for f in freqs)
    return lp(x * trem * env(n, 0.01, sec * 0.9), 2500)


def music(seconds=40.0):
    bpm = 92
    beat = 60 / bpm
    bar = 4 * beat
    out = np.zeros(int(seconds * SR) + SR)
    # Fmaj7 – Em7 – Dm7 – Cmaj9  (I–vii–vi–V-ish, warm and light)
    chords = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 62]]
    roots = [41, 40, 38, 36]
    melody = [[72, None, 69, 67], [67, None, 64, None], [65, 67, 69, None], [67, None, None, 64]]
    nbars = int(seconds / bar) + 1
    for b in range(nbars):
        s0 = b * bar
        ci = b % 4
        def put(x, at, gain):
            i = int(at * SR)
            if i < len(out):
                out[i : i + len(x)] += gain * x[: len(out) - i]
        put(keys([note(m) for m in chords[ci]], bar * 0.98), s0, 0.16)
        for k in (0, 2.5):  # bass
            nb = int(beat * 1.2 * SR)
            put(np.sin(2 * np.pi * note(roots[ci]) * t(beat * 1.2)) * env(nb, 0.01, 0.35), s0 + k * beat, 0.5)
        for k, m in enumerate(melody[ci]):  # little pluck melody, every other bar
            if m is not None and b % 2 == 1:
                nm = int(beat * 0.9 * SR)
                put(lp(np.sin(2 * np.pi * note(m) * t(beat * 0.9)) * env(nm, 0.003, 0.18), 3000), s0 + k * beat, 0.12)
        for k in range(4):  # drums
            if k in (0, 2):
                put(chirp(120, 45, 0.25) * env(int(0.25 * SR), 0.002, 0.09), s0 + k * beat, 0.55)
            else:
                n = int(0.2 * SR)
                put(band(rng.standard_normal(n), 1200, 6000) * env(n, 0.002, 0.05), s0 + k * beat, 0.16)
            for h in (0, 0.5):
                n = int(0.06 * SR)
                put(hp(rng.standard_normal(n), 7000) * env(n, 0.001, 0.015), s0 + (k + h) * beat + 0.012, 0.1)
    out += 0.004 * lp(rng.standard_normal(len(out)), 5000)  # a touch of tape hiss
    return out[: int(seconds * SR)]


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, fn in [("clap", clap), ("pop", pop), ("tick", tick), ("flip", flip), ("rewind", rewind), ("ice", ice),
                     ("stamp", stamp), ("ding", ding), ("beep", beep), ("boing", boing)]:
        save(name, fn())
    save("music", music(), peak=0.7)
    print("wrote", sorted(p.name for p in OUT.glob("*.wav")))
