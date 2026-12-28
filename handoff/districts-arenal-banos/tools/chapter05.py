"""python chapter05.py apply|undo <path to js/chapters/ch05.js> : the three edits the converted Baños needs in its chapter, and nothing else."""
import sys
E=[("setup(g) { madeja(g, [1.3, 0, 40.8]); },\n      async run(g) {\n",
"setup(g) { madeja(g, [1.1, 2.52, 75.4]); },\n      async run(g) {\n        // down the real Calle Baños to the door, which shuts behind them\n        const calle = g.door('calle'); calle.unlock(); calle.open(true); g.objective('Baja a los Baños', 'boca'); await g.reach('boca', { r: 1.8 }); g.objective(null);\n"),
("        await g.cine(async () => { g.shot([2.9, 1.7, 36.6]","        await g.cine(async () => { await g.fadeOut(0.4); const m = g.actor('madeja'); m.stop(); g.place('dentro'); m.teleport(g.pt([1.3, 0, 40.8])); calle.close(false); calle.lock(); g.fadeIn(0.5).catch(() => {}); g.shot([2.9, 1.7, 36.6]"),
("await g.say('llegada'); g.codex('banos'); });","await g.say('llegada'); g.codex('banos'); m.follow(g.player, FOLLOW); });")]
mode,p=sys.argv[1:3]; s=open(p,encoding='utf-8',newline='').read()
for a,b in E:
    if mode=='undo': a,b=b,a
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
open(p,'w',encoding='utf-8',newline='').write(s); print(mode,'done')
