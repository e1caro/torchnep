#!/bin/bash
# what Monipodio has at home:  ajuar.sh work_dir [bake=4096] [px=2048] [samples=48]     writes assets/monipodio/ajuar*
D=$(cd "$(dirname "$0")" && (pwd -W 2>/dev/null || pwd)); O="$D/../../assets/monipodio"; mkdir -p "$1"
[ -z "$SOLO" ] && C:/Users/javic/Apps/Blender-5.3.1/blender.exe -b --factory-startup -P "$D/ajuar.py" -- "$1" ${2:-4096} ${4:-48} 2>&1 | grep -E "PIEZA|HORNO|LIGERA|Error|line "
for k in col nor ras luz; do cp "$1/ajuar_$k.npy" "$1/enseres_$k.npy"; done; python "$D/../materiales/enseres_atlas.py" "$1" "$1/pack" ${3:-2048}; for s in "" _n _r; do cp "$1/pack/enseres$s.webp" "$O/ajuar$s.webp"; done; rm "$1"/enseres_*.npy
node "$D/../materiales/enseres.mjs" "$1/ajuar.json" "$O/ajuar.glb"
