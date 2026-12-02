// Word-timed captions for a take: whisper.cpp (via @remotion/install-whisper-cpp) on the narration WAV.
// Usage: node scripts/captions.mjs [take-id]   (default: take-01)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  downloadWhisperModel,
  installWhisperCpp,
  toCaptions,
  transcribe,
} from "@remotion/install-whisper-cpp";

const id = process.argv[2] ?? "take-01";
const WHISPER_DIR = path.resolve(".whisper");
const VERSION = "1.7.6";
const MODEL = process.env.WHISPER_MODEL ?? "medium.en";

const script = JSON.parse(readFileSync(`script/${id}.json`, "utf8"));
const wav = path.resolve(`public/voice/${id}.wav`);
if (!existsSync(wav)) throw new Error(`Missing ${wav}. Run: npm run voice -- ${id}`);

await installWhisperCpp({ to: WHISPER_DIR, version: VERSION });
await downloadWhisperModel({ model: MODEL, folder: WHISPER_DIR });

// whisper.cpp needs 16 kHz mono 16-bit PCM.
const tmp = path.resolve(`.whisper/${id}-16k.wav`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", tmp]);

const output = await transcribe({
  inputPath: tmp,
  whisperPath: WHISPER_DIR,
  whisperCppVersion: VERSION,
  model: MODEL,
  tokenLevelTimestamps: true,
  printOutput: false,
});
const { captions } = toCaptions({ whisperCppOutput: output });

// Whisper gives sub-word tokens ("Ow" + "n"). Join any token without a leading space onto the one before.
const words = [];
for (const c of captions) {
  const prev = words[words.length - 1];
  if (prev && !/^\s/.test(c.text)) {
    prev.text += c.text;
    prev.endMs = c.endMs;
  } else {
    words.push({ ...c });
  }
}

// Tidy: drop quote marks and empty tokens, start sentences with a capital.
const fixed = [];
for (const c of words) {
  let text = c.text.replace(/["\u201c\u201d]/g, "");
  if (text.trim() === "") continue;
  const prev = fixed[fixed.length - 1];
  if (!prev || /[.!?]\s*$/.test(prev.text)) text = text.replace(/^(\s*)([a-z])/, (_, sp, ch) => sp + ch.toUpperCase());
  fixed.push({ ...c, text });
}

// The product name: "with own your take" -> "with Own Your Take".
for (let i = 1; i + 2 < fixed.length; i++) {
  const three = [i, i + 1, i + 2].map((j) => fixed[j].text.trim().toLowerCase().replace(/[.,!?]$/, ""));
  if (fixed[i - 1].text.trim().toLowerCase() === "with" && three.join(" ") === "own your take") {
    for (const j of [i, i + 1, i + 2]) fixed[j].text = fixed[j].text.replace(/[a-zA-Z]/, (ch) => ch.toUpperCase());
  }
}

// The web address is spoken as "Own Your Take dot com"; show it as ownyourtake.com.
const letters = (w) => w.toLowerCase().replace(/[^a-z]/g, "");
for (let i = 0; i < fixed.length; i++) {
  for (let n = 6; n >= 1; n--) {
    const span = fixed.slice(i, i + n);
    if (span.length < n) continue;
    if (["ownyourtakedotcom", "ownyourtakecom"].includes(span.map((c) => letters(c.text)).join(""))) {
      const trail = span[n - 1].text.match(/[.,!?]*$/)[0];
      fixed.splice(i, n, { ...span[0], text: " ownyourtake.com" + trail, endMs: span[n - 1].endMs });
      break;
    }
  }
}

// Check the voice said the script: list script words whisper didn't hear (TTS can skip or garble words).
const norm = (t) => t.toLowerCase().replace(/ownyourtake\.com/g, "own your take dot com").replace(/\b30\b/g, "thirty").replace(/\b60\b/g, "sixty").replace(/[^a-z0-9' ]/g, " ").split(/\s+/).filter(Boolean);
const heard = new Set(norm(fixed.map((c) => c.text).join(" ")));
const missing = script.scenes.flatMap((s) => norm(s.narration).filter((w) => !heard.has(w)).map((w) => `${s.id}:${w}`));
console.log(missing.length ? `CHECK: not heard -> ${missing.join(", ")}` : "Voice check: every script word was heard.");
// Spell captions like the script. Whisper hears homophones ("buy" for "by") and splits words ("Ah, choo").
// The voice check above already ran on what whisper heard, so this only changes spelling, not timing.
{
  const scriptWords = script.scenes
    .flatMap((s) => s.narration.replace(/Own Your Take dot com/gi, "ownyourtake.com").split(/\s+/))
    .filter((w) => w.replace(/[^A-Za-z0-9]/g, "") !== "");
  const key = (w) => w.toLowerCase().replace(/[^a-z0-9.]/g, "").replace(/\.$/, "");
  const a = fixed.map((c) => key(c.text));
  const b = scriptWords.map(key);
  // Longest-common-subsequence alignment of caption words to script words.
  const n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  let i = 0, j = 0;
  const flush = (ci, cj) => {
    // Unmatched caption tokens [i, ci) correspond to script words [j, cj): respell them.
    const caps = fixed.slice(i, ci), words = scriptWords.slice(j, cj);
    if (caps.length === 0) return;
    if (words.length === 0) { out.push(...caps); return; }
    const k = Math.min(caps.length, words.length);
    for (let x = 0; x < k; x++) {
      const last = x === k - 1;
      const spoken = last ? words.slice(x).join(" ") : words[x];
      out.push({ ...caps[x], text: " " + spoken, endMs: last ? caps[caps.length - 1].endMs : caps[x].endMs });
    }
  };
  while (i < n && j < m) {
    if (a[i] === b[j]) { out.push(fixed[i]); i++; j++; continue; }
    let ci = i, cj = j;
    while (ci < n && cj < m && a[ci] !== b[cj]) { if (L[ci + 1][cj] >= L[ci][cj + 1]) ci++; else cj++; }
    flush(ci, cj);
    i = ci; j = cj;
  }
  flush(n, m);
  fixed.splice(0, fixed.length, ...out);
}

mkdirSync("public/captions", { recursive: true });
writeFileSync(`public/captions/${id}.json`, JSON.stringify(fixed, null, 2) + "\n");
console.log(`Wrote public/captions/${id}.json (${fixed.length} words, model ${MODEL})`);
