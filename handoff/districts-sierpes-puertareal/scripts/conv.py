import re
src=open('/tmp/claude-0/s/125024575263/scratchpad/map/before/sierpes.js',encoding='utf8').read()
L=src.split('\n')
def find(s,start=0):
    for i in range(start,len(L)):
        if s in L[i]: return i
    raise SystemExit('no '+s)
out=[]
head='''// Calle Sierpes, Below: the street that is a serpent, on its real plan (assets/map/sierpes.json, laid so that Sierpes runs along z and
// north is -z). It gets colder and greener as it goes in:
//   Calle Entre Cárceles, the little square of the Royal Prison (z 139..155), and the foot of Sierpes -> the tape (z 124.6) -> Sierpes north;
//   where it narrows by the café (z 76..86) the walls breathe -> the corner of Sagasta and Jovellanos (z 61) -> Jovellanos west -> Tetuán
//   north: the chase -> Pasaje del Ateneo, two and a half metres wide: the crack -> back out in Sierpes (z -8), the stretch of the
//   doorways, south to z 49 -> a drain in its east side -> the brick sewer under the block between Sierpes and Cuna (y -3; on no plan):
//   west arm A (z 29), basin B (57, 48), long arm C (x 57, z 24..-30) with two sluices -> up into Calle Cerrajería (z -40) -> the ring of
//   coils: Cerrajería, Sierpes, Rivero and the Callejón Almirante Torralva, joined to Cerrajería by a burrow (x 36) -> through the west
//   side of Sierpes (z -66) into the hoard, a round chamber at (-29, -66) inside the block of Sierpes, Rioja and Tetuán.
// Shops of every century are pressed into the coils. What the chapter animates, and the places it reckons with, are left in w.handles.'''
out.append(head)
a=find("import * as THREE"); b=find("export default {")
seg=L[a:b]
seg=[l for l in seg]
i=[k for k,l in enumerate(seg) if 'lib.js' in l][0]; seg[i]="import { vault, stall, clutter } from './lib.js';\nimport { loadMap, buildReal, framed } from './real.js';"
out+=seg
out.append(L[b]); out.append(L[b+1])
out.append("  async build(w) {")
i=find("const { K, U, P, M }"); j=find("/** Fill a side of a street")
out+=L[i:j]
out.append('''    // ---------- the real plan ----------
    const map = await loadMap('sierpes'), ring0 = map.floor; let fronts = map.fronts.map(f => [...f]);
    /** x of the west and east walls of Sierpes at z. */
    const span = z => { const X = -7.9 + (59.96 - z) * 0.1347, xs = []; for (const r of ring0) for (let i = 0; i < r.length; i++) { const [a, b] = r[i], [c, d] = r[(i + 1) % r.length]; if ((b > z) !== (d > z)) xs.push(a + (z - b) / (d - b) * (c - a)); } return [Math.max(...xs.filter(x => x < X)), Math.min(...xs.filter(x => x > X))]; };
    const mid = z => { const [a, b] = span(z); return (a + b) / 2; };
    const axes = f => [Math.cos(f[4] * RAD), -Math.sin(f[4] * RAD), Math.sin(f[4] * RAD), Math.cos(f[4] * RAD)];      // along the wall, out of it
    /** The façade nearest to (x, z): its frame, with lx 0 at the spot itself. */
    const wall = (x, z) => { let best = null, D = 1e9; for (const f of fronts) { if (f[3] < 1.7) continue; const [ux, uz, nx, nz] = axes(f), s = (x - f[1]) * ux + (z - f[2]) * uz, p = (x - f[1]) * nx + (z - f[2]) * nz, d = Math.hypot(Math.max(0, Math.abs(s) - f[3] / 2), p); if (d < D) { D = d; const c = Math.max(-f[3] / 2, Math.min(f[3] / 2, s)); best = { f, x: f[1] + ux * c, z: f[2] + uz * c }; } } best.f.keep = true; return best; };
    /** Clear wd metres of real wall round (x, z) for something of ours, moving along the wall if it has to. Returns the frame in front of it. */
    const carve = (x, z, wd) => {
      const q = wall(x, z), [ux, uz, nx, nz] = axes(q.f), on = f => f[4] === q.f[4] && Math.abs((f[1] - q.x) * nx + (f[2] - q.z) * nz) < 0.12, s = f => (f[1] - q.x) * ux + (f[2] - q.z) * uz; let lo = s(q.f) - q.f[3] / 2, hi = s(q.f) + q.f[3] / 2;
      for (let more = true; more;) { more = false; for (const f of fronts) if (on(f)) { const a = s(f) - f[3] / 2, b = s(f) + f[3] / 2; if (b > hi + 0.01 && a < hi + 0.3) { hi = b; more = true; } if (a < lo - 0.01 && b > lo - 0.3) { lo = a; more = true; } } }
      if (hi - lo < wd - 0.3) console.warn('sierpes: no room for', wd, 'at', x, z, (hi - lo).toFixed(1)); const c = Math.max(lo + wd / 2, Math.min(hi - wd / 2, 0)), a = c - wd / 2, b = c + wd / 2, next = [];
      for (const f of fronts) { if (!on(f)) { next.push(f); continue; } const f0 = s(f) - f[3] / 2, f1 = s(f) + f[3] / 2; if (f1 <= a || f0 >= b) { next.push(f); continue; } for (const [t0, t1] of [[f0, a], [b, f1]]) if (t1 - t0 > 0.12) { const g = [...f], m = (t0 + t1) / 2; g[1] = q.x + ux * m; g[2] = q.z + uz * m; g[3] = t1 - t0; g.keep = true; next.push(g); } }
      fronts = next; return local(q.x + ux * c, q.z + uz * c, q.f[4]);
    };
    const S = framed(w, -6.13, 56.2, -7.15);      // Sierpes between the prison and Sagasta: (0, 0) near the corner, the street along z
    H.S = { at: (x, z, y = 0) => { const [a, b] = S.at(x, z); return new THREE.Vector3(a, y, b); }, inv: p => { const c = Math.cos(S.turn * RAD), s = Math.sin(S.turn * RAD), dx = p.x + 6.13, dz = p.z - 56.2; return { x: dx * c - dz * s, z: dx * s + dz * c }; } };
''')
# shop..fold functions
i=find("/** An open-fronted shop"); j=find("const street = (x0")
out+=L[i:j]
out.append('''    const toldo = (x, z, len, width, rot = 0, y = 6.3) => w.add(P.toldoCalle({ len, width, y, seed: ++seed }), x, z, rot);
    const sign = (L, text, lx, y, o, lz = 0.05) => L.add(letrero(text, o), lx, lz, 0, y);
    const wallLamp = (x, z, f, y = 3.1, o = {}) => { const p = P.farol({ kind: 'wall' }); for (const l of p.userData.lights ?? []) Object.assign(l, { range: 8 }, o); w.add(p, x, z, f, y); };
    /** A lamp on the real wall nearest to (x, z). */
    const farol = (x, z, o) => { const q = wall(x, z), [, , nx, nz] = axes(q.f); wallLamp(q.x + nx * 0.05, q.z + nz * 0.05, q.f[4], 3.1, o); };''')
