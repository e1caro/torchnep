# python arreglos_sheet.py out.jpg cols width img [img...]   contact sheet with the file names
import sys; from PIL import Image, ImageDraw
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); F=sys.argv[4:]; ims=[Image.open(f).convert('RGB') for f in F]; h=int(w*ims[0].height/ims[0].width); r=(len(F)+c-1)//c
S=Image.new('RGB',(c*w,r*(h+14)),'black'); d=ImageDraw.Draw(S)
for i,(f,m) in enumerate(zip(F,ims)): x,y=(i%c)*w,(i//c)*(h+14); S.paste(m.resize((w,h)),(x,y+14)); d.text((x+3,y+1),f.replace('\\','/').split('/')[-1],fill='white')
S.save(o,quality=88)
