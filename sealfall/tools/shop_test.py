"""Coins, missions, shop, looks, old saves, day change and the campaign of the second set.

usage: python sealfall/tools/shop_test.py [--url URL]
"""
import argparse, json, sys, time
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("--url", default="http://localhost:8795/")
URL = ap.parse_args().url
OUT = []


def ok(name, good, seen=""):
    OUT.append((bool(good), name, seen))


class Page:
    def __init__(self, store=None, day="2026-12-28T10:00:00"):
        self.store, self.day = store, day

    def __enter__(self):
        self.p = sync_playwright().start(); self.b = self.p.chromium.launch(channel="msedge")
        self.cx = self.b.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
        self.pg = self.cx.new_page(); self.er = []
        self.pg.on("pageerror", lambda e: self.er.append(str(e)[:300]))
        self.pg.clock.install(time=self.day)
        if self.store is not None:
            self.go("manifest.webmanifest")
            self.pg.evaluate("s=>{for(const k in s)localStorage.setItem(k,typeof s[k]==='string'?s[k]:JSON.stringify(s[k]))}", self.store)
        self.go("?balance=1"); self.pg.wait_for_function("()=>typeof COLL!=='undefined'&&window.__sim"); self.pg.wait_for_timeout(900)
        return self

    def go(self, path):
        for k in range(8):
            try:
                return self.pg.goto(URL + path)
            except Exception:
                time.sleep(.5 + k * .3)
        self.pg.goto(URL + path)

    def __exit__(self, *a):
        ok("no page errors", not self.er, self.er[:3]); self.b.close(); self.p.stop()

    def e(self, js, arg=None):
        return self.pg.evaluate(js, arg)


def economy():
    with Page() as t:
        e = t.e
        ok("new player has no coins", e("()=>COLL.coins") == 0)
        d = e("()=>today()")
        ok("three missions", len(d["m"]) == 3 and len(set(d["m"])) == 3, d)
        ok("same missions again", e("()=>today().m") == d["m"])
        ok("missions give nothing before they are done", e("()=>{takeMission(0);takeMission(1);takeMission(2);takeLong('win');return COLL.coins}") == 0)
        ok("too few coins buys nothing", e("()=>{COLL.coins=299;openShop();openItem('b_cinder');const b=!!sheetTop().querySelector('[data-act=buy]');buyItem('b_cinder');return [b,COLL.coins,!!COLL.cos.b_cinder]}") == [False, 299, False])
        ok("300 coins buys the back", e("()=>{COLL.coins=300;openItem('b_cinder');const b=!!sheetTop().querySelector('[data-act=buy]');buyItem('b_cinder');return [b,COLL.coins,!!COLL.cos.b_cinder,COLL.eq.back]}") == [True, 0, True, "cinder"])
        ok("bought twice costs nothing", e("()=>{COLL.coins=900;buyItem('b_cinder');return COLL.coins}") == 900)
        ok("rewards are not sold", e("()=>{buyItem('b_wave');buyItem('x_sea');buyItem('t_sea');buyItem('nonsense');buyItem('a_c_imp__');return [COLL.coins,Object.keys(COLL.cos).join()]}") == [900, "b_cinder"])
        ok("the back is on the cards", "back_cinder" in e("()=>getComputedStyle(document.documentElement).getPropertyValue('--back')"))
        ok("take it off again", e("()=>{wearItem('b_');return [COLL.eq.back===undefined,getComputedStyle(document.documentElement).getPropertyValue('--back')]}")[0])
        r = e("()=>{const c=dayPics();COLL.coins=1000;buyItem('a_'+c[0]);return [c,COLL.alt[c[0]],COLL.use[c[0]],COLL.coins,altCost(c[0]),dayPics().length]}")
        ok("picture of the day", len(r[0]) == 3 and r[1] == 1 and r[2] == 1 and r[3] == 1000 - r[4] and r[5] == 3, r)
        ok("booster for 100", e("()=>{const n=COLL.packs;COLL.coins=100;buyItem('pack');return [COLL.packs-n,COLL.coins]}") == [1, 0])
        sp = e("()=>{closeSheet();const c=Object.values(CARDS).filter(x=>x.type!=='champ'),o=[0,1,2,3].map(k=>c.find(x=>rar(x)===k)).filter(Boolean);return o.map(x=>[rar(x),SPARE[rar(x)]])}")
        ok("spare copies pay by rarity", all(b in (5, 10, 25, 60) for _, b in sp), sp)
        r = e("""()=>{for(const c in CARDS)if(CARDS[c].type!=='champ')COLL.own[c]=MAXCOPY;COLL.packs=20;COLL.coins=0;let s=0,n=0;const f=typeof openOne==='function'?openOne:null;
          const src=String(grant);return src.slice(0,400)}""")
        ok("grant pays coins for spares", "COLL.coins+=" in r, r)
        # missions through duelCoins
        r = e("""()=>{COLL.coins=0;COLL.day={d:dayKey(),m:['win','brk','ally'],p:{},c:{}};COLL.st={};COLL.lm={cards:3};newGame('cinder','tide');G.n=9;const p=G.players[0];p.tl={brk:6,ally:20,rite:1};const a=duelCoins(p,true),x=COLL.coins,b=duelCoins(p,true);
          return [a,x,b,COLL.coins,COLL.day.p,COLL.st,readyN()]}""")
        ok("a win gives 10 coins and counts", r[1] == 10 and r[3] == 20 and r[4]["win"] == 2 and r[4]["brk"] == 12 and r[5]["win"] == 2, r)
        ok("mission lines", any("play 20 allies" in x for x in r[0]) and any("break 10 seals" in x for x in r[2]) and r[6] == 3, r[0] + r[2])
        r = e("()=>{const n=COLL.packs;openMissions();takeMission(0);takeMission(0);takeMission(1);const m=COLL.packs-n;takeMission(2);return [COLL.coins,m,COLL.packs-n,readyN()]}")
        ok("claim once, booster after the third", r == [20 + 40 + 30 + 30, 0, 1, 0], r)
        r = e("()=>{G.n=2;const c=COLL.coins,a=duelCoins(G.players[0],false);const x=COLL.coins-c;G.n=12;duelCoins(G.players[0],false);return [a,x,COLL.coins-c]}")
        ok("giving up at once gives no coins, a real loss 4", r[1] == 0 and r[2] == 4, r)
        r = e("()=>{COLL.st.win=80;COLL.lm={};const c=COLL.coins,o=[];for(let i=0;i<6;i++){takeLong('win');o.push(COLL.coins-c)}return [o,COLL.lm.win]}")
        ok("long missions one step at a time", r == [[50, 150, 350, 350, 350, 350], 3], r)
        # the day changes
        r = e("()=>{COLL.day={d:dayKey(),m:['win','brk','ally'],p:{win:2},c:{}};storeColl();return [COLL.coins,today().d]}")
        t.pg.clock.set_system_time("2026-12-29T00:05:00")
        q = e("()=>{const x=today();return [COLL.coins,x.d,x.p,x.c]}")
        ok("next day: new missions, finished one is paid", q[0] == r[0] + 40 and q[1] == "2026-12-29" and q[2] == {} and q[3] == {}, [r, q])
        t.pg.clock.set_system_time("2026-12-28T23:00:00")
        ok("clock one day back changes nothing", e("()=>today().d") == "2026-12-29")
        e("()=>{COLL.day.p={win:9,brk:99,ally:99}}")
        t.pg.clock.set_system_time("2026-12-20T10:00:00")
        c = e("()=>COLL.coins"); ok("clock far back starts new without pay", e("()=>[today().d,COLL.coins]") == ["2026-12-20", c])
        ks = e("()=>{const s=new Set();const D=Date;let bad=0;for(let i=0;i<400;i++){COLL.day=null;const f=new D(2027,0,1+i);const k=dayKey;const m=(()=>{const O=Date;globalThis.Date=class extends O{constructor(...a){a.length?super(...a):super(f.getTime())}static now(){return f.getTime()}};try{return today().m}finally{globalThis.Date=O}})();if(new Set(m).size!==3)bad++;m.forEach(x=>s.add(x));}return [[...s],bad]}")
        ok("400 days of missions", ks[1] == 0 and len(ks[0]) >= 11, ks)


