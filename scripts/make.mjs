// One command from script JSON to finished files:
//   node scripts/make.mjs [take-id]      (or: npm run make -- take-01)
// 1. Kokoro narration + scene timing   -> public/voice/<id>.wav, <id>.timing.json
// 2. whisper.cpp word captions         -> public/captions/<id>.json
// 3. Remotion render                   -> out/<id>.mp4
// 4. Thumbnail still (script.thumbnailSec) -> out/<id>-still.png
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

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

run(".venv/bin/python", ["scripts/voice.py", id]);
run("node", ["scripts/captions.mjs", id]);
run("npx", ["remotion", "render", "Take", `out/${id}.mp4`, ...props, ...browserArgs, "--log=error"]);
const frame = Math.round((script.thumbnailSec ?? 2) * fps);
run("npx", ["remotion", "still", "Take", `out/${id}-still.png`, `--frame=${frame}`, ...props, ...browserArgs, "--log=error"]);
console.log(`\nDone: out/${id}.mp4 and out/${id}-still.png`);
