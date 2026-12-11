"""Narration for a take, voiced locally.

Usage:
  .venv-chatterbox/bin/python scripts/voice.py [take-id]     (voice.engine = "turbo" or "chatterbox")
  .venv/bin/python scripts/voice.py [take-id] [--all-voices]  (voice.engine = "kokoro")

Engines (both free, open source, run on this machine):
  turbo       Resemble AI Chatterbox Turbo (MIT), the default. Human-sounding, and it performs tags written
              into the narration: [chuckle] [laugh] [sigh] [gasp] [sniff] [groan] [clear throat] [cough].
  chatterbox  Resemble AI Chatterbox (MIT). Expressive. Built-in default voice.
              Style knobs in voice.style (and per scene in scene.voiceStyle):
              exaggeration (0.25 flat … 1.0 very animated), cfg (lower = more relaxed pacing), temperature, seed.
  recorded    A real person: recordings/<take-id>/<scene-id>.m4a, one file per scene (see README).
  kokoro      Kokoro-82M (Apache 2.0). Fast and clean, but flatter. Voices in voice.candidates / voice.pick.

Reads script/<id>.json and writes:
  public/voice/<id>.wav          narration, loudness-normalised
  public/voice/<id>.timing.json  the script plus each scene's start and length, measured from the audio
"""
import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent


def trim(audio: np.ndarray, sr: int, threshold: float = 0.012) -> np.ndarray:
    """Cut the silence the engine leaves at both ends, keeping a little air."""
    loud = np.where(np.abs(audio) > threshold)[0]
    if len(loud) == 0:
        return audio
    return audio[max(0, loud[0] - int(0.05 * sr)) : min(len(audio), loud[-1] + int(0.08 * sr))]


WHISPER = ROOT / ".whisper" / "build" / "bin" / "whisper-cli"
WHISPER_MODEL = ROOT / ".whisper" / "ggml-medium.en.bin"
HOMOPHONES = {"buy": "by", "bye": "by", "30": "thirty", "60": "sixty", "ok": "okay"}


def spoken(text: str) -> str:
    """Narration without performance tags like [chuckle] (they make sounds, not words)."""
    import re
    return re.sub(r"\s*\[[a-z ]+\]\s*", " ", text).strip()


ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def number_words(m) -> str:
    """Whisper writes numbers as digits ("12", "45"); spell 0-99 out so they match the script."""
    n = int(m.group(0))
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    return m.group(0)


def words(text: str) -> list[str]:
    import re
    text = re.sub(r"\b\d{1,2}\b", number_words, text)
    text = re.sub(r"\bah,? ?choo\b", "achoo", spoken(text).lower())
    text = re.sub(r"own ?your ?take ?(\.|dot) ?com", "own your take dot com", text)
    text = re.sub(r"\bownyourtake\b", "own your take", text)
    return [HOMOPHONES.get(w, w) for w in re.findall(r"[a-z0-9']+", text)]


# Whisper drops small words even when they're spoken; only check words that carry meaning.
FILLER = {"a", "an", "the", "and", "then", "so", "it", "to", "at", "of", "in", "on", "or", "um", "oh", "yep", "now", "just"}


def missing_words(audio: np.ndarray, sr: int, text: str) -> list[str] | None:
    """Words of `text` that whisper.cpp doesn't hear in `audio` (None if whisper isn't installed)."""
    if not (WHISPER.exists() and WHISPER_MODEL.exists()):
        return None
    tmp = ROOT / ".whisper" / "check.wav"
    sf.write(tmp, audio, sr)
    wav16 = ROOT / ".whisper" / "check16.wav"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp), "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", str(wav16)], check=True)
    heard = subprocess.run([str(WHISPER), "-m", str(WHISPER_MODEL), "-f", str(wav16), "-nt", "-np"], capture_output=True, text=True).stdout
    got = set(words(heard))
    return [w for w in words(text) if w not in got and w not in FILLER]


def chatterbox_engine(voice_cfg: dict):
    import torch
    from chatterbox.tts import ChatterboxTTS

    torch.set_num_threads(os.cpu_count() or 4)
    model = ChatterboxTTS.from_pretrained(device="cpu")

    def speak(text: str, scene: dict, _voice: str) -> np.ndarray:
        style = {"exaggeration": 0.6, "cfg": 0.4, "temperature": 0.8, "seed": 7, **voice_cfg.get("style", {}), **scene.get("voiceStyle", {})}
        # Expressive voices sometimes slur or skip a word. Let whisper listen, and re-voice (new seed) until it's clean.
        best, best_missing = None, None
        for attempt in range(int(voice_cfg.get("maxTries", 4))):
            torch.manual_seed(int(style["seed"]) + attempt)
            wav = model.generate(text, exaggeration=style["exaggeration"], cfg_weight=style["cfg"], temperature=style["temperature"])
            audio = trim(wav.squeeze(0).numpy().astype(np.float32), model.sr)
            missing = missing_words(audio, model.sr, text)
            if missing is None:
                return audio
            if best is None or len(missing) < len(best_missing):
                best, best_missing = audio, missing
            if not missing:
                break
            print(f"    {scene['id']}: try {attempt + 1} missed {missing}, re-voicing")
        if best_missing:
            print(f"    {scene['id']}: WARNING still not heard: {best_missing}")
        return best

    return speak, model.sr


