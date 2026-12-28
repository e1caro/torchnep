import sys
from PIL import Image,ImageDraw
out,cols,*f=sys.argv[1:];cols=int(cols);W,H=640,360
im=Image.new('RGB',(W*cols,H*-(-len(f)//cols)));D=ImageDraw.Draw(im)
for i,p in enumerate(f):
    q=Image.open(p).convert('RGB').resize((W,H));x,y=i%cols*W,i//cols*H;im.paste(q,(x,y));D.text((x+4,y+4),p.split('/')[-1],fill='red')
im.save(out,quality=85)
