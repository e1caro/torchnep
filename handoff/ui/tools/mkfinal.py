# the chosen face as js/letras.js, with a slow wobble so the outlines read as brushwork
import re,json,math
from mkletras import make
make('f/node_modules/@fontsource/vidaloka/files/vidaloka-latin-400-normal.woff2','L_final.json','vidaloka')
d=json.load(open('L_final.json')); out=[]
from fontTools.svgLib.path import parse_path
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
for ch,(w,t,b,p) in d.items():
  s=ord(ch)*1.7; f=lambda q:(q[0]+1.1*math.sin(q[1]*.052+s)+.5*math.sin(q[1]*.13+s*2), q[1]+1.0*math.sin(q[0]*.06+s*1.3))
  r=RecordingPen(); parse_path(p,r); o=SVGPathPen(None,lambda v:('%.1f'%v).rstrip('0').rstrip('.').replace('-0.','-.') or '0')
  for op,a in r.value: getattr(o,op)(*[f(q) if q else q for q in a])
  out.append(f"  {json.dumps(ch,ensure_ascii=False)}: [{w}, {t}, {b}, '{o.getCommands()}'],")
open('/home/user/torchnep/llavise/js/letras.js','w').write("""// The capitals painted on the tiles: { letter: [width, top, bottom, path] }, a capital being 100 high, y down, baseline at 0.
// Drawn over the outlines of Vidaloka (Cyreal, SIL Open Font License 1.1: fonts/OFL-Vidaloka.txt), with a slight wobble of the hand added.
export const LETRAS = {
"""+'\n'.join(out)+"\n};\n")
