#!/usr/bin/env bash
# One-time setup for a fresh Linux machine or cloud session (CPU only is fine).
#   bash scripts/setup.sh
# Installs: Node deps, the Kokoro/spaCy Python env (.venv), whisper.cpp + medium.en (on first captions run),
# the Voicebox backend (../voicebox, pinned) for the Aiden voice, and (OYT_PREFETCH=1, default) the whisper
# and Aiden models. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$(pwd)
VOICEBOX_DIR="${VOICEBOX_DIR:-$ROOT/../voicebox}"
VOICEBOX_REF="547b093199e7c7f3a023d084b936ef69c1758fa9"   # Voicebox v0.7.1, the version these videos were made with
CPU_TORCH=(--extra-index-url https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match)

need() { command -v "$1" >/dev/null 2>&1 || { echo "Missing: $1 ($2)"; exit 1; }; }
need node "Node 22+"
need ffmpeg "apt-get install -y ffmpeg"
need git "git"
need make "build-essential"
command -v uv >/dev/null 2>&1 || { echo "Installing uv…"; curl -LsSf https://astral.sh/uv/install.sh | sh; export PATH="$HOME/.local/bin:$PATH"; }
PY312=$(command -v python3.12 || uv python find 3.12 2>/dev/null || true)
[ -n "$PY312" ] || { uv python install 3.12; PY312=$(uv python find 3.12); }

echo "== System packages (espeak-ng for Kokoro)"
if ! command -v espeak-ng >/dev/null 2>&1; then
  (sudo -n true 2>/dev/null && SUDO=sudo || SUDO=""; $SUDO apt-get update -qq && $SUDO apt-get install -y -qq espeak-ng) || echo "Could not install espeak-ng; Kokoro may mispronounce rare words."
fi

echo "== Node packages"
npm ci --no-audit --no-fund

echo "== Python env for Kokoro, spaCy (caption line breaks) and the sound generator"
[ -x .venv/bin/python ] || uv venv -q -p "$PY312" .venv
VIRTUAL_ENV=.venv uv pip install -q "${CPU_TORCH[@]}" -r requirements.txt scipy

echo "== Voicebox backend (Aiden voice) in $VOICEBOX_DIR"
if [ ! -d "$VOICEBOX_DIR/.git" ]; then git clone -q https://github.com/jamiepine/voicebox.git "$VOICEBOX_DIR"; fi
git -C "$VOICEBOX_DIR" fetch -q --depth 1 origin "$VOICEBOX_REF" 2>/dev/null || true
git -C "$VOICEBOX_DIR" checkout -q "$VOICEBOX_REF" 2>/dev/null || echo "(Using Voicebox at its current commit.)"
[ -x "$VOICEBOX_DIR/.venv/bin/python" ] || uv venv -q -p "$PY312" "$VOICEBOX_DIR/.venv"
# LuxTTS needs a custom package index and isn't used here, so skip its lines.
grep -vE "LuxTTS|linacodec|Zipvoice|find-links|piper" "$VOICEBOX_DIR/backend/requirements.txt" > "$VOICEBOX_DIR/.req-cpu.txt"
VIRTUAL_ENV="$VOICEBOX_DIR/.venv" uv pip install -q "${CPU_TORCH[@]}" "torch>=2.10.0" "torchaudio>=2.10.0" -r "$VOICEBOX_DIR/.req-cpu.txt"
VIRTUAL_ENV="$VOICEBOX_DIR/.venv" uv pip install -q --no-deps "qwen-tts>=0.1.1"

if [ "${OYT_PREFETCH:-1}" = "1" ]; then
  echo "== Prefetch: whisper.cpp (captions) and the Aiden voice model, so the first video starts right away"
  node -e '
    const { installWhisperCpp, downloadWhisperModel } = require("@remotion/install-whisper-cpp");
    (async () => {
      await installWhisperCpp({ to: ".whisper", version: "1.7.6", printOutput: false });
      await downloadWhisperModel({ model: "medium.en", folder: ".whisper", printOutput: false });
      console.log("whisper.cpp ready");
    })().catch((e) => { console.error(e); process.exit(1); });' || echo "(whisper prefetch failed; it will run on first use)"
  (bash scripts/voicebox.sh && bash scripts/voicebox.sh stop) || echo "(Voicebox model prefetch failed; run scripts/voicebox.sh later)"
fi

echo
echo "Setup done. Next:"
echo "  bash scripts/voicebox.sh          # start Voicebox (the Aiden model is already downloaded if prefetch ran)"
echo "  npm run make -- take-01           # voice, caption and render a video"
echo "  node scripts/verify.mjs take-01   # check captions and frames"
