"""mira.py names...: the pictures side by side, half size -> out/caras/piel.jpg"""
import sys; from comun import *
n=sys.argv[1].split(','); o=Image.new('RGB',(1500*len(n) if len(n)>1 else 2048,1024*2 if len(n)==1 else 1500))
for i,k in enumerate(n):
    a=Image.open(f'{TALLER}/piel/{k}/c.png'); o.paste(a.resize((1500,1500),Image.LANCZOS),(1500*i,0))
o.save(os.path.expanduser('~/Apps/llavise-tools/out/caras/piel.jpg'),quality=90)