i=find("// ================= the shops, a century each"); j=find("// ================= the plaza: the mouth")
out.append(''); out+=L[i:j]
cinta=L[find("const cinta = ")].replace("q.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); o.add(q); w.add(o, 0, z);","q.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); o.add(q); S.add(o, 0, z);")
assert 'S.add(o' in cinta
chair=L[find("{ let c = U2.patrolChair")].replace("w.add(c, -3.2, 60.4, 68);","w.add(c, 4.2, 147, 100);"); assert '4.2, 147' in chair
rest=L[find("H.restos = (() =>")].replace("w.add(o, 0.3, 14.6, 20)","S.add(o, 0.3, 14.6, 20)"); assert 'S.add(o' in rest
out.append('''    // ================= Entre Cárceles, and the foot of Sierpes: the mouth of the street, taped off =================
    shop(carve(8.5, 141, 7), 7, cambista);
    { const q = wall(-5.1, 148.6), L = local(q.x, q.z, q.f[4]), [sx, sz] = L.at(0, 1.5); stall(w, 'perdidos', sx, sz, L.f, 4); L.point('paqui', 0, 0.55); L.point('paquiF', 0, 3.9, 180); }
    w.add(P.farol({ kind: 'post2' }), 9.5, 151.5, 0); w.add(P.farol({ kind: 'post' }), -19.3, 138.6, 0); w.add(P.farol({ kind: 'post' }), 1.2, 141.6, 0);
    w.sign('Calle Sierpes', ...(() => { const q = wall(-19.6, 136), [ux, uz, nx, nz] = axes(q.f); return [q.x + nx * 0.06, 3.3, q.z + nz * 0.06, q.f[4]]; })(), { w: 1.1, h: 0.46 });
    clutter(w, 12.8, 152, { n: 4, kinds: ['caja', 'cesta'], seed: 6 }); w.add(P.silla({ seed: 2 }), 5.6, 143.2, 10); w.folk(2, -3, 144, 13, 153, { speed: 0.9 });
    // the Royal Prison stood here; the stone is where Cervantes has his today
    w.box('piedra', [1.5, 0.3, 1.5], [2.6, 0.15, 151.4], 20); w.box('marmol', [0.85, 1.5, 0.85], [2.6, 1.05, 151.4], 20); w.add(letrero('CÁRCEL REAL\\nAquí se engendró un libro', { w: 0.8, h: 0.5, bg: '#d9d0bc', fg: '#3a2a20', frame: false }), 2.6 + 0.4 * Math.sin(200 * RAD), 151.4 + 0.4 * Math.cos(200 * RAD), 200, 1.2); for (const s of [-1, 1]) w.box('hierro', [0.07, 0.9, 0.07], [2.6 + s * 0.2, 2.25, 151.4], 20, { collide: false }); w.box('hierro', [0.62, 0.07, 0.07], [2.6, 2.5, 151.4], 20, { collide: false });
    // the tape, layer on layer; somebody has left a way round at the right-hand end''')
