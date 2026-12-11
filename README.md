# Own Your Take: short videos

Vertical (1080×1920, 30 fps) explainer videos for [Own Your Take](https://ownyourtake.com), made with free, local, open-source tools.
Each video is one JSON file. The narration, the captions and the scene lengths are all generated from it.

| Video | Story | Script |
|---|---|---|
| Take 01, The Freeze | The red light comes on and you freeze, literally, in ice. Rewind, practise, and the real take is your eighth. | `script/take-01.json` |
| Take 02, The Ramble | You start strong, keep adding "one more thing" and get cut off mid-sentence. Practise until it's three clear points. | `script/take-02.json` |
| Take 03, The Blooper | Practice take one is going great, then ACHOO. Who sees it? You decide: browser only, or encrypted in your account. | `script/take-03.json` |
| Take 04, The Lens | Nobody nods back; it's just you and a lens. Get the weird part over with in practice. | `script/take-04.json` |

**Take 01, "The Freeze":** you're in a one-way video interview, the red light comes on, and you freeze (as a stick figure, literally, in a block of ice).
The video rewinds to the night before: take 02, 03 … 07, recorded, watched back at 1.5× and fixed. Then comes the real one, take 08, and you're calm because it isn't your first.

## Make a video (one command)

```bash
npm run make -- take-01
```

It runs four steps:

1. `scripts/voice.py`: Kokoro (voice `af_heart`) speaks each scene's narration. whisper.cpp listens to every line, and if a word comes out slurred or skipped, the line is re-voiced with a new seed (up to 4 tries). It writes `public/voice/take-01.wav`, plus `take-01.timing.json` with each scene's start and length, measured from the audio.
2. `scripts/captions.mjs`: captions use **the script's exact words**. whisper.cpp only supplies the timing: its words are aligned to the script. Phrases are at most 4 words, break at commas and sentence ends, and never cross a sentence or a scene. It writes `public/captions/take-01.json` and prints every phrase, plus a voice check.
3. Remotion renders `out/take-01.mp4` with the voice, a ducked music bed and sound effects. A final limiter keeps peaks under −1 dB.
4. Remotion saves the thumbnail `out/take-01-still.png`, taken from the scene in `thumbnail` (for example `{ "scene": "s2-freeze", "at": 0.9 }`, 90% of the way through that scene).

After a visual-only change, `npm run make -- take-01 --render-only` skips the voice and captions steps.

**Verify before posting:** `node scripts/verify.mjs take-01` lists every caption phrase with its time and flags anything that isn't in the script, has glued words or crosses a sentence. It also saves frames from the real MP4: `out/check/take-01-captions.png` (the caption at the middle of every phrase) and `out/check/take-01-scenes.png` (two frames per scene). Look at both.

The sound effects and music in `public/sfx/` come from `scripts/sound.py`. Every sound is synthesised in code (nothing is sampled), so there's nothing to license. Re-run it with `.venv-chatterbox/bin/python scripts/sound.py`.

## Change the script

Edit `script/take-01.json`, then run `npm run make -- take-01` again.

- `narration`: what the voice says. The scene's length follows the real narration, with `timing.leadInSec` before and `timing.tailSec` after. `holdSec` adds a pause, such as the awkward silence after the freeze.
- `headline`: the big on-screen line in Mona Sans. Wrap a word in `*stars*` to make it teal with a scribbled underline.
- `type`: which scene animation to use (`question`, `freeze`, `wrap`, `rewind`, `practice`, `real`, `end`). The other fields (`slate`, `question`, `takes`, `checklist`, `lockLine`, `url`…) fill that scene.
- `voice.engine`:
  - `kokoro`, the current choice: Kokoro, voice `voice.pick` (`af_heart`). Fast and clean. It ignores `[tags]`.
  - `turbo`: Chatterbox Turbo. Write sounds right into the narration: `[chuckle]`, `[laugh]`, `[sigh]`, `[gasp]`, `[sniff]`, `[groan]`, `[clear throat]`, `[cough]`. Use one or two per video; more sounds fake. Captions leave them out.
  - `recorded`: a real person. See "Use a real voice" below.
  - `chatterbox` is an older engine, kept for comparison.
- `voice.style.seed` picks a different read of the same lines. Change it if a line comes out odd.
- **Write short and punchy.** Use short sentences and plenty of punctuation, the way people talk: "Okay. Rewind." "The red light's on. You open your mouth... and? Nothing." Punctuation steers the read: `?` lifts the end of a line, `...` adds a beat, `!` adds energy, and a comma adds a small pause.

### Use Voicebox (optional)

[Voicebox](https://github.com/jamiepine/voicebox) (MIT) is a local voice studio that puts nine engines behind one local API. Its **Qwen CustomVoice** engine has preset voices that take plain-English direction ("casual and upbeat, like telling a friend a funny story").

1. Clone Voicebox next to this project and set up its backend once. Use Python 3.12 and CPU PyTorch, then install `backend/requirements.txt` and `qwen-tts` from that repo. Start it with `uvicorn backend.main:app --port 17493`, run from the Voicebox folder.
2. Download the model once: `curl -X POST localhost:17493/models/download -H 'Content-Type: application/json' -d '{"model_name":"qwen-custom-voice-1.7B"}'`.
3. In a script, set `"voice": { "engine": "voicebox", "model": "qwen-custom-voice-1.7B", "pick": "qwen_custom_voice:Aiden", "instructions": "…" }`. A scene can add its own `"voiceInstructions"`.

Voices with an American accent: `qwen_custom_voice:Aiden` (sunny) and `qwen_custom_voice:Ryan` (dynamic). On a CPU-only machine it is slow (roughly a minute of compute per second of speech); with a GPU it is fast. `script/take-01--voicebox.json` is the example.

### Use a real voice (the most human option)

1. Set `"voice": { "engine": "recorded" }` in the script.
2. Record each scene's narration as its own file on a phone in a quiet room (a closet full of clothes works well), holding the phone about 20 cm away, and name it after the scene id: `recordings/take-01/s1-question.m4a`, `recordings/take-01/s2-freeze.m4a`, and so on.
3. Run `npm run make -- take-01`. Silence is trimmed, scene timing follows your delivery, and captions, music and effects are added as usual.

Only record people who have agreed to have their voice in the ad.
- Kokoro only: `voice.pick` and `voice.candidates` choose its voice. Compare them with `.venv/bin/python scripts/voice.py take-01 --all-voices`.

For a new video, copy the JSON to `script/take-02.json`, edit it, and run `npm run make -- take-02`.
To preview in Remotion Studio, run `npm run dev` and set the `id` prop.

Colors live in `src/brand/tokens.json`. They are off-white `#f7f9fa`, ink `#1f3038`, teal `#0d7480` (the only action color), recording red `#c8281c` (used only for the REC light and the logo's period), plus tints of these.

## Draft a new video

1. Copy `script/_template.json` to `script/take-05.json` and set `"id": "take-05"`.
2. Write 5–7 scenes. Keep each scene's narration to one or two short sentences, so the whole video lands at 20–30 seconds.
3. Run `npm run make -- take-05`. It prints each scene's measured length. If the total runs over 30 s, cut words; don't speed up the voice.
4. Optional: `node scripts/contact-sheet.mjs take-05` writes `out/check/take-05-sheet.png`, one frame per scene, for a quick look.

The arc that works: **the moment that goes wrong → rewind → practice montage → the real one, calm → end card.**

### Scene types

| `type` | What it shows | Fields |
|---|---|---|
| `stage` | The webcam scene, built from parts. Use it for almost anything. | `headline`, `window` (`day`/`night`), `slate`, `slateNote`, `character`, `rec`, `timer`, `bubble`, `card`, `stamp`, `chip`, `badge`, `lens` |
| `question` | The question card flips over and the prep ring counts down. `"hook": true` shows the card and a running timer from the first frame (best opener). | `headline`, `slate`, `slateNote`, `question`, `prepSec`, `hook`, `window` |
| `freeze` | REC on, a tumbleweed in the thought bubble, then they freeze in ice. | `headline`, `answerSec`, `window`, `holdSec` |
| `wrap` | The timer runs out and the slate claps a stamp. | `headline`, `slate`, `stamp`, `window` |
| `rewind` | The picture shakes, the timecode runs backwards and day turns to night. REWIND changes to PRACTICE. | `headline`, `chip`, `melt` (thaw the ice, default true) |
| `practice` | Takes flash by on the slate, playback at 1.5×, the checklist ticks off. | `headline`, `takes`, `poses`, `playbackRate`, `checklist`, `window` |
| `choice` | Two option cards; a hand taps one. | `headline`, `options`, `pick`, `badge` |
| `real` | The calm real take with the lock badge (Take 01's version). | `headline`, `slate`, `slateNote`, `lockLine`, `window` |
| `end` | End card: waving figure, wordmark, button, URL. | `logo`, `button`, `url`, `note` |

`stage` parts:

- `character`: `mood` (`tense`/`calm`), `tension` → `tensionTo` (0 calm … 1 tense, across the scene), `pose` (`rest`, `talk`, `wave`, `thumbs`, `think`, `flail`, `sneeze`), `talking` (`true`, or `"speech"` for only while the narrator talks), `sweat`, `ice` (`true`, `"form"`, `"melt"`), `poseTo` + `poseAt` (switch pose partway; `poseAt` in seconds, negative counts back from the scene's end, default the end of speech).
- `rec`: `true`, `false`, or `"stop"` (it switches off near the end).
- `timer`: `{ "kind": "answer", "from": 0, "to": 45, "limit": 60 }`, or `{ "kind": "prep", "from": 30, "to": 0 }`.
- `bubble`: `tumbleweed` (blank mind), `question` (???), `crickets` (chirp. chirp.), `ramble` (a speech bubble that won't stop), `bullets` (three clear points).
- `card`: the question text (it flips in). `stamp`: a big stamp such as `CUT!`. `chip`: a small teal label. `badge`: the lock line, such as `Your recording. Your call.`. `lens`: show the camera-lens tile.
- `headline`: wrap a word in `*stars*` for teal with a scribbled underline.
- `holdSec`: a beat of silence after the narration, good for jokes.

### Copy rules (from the brand guide)

- This is practice, not judgment. Never say or imply that the product scores, predicts, grades or improves your odds of getting hired.
- Never claim any analysis of face, emotion, eye contact, posture, voice or accent.
- No vendor names (say "one-way video interview"), no testimonials, numbers, star ratings or logos, and no schools.
- The only product facts to use: it's free to start at ownyourtake.com (sign-up needed; there is no account-free demo); recordings belong to the user; users choose browser-only or encrypted in their account. Send viewers to the main page, ownyourtake.com.
- Keep the voice direct and confident, and keep it fun. The pressure comes from the real interview, never from threats.

## One-time setup

You need Node 22+, Python 3.10–3.12 (Kokoro doesn't support 3.13 yet), [uv](https://docs.astral.sh/uv/), git, make, cmake, a C++ compiler and ffmpeg.

```bash
npm install
```

```bash
sudo apt-get install -y espeak-ng
```

Chatterbox (optional, for the `turbo`/`chatterbox` engines; also used by `scripts/sound.py`) lives in its own environment:

```bash
uv venv -p 3.12 .venv-chatterbox
```

```bash
VIRTUAL_ENV=.venv-chatterbox uv pip install --extra-index-url https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match chatterbox-tts==0.1.7 soundfile "setuptools<81"
```

Kokoro, the current voice, lives in `.venv` (it also provides spaCy, which captions use for natural line breaks):

```bash
uv venv -p 3.12 .venv
```

```bash
VIRTUAL_ENV=.venv uv pip install --extra-index-url https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match -r requirements.txt
```

On the first run, Chatterbox downloads its weights (about 3 GB) from Hugging Face. On a 4-core CPU it takes about 5 seconds of compute per second of speech, so voicing one video takes a few minutes.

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
| Chatterbox and Chatterbox Turbo (`chatterbox-tts`), Resemble AI, and their model weights | 0.1.7 | MIT |
| `resemble-perth`: Chatterbox adds an inaudible "made by AI" watermark to its audio | 1.0.1 | MIT |
| librosa, s3tokenizer, conformer, diffusers, transformers (Chatterbox dependencies) | — | ISC, Apache 2.0, MIT, Apache 2.0, Apache 2.0 |
| SciPy (used for the synthesised sound effects) | 1.17 | BSD-3-Clause |
| Kokoro (`kokoro`, `misaki`), the current voice, and the Kokoro-82M weights | 0.9.4 | Apache 2.0 |
| Kokoro-82M model weights (hexgrad) | v1.0 | Apache 2.0 |
| PyTorch (CPU build) | 2.15.0 | BSD-3-Clause (with Apache-2.0 parts) |
| soundfile | 0.14.0 | BSD-3-Clause |
| spaCy + `en_core_web_sm` (pulled in by misaki) | 3.8 | MIT |
| espeak-ng (system package) | 1.51 | GPL-3.0-or-later |
| whisper.cpp | 1.7.6 | MIT |
| Whisper `medium.en` model (ggml conversion) | — | MIT |
| Mona Sans (`public/fonts`, from Google Fonts) | v4 | SIL Open Font License 1.1 (`public/fonts/OFL.txt`) |
| ffmpeg (system) | — | LGPL/GPL |
| Voicebox (optional, run separately) | 0.7.1 | MIT |
| Qwen3-TTS CustomVoice 1.7B weights and `qwen-tts` (via Voicebox) | 0.1.1 | Apache 2.0 |

Nothing here calls a paid API or a hosted service at render time.
