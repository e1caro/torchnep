# ropa_prueba.sh name,name [h_today|...]: the new head inside today's clothes, four sides
cd "$(dirname "$0")"; T=C:/Users/javic/Apps/llavise-taller/caras; O=C:/Users/javic/Apps/llavise-tools/out/caras
python -B - $1 <<'P'
import sys; from comun import *
for n in sys.argv[1].split(','):
    g=glb('C:/Users/javic/Apps/llavise-tools/out/cuerpos/base/%s.glb'%n); h=Hoy(n); a=clay_ict(Ict(),np.load(f'{TALLER}/forma/{n}.npz')['V'],('wetL','wetR','blendL','blendR','occL','occR','lashL','lashR')); o={}
    for k in ('cuerpo_debajo','vestido'): q=(g[k]['POSITION']-h.o)*1000; t=g[k]['indices']; o[k]=(np.concatenate([a[0],q]),np.concatenate([a[1],t+len(a[0])]),np.r_[a[2],np.full(len(t),3 if k=='vestido' else 4)])
    save_clay(f'{TALLER}/b_{n}.npz',**o)
P
for n in ${1//,/ }; do /c/Users/javic/Apps/Blender-5.3.1/blender.exe -b --factory-startup -P gris.py -- $T/b_$n.npz $O/b_$n.png 0,45,90,180 420 480 24 1.5 -.14 2>&1 | grep -E "Error|line [0-9]"; done
python -c "
import sys; from PIL import Image
a=[Image.open(f'$O/b_{n}.png').convert('RGB') for n in '$1'.split(',')]; o=Image.new('RGB',(a[0].width,sum(i.height for i in a))); y=0
for i in a: o.paste(i,(0,y)); y+=i.height
o.save('$O/busto.jpg',quality=88)"