out.append(cinta)
out.append('''    for (const x of [-2.75, -1.0, 0.8]) { S.box('madera', [0.13, 1.35, 0.13], [x, 0.67, 69]); S.box('madera', [0.5, 0.08, 0.5], [x, 0.04, 69], 0, { collide: false }); }
    for (const [a, b, c, d, z, s] of [[-2.9, 1.2, 0.8, 1.15, 69.1, 0.1], [-2.8, 0.95, 0.8, 1.05, 68.92, 0.16], [-2.75, 1.3, -1, 0.6, 69.07, 0.05], [-1, 1.25, 0.8, 0.75, 69.12, 0.08], [-2.75, 0.6, 0.8, 0.8, 69.04, 0.16], [0.8, 1.0, 2.3, 0.07, 69, 0.05]]) cinta(a, b, c, d, z, s);
    S.blocker([4.4, 2, 0.4], [-1.3, 1, 69]);
    { const c = U2.cordon?.({ len: 4 }); if (c) w.add(c, 11.2, 147.2, 75); }
    S.add(letrero('EDICTO\\nCalle cerrá por obra\\nhasta mañana', { w: 0.8, h: 0.62, bg: '#cfc7a8', fg: '#3a3a30' }), -1, 69.1, 0, 1.75); S.box('madera', [0.06, 0.8, 0.06], [-1, 1.5, 69], 0, { collide: false });
    { const c = U2.wanted?.({ stage: 4 }), q = wall(-19.2, 134.4), [, , nx, nz] = axes(q.f); if (c) w.add(c, q.x + nx * 0.08, q.z + nz * 0.08, q.f[4], 1.5); }''')
