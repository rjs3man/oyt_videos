#!/usr/bin/env bash
# Start the local Voicebox server (detached, so it outlives the shell) and make sure the Aiden model is ready.
#   bash scripts/voicebox.sh          start (or confirm) the server on 127.0.0.1:17493
#   bash scripts/voicebox.sh stop     stop it
set -euo pipefail
cd "$(dirname "$0")/.."
VOICEBOX_DIR="${VOICEBOX_DIR:-$(pwd)/../voicebox}"
URL="http://127.0.0.1:17493"
MODEL="${VOICEBOX_MODEL:-qwen-custom-voice-1.7B}"

if [ "${1:-}" = "stop" ]; then pkill -f "python -m uvicorn backend.main:app --host 127.0.0.1 --port 17493" && echo "Voicebox stopped." || echo "Voicebox was not running."; exit 0; fi

if ! curl -s -o /dev/null "$URL/v1/models"; then
  [ -x "$VOICEBOX_DIR/.venv/bin/python" ] || { echo "Voicebox isn't set up. Run: bash scripts/setup.sh"; exit 1; }
  mkdir -p "$VOICEBOX_DIR/../voicebox-models"
  (cd "$VOICEBOX_DIR" && VOICEBOX_MODELS_DIR="$(cd ../voicebox-models && pwd)" nohup setsid .venv/bin/python -m uvicorn backend.main:app \
     --host 127.0.0.1 --port 17493 > ../voicebox-server.log 2>&1 < /dev/null &)
  echo -n "Starting Voicebox"
  for _ in $(seq 1 90); do curl -s -o /dev/null "$URL/v1/models" && break; echo -n "."; sleep 2; done; echo
fi
curl -s -o /dev/null "$URL/v1/models" || { echo "Voicebox did not start; see ../voicebox-server.log"; exit 1; }

downloaded() { curl -s "$URL/models/status" | python3 -c "import json,sys; m=[x for x in json.load(sys.stdin)['models'] if x['model_name']=='$MODEL']; sys.exit(0 if m and m[0]['downloaded'] else 1)"; }
if ! downloaded; then
  curl -s -X POST "$URL/models/download" -H 'Content-Type: application/json' -d "{\"model_name\":\"$MODEL\"}" >/dev/null
  echo -n "Downloading $MODEL (about 4 GB, once)"
  until downloaded; do echo -n "."; sleep 10; done; echo
fi
echo "Voicebox ready at $URL with $MODEL."