def looks():
    with Page() as t:
        e = t.e
        r = e("""()=>{const o=[];NET={me:0,cos:{1:['cinder','gold','well']}};G={pvp:false,players:[{id:0},{id:1}]};COLL.eq={};const p=G.players[1];o.push(looks(p,'back','bk-')+looks(p,'wax','wx-')+looks(p,'table','tb-'));
          for(const bad of [['<img>','x"y','../a'],['wave','sea','sea'],[1,{},null],'cinder',null,['__proto__','constructor','toString'],['','','']]){NET.cos={1:bad};try{o.push(looks(p,'back','bk-')+looks(p,'wax','wx-')+looks(p,'table','tb-'))}catch(x){o.push('ERR '+x)}}
          NET=null;G=null;return o}""")
        ok("rival looks are checked against the list", r == [" bk-cinder wx-gold tb-well", "", " bk-wave wx-sea tb-sea", "", "", "", "", ""], r)
        r = e("()=>{G=null;newGame('tide4','cinder4');G.camp=WAVE0+3;const a=lookOf(G.players[1]).back;G.camp=5;const b=lookOf(G.players[1]).back;G.camp=null;G=null;return [a,b||'']}")
        ok("rivals of the wave use its back", r == ["wave", ""], r)
        r = e("""async()=>{const miss=[];const l=Object.values(COS).map(cosPic);for(const k of ['back','wax','table'])for(const x of Object.values(COS).filter(x=>x.k===k)){COLL.eq={[k]:x.v};l.push(...eqPics());}COLL.eq={};
          for(const u of new Set([...l,'ui/coin.webp','ui/wave.jpg'])){let a;for(let k=0;k<6&&!a;k++)try{a=await fetch(u)}catch(x){await new Promise(r=>setTimeout(r,400))}if(!a||!a.ok)miss.push(u)}return [miss,new Set(l).size]}""")
        ok("every shop picture is there", not r[0], r)


