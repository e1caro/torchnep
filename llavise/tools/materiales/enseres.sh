#!/bin/bash
# the things of the street:  enseres.sh work_dir out_dir [bake=4096] [px=2048] [samples=48]
D=$(cd "$(dirname "$0")" && (pwd -W 2>/dev/null || pwd)); mkdir -p "$1" "$2"
C:/Users/javic/Apps/Blender-5.3.1/blender.exe -b --factory-startup -P "$D/enseres.py" -- "$1" ${3:-4096} ${5:-48} 2>&1 | grep -E "PIEZA|HORNO|LIGERA|Error|line "; python "$D/enseres_atlas.py" "$1" "$2" ${4:-2048}; cp "$1/enseres.json" "$2/"
