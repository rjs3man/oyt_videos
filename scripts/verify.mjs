// Check a finished video the way a viewer sees it.
//   node scripts/verify.mjs take-01
// 1. Prints every caption phrase with its time, and flags anything odd
//    (a phrase that isn't in the script, words glued together, phrases crossing a sentence).
// 2. Writes out/check/<id>-captions.png: the caption band of the real MP4 at the middle of every phrase.
// 3. Writes out/check/<id>-scenes.png: one full frame from the MP4 per scene (at 30% and 75%).
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";

const id = process.argv[2] ?? "take-01";
const caps = JSON.parse(readFileSync(`public/captions/${id}.json`, "utf8"));
const timing = JSON.parse(readFileSync(`public/voice/${id}.timing.json`, "utf8"));
const video = `out/${id}.mp4`;
mkdirSync(`out/check/tmp-${id}-${process.pid}`, { recursive: true });

const phrases = [];
let cur = [];
for (const c of caps) {
  cur.push(c);
  if (c.pageBreakAfter) {
    phrases.push(cur);
    cur = [];
  }
}
if (cur.length) phrases.push(cur);

const scriptText = timing.scenes
  .map((s) => s.narration.replace(/\s*\[[a-z ]+\]\s*/g, " ").replace(/Own Your Take dot com/gi, "ownyourtake.com"))
  .join(" ")
  .replace(/\s+/g, " ");
let problems = 0;
phrases.forEach((p, i) => {
  const text = p.map((c) => c.text).join("").trim();
  const flags = [];
  if (!scriptText.includes(text)) flags.push("NOT IN SCRIPT");
  if (/[a-z][A-Z]/.test(text.replace(/OwnYourTake|ownyourtake/g, ""))) flags.push("GLUED WORDS");
  // Whole short sentences may share a caption ("Okay. Rewind."); a caption that breaks off mid-sentence after one may not.
  if (/[.?!]\s+\S/.test(text.replace(/\.\.\./g, "…")) && !/[.?!,…]$/.test(text.replace(/\.\.\.$/, "…"))) flags.push("CROSSES SENTENCE");
  if (p.some((c, k) => k > 0 && c.startMs < p[k - 1].startMs)) flags.push("TIME ORDER");
  if (p[0].startMs > p[p.length - 1].endMs || p.some((c) => c.endMs < c.startMs)) flags.push("BAD TIMES");
  const next = phrases[i + 1];
  const shownMs = (next ? next[0].startMs : p[p.length - 1].endMs + 700) - p[0].startMs;
  if (shownMs < 450) flags.push(`TOO SHORT (${shownMs} ms)`);
  problems += flags.length;
  console.log(`${(p[0].startMs / 1000).toFixed(2).padStart(6)}s  ${text}${flags.length ? "   <-- " + flags.join(", ") : ""}`);
});
console.log(problems ? `${problems} caption problem(s)` : `Captions OK: ${phrases.length} phrases, all match the script.`);

// Caption band crops from the real video.
const crops = phrases.map((p, i) => {
  const t = (p[0].startMs + p[p.length - 1].endMs) / 2000;
  const f = `out/check/tmp-${id}-${process.pid}/${id}-cap-${String(i).padStart(2, "0")}.png`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", t.toFixed(2), "-i", video, "-frames:v", "1", "-vf", "crop=1080:240:0:1310,scale=540:-1", f]);
  return f;
});
const cols = 3;
const rows = Math.ceil(crops.length / cols);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-pattern_type", "glob", "-i", `out/check/tmp-${id}-${process.pid}/${id}-cap-*.png`, "-vf", `tile=${cols}x${rows}:padding=6:color=0x888888`, "-frames:v", "1", `out/check/${id}-captions.png`]);

// Scene frames.
const shots = timing.scenes.flatMap((s, i) => [0.3, 0.75].map((k, j) => {
  const f = `out/check/tmp-${id}-${process.pid}/${id}-scene-${i}${j}.png`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", (s.startSec + s.durationSec * k).toFixed(2), "-i", video, "-frames:v", "1", "-vf", "scale=360:-1", f]);
  return f;
}));
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-pattern_type", "glob", "-i", `out/check/tmp-${id}-${process.pid}/${id}-scene-*.png`, "-vf", `tile=${Math.min(7, shots.length)}x${Math.ceil(shots.length / 7)}:padding=4:color=white`, "-frames:v", "1", `out/check/${id}-scenes.png`]);
execFileSync("rm", ["-rf", `out/check/tmp-${id}-${process.pid}`]);
console.log(`out/check/${id}-captions.png  out/check/${id}-scenes.png`);