def turbo_engine(voice_cfg: dict):
    """Chatterbox Turbo: understands [chuckle], [laugh], [sigh], [gasp], [sniff]... inside the narration."""
    import torch
    from chatterbox.tts_turbo import ChatterboxTurboTTS

    torch.set_num_threads(os.cpu_count() or 4)
    model = ChatterboxTurboTTS.from_pretrained(device="cpu")

    def speak(text: str, scene: dict, _voice: str) -> np.ndarray:
        style = {"temperature": 0.8, "top_p": 0.95, "seed": 7, **voice_cfg.get("style", {}), **scene.get("voiceStyle", {})}
        best, best_missing = None, None
        for attempt in range(int(voice_cfg.get("maxTries", 4))):
            torch.manual_seed(int(style["seed"]) + attempt)
            wav = model.generate(text, temperature=style["temperature"], top_p=style["top_p"])
            audio = trim(wav.squeeze(0).numpy().astype(np.float32), model.sr)
            missing = missing_words(audio, model.sr, text)
            if missing is None:
                return audio
            if best is None or len(missing) < len(best_missing):
                best, best_missing = audio, missing
            if not missing:
                break
            print(f"    {scene['id']}: try {attempt + 1} missed {missing}, re-voicing")
        if best_missing:
            print(f"    {scene['id']}: WARNING still not heard: {best_missing}")
        return best

    return speak, model.sr


def recorded_engine(voice_cfg: dict):
    """A real person's voice: one recording per scene at recordings/<take-id>/<scene-id>.(wav|m4a|mp3|…).
    Record each line on a phone in a quiet room; silence at both ends is trimmed automatically."""
    sr = 48000
    folder = ROOT / "recordings" / voice_cfg["_take"]

    def speak(_text: str, scene: dict, _voice: str) -> np.ndarray:
        files = sorted(folder.glob(f"{scene['id']}.*"))
        if not files:
            raise SystemExit(f"Missing recording for {scene['id']}: put it at {folder}/{scene['id']}.m4a (or .wav/.mp3)")
        raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(files[0]), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                             capture_output=True, check=True).stdout
        return trim(np.frombuffer(raw, dtype=np.float32).copy(), sr, threshold=0.02)

    return speak, sr


def voicebox_engine(voice_cfg: dict):
    """Voicebox (github.com/jamiepine/voicebox, MIT): a local voice studio with nine engines behind an
    OpenAI-compatible API. Start its backend first (see README), then set in the script:
      "voice": { "engine": "voicebox", "model": "qwen-custom-voice-1.7B",
                 "pick": "qwen_custom_voice:Aiden", "instructions": "Casual and upbeat…" }
    A scene can add its own "voiceInstructions". Lines whisper can't hear cleanly are re-voiced."""
    import io
    import urllib.request

    url = os.environ.get("VOICEBOX_URL", "http://127.0.0.1:17493") + "/v1/audio/speech"
    sr = 24000

    def once(text: str, scene: dict, voice: str) -> np.ndarray:
        instructions = " ".join(x for x in [voice_cfg.get("instructions"), scene.get("voiceInstructions")] if x)
        body = {"model": voice_cfg.get("model", "qwen-custom-voice-1.7B"), "voice": voice, "input": spoken(text),
                "response_format": "wav", "speed": voice_cfg.get("speed", 1.0)}
        if instructions:
            body["instructions"] = instructions
        req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=1800) as r:
            audio, in_sr = sf.read(io.BytesIO(r.read()), dtype="float32")
        if audio.ndim > 1:
            audio = audio.mean(axis=1)
        if in_sr != sr:
            out = subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(in_sr), "-ac", "1", "-i", "-",
                                  "-ar", str(sr), "-f", "f32le", "-"], input=audio.tobytes(), capture_output=True, check=True).stdout
            audio = np.frombuffer(out, dtype=np.float32).copy()
        return trim(audio, sr)

    def speak(text: str, scene: dict, voice: str) -> np.ndarray:
        best, best_missing = None, None
        for attempt in range(int(voice_cfg.get("maxTries", 3))):
            audio = once(text, scene, voice)
            missing = missing_words(audio, sr, text)
            if missing is None:
                return audio
            if best is None or len(missing) < len(best_missing):
                best, best_missing = audio, missing
            if not missing:
                break
            print(f"    {scene['id']}: try {attempt + 1} missed {missing}, re-voicing", flush=True)
        if best_missing:
            print(f"    {scene['id']}: WARNING still not heard: {best_missing}", flush=True)
        return best

    return speak, sr


