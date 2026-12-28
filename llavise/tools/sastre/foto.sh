#!/bin/bash
# Clay picture of drapes, in Git Bash.   bash foto.sh <picture name> <views f,s,b,d,q,r,t> <y0,y1> <m|f> <garment> ...     -> $SALE/<picture name>.png       SPP=96: cleaner
A=$(cd "$(dirname "$0")" && pwd -W); J=C:/Users/javic/Apps/llavise-tools/jobs; N=$(basename "$(cd "$A/../../.." && pwd)"); SALE=${SALE:-$J/${N#torchnep-llv-}/sale}; o=$1; v=$2; y=$3; b=$4; shift 4; case $b in m) b=ortiz;; f) b=espe;; esac; cd "$A"
python junta.py $J/sastre/cuerpos/c_$b.npz $SALE $SALE/_$o.npz "$@" && C:/Users/javic/Apps/Blender-5.3.1/blender.exe -b --factory-startup -P foto.py -- $SALE/_$o.npz $SALE/$o.png ${SPP:-48} $v $y 2>&1 | grep -E "rror|Saved" | grep -v HIP
