import sys
from PIL import Image
out,H,*fs=sys.argv[1:];H=int(H);im=[Image.open(f).convert('RGB') for f in fs];im=[i.resize((i.width*H//i.height,H)) for i in im]
W=sum(i.width for i in im)+8*(len(im)-1);o=Image.new('RGB',(W,H),'white');x=0
for i in im:o.paste(i,(x,0));x+=i.width+8
o.save(out)