out.append(chair)
out.append('''    H.rojo = w.lamp([4.2, 2.7, 147], { color: 0xff3a22, intensity: 0.8, range: 8 });
    w.point('silla', 4.6, 149); S.point('cinta', 1.9, 69.2, null, 180);

    // ================= Sierpes north, from the tape to Sagasta =================
    shop(carve(...S.at(3, 57.5), 7), 7, imprenta); shop(carve(...S.at(3, 40), 7), 7, video); shop(carve(-17.2, 94.6, 7.4), 7.4, cafe);
    for (const [z, l] of [[61, 8], [49, 9], [13, 7]]) { const [x, zz] = S.at(0, z); toldo(x, zz, l, 5.6, S.turn); }
    for (const [x, z] of [[-3, 65], [3, 47.5], [3, 33.4], [-3, 14], [3, 9.5]]) farol(...S.at(x, z));
    // the pinch: two coils lean in from the sides and breathe
    for (const s of [-1, 1]) { const f = s < 0 ? 90 : -90, [px, pz] = S.at(s * 1.55, 25), b = coil(px, pz, f + S.turn, 10, { live: true, back: 1.9, collide: false }); H.pinch.push({ ...b, s }); S.blocker([3.3, 8, 10], [s * 3.45, 4, 25]); for (const z of [19.7, 30.3]) { S.box('ladrillo', [3.5, 5.2, 0.9], [s * 3.5, 2.6, z]); S.box('piedra', [3.6, 0.3, 1.1], [s * 3.5, 5.3, z], 0, { collide: false }); } }
    S.point('pinchS', 0, 32.4, null, 180); S.point('pinchN', 0, 17, null, 180); S.lamp([0, 4.6, 31.8], { intensity: 0.7, range: 7 }); S.lamp([0, 4.6, 18], { color: TEAL, intensity: 0.5, range: 7 });
    clutter(w, ...S.at(1.9, 63.5), { n: 2, r: 0.5, kinds: ['caja', 'barril'], seed: 11 }); clutter(w, ...S.at(-1.9, 12.6), { n: 2, r: 0.4, kinds: ['caja', 'cantaro'], seed: 14 }); S.add(P.rejilla({}), 0.5, 37, 0, 0.01);
    S.point('patrolA', -0.7, 35.6, null, 180); S.point('patrolB', 0.8, 36.4, null, 180); S.point('patrolEnd', 0, 12, null, 180); S.point('resto', 0.6, 14.4); S.point('sale', 0, 62, null, 180);

    // ================= the chase: Jovellanos west, Tetuán north =================
    /** A front that will fold out across the way. ux, uz: which way one runs past it. The free spot past its end goes to fx, fz. */
    const front = (id, x, z, wd, dir, ux, uz) => { const L = carve(x, z, wd); fold(L, wd, id, dir); const f = H.folds.at(-1), [fx, fz] = L.at(dir * wd / 2, wd + 1.35); Object.assign(f, { ux, uz, fx, fz }); };
    front('a', -53, 58.3, 3.4, 1, -1, 0); front('b', -63.5, 64.8, 3.4, -1, -1, 0);
    front('c', -71.6, 50.5, 4.4, -1, 0, -1); front('d', -77.5, 32, 4.4, 1, 0, -1); front('e', -68.4, 14.5, 4.4, -1, 0, -1); front('g', -76.5, -2, 4.4, 1, 0, -1);
    for (const [x, z, l, r] of [[-15, 59.6, 6, 90], [-56, 61.4, 7, 90], [-74.3, 40, 9, -3.8], [-73, 12, 9, 0]]) toldo(x, z, l, r === 90 ? 5.4 : 7.4, r);
    for (const [x, z] of [[-10.5, 56.6], [-20, 57.4], [-42, 60.2], [-69.5, 58.2], [-79, 52], [-69, 30.5], [-76.6, 14], [-68.3, 2], [-76.4, -14]]) farol(x, z, { intensity: 0.85 });
    S.point('k1', 0, 4.5, null, 180); S.point('wake', 0, 13, null, 180);
    H.run = [[-7, 60.6], [-18, 58.9], [-27.5, 58.6], [-33, 63.2], [-41, 63.6], 'a', 'b', [-75.4, 61], 'c', 'd', 'e', 'g', [-72.5, -14.5]];
    clutter(w, -46, 66.8, { n: 3, kinds: ['caja', 'barril', 'cesta'], seed: 21 }); clutter(w, -26.8, 54, { n: 3, r: 0.9, kinds: ['caja', 'cesta'], seed: 22 }); clutter(w, -64.5, 24.4, { n: 3, kinds: ['barril', 'caja'], seed: 23 });
    // the crack: Pasaje del Ateneo, with a roof where it starts and where it ends
    for (const [ax, az, bx, bz] of [[-66, -18.9, -56, -18.4], [-24, -11.7, -2.6, -7.9]]) { const l = Math.hypot(bx - ax, bz - az), r = Math.atan2(-(bz - az), bx - ax) / RAD; w.box('ladrillo', [l, 0.5, 3.6], [(ax + bx) / 2, 3.3, (az + bz) / 2], r, { nav: false }); for (const x of [0, 1]) w.box('piedra', [0.4, 0.4, 3], [ax + (bx - ax) * x, 2.95, az + (bz - az) * x], r, { nav: false }); }
    w.point('crackW', -69, -18.8, null, 90); w.point('crack', -60, -18.5, null, 90); w.point('crackE', -4.2, -8.2, null, 90); for (const [x, z, k] of [[-60, -18.5, 0.35], [-44, -15.8, 0.45], [-27, -12.4, 0.4], [-7, -8.7, 0.35]]) w.lamp([x, 2.6, z], { intensity: k, range: 6 });
    H.inCrack = p => p.x > -65 && p.x < 0 && p.z < -4; H.crackStop = new THREE.Vector3(-68.6, 0, -18.8);

    // ================= Sierpes again: the stretch of the doorways =================
    doorway(carve(2.4, 9.8, 5), 5, 'd1'); doorway(carve(-6.6, 23.5, 5), 5, 'd2'); shop(carve(0.6, 24.6, 7), 7, sombreros); doorway(carve(-1.3, 35.6, 5), 5, 'd3');
    for (const [z, l] of [[-1, 8], [17, 8], [41, 7]]) toldo(mid(z), z, l, 6, -7.5, 6.8);
    for (const [x, z, k] of [[-3.6, 2, 0.8], [1.2, 18.6, 0.8], [-8.2, 33, 0.8], [-3.6, 47, 0.7]]) farol(x, z, { intensity: k, color: 0xe8d090 });
    // its burrows, at both ends, and its flank across the street behind them
    H.s5 = { n: -13.5, s: 49.5, mid, span, inside: p => { const [a, b] = span(Math.max(-13, Math.min(49, p.z))); return p.x < a - 0.02 || p.x > b + 0.02; } };
    for (const [z, f] of [[H.s5.n, 0], [H.s5.s, 180]]) { const [a, b] = span(z), wd = b - a, L = local((a + b) / 2, z, f - 6), op = Math.min(5, wd - 0.8); L.add(U.arch({ span: op, h: 5.6, depth: 1.2, kind: 'round', mat: 'ladrillo', columns: false, alfiz: false }), 0, -0.3); for (const s of [-1, 1]) L.box('ladrillo', [1.4, 9, 3.2], s * (op / 2 + 0.6), 4.5, -1.9); L.box('ladrillo', [wd + 1.5, 3.4, 3.2], 0, 7.3, -1.9, { nav: false }); L.box('negro', [wd + 1, 8, 0.4], 0, 4, -3.4); }
    coil(-7.7, 56.6, -6.5, 7.4);
    w.point('s5N', mid(-12), -12); w.point('s5S', mid(48), 48);
    // the drain: a way through the wall and along behind the houses, to the ramp
    { const L = carve(-2.4, 41.3, 3.4); w.ground('ladrillo', -2.7, 39.9, 26.9, 42.7, 0.01); w.ground('ladrillo', 24.1, 30, 26.9, 41, 0.01); for (const s of [-1, 1]) L.box('ladrillo', [0.8, 6.8, 1.2], s * 1.45, 3.4, -0.6); L.box('ladrillo', [3.6, 3.8, 1.2], 0, 4.9, -0.6, { nav: false }); L.box('piedra', [2.4, 0.3, 0.3], 0, 3.0, 0.05, { collide: false });
      w.box('ladrillo', [26, 3.4, 0.5], [11, 1.5, 39.7]); w.box('ladrillo', [29, 3.4, 0.5], [12.6, 1.5, 42.9]); w.box('ladrillo', [0.5, 3.4, 9.4], [23.9, 1.5, 35.1]); w.box('ladrillo', [0.5, 3.4, 16], [27.1, 1.5, 35.1 + 0.2]); w.box('ladrillo', [29.5, 0.5, 3.8], [12.4, 3.3, 41.3], 0, { nav: false }); w.box('ladrillo', [3.8, 0.5, 11], [25.5, 3.3, 34.6], 0, { nav: false });
      w.lamp([9, 2.6, 41.3], { intensity: 0.45, range: 7 }); w.lamp([25.5, 2.6, 40.6], { intensity: 0.5, range: 7 }); const [ex, ez] = L.at(0, -1.7), [ox, oz] = L.at(0, 1.9); w.point('exit5', ex, ez, null, 90); w.point('exit5Out', ox, oz, null, 90); }
''')
i=find("// ================= the brick sewer of the legend"); j=find("// ================= the ring =================")
sew='\n'.join(L[i:j])
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a,s.count(a)); return s.replace(a,b)
sew=rep(sew,"w.ground(brick, 23.8, 27.6, 27, 30.4, 0.01);","w.ground(brick, 23.9, 27.5, 27, 30.5, 0.01); w.box(brick, [0.6, 3.4, 4], [23.7, 1.5, 29]); w.box(brick, [3.4, 3.4, 0.6], [25.3, 1.5, 27.3]); w.box(brick, [3.8, 0.5, 3.6], [25.5, 3.3, 29], 0, { nav: false });")
sew=rep(sew,"for (const s of [-1, 1]) w.box(brick, [13.4, 7.2, 0.6], [31, 0.1, 29 + s * 1.5]);","w.box(brick, [13.4, 7.2, 0.6], [31, 0.1, 27.5]); w.box(brick, [10.6, 7.2, 0.6], [32.4, 0.1, 30.5]);")
sew=rep(sew,"w.ground(brick, 35.8, -36.4, 39.4, -26.4);","w.ground(brick, 35.8, -40.6, 39.4, -26.4);")
sew=rep(sew,"w.box(brick, [0.6, 4.4, 13.6], [35.6, 1.8, -29.8]); w.box(brick, [0.6, 4.4, 9.4], [39.4, 1.8, -31.6]); w.box(brick, [4.4, 0.5, 10], [37.5, 3.4, -31.4], 0, { nav: false });","w.box(brick, [0.6, 4.4, 17.2], [35.5, 1.8, -31.6]); w.box(brick, [0.6, 4.4, 12.6], [39.5, 1.8, -33.2]); w.box(brick, [4.6, 0.5, 13.6], [37.5, 3.4, -33.2], 0, { nav: false }); for (const s of [-1, 1]) w.box(brick, [1, 7, 1.6], [37.5 + s * 2.1, 3.5, -39.3], -6); w.box(brick, [5, 3.4, 1.6], [37.5, 5.2, -39.3], -6, { nav: false });")
sew=rep(sew,"w.point('ringIn', 37.5, -34.5, null, 180);","w.point('ringIn', 37.5, -38.2, null, 180);")
out.append(sew)
hook=L[find("const hook = (x, z, rot, name)")]
out.append('''    // ================= the ring: Cerrajería, Sierpes, Rivero, Almirante Torralva =================
    for (const [x0, z0, x1, z1] of [[-2, -84, 7.4, -40], [7.3, -47, 42, -38], [7.3, -82, 42, -75], [31.4, -76, 42, -46]]) w.box('piedraHumeda', [x1 - x0, 0.04, z1 - z0], [(x0 + x1) / 2, -0.012, (z0 + z1) / 2], 0, { collide: false, shadow: false });
    const k2 = { k: 1.9, back: 1.8 };
    coil(2.8, -41.6, 198, 8.4, k2); coil(2.6, -83.4, 0, 10.4, k2);
    { const T = coil(-1.6, -66, 90, 7.4, { ...k2, live: true, back: 1.4, collide: false }); H.tail = { ...T, open: 0, size: [3.4, 9, 7], pos: [-2.8, 4.5, -66] }; }''')