def kokoro_engine(voice_cfg: dict):
    from kokoro import KPipeline

    pipeline = KPipeline(lang_code=voice_cfg.get("lang", "a"), repo_id="hexgrad/Kokoro-82M")
    sr = 24000

    def speak(text: str, _scene: dict, voice: str) -> np.ndarray:
        # Kokoro can't perform [gasp]-style tags: speak the words only.
        parts = [np.asarray(a, dtype=np.float32) for _, _, a in pipeline(spoken(text), voice=voice, speed=voice_cfg.get("speed", 1.0))]
        return trim(np.concatenate(parts), sr)

    return speak, sr


def tempo(audio: np.ndarray, sr: int, factor: float) -> np.ndarray:
    """Speed up (factor > 1) without changing pitch."""
    if abs(factor - 1.0) < 1e-3:
        return audio
    out = subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-",
                          "-af", f"atempo={factor}", "-f", "f32le", "-"], input=audio.astype(np.float32).tobytes(),
                         capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.float32).copy()


CACHE = ROOT / ".cache" / "voice"


def cached_speech(script: dict, scene: dict, speak, sr: int, voice: str) -> np.ndarray:
    """Re-voice only lines that changed: cache each line by its text, voice settings and engine."""
    import hashlib
    v = script["voice"]
    if v.get("engine") == "recorded":
        return tempo(speak(scene["narration"], scene, voice), sr, float(v.get("tempo", 1.0)))
    key = json.dumps([scene["narration"], v.get("engine"), v.get("style"), v.get("tempo"), scene.get("voiceStyle"), voice, sr,
                      v.get("model"), v.get("instructions"), scene.get("voiceInstructions"), v.get("speed")], sort_keys=True)
    f = CACHE / (hashlib.sha256(key.encode()).hexdigest()[:24] + ".npy")
    if f.exists():
        return np.load(f)
    audio = tempo(speak(scene["narration"], scene, voice), sr, float(v.get("tempo", 1.0)))
    CACHE.mkdir(parents=True, exist_ok=True)
    np.save(f, audio)
    return audio


def build(script: dict, speak, sr: int, voice: str):
    t = script["timing"]
    chunks, scenes, cursor = [], [], 0.0
    for scene in script["scenes"]:
        speech = cached_speech(script, scene, speak, sr, voice)
        speech_sec = len(speech) / sr
        lead, tail = t["leadInSec"], t["tailSec"] + scene.get("holdSec", 0.0)
        length = max(t["minSceneSec"], lead + speech_sec + tail)
        silence_after = length - lead - speech_sec
        chunks += [np.zeros(int(lead * sr), np.float32), speech, np.zeros(int(round(silence_after * sr)), np.float32)]
        scenes.append({**scene, "startSec": round(cursor, 3), "durationSec": round(length, 3),
                       "speechStartSec": round(cursor + lead, 3), "speechSec": round(speech_sec, 3)})
        cursor += length
    return np.concatenate(chunks), scenes, cursor


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    take_id = args[0] if args else "take-01"
    script = json.loads((ROOT / "script" / f"{take_id}.json").read_text())
    voice_cfg = script["voice"]
    engine = voice_cfg.get("engine", "turbo")
    engines = {"turbo": turbo_engine, "chatterbox": chatterbox_engine, "kokoro": kokoro_engine, "recorded": recorded_engine,
               "voicebox": voicebox_engine}
    # Load the model only if some line isn't cached yet.
    SRS = {"turbo": 24000, "chatterbox": 24000, "kokoro": 24000, "recorded": 48000, "voicebox": 24000}
    sr = SRS[engine]
    loaded = {}

    def speak(text, scene, voice):
        if "fn" not in loaded:
            loaded["fn"], real_sr = engines[engine]({**voice_cfg, "_take": take_id})
            assert real_sr == sr, f"{engine} sample rate {real_sr} != {sr}"
        return loaded["fn"](text, scene, voice)
    out = ROOT / "public" / "voice"
    out.mkdir(parents=True, exist_ok=True)

    pick = voice_cfg.get("pick", "default")
    voices = voice_cfg.get("candidates", [pick]) if "--all-voices" in sys.argv else [pick]
    for voice in voices:
        audio, scenes, total = build(script, speak, sr, voice)
        if "--all-voices" in sys.argv:
            (ROOT / "out" / "voices").mkdir(parents=True, exist_ok=True)
            sf.write(ROOT / "out" / "voices" / f"{take_id}.{voice}.wav", audio, sr)
        print(f"{engine}/{voice}: {total:.2f}s")
        if voice == pick:
            # Loudness-normalise for phones and social feeds (-16 LUFS, peaks under -1.5 dB).
            raw = out / f"{take_id}.raw.wav"
            sf.write(raw, audio, sr)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                            "-ar", str(sr), str(out / f"{take_id}.wav")], check=True)
            raw.unlink()
            timing = {**script, "voice": {**voice_cfg, "engine": engine, "used": pick}, "durationSec": round(total, 3), "scenes": scenes}
            (out / f"{take_id}.timing.json").write_text(json.dumps(timing, indent=2, ensure_ascii=False) + "\n")
            for s in scenes:
                print(f"  {s['id']:<12} {s['startSec']:6.2f}s  +{s['durationSec']:.2f}s  (speech {s['speechSec']:.2f}s)")


if __name__ == "__main__":
    main()
