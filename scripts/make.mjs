// One command from script JSON to finished files:
//   node scripts/make.mjs [take-id] [--render-only]      (or: npm run make -- take-01)
// 1. Narration (Chatterbox or Kokoro) + scene timing   -> public/voice/<id>.wav, <id>.timing.json
// 2. whisper.cpp word captions         -> public/captions/<id>.json
// 3. Remotion render (+ audio limiter) -> out/<id>.mp4
// 4. Thumbnail still (script.thumbnail)  -> out/<id>-still.png
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";

const id = process.argv[2] ?? "take-01";
const script = JSON.parse(readFileSync(`script/${id}.json`, "utf8"));
const fps = script.format?.fps ?? 30;
const run = (cmd, args) => {
  console.log(`\n$ ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { stdio: "inherit" });
};

// Use a local Chrome if one is set or pre-installed; otherwise Remotion downloads its own.
const browser =
  process.env.REMOTION_BROWSER ??
  ["/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell"].find(existsSync);
const browserArgs = browser ? [`--browser-executable=${browser}`] : [];
const props = [`--props=${JSON.stringify({ id, timing: null, captions: null })}`];

// --render-only: keep the existing voice and captions (after a visual-only change).
if (!process.argv.includes("--render-only")) {
  const engine = script.voice?.engine ?? "kokoro";
  run(["kokoro", "voicebox"].includes(engine) ? ".venv/bin/python" : ".venv-chatterbox/bin/python", ["scripts/voice.py", id]);
  run("node", ["scripts/captions.mjs", id]);
}
run("npx", ["remotion", "render", "Take", `out/${id}.raw.mp4`, ...props, ...browserArgs, "--log=error"]);
// Final audio limiter: voice + music + effects never peak above -1 dB. Video is copied untouched.
run("ffmpeg", ["-y", "-loglevel", "error", "-i", `out/${id}.raw.mp4`, "-c:v", "copy", "-af", "alimiter=limit=0.89:level=false", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", `out/${id}.mp4`]);
rmSync(`out/${id}.raw.mp4`);
// Thumbnail: a point inside a named scene ({ "scene": "s2-freeze", "at": 0.9 }), so it follows the voice timing.
const timing = JSON.parse(readFileSync(`public/voice/${id}.timing.json`, "utf8"));
const thumbScene = timing.scenes.find((s) => s.id === script.thumbnail?.scene) ?? timing.scenes[0];
const frame = Math.round((thumbScene.startSec + thumbScene.durationSec * (script.thumbnail?.at ?? 0.5)) * fps);
run("npx", ["remotion", "still", "Take", `out/${id}-still.png`, `--frame=${frame}`, ...props, ...browserArgs, "--log=error"]);
console.log(`\nDone: out/${id}.mp4 and out/${id}-still.png`);