out.append('    H.hookL = {};')
out.append(hook)
out.append('''    hook(40.2, -79.4, -90, 'hookN'); hook(40.4, -41, -90, 'hookS'); w.lamp([2.8, 5, -66], { color: TEAL, intensity: 0.8, range: 12 }); w.lamp([20, 5.4, -43], { color: TEAL, intensity: 0.45, range: 9 }); w.lamp([20, 5.4, -78.4], { color: TEAL, intensity: 0.45, range: 9 }); w.lamp([36, 4.6, -58], { color: TEAL, intensity: 0.4, range: 9 }); for (const [x, z] of [[14, -46.6], [33.2, -54], [24, -75.8]]) farol(x, z, { intensity: 0.6 });
    for (const [n, x, z] of [['nest', 2.8, -66], ['ringS', 20, -43], ['ringE', 36, -58], ['ringNE', 35, -78], ['ringN', 20, -78.4], ['ringNW', 2.4, -78], ['ringSW', 4.6, -45.6], ['tailDoor', 0.4, -66]]) w.point(n, x, z);
    H.lure = { N: [[2.6, 0, -77], [10, 0, -78.5], [22, 0, -78.4], [34.2, 0, -78]], S: [[3.6, 0, -49], [6.5, 0, -45.2], [20, 0, -43.2], [34.6, 0, -41.8]], E: [[36, 0, -60]], home: [2.8, 0, -66], nest: [[1.6, 1.2, -93], [1, 1.2, -80], [0.7, 1.2, -58.5], [2.6, 1.2, -54.6], [5, 1.2, -57.5], [4.9, 1.2, -71], [3.1, 1.2, -74], [2.6, 1.2, -66]] };
    // the cross of the locksmiths, that stood where Cerrajería leaves Sierpes
    { const L = local(7.9, -46.4, 40), v = (x, y, h) => L.box('hierro', [0.05, h, 0.05], x, y, 0, { collide: false }), h = (x, y, l) => L.box('hierro', [l, 0.05, 0.05], x, y, 0, { collide: false }); L.box('piedra', [0.8, 0.5, 0.8], 0, 0.25, 0); L.box('piedra', [0.5, 0.7, 0.5], 0, 0.85, 0); for (const s of [-1, 1]) { v(s * 0.11, 2.3, 2.2); for (const y of [2.72, 2.94]) h(s * 0.4, y, 0.6); for (const [x, y] of [[0.7, 2.83], [0.25, 3.15], [0.25, 2.5], [0.25, 1.8]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 5, 14), M.hierro), g = G(); r.position.set(s * x, y, 0); g.add(r); L.add(g, 0, 0); } } for (let i = 0; i < 5; i++) h(0, 1.35 + i * 0.42, 0.22); }

    // ================= the hoard, behind the west side of Sierpes =================
    carve(-1.3, -66, 7.6);''')
