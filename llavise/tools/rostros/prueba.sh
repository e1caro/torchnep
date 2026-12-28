# prueba.sh <sheet> <python that fills o{} of shapes> [angles] [w h spp dist y] : a grey sheet in the output folder
cd "$(dirname "$0")"; T=C:/Users/javic/Apps/llavise-taller/caras; O=C:/Users/javic/Apps/llavise-tools/out/caras
python -B -X utf8 -c "
from comun import *; from ajusta import place; I=Ict(); o={}; SK=('wetL','wetR','blendL','blendR','occL','occR','lashL','lashR')
$2
save_clay('$T/$1.npz',**o)" && /c/Users/javic/Apps/Blender-5.3.1/blender.exe -b --factory-startup -P gris.py -- $T/$1.npz $O/$1.png ${3:-0,35,90} ${4:-460 520 32 1.0} 2>&1 | grep -E "GREY|Error|line [0-9]"
