// Build the Instagram posting kit from finished videos.
//   node scripts/posting-kit.mjs take-01 take-02 …   (default: every script/take-NN.json that has an out/ video)
// Writes posting/<id>/: video.mp4, cover.jpg, caption.txt (caption + hashtags), alt.txt, and posting/README.md.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

const ids = process.argv.slice(2).length
  ? process.argv.slice(2)
  : readdirSync("script").filter((f) => /^take-\d+\.json$/.test(f)).map((f) => f.replace(".json", "")).filter((id) => existsSync(`out/${id}.mp4`));
const rows = [];
for (const id of ids) {
  const script = JSON.parse(readFileSync(`script/${id}.json`, "utf8"));
  const social = script.social ?? {};
  const dir = `posting/${id}`;
  mkdirSync(dir, { recursive: true });
  copyFileSync(`out/${id}.mp4`, `${dir}/video.mp4`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `out/${id}-still.png`, "-q:v", "3", `${dir}/cover.jpg`]);
  writeFileSync(`${dir}/caption.txt`, `${social.caption ?? ""}\n\n${social.hashtags ?? ""}\n`);
  writeFileSync(`${dir}/alt.txt`, `${social.alt ?? ""}\n`);
}
// The index lists every kit folder, not only the ones rebuilt this run.
for (const id of readdirSync("posting").filter((f) => /^take-\d+$/.test(f) && existsSync(`posting/${f}/video.mp4`)).sort()) {
  const script = JSON.parse(readFileSync(`script/${id}.json`, "utf8"));
  const dir = `posting/${id}`;
  const secs = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", `${dir}/video.mp4`]).toString()).toFixed(1);
  rows.push(`| ${script.title} | \`${dir}/\` | ${secs} s |`);
}
writeFileSync(
  "posting/README.md",
  `# Ready to post

Each folder has \`video.mp4\` (1080×1920, H.264/AAC, captions burned in), \`cover.jpg\` (Reel cover),
\`caption.txt\` (paste as the Instagram caption) and \`alt.txt\` (accessibility text).

| Video | Folder | Length |
|---|---|---|
${rows.join("\n")}

See [POSTING.md](../POSTING.md) for how to post and what not to change.
`,
);
console.log(`Posting kit ready for ${ids.join(", ")} in posting/`);