i=find("const C = { x: -22, z: -53"); j=find("// ================= vault, extras")
ho='\n'.join(L[i:j])
ho=rep(ho,"const C = { x: -22, z: -53, R: 19.6 };","const C = { x: -29, z: -66, R: 19.6 };")
ho=rep(ho,"w.ground('piedraHumeda', -2, -56, 7, -50); for (const s of [-1, 1]) w.box('piedraHumeda', [8.4, 8, 1], [2.6, 4, -53 + s * 3.4]);","w.ground('piedraHumeda', -9, -69, -0.6, -63); for (const s of [-1, 1]) w.box('piedraHumeda', [8.4, 8, 1], [-4.9, 4, -66 + s * 3.4]);")
ho=rep(ho,"for (const s of [-1, 1]) w.box(brick, [1.6, 11, 2.2], [-2.4, 5.5, -53 + s * 3.9]); w.box(brick, [1.6, 3, 9.8], [-2.4, 9.6, -53], 0, { nav: false });","for (const s of [-1, 1]) w.box(brick, [1.6, 11, 2.2], [-9.4, 5.5, -66 + s * 3.9]); w.box(brick, [1.6, 3, 9.8], [-9.4, 9.6, -66], 0, { nav: false });")
ho=rep(ho,L[find("H.restos = (() =>")],rest)
ho=rep(ho,"w.point('umbral', 1.5, -53, null, -90); w.point('hoardIn', -4.6, -53, null, -90); w.point('ask', -8.2, -53, null, -90); w.point('madAsk', -7.2, -55, null, -80);","w.point('umbral', -5.5, -66, null, -90); w.point('hoardIn', -11.6, -66, null, -90); w.point('ask', -15.2, -66, null, -90); w.point('madAsk', -14.2, -68, null, -80);")
ho=rep(ho,"w.point('camHoard', -5.6, -49.8, 2.3); w.point('camWide', -5.4, -46.4, 6.2);","w.point('camHoard', -12.6, -62.8, 2.3); w.point('camWide', -12.4, -59.4, 6.2);")
out.append(ho)
out.append('''    // ================= the real houses, and between them coils =================
    const gone = f => f[2] < -17 && f[2] > -38.6 && f[1] < 7 && f[1] > -15 || f[2] < -38 && f[2] > -42 && f[1] < 2 || f[2] < -83.2 || (f[2] > 50 && f[2] < 56.4 && f[1] > -11.2 && f[1] < -2.5);      // what no one can see
    let since = 0, metres = 0; const rest = [], near = (f, l) => l.some(([x, z, r]) => Math.hypot(f[1] - x, f[2] - z) < r), square = [[4, 147, 15]];
    for (const f of fronts) {
      const [kind, x, z, W, yaw, d] = f; if (gone(f)) continue;
      if ((kind === 'end' || kind === 'yard') && W > 1.9) {
        if (near(f, square)) { const n = Math.max(1, Math.round(W / 5.6)), [ux, uz] = axes(f); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * W - W / 2; rest.push(['house', x + ux * t, z + uz * t, W / n, yaw, 5, 2 + (i + (x | 0)) % 2, f[7] + i * 13]); } }
        else if (W > 3.3) coil(x, z, yaw, W + 0.7); else rest.push(f); continue; }
      since += W; if (kind === 'house' && !f.keep && W > 3.8 && d >= 3.5 && since > 17 && metres < 120 && !near(f, square)) { since = 0; metres += W; (H.breath.length < 14 && f[7] % 2 ? breathe : coil)(x, z, yaw, W); continue; }
      rest.push(f);
    }
    buildReal(w, { ...map, fronts: rest, buildings: [], signs: map.signs.filter(s => !(s[2] > -39 && s[2] < -20) && s[0] !== 'Calle Rioja') }, { lit: 0.22, styles: ['feria', 'feria', 'santacruz', 'triana'], hero: [[4, 147, 16], [-16, 137, 9], [-14, 94, 10], [-10, 60, 8]], detail: 520 });

    // ================= vault, extras =================
    vault(w, -92, -100, 74, 166, { y: 23, seed: 12, grates: 9 });
    for (const [x, z, y] of [[5, 148, 20], [-15, 97, 20], [-75, 60, 20], [-73, 6, 20], [-1.6, 13, 20], [5, -45, 20], [-29, -53, 21], [-40, -73, 21]]) w.shaft([x, y, z]);
    w.pickup('tile', -81.6, 41.3, null, { codex: 'tile_toldos', n: 1 }); w.pickup('tile', ...pol(180, 10.4), null, { codex: 'tile_yamur', n: 2 });
    for (const [x, z] of [[13.4, 145.2], [-23.4, 128.8], [-27.2, 53.4], [-43.6, 66.6], [8.4, 4.8], [40.6, -64.6], [29.2, -39.8], pol(108, 13.4), pol(250, 14)]) w.pickup('duende', x, z);
    w.pickup('duende', 53.5, 18, Y); for (const [x, z] of [[-1.8, 143.2], S.at(-1.8, 52), S.at(-1.6, 11)]) w.pickup('orange', x, z);
    S.point('start', 0.4, 83, null, 180); S.point('camStart', 1.6, 86.2, 2.3);
  },
};
''')
out+=L[find("/** The block of ice"):]
open('js/districts/sierpes.js','w',encoding='utf8').write('\n'.join(out))
