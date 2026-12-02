// Quick visual check: one still per scene (at 70% of each scene) in a single PNG.
//   node scripts/contact-sheet.mjs take-02  ->  out/check/take-02-sheet.png
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";

const id = process.argv[2] ?? "take-01";
const timing = JSON.parse(readFileSync(`public/voice/${id}.timing.json`, "utf8"));
const fps = timing.format.fps;
const browser = process.env.REMOTION_BROWSER ?? ["/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell"].find(existsSync);
mkdirSync("out/check", { recursive: true });
const files = timing.scenes.map((s, i) => {
  const frame = Math.round((s.startSec + s.durationSec * 0.7) * fps);
  const file = `out/check/${id}-${i + 1}.png`;
  execFileSync("npx", ["remotion", "still", "Take", file, `--frame=${frame}`, "--scale=0.4", "--log=error",
    `--props=${JSON.stringify({ id, timing: null, captions: null })}`, ...(browser ? [`--browser-executable=${browser}`] : [])], { stdio: "inherit" });
  return file;
});
execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...files.flatMap((f) => ["-i", f]), "-filter_complex", `hstack=inputs=${files.length}`, `out/check/${id}-sheet.png`]);
console.log(`out/check/${id}-sheet.png`);
