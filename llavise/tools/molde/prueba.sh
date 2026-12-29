# bash prueba.sh who garment    one garment on this laptop, to try the tools
PY=/c/Users/javic/Apps/llavise-taller/pixal/py/Scripts/python.exe; G=C:/Users/javic/github/torchnep-llv-molde/llavise/assets/ropa; w=$1; g=$2; o=pinta/pr/$g
B=$($PY -c "import json;d=json.load(open('fotos/${w}_entero.json'));print(json.dumps({'$g':[['claras/${w}_entero',d.get('centre',d.get('center',d.get('c'))),d.get('size',d.get('s'))]]}))")
[ -f ${o}_new.u16 ] || BASE=http://127.0.0.1:8807 node pinta.mjs $w "$B" pinta/pr 2048
$PY -c "import glb;[v.convert('RGB').save('${o}_n0.png') for k,v in glb.pictures('$G/$g.glb').items() if k.endswith('_n')]"
$PY tela.py $o $G/$g.glb ${o}_c.png rel=1; [ -f ${o}_m.npz ] || $PY molde.py sale/m_${w}_entero.glb fotos/${w}_entero.json $o ${o}_m.npz; $PY relieve.py $o ${o}_m.npz ${o}_n0.png ${o}_nn.png malo=1 zonas=0,1,3,4,5
# and in the clothes: written into the working copy of the game, git checkout brings the old one back
$PY mete.py $G/$g.glb pinta/pr/$g.glb map=${o}_c.png normalMap=${o}_nn.png q=88 matiz=0.35 && cp pinta/pr/$g.glb $G/$g.glb
