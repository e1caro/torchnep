#!/bin/bash
# the rooms behind the windows:  ventanas.sh work_dir out_dir [width=512] [samples=600]
D=$(cd "$(dirname "$0")" && (pwd -W 2>/dev/null || pwd)); mkdir -p "$1" "$2"
for c in 0,1,2,3 4,5,6,7; do C:/Users/javic/Apps/Blender-5.3.1/blender.exe -b --factory-startup -P "$D/ventanas.py" -- "$1" ${3:-512} ${4:-600} $c 2>&1 | grep -E "VENTANA|Error" & done; wait; python "$D/ventana_atlas.py" "$1" "$2"
