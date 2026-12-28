import sys; from PIL import Image, ImageDraw
out,cols,*fs=sys.argv[1:]; cols=int(cols); ims=[Image.open(f).convert('RGB').resize((640,360)) for f in fs]; r=-(-len(ims)//cols); S=Image.new('RGB',(640*cols,360*r))
for i,(m,f) in enumerate(zip(ims,fs)): S.paste(m,(640*(i%cols),360*(i//cols))); ImageDraw.Draw(S).text((640*(i%cols)+6,360*(i//cols)+4),f.split('/')[-1],fill='yellow')
S.save(out)
