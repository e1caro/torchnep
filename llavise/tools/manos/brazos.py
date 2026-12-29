# the colour (linear) of the skin just above the wrist, for bodies whose forearm shows -> brazos.json
import sys; sys.path.insert(0,'guiones'); from mano import *
import json,struct,io; from PIL import Image
A='C:/Users/javic/github/torchnep-llv-manos/llavise/assets/people/'; O={}
for b in 'f0 f1 f2 f5 f11 m1 m3 m5 m7 m8 m13 f10 f9'.split():
    f='b_'+b; g=Rig(b[0]); p=load(B+'cuerpos/'+f,'body'); d=open(A+f+'.glb','rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); bn=d[28+n:]; m=[m for m in j['materials'] if m['name']=='body'][0]; t=j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]; s=t.get('source',t.get('extensions',{}).get('EXT_texture_webp',{}).get('source')); v=j['bufferViews'][j['images'][s]['bufferView']]; o=v.get('byteOffset',0); im=np.asarray(Image.open(io.BytesIO(bn[o:o+v['byteLength']])).convert('RGB'))/255.; S=im.shape[0]; im=np.where(im<.04045,im/12.92,((im+.055)/1.055)**2.4); c=[]; h=[]
    for sd in 'LR':
        H=g[sd+' Hand']; ax=u_(g[sd+' Forearm']-H); t=(p.pos-H)@ax; r=np.linalg.norm(p.pos-H-t[:,None]*ax,axis=1); k=(t>.001)&(t<.035)&(r<.045); c.append(im[np.clip((p.uv[k,1]*S).astype(int),0,S-1),np.clip((p.uv[k,0]*S).astype(int),0,S-1)]); h.append(int(k.sum()))
    c=c[int(np.argmin(h))]; print(b,h,'median',np.median(c,0).round(3),'spread',(np.percentile(c,84,0)-np.percentile(c,16,0)).round(3)[:3]); O[f]=[round(float(x),4) for x in np.median(c,0)]
json.dump({k:v for k,v in O.items() if v[0]>v[2]*1.35 and v[0]>.12},open(B+'brazos.json','w')); print(open(B+'brazos.json').read())
