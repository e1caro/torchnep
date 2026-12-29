#!/bin/bash
# the leaf sheet:  hojas.sh work_dir out_dir [cell=512]      four Blenders at once
D=$(cd "$(dirname "$0")" && (pwd -W 2>/dev/null || pwd)); mkdir -p "$1" "$2"
for c in 0,4,8,12,20,24 1,5,9,13,21,25 2,6,10,14,22,26 3,7,11,15,23; do C:/Users/javic/Apps/Blender-5.3.1/blender.exe -b --factory-startup -P "$D/hojas.py" -- "$1" ${3:-512} $c 2>&1 | grep -E "HOJA|Error" & done; wait; python "$D/hoja_atlas.py" "$1" "$2" ${3:-512}
