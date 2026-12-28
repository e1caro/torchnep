#!/bin/bash
# Surfaces from nothing to the maps of the game, several at a time:   todo.sh work_dir out_dir "NAME:SIZE NAME:SIZE" "NAME:SIZE" ...
# every argument after the second is a chain of its own; the chains run side by side. teja and chino are modelled first (tejas.py).
D=$(cd "$(dirname "$0")" && (pwd -W 2>/dev/null || pwd)); W="$1"; O="$2"; shift 2; mkdir -p "$W" "$O"; B="C:/Users/javic/Apps/Blender-5.3.1/blender.exe -b --factory-startup"
for chain in "$@"; do ( for s in $chain; do n=${s%%:*}
  case $n in teja|chino) $B -P "$D/tejas.py" -- $n "$W" 2048 128 | grep GEO; python "$D/superficies.py" $n "$W";; *) python "$D/superficies.py" $n "$W" && $B -P "$D/luz.py" -- $n "$W" 1024 256 | grep LUZ;; esac
  python "$D/empaqueta.py" "$W" "$O" $s; done ) & done; wait
