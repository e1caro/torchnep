#!/bin/bash
# bash enseres3.sh <work folder>      the sheet of what lies on the stalls, from the script to assets/props (about two minutes with a graphics card)
D="$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd)"; W=${1:?work folder}
python "$D/enseres3.py" "$W" --monta && FLACO=1 node "$D/enseres2.mjs" "$W/enseres3.json" "$D/../../assets/props/enseres3_f.glb" "$D/../../assets/props/s/enseres3_l.glbz"
