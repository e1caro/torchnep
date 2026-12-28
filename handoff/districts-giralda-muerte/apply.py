"""Puts the converted districts in, or takes them out. Run from anywhere:  python apply.py apply|revert giralda|muerte
It copies the district file and makes the few coordinate edits its chapter script needs, by exact replacement, so other people's edits in the script stay."""
import sys, shutil, pathlib
H = pathlib.Path(__file__).resolve().parent; G = H.parent.parent / 'llavise' / 'js'
EDITS = {
 'giralda': ('ch09.js', [("madeja(g, [2.6, 45, 38])", "madeja(g, [-21, 45, 76])"), ("g.shot([-2.6, 46.6, 31.5]", "g.shot([-26.2, 46.6, 69.5]")]),
 'muerte': ('ch04.js', [("g.thing('llamar', [2.9, 0, 40.6],", "g.thing('llamar', 'llamar',"), ("g.thing('cartel', [1.95, 0, 9.0],", "g.thing('cartel', 'cartel',"),
  ("g.loop('fountain', true, [0, 0, 15.8])", "g.loop('fountain', true, 'fuente')"), ("g.pt('ortizS0').clone().add({ x: -1.2, y: 0, z: 1.2 })", "'benS0'"),
  ("g.pt('ortizS0').clone().add({ x: -1.6, y: 0, z: -1 })", "'famS0'"), ("|| p.z < -30.5;", "|| g.world.inZone('patio', p);"),
  ("g.shot([55.6, 1.9, -40.4], [60.4, 1.3, -42.6]", "g.shot([64.35, 1.9, -40.4], [69.15, 1.3, -42.6]")]) }
mode, d = sys.argv[1:]; ch, ed = EDITS[d]; p = G / 'chapters' / ch; t = p.read_text(encoding='utf-8')
if mode == 'revert': ed = [(b, a) for a, b in ed]
for a, b in ed:
    if t.count(a) == 1: t = t.replace(a, b)
    elif t.count(b) >= 1: print('already done:', b[:60])
    else: sys.exit(f'not found in {ch}, do it by hand: {a!r} -> {b!r}')
p.write_text(t, encoding='utf-8', newline='\n'); shutil.copy(H / ('converted' if mode == 'apply' else 'before') / f'{d}.js', G / 'districts' / f'{d}.js'); print(mode, d, 'ok')
