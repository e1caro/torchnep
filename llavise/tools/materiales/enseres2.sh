#!/bin/bash
# bash enseres2.sh <work folder>      the sheet of things seen from near, from the script to assets/props (about two minutes with a graphics card)
D="$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd)"; W=${1:?work folder}
python "$D/enseres2.py" "$W" --monta && node "$D/enseres2.mjs" "$W/enseres2.json" "$D/../../assets/props/enseres2_f.glb" "$D/../../assets/props/s/enseres2_l.glbz"
