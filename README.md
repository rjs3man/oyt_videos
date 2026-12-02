# Own Your Take: short videos

Vertical (1080×1920, 30 fps) explainer videos for [Own Your Take](https://ownyourtake.com), made with free, local, open-source tools.
Each video is one JSON file. The narration, the captions and the scene lengths are all generated from it.

**Take 01, "The Freeze":** you're in a one-way video interview, the red light comes on, and you freeze (as a stick figure, literally, in a block of ice).
The video rewinds to the night before: take 02, 03 … 07, recorded, watched back at 1.5× and fixed. Then comes the real one, take 08, and you're calm because it isn't your first.

## Make a video (one command)

```bash
npm run make -- take-01
```

It runs four steps:

1. `scripts/voice.py`: Kokoro speaks each scene's narration. It writes `public/voice/take-01.wav`, plus `take-01.timing.json` with each scene's start and length, measured from the audio.
2. `scripts/captions.mjs`: whisper.cpp transcribes that WAV into word-timed captions, `public/captions/take-01.json`.
3. Remotion renders `out/take-01.mp4`.
4. Remotion saves the thumbnail `out/take-01-still.png`, taken at `thumbnailSec`.

## Change the script

Edit `script/take-01.json`, then run `npm run make -- take-01` again.

- `narration`: what the voice says. The scene's length follows the real narration, with `timing.leadInSec` before and `timing.tailSec` after. `holdSec` adds a pause, such as the awkward silence after the freeze.
- `headline`: the big on-screen line in Mona Sans. Wrap a word in `*stars*` to make it teal with a scribbled underline.
- `type`: which scene animation to use (`question`, `freeze`, `wrap`, `rewind`, `practice`, `real`, `end`). The other fields (`slate`, `question`, `takes`, `checklist`, `lockLine`, `url`…) fill that scene.
- `voice.pick`: the Kokoro voice. To compare voices, run `.venv/bin/python scripts/voice.py take-01 --all-voices`. One WAV per candidate goes to `out/voices/`.

For a new video, copy the JSON to `script/take-02.json`, edit it, and run `npm run make -- take-02`.
To preview in Remotion Studio, run `npm run dev` and set the `id` prop.

Colors live in `src/brand/tokens.json`. They are off-white `#f7f9fa`, ink `#1f3038`, teal `#0d7480` (the only action color), recording red `#c8281c` (used only for the REC light and the logo's period), plus tints of these.

## One-time setup

You need Node 22+, Python 3.10–3.12 (Kokoro doesn't support 3.13 yet), [uv](https://docs.astral.sh/uv/), git, make, cmake, a C++ compiler and ffmpeg.

```bash
npm install
```

```bash
sudo apt-get install -y espeak-ng
```

```bash
uv venv -p 3.12 .venv
```

```bash
VIRTUAL_ENV=.venv uv pip install --extra-index-url https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match -r requirements.txt
```

The first run downloads the Kokoro weights (about 330 MB) from Hugging Face. The first captions run builds whisper.cpp 1.7.6 into `.whisper/` and downloads the `medium.en` model (1.5 GB). On a slow machine, use the smaller model with `WHISPER_MODEL=small.en npm run make`.
Renders use the Chrome in `REMOTION_BROWSER` if you set it. Otherwise Remotion downloads its own headless Chrome.

## Layout rules

- Headlines start at y=236 and captions sit between y=1340 and 1520. Everything important stays out of the top 10% (y<192) and the bottom 20% (y>1536), where TikTok, Reels and Shorts put their buttons. Only the decorative viewfinder brackets go there.
- The character is a gender-neutral stick figure, clearly a cartoon. It shows how practice *feels* (tense → calm). There are no meters, scores or labels about nerves.

## Licences of the tools used

| Tool | Version | Licence |
|---|---|---|
| Remotion (`remotion`, `@remotion/cli`, `@remotion/media`) | 4.0.548 | Remotion License: free for individuals, for-profit companies with up to 3 employees, and non-profits |
| `@remotion/captions`, `@remotion/install-whisper-cpp`, `@remotion/google-fonts` | 4.0.548 | MIT |
| Remotion agent skills (`.agents/skills`) | 4.0.548 | Part of Remotion |
| Kokoro (`kokoro`, `misaki`) | 0.9.4 | Apache 2.0 |
| Kokoro-82M model weights (hexgrad) | v1.0 | Apache 2.0 |
| PyTorch (CPU build) | 2.15.0 | BSD-3-Clause (with Apache-2.0 parts) |
| soundfile | 0.14.0 | BSD-3-Clause |
| spaCy + `en_core_web_sm` (pulled in by misaki) | 3.8 | MIT |
| espeak-ng (system package) | 1.51 | GPL-3.0-or-later |
| whisper.cpp | 1.7.6 | MIT |
| Whisper `medium.en` model (ggml conversion) | — | MIT |
| Mona Sans (`public/fonts`, from Google Fonts) | v4 | SIL Open Font License 1.1 (`public/fonts/OFL.txt`) |
| ffmpeg (system) | — | LGPL/GPL |

Nothing here calls a paid API or a hosted service at render time.
