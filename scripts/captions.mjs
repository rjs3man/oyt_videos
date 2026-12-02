// Word-timed captions for a take.
//   node scripts/captions.mjs [take-id]   (default: take-01)
//
// The script is the source of truth for the WORDS. whisper.cpp (via @remotion/install-whisper-cpp)
// is used only for TIMING: its words are aligned to the script, so captions always read exactly
// like the script, broken into short phrases that never cross a sentence.
// Output: public/captions/<id>.json, Caption[] with pageBreakAfter marking the end of each phrase.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { downloadWhisperModel, installWhisperCpp, toCaptions, transcribe } from "@remotion/install-whisper-cpp";

const id = process.argv[2] ?? "take-01";
const WHISPER_DIR = path.resolve(".whisper");
const VERSION = "1.7.6";
const MODEL = process.env.WHISPER_MODEL ?? "medium.en";
const MAX_WORDS = 6;
const MAX_CHARS = 26;

const script = JSON.parse(readFileSync(`script/${id}.json`, "utf8"));
const timing = JSON.parse(readFileSync(`public/voice/${id}.timing.json`, "utf8"));
const wav = path.resolve(`public/voice/${id}.wav`);
if (!existsSync(wav)) throw new Error(`Missing ${wav}. Run: npm run make -- ${id}`);

