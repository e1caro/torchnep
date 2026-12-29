#!/bin/bash
# bash tools/hornea.sh [port]      makes again everything that the game finds ready instead of working it out at the start (ENGINE.md, "What comes ready made"): only what has changed.
# Needs the tools folder (playwright, serve.mjs) and, in WSL, ~/torchenv with PyTorch. It starts its own server and stops it.
set -e; here=$(cd "$(dirname "$0")/.." && pwd); T=${LLAVISE_TOOLS:-$HOME/Apps/llavise-tools}; P=${1:-8891}; D=$T/out/horno; mkdir -p "$D"; url=http://127.0.0.1:$P
node "$T/serve.mjs" "$(cygpath -m "$here")" "$P" > "$D/serve.log" 2>&1 & S=$!; trap 'kill $S 2>/dev/null' EXIT; sleep 1.5
cp "$here/tools/alcance.mjs" "$T/_alcance.mjs"; cp "$here/tools/astc/pintado.mjs" "$T/_pintado.mjs"; cp "$here/tools/pocos.mjs" "$T/_pocos.mjs"; cd "$T"
node _pintado.mjs "$url" out/horno/pintado | tail -1
node _alcance.mjs "$url" "$(cygpath -m "$here")/assets/alcance.bin"
node _pocos.mjs "$url" "$(cygpath -m "$here")/assets/pocos.bin" ch01,ch02,ch03,ch03b,ch04,ch05,ch05b,ch06,ch07,ch08,ch08b,ch09,ch10,ch11,ch12,ch12b; rm -f _alcance.mjs _pintado.mjs _pocos.mjs   # plays every chapter: some minutes
w() { cygpath -m "$1" | sed -E 's#^([A-Za-z]):#/mnt/\L\1#'; }
MSYS_NO_PATHCONV=1 wsl -e bash -lc "cd '$(w "$here")' && ~/torchenv/bin/python -u tools/astc/hornea.py --pintado '$(w "$D")/pintado'"
