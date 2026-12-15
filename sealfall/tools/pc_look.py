"""pc_look.py - every PC screen at several window shapes: pictures, and a list of things cut, overlapping or off the edge.

usage: python pc_look.py OUT_FOLDER [URL]
"""
import sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
    print(__doc__); sys.exit(0)
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
URL = sys.argv[2] if len(sys.argv) > 2 else "http://localhost:8795/?pc=1"
SIZES = {"hd": (1920, 1032), "wide": (2560, 1032), "lap": (1536, 816), "mon": (2000, 1075), "small": (1180, 760), "sq": (1100, 840), "tall": (900, 900)}
CHECK = """()=>{const W=innerWidth,H=innerHeight,o=[];const a=document.querySelector('#app').getBoundingClientRect();
const vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>1&&r.height>1&&c.visibility!=='hidden'&&+c.opacity>.05&&!e.closest('[hidden]');};
const top=[...document.querySelectorAll('#modal,#sheet,#insp,#pack,#title,#board')].find(e=>vis(e))||document.body;
for(const e of top.querySelectorAll('button,h1,h2,h3,p,.card,.chip,.serp,.aeh,.seals,.who,.pile')){if(!vis(e))continue;const r=e.getBoundingClientRect();
 let sc=e.parentElement,clip=false;while(sc&&sc!==document.body){const c=getComputedStyle(sc);if(/auto|scroll/.test(c.overflowY+c.overflowX)&&sc.scrollHeight>sc.clientHeight+2){clip=true;break;}sc=sc.parentElement;}
 if(!clip&&(r.left<-1||r.top<-1||r.right>W+1||r.bottom>H+1))o.push('off '+(e.className||e.tagName)+' '+(e.textContent||'').trim().slice(0,18)+' '+[r.left,r.top,r.right,r.bottom].map(Math.round));
 if(e.tagName==='BUTTON'&&!e.querySelector('img,svg')){const g=document.createRange();g.selectNodeContents(e);const t=g.getBoundingClientRect();if(t.width&&(t.left<r.left-1||t.right>r.right+1))o.push('cut '+e.textContent.trim().slice(0,24));}}
return {app:[a.left,a.top,a.width,a.height].map(Math.round),win:[W,H],docscroll:[document.documentElement.scrollWidth-W,document.documentElement.scrollHeight-H],o:o.slice(0,8)};}"""
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    for n, (w, h) in SIZES.items():
        ctx = b.new_context(viewport={"width": w, "height": h}, service_workers="block"); pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(URL, wait_until="domcontentloaded"); pg.wait_for_timeout(2500)
        def shot(k):
            pg.wait_for_timeout(1100); pg.screenshot(path=out / f"{n}_{k}.png"); print(n, k, json.dumps(pg.evaluate(CHECK)))
        pg.evaluate("()=>{coachEl.hidden=true;closeSheet();GUIDE.level='pro';COLL.lvl=5;syncCrews();T.mode='online';renderTitle();}")
        shot("title")
        for k, f in (("rules", "openRules()"), ("decks", "openDecks()"), ("edit", "newDeck('tide')"), ("coll", "openCollection()"), ("camp", "openCamp()"), ("sound", "openSound()"), ("online", "openLog&&openLog()")):
            r = pg.evaluate("f=>{sheetEl.hidden=true;try{eval(f);return ''}catch(e){return String(e)}}", f)
            if r: print(n, k, r); continue
            shot(k)
        pg.evaluate("()=>{closeSheet();T.mode='ai';SND.on=false;startDuel('cinder','tide',false,null,null);}"); pg.wait_for_timeout(1800)
        shot("hand")
        pg.evaluate("""()=>{const r=modalResolve;modalResolve=null;modalEl.hidden=true;FAST=true;const P=G.players;GEN;window.__r=r;
          for(const p of P){const al=Object.values(CARDS).filter(c=>c.faction===p.faction&&c.type==='ally');p.field=al.slice(3,8).map((c,i)=>{const u=mkUnit(c.id);u.sick=false;u.spent=i%2===1;return u;});p.hand=p.hand.concat(p.deck.splice(0,4));p.discard=p.deck.splice(0,3);while(p.seals.length<5)p.seals.push(p.deck.pop());p.ae.ready=6;p.ae.spent=3;}
          G.n=8;G.turn=0;FAST=false;UI.mode='idle';render();}""")
        shot("board")
        pg.evaluate("()=>{openInsp&&openInsp('u:'+G.players[0].field[0].uid);}"); shot("read")
        pg.evaluate("()=>{closeInsp();openMenu();}"); shot("menu")
        if errs: print(n, "ERR", errs[:3])
        ctx.close()
    b.close()
