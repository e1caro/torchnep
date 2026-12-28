# outlines of the capitals for the tiles, normalised so that a capital is 100 units tall, y down, baseline at 0
import sys,json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.varLib.instancer import instantiateVariableFont
CH="ABCDEFGHIJKLMNÑOPQRSTUVWXYZÁÉÍÓÚÜ0123456789¿?¡!.,:«»'-/"
def make(path,out,name,axes=None):
  f=TTFont(path)
  if axes: f=instantiateVariableFont(f,axes)
  gs=f.getGlyphSet();cm=f.getBestCmap();b=BoundsPen(gs);gs[cm[ord('H')]].draw(b);k=100/b.bounds[3];o={}
  for c in CH:
    if ord(c) not in cm: print(name,'lacks',c); continue
    n=cm[ord(c)];b=BoundsPen(gs);gs[n].draw(b);p=SVGPathPen(gs,lambda v:('%.1f'%v).rstrip('0').rstrip('.').replace('-0.','-.'))
    gs[n].draw(TransformPen(p,(k,0,0,-k,-b.bounds[0]*k,0)));B=b.bounds
    o[c]=[round((B[2]-B[0])*k,1),round(-B[3]*k,1),round(-B[1]*k,1),p.getCommands()]
  json.dump(o,open(out,'w'),ensure_ascii=False); print(name,sum(len(v[3]) for v in o.values()), 'W',o['W'][0],'O',o['O'][0],'E',o['E'][0])
if __name__=='__main__':
  F='f/node_modules/@fontsource/'
  for n,w in [('sevillana',400),('playfair-display',700),('bodoni-moda',700),('old-standard-tt',700),('rozha-one',400),('oranienbaum',400),('vidaloka',400),('libre-bodoni',600),('gfs-didot',400),('ibarra-real-nova',700),('abril-fatface',400)]:
    try: make(f'{F}{n}/files/{n}-latin-{w}-normal.woff2',f'L_{n}.json',n)
    except Exception as e: print(n,e)
