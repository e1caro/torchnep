#!/bin/bash
# bash enseres4.sh <work folder>      chairs, scooter, bicycle, bell, grindstone, covers of the street, washing and portraits, from the script to assets/props (about five minutes with a graphics card)
D="$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd)"; W=${1:?work folder}
[ -f "$W/retratos/9.png" ] || python "$D/retratos.py" "$W" || exit 1
python "$D/enseres4.py" "$W" --monta && FLACO=1 node "$D/enseres2.mjs" "$W/enseres4.json" "$D/../../assets/props/enseres4_f.glb" "$D/../../assets/props/s/enseres4_l.glbz"