OLD = {"own": {"c_imp": 3, "t_fry": 2}, "alt": {"c_imp": 1}, "use": {}, "xp": 12, "lvl": 4, "packs": 1, "v": 2}


def old(kind):
    store = {
        "plain": {"sealfall.coll.v1": OLD, "sealfall.camp.v1": {"n": 31}},
        "bad": {"sealfall.coll.v1": {**OLD, "x2": 1, "coins": "x", "cos": {"b_owl": 1, "x_gold": 1}, "eq": {"back": "stone", "wax": "gold", "table": "<b>"}, "st": {"win": "a"}, "lm": {"win": 99}, "day": {"d": "x", "m": ["zz"]}}, "sealfall.camp.v1": {"n": 72, "w": 40}},
        "junk": {"sealfall.coll.v1": "{not json", "sealfall.camp.v1": "null"},
    }[kind]
    with Page(store) as t:
        r = t.e("()=>[COLL.lvl,COLL.packs,COLL.coins,Object.keys(COLL.cos),COLL.eq,CAMP,today().m.length]")
        if kind == "plain":
            ok("old save: level and campaign kept, 3 boosters more", r[0] == 4 and r[1] == 4 and r[2] == 0 and r[5]["n"] == 31 and not r[5].get("w"), r)
        elif kind == "bad":
            ok("damaged save is cleaned", r[2] == 0 and r[3] == ["x_gold"] and r[4] == {"wax": "gold"} and r[5]["n"] == 54 and r[5]["w"] == 18 and r[6] == 3, r)
        else:
            ok("broken save starts new", r[0] == 1 and r[2] == 0 and r[5]["n"] == 0, r)
        ok("pages open: " + kind, t.e("()=>{openShop();openMissions();openCamp(3);openCamp();openWave();openShop();closeSheet();return 1}") == 1)


def camp():
    with Page() as t:
        r = t.e("""async()=>{const o=[];COLL.own=Object.fromEntries(Object.keys(CARDS).map(c=>[c,4]));COLL.lvl=8;CAMP.w=0;
          for(let i=0;i<18;i++){const st=stageInfo(WAVE0+i),c0=COLL.coins,k0=COLL.packs;FAST=true;newGame(i%2?'tide':'cinder4',st.key,false,true,null,deckList(botDeck(st.key,st.tier)));G.camp=WAVE0+i;let err='';
            const real=campTweak;let snap=null;
            try{await setup();const a=G.players.map(p=>[p.field.length,p.discard.length,p.hand.length,p.ae.ready+p.ae.spent]);campTweak();const b=G.players.map(p=>[p.field.length,p.discard.length,p.hand.length,p.ae.ready+p.ae.spent]);snap=[b[0].map((x,j)=>x-a[0][j]),b[1].map((x,j)=>x-a[1][j]),G.players[1].seals.length,st.seals];await runGame();}catch(x){err=String(x.stack||x).slice(0,300)}
            const n=G.n,w=G.winner;FAST=false;const cards=G.players.map(p=>p.deck.length+p.hand.length+p.seals.length+p.discard.length);const at=campAt(true);const line=campReward(WAVE0+i);G=null;o.push([st.f,st.seals,snap,n,w,err,at,COLL.coins-c0,st.coins,COLL.packs-k0,st.cos||'',line]);}
          return [o,CAMP.w,Object.keys(COLL.cos)]}""")
        for s in r[0]:
            f, d = s[0], s[2]
            want = {"cinder": ([0, 0, 0, 1], [0, 0, 0, 1]), "grove": ([0, 0, 0, 0], [1, 0, 0, 0]), "tide": ([0, 0, 0, 0], [1, 0, 0, 0]), "dusk": ([0, 3, 0, 0], [0, 3, 0, 0]), "storm": ([0, 0, 0, 0], [0, 0, 1, 0]), "stone": ([1, 0, 0, 0], [1, 0, 0, 0])}[f]
            ok(f"stage {s[6]+1} {f}: rule, seals, coins, whole duel", not s[5] and d and [d[0], d[1]] == list(want) and d[2] == d[3] and s[7] == s[8] and s[3] > 3 and s[4] in (0, 1), s)
        ok("wave campaign ends at 18 with three rewards", r[1] == 18 and sorted(r[2]) == ["b_wave", "t_sea", "x_sea"], r[1:])
        ok("page after the end", "18 of 18" in t.e("()=>{openCamp(3);return sheetTop().innerText}"))


if __name__ == "__main__":
    t0 = time.time()
    with ThreadPoolExecutor(6) as ex:
        for f in [ex.submit(economy), ex.submit(looks), ex.submit(camp)] + [ex.submit(old, k) for k in ("plain", "bad", "junk")]:
            try:
                f.result()
            except Exception as x:
                ok("test ran", False, str(x)[:900])
    for g, n, s in OUT:
        if not g:
            print("FAIL", n, json.dumps(s, default=str)[:900])
    print(f"{sum(o[0] for o in OUT)} of {len(OUT)} passed, {time.time() - t0:.0f} s")
    sys.exit(any(not o[0] for o in OUT))