await installWhisperCpp({ to: WHISPER_DIR, version: VERSION });
await downloadWhisperModel({ model: MODEL, folder: WHISPER_DIR });
const tmp = path.resolve(`.whisper/${id}-16k.wav`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", tmp]);
// Cache the transcription by audio content, so phrasing changes don't re-run whisper.
const hash = createHash("sha256").update(readFileSync(tmp)).update(MODEL).digest("hex").slice(0, 24);
const cacheFile = path.resolve(`.cache/whisper/${hash}.json`);
let tokens;
if (existsSync(cacheFile)) {
  tokens = JSON.parse(readFileSync(cacheFile, "utf8"));
} else {
  const output = await transcribe({ inputPath: tmp, whisperPath: WHISPER_DIR, whisperCppVersion: VERSION, model: MODEL, tokenLevelTimestamps: true, printOutput: false });
  tokens = toCaptions({ whisperCppOutput: output }).captions;
  mkdirSync(path.dirname(cacheFile), { recursive: true });
  writeFileSync(cacheFile, JSON.stringify(tokens));
}

// 1. Whisper's sub-word tokens -> words with times.
// Timing uses whisper's DTW timestamps (timestampMs, precise per token) when present;
// the segment boundaries (startMs/endMs) are coarse and often early.
const heard = [];
for (const c of tokens) {
  const prev = heard[heard.length - 1];
  const t = c.timestampMs ?? null;
  if (prev && !/^\s/.test(c.text)) {
    prev.text += c.text;
    prev.endMs = t !== null ? t + 90 : c.endMs;
  } else if (c.text.trim()) {
    heard.push({ text: c.text.trim(), startMs: t !== null ? Math.max(0, t - 110) : c.startMs, endMs: t !== null ? t + 90 : c.endMs });
  }
}

// Whisper sometimes writes the product name as one word ("OwnYourTake,"): split it back into three timed words.
for (let i = heard.length - 1; i >= 0; i--) {
  const m = heard[i].text.match(/^(own)(your)(take)([^a-z.]*)$/i);
  if (!m) continue;
  const { startMs, endMs } = heard[i];
  const step = (endMs - startMs) / 3;
  heard.splice(i, 1, ...[m[1], m[2], m[3] + m[4]].map((text, k) => ({ text, startMs: Math.round(startMs + k * step), endMs: Math.round(startMs + (k + 1) * step) })));
}

// 2. The script's words, scene by scene (performance tags like [chuckle] removed; URL written as shown on screen).
const spoken = (t) => t.replace(/\s*\[[a-z ]+\]\s*/g, " ").replace(/Own Your Take dot com/gi, "ownyourtake.com").trim();
const SAME = { buy: "by", bye: "by", write: "right", achoo: "ahchoo", "30": "thirty", "60": "sixty", ok: "okay", ownyourtakecom: "ownyourtakecom" };
const key = (w) => {
  const k = w.toLowerCase().replace(/[^a-z0-9]/g, "");
  return SAME[k] ?? k;
};
const sw = []; // script words; pauseAfter = a performance tag ([gasp], [sigh]…) follows this word
timing.scenes.forEach((scene, si) => {
  const parts = scene.narration.replace(/Own Your Take dot com/gi, "ownyourtake.com").split(/(\[[a-z ]+\])/);
  for (const part of parts) {
    if (/^\[[a-z ]+\]$/.test(part)) {
      if (sw.length && sw[sw.length - 1].scene === si) sw[sw.length - 1].pauseAfter = true;
      continue;
    }
    for (const w of part.split(/\s+/).filter(Boolean)) sw.push({ text: w, scene: si });
  }
});

// Whisper sometimes splits "ownyourtake.com" or "achoo" into several words: join runs that spell a script word.
const hk = [];
for (let i = 0; i < heard.length; i++) {
  let joined = null;
  for (let n = 5; n >= 2 && !joined; n--) {
    const run = heard.slice(i, i + n);
    if (run.length < n) continue;
    const k = run.map((h) => key(h.text)).join("").replace("dotcom", "com");
    if (sw.some((s) => key(s.text) === k)) joined = { text: run.map((h) => h.text).join(" "), startMs: run[0].startMs, endMs: run[n - 1].endMs, n };
  }
  if (joined) {
    hk.push(joined);
    i += joined.n - 1;
  } else hk.push(heard[i]);
}

// 3. Voice check: script words whisper didn't hear (expressive TTS can skip or slur a word).
const FILLER = new Set(["a", "an", "the", "and", "then", "so", "it", "to", "at", "of", "in", "on", "or", "um", "oh", "yep", "now", "just"]);
const heardSet = new Set(hk.map((h) => key(h.text)));
const missing = sw.filter((w) => !heardSet.has(key(w.text)) && !FILLER.has(key(w.text))).map((w) => w.text);
console.log(missing.length ? `CHECK: not heard -> ${missing.join(", ")}` : "Voice check: every script word was heard.");
// A performance tag must be performed, not read out ("gasp" spoken as a word).
const TAG_WORDS = new Set(["gasp", "sigh", "chuckle", "laugh", "sniff", "groan", "cough", "bracket"]);
const readOut = hk.filter((h) => TAG_WORDS.has(key(h.text)) && !sw.some((w) => key(w.text) === key(h.text)));
if (readOut.length) console.log(`CHECK: tag read out loud -> ${readOut.map((h) => h.text).join(", ")}`);

// 4. Align heard words to script words (longest common subsequence) and take their times.
const a = hk.map((h) => key(h.text));
const b = sw.map((w) => key(w.text));
const L = Array.from({ length: a.length + 1 }, () => new Int32Array(b.length + 1));
for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
for (let i = 0, j = 0; i < a.length && j < b.length; ) {
  if (a[i] === b[j]) {
    sw[j].startMs = hk[i].startMs;
    sw[j].endMs = hk[i].endMs;
    i++;
    j++;
  } else if (L[i + 1][j] >= L[i][j + 1]) i++;
  else j++;
}
// Unmatched script words: spread them evenly in the gap between their timed neighbours,
// bounded by their scene's speech window.
for (let j = 0; j < sw.length; j++) {
  if (sw[j].startMs !== undefined) continue;
  let k = j;
  while (k < sw.length && sw[k].startMs === undefined) k++;
  const sc = timing.scenes[sw[j].scene];
  const lo = Math.max(j > 0 ? sw[j - 1].endMs : 0, sc.speechStartSec * 1000);
  const hi = Math.min(k < sw.length ? sw[k].startMs : Infinity, (sc.speechStartSec + sc.speechSec) * 1000);
  const step = Math.max(80, (hi - lo) / (k - j));
  for (let x = j; x < k; x++) {
    sw[x].startMs = Math.round(lo + (x - j) * step);
    sw[x].endMs = Math.round(lo + (x - j + 1) * step);
  }
  j = k - 1;
}

// Keep every word inside its scene's real speech window (known exactly from the voice step) and in order.
for (let j = 0; j < sw.length; j++) {
  const sc = timing.scenes[sw[j].scene];
  const lo = sc.speechStartSec * 1000;
  const hi = (sc.speechStartSec + sc.speechSec) * 1000;
  const prevStart = j > 0 && sw[j - 1].scene === sw[j].scene ? sw[j - 1].startMs + 60 : lo;
  sw[j].startMs = Math.round(Math.min(Math.max(sw[j].startMs, lo, prevStart), hi - 60));
  sw[j].endMs = Math.round(Math.min(Math.max(sw[j].endMs, sw[j].startMs + 60), hi + 150));
}

// 5. Phrases, split the way a person would pause. Each sentence (never crossing a scene) is cut into
//    chunks of 1–4 words (max MAX_CHARS) by choosing the cheapest set of break points:
//    breaking after a comma or a performance tag is good, before "and/with/at/…" is fine,
//    after "the/your/one/…" is bad, and a lone word is bad.
const BREAK_BEFORE = new Set(["and", "but", "or", "so", "then", "with", "at", "to", "that", "because", "if", "when", "while", "for", "in", "on", "by"]);
const NO_END = new Set(["the", "a", "an", "your", "my", "our", "their", "his", "her", "its", "this", "every", "one", "no", "of", "to", "very", "totally", "super", "tiny", "and", "or", "at", "with", "in", "on", "by", "for", "it's", "you'd", "isn't", "how", "what", "who", "so", "red", "real", "free", "clear", "own", "video", "one-way", "first", "tiny", "three", "right"]);
const bare = (w) => w.toLowerCase().replace(/[^a-z']/g, "");
// Noun phrases from spaCy (scripts/phrases.py, Kokoro's venv): never break inside one.
try {
  const texts = timing.scenes.map((_, si) => sw.filter((w) => w.scene === si).map((w) => w.text).join(" "));
  const flags = JSON.parse(execFileSync(".venv/bin/python", ["scripts/phrases.py"], { input: JSON.stringify(texts), stdio: ["pipe", "pipe", "ignore"] }).toString());
  timing.scenes.forEach((_, si) => sw.filter((w) => w.scene === si).forEach((w, k) => (w.inPhrase = Boolean(flags[si][k]))));
} catch (e) {
  console.log("(noun-phrase check skipped: spaCy not available)");
}
const breakCost = (w, next) => {
  let c = 0;
  if (/[,;:]$/.test(w.text) || /\.\.\.$|…$/.test(w.text) || w.pauseAfter) c -= 2;
  if (next && BREAK_BEFORE.has(bare(next.text))) c -= 0.4;
  if (NO_END.has(bare(w.text)) && !/[,;:]$|\.\.\.$/.test(w.text) && !w.pauseAfter) c += 4;
  if (w.inPhrase && !/[,;:]$/.test(w.text)) c += 5;
  return c;
};
const chunkCost = (ws, sentenceLen) => {
  const chars = ws.map((w) => w.text).join(" ").length;
  if (ws.length > MAX_WORDS || (chars > MAX_CHARS && ws.length > 1)) return Infinity;
  if (ws.length === 1 && sentenceLen > 1) return 5;
  return { 2: 0.6, 3: 0, 4: 0.1, 5: 0.3, 6: 0.8 }[ws.length] ?? 0;
};
const sentences = [];
let sent = [];
sw.forEach((w, j) => {
  sent.push(w);
  const next = sw[j + 1];
  // "..." is a beat inside a sentence, not its end (so "And... that's it." stays on one line).
  const ends = /[?!]$/.test(w.text) || (/\.$/.test(w.text) && !/\.\.\.$/.test(w.text));
  if (ends || !next || next.scene !== w.scene) {
    sentences.push(sent);
    sent = [];
  }
});
const out = [];
for (const S of sentences) {
  // best[i] = cheapest way to split S[0..i)
  const best = [{ cost: 0, prev: -1 }];
  for (let i = 1; i <= S.length; i++) {
    best[i] = { cost: Infinity, prev: -1 };
    for (let k = Math.max(0, i - MAX_WORDS); k < i; k++) {
      const c = best[k].cost + chunkCost(S.slice(k, i), S.length) + (i < S.length ? breakCost(S[i - 1], S[i]) : 0);
      if (c < best[i].cost) best[i] = { cost: c, prev: k };
    }
  }
  const cuts = [];
  for (let i = S.length; i > 0; i = best[i].prev) cuts.unshift([best[i].prev, i]);
  for (const [k, i] of cuts) {
    S.slice(k, i).forEach((w, x, arr) =>
      out.push({
        text: (x ? " " : "") + w.text,
        startMs: w.startMs,
        endMs: Math.max(w.endMs, w.startMs + 60),
        timestampMs: null,
        confidence: null,
        ...(x === arr.length - 1 ? { pageBreakAfter: true } : {}),
      }),
    );
  }
}

// 6. Readability: a caption shown for less than MIN_SHOW_MS can't be read. Merge it with the next one
//    (same scene, at most 7 words / 34 characters, which wraps to two lines), e.g. "Okay." + "Rewind.".
const MIN_SHOW_MS = 650;
{
  let phrases = [];
  let curP = [];
  for (const c of out) {
    curP.push(c);
    if (c.pageBreakAfter) {
      phrases.push(curP);
      curP = [];
    }
  }
  const sceneOf = (ph) => timing.scenes.findIndex((sc) => ph[0].startMs < (sc.startSec + sc.durationSec) * 1000);
  const len = (ph) => ph.map((c) => c.text).join("").trim().length;
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < phrases.length - 1; i++) {
      const a = phrases[i];
      const b = phrases[i + 1];
      const shown = b[0].startMs - a[0].startMs;
      const complete = (ph) => /[.?!,…]$|\.\.\.$/.test(ph[ph.length - 1].text);
      if (shown >= MIN_SHOW_MS || !complete(b) || sceneOf(a) !== sceneOf(b) || a.length + b.length > 7 || len(a) + 1 + len(b) > 34) continue;
      a[a.length - 1] = { ...a[a.length - 1] };
      delete a[a.length - 1].pageBreakAfter;
      b[0] = { ...b[0], text: " " + b[0].text.trim() };
      phrases.splice(i, 2, [...a, ...b]);
      changed = true;
      break;
    }
  }
  out.splice(0, out.length, ...phrases.flat());
}

mkdirSync("public/captions", { recursive: true });
writeFileSync(`public/captions/${id}.json`, JSON.stringify(out, null, 2) + "\n");
const phrases = [];
let cur = "";
for (const c of out) {
  cur += c.text;
  if (c.pageBreakAfter) {
    phrases.push(cur.trim());
    cur = "";
  }
}
console.log(`Wrote public/captions/${id}.json (${out.length} words, ${phrases.length} phrases, model ${MODEL})`);
console.log(phrases.map((p) => `  | ${p}`).join("\n"));
