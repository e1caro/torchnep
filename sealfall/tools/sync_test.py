"""sync_test.py - two browser pages play Sealfall duels against each other through the online move list.

Random bots press the same buttons a player would. Checks that both pages end with the same winner,
the same number of moves and the same state, also after one page drops out and rejoins from the log.

usage:
    python sync_test.py GAMES
    python sync_test.py GAMES --bo3      best of 3 with random swaps; the rejoin falls in game 1, in the swap or in game 2

The "sealfall" preview server must be running (http://localhost:8795).
"""
import json
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

if len(sys.argv) not in (2, 3) or sys.argv[1] in ("-h", "--help"):
    print(__doc__)
    sys.exit(0)
sys.path.insert(0, str(Path.home() / "ClaudeHub"))
from jobtrack import Job

BOT = """
([me,seed,cfg,chan])=>{
  let s=seed*7919+me*104729+1;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};
  const bc=new BroadcastChannel(chan);
  const mk=()=>({send:(seq,m)=>bc.postMessage({seq,m}),signal:x=>bc.postMessage({x}),close(){}});
  const early=[];
  bc.onmessage=e=>{if(e.data.x)netSignal(e.data.x);else if(!NET)early.push(e.data);else netPush(e.data.seq,e.data.m);};
  window.__cfg=cfg;window.__mk=mk;window.__rejoined=0;
  window.__go=()=>{FAST=true;startNetDuel(cfg,me,mk());for(const d of early.splice(0))netPush(d.seq,d.m);};
  window.__bot=setInterval(()=>{
    if(!NET||duelOver())return;
    if(!NET.replay)FAST=true;
    const back=()=>{window.__rejoined=1;const log=NET.log.slice();netClose();G=null;startNetDuel(cfg,me,mk(),log);},when=cfg.bo===3?seed%3:0;
    if(SW&&!SW.done&&me===1&&!window.__rejoined&&when===1)return back();
    if(SW&&!SW.done){for(let k=0;k<3;k++){const a=Object.keys(SW.side),d=Object.keys(SW.deck);SW.sel=null;swapTap('side:'+a[Math.floor(rnd()*a.length)]);swapTap('deck:'+d[Math.floor(rnd()*d.length)]);}window.__swaps=(window.__swaps||0)+1;swapEnd();return;}
    if(typeof modalResolve==='function'&&!modalEl.hidden&&modalEl.textContent.includes('opening hand')){const r=modalResolve;modalResolve=null;modalEl.hidden=true;r(rnd()<.3?'redo':'keep');return;}
    const p=G.players[NET.me],o=G.players[1-NET.me];
    if(UI.mode==='target'&&UI.resolve){const c=UI.cands;if(UI.optional&&rnd()<.2)UI.resolve(null);else UI.resolve(findUnit(c[Math.floor(rnd()*c.length)]).u);return;}
    if(UI.mode==='defend'&&UI.resolve){
      const B=UI.def.B,a=p.hand.findIndex(c=>canAmbush(p,c));
      if(a>=0&&rnd()<.6){tapDefend('h:'+a);return;}
      for(const u of p.field)if(canCover(u,B)&&rnd()<.4)tapDefend('u:'+u.uid);
      p.hand.forEach((c,i)=>{if(CARDS[c].counter&&rnd()<.4)tapDefend('h:'+i);});
      UI.resolve();return;}
    if(UI.mode==='idle'&&UI.netAct){
      if(me===1&&!window.__rejoined&&(when===2?G.ser.w[0]+G.ser.w[1]>0&&G.n>3:NET.log.length>25))return back();
      const plays=p.hand.map((c,i)=>i).filter(i=>!playable(p,p.hand[i])),atks=[p.champ,...p.field].filter(u=>canAttack(p,u)),r=rnd();
      window.__n=(window.__n||0)+1;
      if(atks.length&&p.ae.ready>0&&r<.1){UI.netAct({a:'imbue',u:atks[0].uid});return;}
      if(plays.length&&r<.5){UI.netAct({a:'play',i:plays[Math.floor(rnd()*plays.length)]});return;}
      if(atks.length&&r<.9){const a=atks[Math.floor(rnd()*atks.length)],ts=[o.champ,...o.field.filter(u=>u.spent)];UI.netAct({a:'attack',u:a.uid,t:ts[Math.floor(rnd()*ts.length)].uid});return;}
      UI.netAct({a:'end'});}
  },4);
}
"""
STATE = "()=>JSON.stringify({net:!!NET,over:!!G&&duelOver(),series:G&&G.ser?G.ser.w:null,swaps:window.__swaps||0,winner:G?G.winner:null,moves:NET?NET.log.length:-1,pos:NET?NET.pos:-1,hash:G?netHash():0,turns:G?G.n:0,rejoined:window.__rejoined,modal:modalEl.hidden?'':modalEl.textContent.slice(0,60)})"
CLANS = [c + n for n in ("4", "3", "2", "") for c in ("cinder", "grove", "tide", "dusk", "storm", "stone")]
games = int(sys.argv[1])
bo = 3 if "--bo3" in sys.argv else 1
job = Job("sealfall-sync-test", games, project="Sealfall")
ok = 0
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    ctx = b.new_context()
    for g in range(games):
        cfg = {"seed": 1000 + g * 37, "f": [CLANS[g % 12], CLANS[(g * 5 + 1) % 12]], "decks": [None, None], "names": ["Ana", "Ben"]}
        if bo == 3:
            cfg.update(bo=3, sides=[None, None])
        pages = []
        errs = []
        for me in (0, 1):
            pg = ctx.new_page()
            pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
            for k in range(40):
                try:
                    pg.goto("http://localhost:8795/?net=1")
                    break
                except Exception:
                    time.sleep(0.5)
            pg.wait_for_timeout(700)
            pages.append(pg)
        for me in (0, 1):
            pages[me].evaluate(BOT, [me, g, cfg, f"sf{g}"])
        for me in (0, 1):
            pages[me].evaluate("()=>window.__go()")
        t0 = time.time()
        st = [None, None]
        while time.time() - t0 < 90 * bo:
            time.sleep(0.5)
            st = [json.loads(pg.evaluate(STATE)) for pg in pages]
            if all(s["over"] or not s["net"] for s in st):
                break
        good = all(s["over"] and s["net"] for s in st) and st[0]["winner"] == st[1]["winner"] and st[0]["moves"] == st[1]["moves"] and st[0]["hash"] == st[1]["hash"] and st[1]["rejoined"] == 1 and not errs
        ok += good
        print(f"game {g+1} {cfg['f'][0]}-{cfg['f'][1]}: {'OK' if good else 'FAIL'} winner {st[0]['winner']}/{st[1]['winner']} moves {st[0]['moves']}/{st[1]['moves']} turns {st[0]['turns']} series {st[0]['series']} swaps {st[0]['swaps']}/{st[1]['swaps']} rejoined {st[1]['rejoined']} {'' if good else json.dumps(st)[:500]} {errs[:2] if errs else ''}")
        for pg in pages:
            pg.close()
        job.step(g + 1, metric=f"{ok} ok")
    b.close()
job.done(failed=ok != games)
print(f"{ok} of {games} duels agree")
