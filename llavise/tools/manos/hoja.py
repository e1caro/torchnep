# The sheet of hoja.mjs: python hoja.py <dir> <sheet.jpg> <columns> name ...   the numbers: hand / face, in pure colour through the film curve (good for likeness, not for absolute values)
import sys,os,numpy as np
from PIL import Image,ImageDraw,ImageFont
d,o,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]); N=[s.split('=')[0] for s in sys.argv[4:]]; w=230; lin=lambda c: np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); F=ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',17)
def skin(p,box):
    a=lin(np.asarray(Image.open(p).convert('RGB'))/255.)[box[0]:box[1],box[2]:box[3]].reshape(-1,3); r,g,b=a.T; a=a[(r>g*1.15)&(g>b*1.02)&(r<g*3.8)&(r>.012)]
    if len(a)<200: return None
    l=a@[.3,.6,.1]; a=a[l>.45*np.percentile(l,85)]; l=a@[.3,.6,.1]; q=np.percentile(l,[25,80]); return np.median(a[(l>=q[0])&(l<=q[1])],0)
R=-(-len(N)//cols); S=Image.new('RGB',(cols*(2*w+10),R*(w+26)),'white'); D=ImageDraw.Draw(S)
for i,n in enumerate(N):
    x,y=(i%cols)*(2*w+10),(i//cols)*(w+26)
    for j,k in enumerate(['cara','mano']): S.paste(Image.open(f'{d}/{n}_{k}.png').convert('RGB').resize((w,w),Image.LANCZOS),(x+j*w,y+24))
    f,h=skin(f'{d}/{n}_cara_c.png',(110,300,115,285)),skin(f'{d}/{n}_mano_c.png',(120,330,90,310)); t=' '.join('%.2f'%v for v in h/f) if f is not None and h is not None else 'gloves'; D.text((x+4,y+1),f'{n}   hand/face {t}',fill='black',font=F); print(n,None if f is None else f.round(3),None if h is None else h.round(3),t)
S.save(o,quality=90)
