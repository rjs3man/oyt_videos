"""Narration for a take with Kokoro (local TTS, Apache 2.0).

Usage:
  .venv/bin/python scripts/voice.py [take-id] [--all-voices]

Reads script/<id>.json and writes:
  public/voice/<id>.wav          narration with the picked voice (script.voice.pick)
  public/voice/<id>.timing.json  the script plus each scene's start and length, measured from the audio
  out/voices/<id>.<voice>.wav    one file per candidate voice, with --all-voices (for comparing)
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro import KPipeline

SR = 24000  # Kokoro's output sample rate
ROOT = Path(__file__).resolve().parent.parent


def trim(audio: np.ndarray, threshold: float = 0.01) -> np.ndarray:
    """Cut silence Kokoro leaves at both ends, keeping 40 ms of air."""
    loud = np.where(np.abs(audio) > threshold)[0]
    if len(loud) == 0:
        return audio
    pad = int(0.04 * SR)
    return audio[max(0, loud[0] - pad) : min(len(audio), loud[-1] + pad)]


def speak(pipeline: KPipeline, text: str, voice: str, speed: float) -> np.ndarray:
    parts = [np.asarray(a, dtype=np.float32) for _, _, a in pipeline(text, voice=voice, speed=speed)]
    return trim(np.concatenate(parts))


def build(script: dict, pipeline: KPipeline, voice: str):
    t = script["timing"]
    speed = script["voice"].get("speed", 1.0)
    chunks, scenes, cursor = [], [], 0.0
    for scene in script["scenes"]:
        speech = speak(pipeline, scene["narration"], voice, speed)
        speech_sec = len(speech) / SR
        lead, tail = t["leadInSec"], t["tailSec"] + scene.get("holdSec", 0.0)
        length = max(t["minSceneSec"], lead + speech_sec + tail)
        silence_after = length - lead - speech_sec
        chunks += [np.zeros(int(lead * SR), np.float32), speech, np.zeros(int(silence_after * SR), np.float32)]
        scenes.append({**scene, "startSec": round(cursor, 3), "durationSec": round(length, 3),
                       "speechStartSec": round(cursor + lead, 3), "speechSec": round(speech_sec, 3)})
        cursor += length
    return np.concatenate(chunks), scenes, cursor


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    take_id = args[0] if args else "take-01"
    script = json.loads((ROOT / "script" / f"{take_id}.json").read_text())
    pipeline = KPipeline(lang_code=script["voice"].get("lang", "a"), repo_id="hexgrad/Kokoro-82M")
    out = ROOT / "public" / "voice"
    out.mkdir(parents=True, exist_ok=True)

    pick = script["voice"]["pick"]
    voices = script["voice"]["candidates"] if "--all-voices" in sys.argv else [pick]
    for voice in voices:
        audio, scenes, total = build(script, pipeline, voice)
        if "--all-voices" in sys.argv:
            (ROOT / "out" / "voices").mkdir(parents=True, exist_ok=True)
            sf.write(ROOT / "out" / "voices" / f"{take_id}.{voice}.wav", audio, SR)
        print(f"{voice}: {total:.2f}s")
        if voice == pick:
            # Loudness-normalise for phones and social feeds (-16 LUFS, peaks under -1.5 dB).
            raw = out / f"{take_id}.raw.wav"
            sf.write(raw, audio, SR)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                            "-ar", str(SR), str(out / f"{take_id}.wav")], check=True)
            raw.unlink()
            timing = {**script, "voice": {**script["voice"], "used": pick}, "durationSec": round(total, 3), "scenes": scenes}
            (out / f"{take_id}.timing.json").write_text(json.dumps(timing, indent=2, ensure_ascii=False) + "\n")
            for s in scenes:
                print(f"  {s['id']:<12} {s['startSec']:6.2f}s  +{s['durationSec']:.2f}s  (speech {s['speechSec']:.2f}s)")


if __name__ == "__main__":
    main()
