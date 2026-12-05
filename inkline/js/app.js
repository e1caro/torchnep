/* Inkline app: tabs, the zooming writing view, pen input, practice feedback, styling and saving. */
(function () {
  'use strict';
  const T = window.InklineInk, X = window.InklineExport;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const KEY = 'inkline.v1';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const LEVELS = {
    new: { tab: 'practice', drill: 'downstrokes', stepBack: 3, feedback: true },
    some: { tab: 'practice', drill: 'word', stepBack: 3, feedback: true },
    lots: { tab: 'write', drill: 'lines', stepBack: 0, feedback: false },
  };
  const INKS = ['#1d1d1f', '#0066cc', '#8e1b1b', '#1f5f45', '#5b2a86', '#b8860b', '#ffffff'];
  const PAPERS = ['#ffffff', '#f5efe3', '#d9c29a', '#f6e1e3', '#dfe9f5', '#1d1d1f', '#000000', 'transparent'];

  function freshDoc(script) { return { g: { script, size: 'm' }, strokes: [], past: [], future: [], focus: { row: 0, x: 80 }, view: 'close' }; }

  let S = {
    level: null, canvas: 'practice', tab: 'practice', drill: 'downstrokes', word: 'minimum',
    stepBack: 3, feedback: true, guides: true, zoom: 1,
    pen: { k: 'broad', a: 40, ws: 1 },
    style: { ink: '#1d1d1f', ink2: '#0066cc', paper: '#ffffff', fx: 'plain', grain: false, fmt: 'post', layout: 'fit', guides: false },
  };
  const docs = { practice: freshDoc('italic'), write: freshDoc('italic') };

  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (d) {
      S = Object.assign(S, d.S, { pen: Object.assign(S.pen, d.S && d.S.pen), style: Object.assign(S.style, d.S && d.S.style) });
      for (const k of ['practice', 'write']) if (d.docs && d.docs[k]) Object.assign(docs[k], d.docs[k], { past: [], future: [] });
    }
  } catch (e) { /* a broken save starts fresh */ }

  let saveTimer;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const pack = d => ({
        g: d.g, focus: d.focus, view: d.view,
        strokes: d.strokes.map(st => ({ k: st.k, a: st.a, w: +st.w.toFixed(2), h: st.h, pr: st.pr ? 1 : 0,
          pts: st.pts.map((v, i) => (i % 4 === 3 ? Math.round(v) : i % 4 === 2 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10)),
          m: st.m ? st.m.map(v => +v.toFixed(4)) : undefined, o: st.o, ln: st.ln })),
      });
      try { localStorage.setItem(KEY, JSON.stringify({ S, docs: { practice: pack(docs.practice), write: pack(docs.write) } })); }
      catch (e) { toast('Storage is full. Share your page, then clear it.'); }
    }, 400);
  }

  const doc = () => docs[S.canvas];
  let layoutKey = '', layoutVal = null;
  function lay() {
    const g = doc().g, k = g.script + g.size;
    if (k !== layoutKey) { layoutKey = k; layoutVal = T.layout(g); }
    return layoutVal;
  }
  let ver = 0; // bumps whenever what the page shows changes
  const changed = () => { ver++; redraw(); save(); };

  /* ---------- elements ---------- */
  const stage = $('#stage'), cv = $('#cv'), ctx = cv.getContext('2d');
  const fb = $('#feedback');
  let vw = 1, vh = 1, dpr = 1;

  /* ---------- camera: centre (cx, cy) in page units and scale s (screen px per page unit) ---------- */
  const cam = { cx: 540, cy: 300, s: 1 }, tgt = { cx: 540, cy: 300, s: 1 };
  // Sideways the stage is short and wide: letters take a bigger share of the height, and more of the line shows.
  const baseXh = () => clamp(vh * (vw > vh * 1.3 ? 0.16 : 0.13), 52, 120);
  const closeScale = L => (baseXh() * S.zoom) / L.xh;
  const pageScale = L => Math.min(vw / L.W, vh / L.H) * 0.94;
  function setTgt(cx, cy, s, L) {
    const hw = vw / 2 / s, hh = vh / 2 / s;
    const minX = -40 + hw, maxX = L.W + 40 - hw, minY = -60 + hh, maxY = L.H + 60 - hh;
    tgt.cx = minX > maxX ? L.W / 2 : clamp(cx, minX, maxX);
    tgt.cy = minY > maxY ? L.H / 2 : clamp(cy, minY, maxY);
    tgt.s = s;
    kick();
  }
  function aimClose() {
    const L = lay(), d = doc(), s = closeScale(L), b = T.band(L, d.focus.row);
    d.view = 'close';
    setTgt(d.focus.x - vw * 0.28 / s + vw / 2 / s, (b.top + b.bottom) / 2 - vh * 0.4 / s + vh / 2 / s, s, L);
    syncChrome();
  }
  function aimPage() {
    const L = lay();
    doc().view = 'page';
    setTgt(L.W / 2, L.H / 2, pageScale(L), L);
    syncChrome();
  }
  const aim = () => (doc().view === 'page' ? aimPage() : aimClose());
  const toPage = (x, y) => ({ x: (x - vw / 2) / cam.s + cam.cx, y: (y - vh / 2) / cam.s + cam.cy });

  let raf = 0, last = 0, needDraw = true;
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function redraw() { needDraw = true; kick(); }
  function tick(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let moving = false;
    if (!pointers.size) {
      const ls = Math.log(cam.s), lt = Math.log(tgt.s);
      const far = Math.abs(lt - ls) > 1e-3 || Math.abs(tgt.cx - cam.cx) * cam.s > 0.3 || Math.abs(tgt.cy - cam.cy) * cam.s > 0.3;
      if (far && !reduceMotion) {
        const k = 1 - Math.exp(-dt * 8);
        cam.s = Math.exp(ls + (lt - ls) * k);
        cam.cx += (tgt.cx - cam.cx) * k;
        cam.cy += (tgt.cy - cam.cy) * k;
        moving = true;
      } else if (cam.s !== tgt.s || cam.cx !== tgt.cx || cam.cy !== tgt.cy) {
        Object.assign(cam, tgt); needDraw = true;
      }
    }
    if (moving || needDraw) { draw(); needDraw = false; }
    if (moving) kick();
  }

  /* ---------- drawing the writing view ---------- */
  const base = document.createElement('canvas'), bctx = base.getContext('2d');
  let baseKey = '';
  const editorPaper = () => (S.style.paper === 'transparent' ? '#ffffff' : S.style.paper);
  function guideCols() {
    const dark = X.luminance(editorPaper()) < 0.35, c = dark ? '#ffffff' : '#0066cc';
    return { strong: X.rgba(c, 0.42), mid: X.rgba(c, 0.3), soft: X.rgba(c, 0.18) };
  }
  function inkColor() {
    const ink = S.style.ink, paper = editorPaper();
    // never write invisibly: white ink on white paper shows dark in the editor
    if (Math.abs(X.luminance(ink) - X.luminance(paper)) < 0.15) return X.luminance(paper) > 0.5 ? '#1d1d1f' : '#ffffff';
    return ink;
  }
  const visibleOn = ink => (Math.abs(X.luminance(ink) - X.luminance(editorPaper())) < 0.15 ? null : ink);
  const wordFont = new Map();
  function drawGhost(c, L, y0, y1, px) {
    const d = S.drill;
    c.save();
    c.strokeStyle = X.luminance(editorPaper()) < 0.35 ? 'rgba(255,255,255,0.2)' : 'rgba(29,29,31,0.13)';
    c.fillStyle = c.strokeStyle;
    c.lineCap = c.lineJoin = 'round';
    if (d === 'word') {
      const key = L.sc.font + '|' + L.xh;
      let size = wordFont.get(key);
      if (!size) {
        c.font = L.sc.font;
        const m = c.measureText('x');
        size = (100 * L.xh) / Math.max(20, m.actualBoundingBoxAscent || 45);
        wordFont.set(key, size);
      }
      c.font = L.sc.font.replace('100px', size.toFixed(1) + 'px');
      for (let i = 0; i < L.rows; i++) {
        const b = T.band(L, i);
        if (b.bottom < y0 || b.top > y1) continue;
        c.fillText(S.word || 'minimum', L.ml + L.xh * 0.2, b.base);
      }
    } else {
      const rows = T.ghosts(L, d);
      c.lineWidth = Math.max(L.xh * 0.12, 3 * px);
      c.beginPath();
      rows.forEach((shapes, i) => {
        const b = T.band(L, i);
        if (b.bottom < y0 || b.top > y1) return;
        for (const p of shapes) { c.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); }
      });
      c.stroke();
    }
    c.restore();
  }
  function paintBase(L, d, s, ox, oy) {
    const c = bctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#e8e8ed';
    c.fillRect(0, 0, vw, vh);
    c.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    c.fillStyle = editorPaper();
    c.fillRect(0, 0, L.W, L.H);
    const y0 = -oy / s, y1 = (vh - oy) / s, x0 = -ox / s, x1 = (vw - ox) / s, px = 1 / s;
    if (S.guides) T.drawGuides(c, L, y0, y1, px, guideCols());
    if (S.canvas === 'practice') drawGhost(c, L, y0, y1, px);
    const ink = inkColor();
    for (const st of d.strokes) {
      const b = T.bbox(st);
      if (b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1) continue;
      c.fillStyle = c.strokeStyle = (st.o && st.o.ink && visibleOn(st.o.ink)) || ink;
      T.draw(c, st);
    }
  }
  function draw() {
    const L = lay(), d = doc(), s = cam.s, ox = vw / 2 - cam.cx * s, oy = vh / 2 - cam.cy * s;
    const key = [cam.cx, cam.cy, s, vw, vh, dpr, ver, S.canvas].join('|');
    if (key !== baseKey) {
      baseKey = key;
      if (base.width !== cv.width || base.height !== cv.height) { base.width = cv.width; base.height = cv.height; }
      paintBase(L, d, s, ox, oy);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(base, 0, 0);
    if (rub && rub.at) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.beginPath(); ctx.arc(rub.at.x, rub.at.y, RUB_R, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(29,29,31,0.55)'; ctx.stroke();
    }
    if (live && live.pts.length) {
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
      ctx.fillStyle = ctx.strokeStyle = inkColor();
      T.paint(ctx, T.shape(live, live.pts.length / 4, false));
      if (live.k === 'broad') { // the nib edge at the pen tip, so the angle is visible
        const p = live.pts, n = p.length - 4, a = live.a * Math.PI / 180;
        const hx = Math.cos(a) * live.w * 0.75, hy = -Math.sin(a) * live.w * 0.75;
        ctx.beginPath(); ctx.moveTo(p[n] - hx, p[n + 1] - hy); ctx.lineTo(p[n] + hx, p[n + 1] + hy);
        ctx.lineWidth = 2 / s; ctx.lineCap = 'round'; ctx.strokeStyle = '#0066cc'; ctx.stroke();
      }
    }
  }

  function resize() {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    vw = r.width; vh = r.height; dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    baseKey = '';
    aim(); Object.assign(cam, tgt);
    redraw();
  }
  new ResizeObserver(resize).observe(stage);

  /* ---------- pen input ---------- */
  const pointers = new Map();
  let live = null, gesture = null, press = null, penSeen = false, stepTimer = 0, followTimer = 0;

  const nibRatio = (k, sc) => (k === sc.pen ? sc.nib : T.PENS[k].nib);
  function local(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function canDraw(e) {
    if (e.pointerType === 'pen') return true;
    if (doc().view !== 'close') return false;
    return !(penSeen && e.pointerType === 'touch'); // with a stylus, fingers move the page instead
  }

  function startStroke(e, p) {
    const L = lay(), q = toPage(p.x, p.y);
    live = { id: e.pointerId, k: S.pen.k, a: S.pen.a, w: L.xh * nibRatio(S.pen.k, L.sc) * S.pen.ws, h: L.xh,
      pr: e.pointerType === 'pen', pts: [], t0: e.timeStamp, sx: q.x, sy: q.y, born: performance.now() };
    pushPt(q.x, q.y, e);
    hideFeedback();
  }
  function pushPt(x, y, e) {
    const p = live.pts, n = p.length;
    live.sx += (x - live.sx) * 0.6; live.sy += (y - live.sy) * 0.6;
    if (n && Math.hypot(live.sx - p[n - 4], live.sy - p[n - 3]) < 0.5 / cam.s) return;
    const f = live.pr ? clamp(e.pressure || 0.5, 0.05, 1) : 1;
    p.push(live.sx, live.sy, f, Math.max(n ? p[n - 1] : 0, e.timeStamp - live.t0));
  }
  function finishStroke(e) {
    const st = live; live = null;
    if (!st) return;
    const p = st.pts;
    if (e) { const q = toPage(local(e).x, local(e).y); if (Math.hypot(q.x - p[p.length - 4], q.y - p[p.length - 3]) > 0.3 / cam.s) p.push(q.x, q.y, p[p.length - 2], Math.max(p[p.length - 1], e.timeStamp - st.t0)); }
    if (p.length === 4) { // a tap leaves a dot: one short pull down the slant
      const dy = st.h * 0.07;
      p.push(p[0] - T.lean(dy, lay().sc.slant), p[1] + dy, p[2], p[3] + 60);
    }
    delete st.id; delete st.t0; delete st.sx; delete st.sy; delete st.born;
    const d = doc();
    remember(d); d.strokes.push(st);
    changed(); syncChrome();
    if (S.canvas === 'practice' && S.feedback) judge(st);
    follow(st);
    armStepBack();
  }

  function startGesture() {
    const [a, b] = [...pointers.values()];
    gesture = { d0: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, c0: { ...cam } };
  }
  function moveGesture() {
    const [a, b] = [...pointers.values()], L = lay();
    const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, g = gesture;
    const s = clamp(g.c0.s * d / g.d0, pageScale(L) * 0.8, 8);
    const px = (g.m0.x - vw / 2) / g.c0.s + g.c0.cx, py = (g.m0.y - vh / 2) / g.c0.s + g.c0.cy;
    cam.s = s; cam.cx = px - (m.x - vw / 2) / s; cam.cy = py - (m.y - vh / 2) / s;
    Object.assign(tgt, cam);
    redraw();
  }
  function endGesture() {
    gesture = null;
    const L = lay(), d = doc();
    if (cam.s < pageScale(L) * 1.35) { aimPage(); return; }
    S.zoom = clamp((cam.s * L.xh) / baseXh(), 0.5, 3);
    const q = toPage(vw * 0.28, vh * 0.4);
    d.focus = { row: T.rowAt(L, q.y), x: clamp(q.x, 0, L.W) };
    d.view = 'close';
    setTgt(cam.cx, cam.cy, cam.s, L);
    syncChrome(); save();
  }

  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (_) { /* synthetic events */ }
    const p = local(e);
    pointers.set(e.pointerId, p);
    if (e.pointerType === 'pen') penSeen = true;
    clearTimeout(stepTimer); clearTimeout(followTimer);
    Object.assign(tgt, cam); // a finger on the glass stops the camera
    if (pointers.size === 2) {
      if (live) {
        if (performance.now() - live.born < 260 || live.pts.length < 16) live = null; // the first finger of a pinch
        else finishStroke(null);
      }
      press = null;
      if (rub) endRub();
      startGesture(); redraw();
      return;
    }
    if (pointers.size > 2) return;
    if (canDraw(e) && (S.eraser || (e.buttons & 32))) startRub(e, p);
    else if (canDraw(e)) startStroke(e, p);
    else press = { id: e.pointerId, x: p.x, y: p.y, t: performance.now(), moved: false, last: p };
    redraw();
  });
  cv.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    const p = local(e);
    pointers.set(e.pointerId, p);
    if (gesture && pointers.size >= 2) { moveGesture(); return; }
    if (rub && rub.id === e.pointerId) { moveRub(p); return; }
    if (live && live.id === e.pointerId) {
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      const r = cv.getBoundingClientRect();
      for (const ev of (evs.length ? evs : [e])) { const q = toPage(ev.clientX - r.left, ev.clientY - r.top); pushPt(q.x, q.y, ev); }
      redraw();
    } else if (press && press.id === e.pointerId) {
      if (!press.moved && Math.hypot(p.x - press.x, p.y - press.y) > 8) press.moved = true;
      if (press.moved) {
        cam.cx -= (p.x - press.last.x) / cam.s; cam.cy -= (p.y - press.last.y) / cam.s;
        Object.assign(tgt, cam); redraw();
      }
      press.last = p;
    }
  });
  function up(e, cancel) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (gesture) { if (pointers.size < 2) { endGesture(); press = null; } return; }
    if (rub && rub.id === e.pointerId) { endRub(); return; }
    if (live && live.id === e.pointerId) {
      if (cancel && live.pts.length < 8) { live = null; redraw(); } else finishStroke(cancel ? null : e);
      return;
    }
    if (press && press.id === e.pointerId) {
      const tap = !press.moved && performance.now() - press.t < 500;
      if (tap && doc().view === 'page') { // tap the page to write there
        const L = lay(), q = toPage(press.x, press.y);
        doc().focus = { row: T.rowAt(L, q.y), x: clamp(q.x, L.ml * 0.5, L.W - L.mr) };
        aimClose(); save();
      } else if (press.moved) { setTgt(cam.cx, cam.cy, cam.s, lay()); }
      press = null;
    }
    kick();
  }
  cv.addEventListener('pointerup', e => up(e, false));
  cv.addEventListener('pointercancel', e => up(e, true));
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    const L = lay(), p = local(e);
    if (e.ctrlKey) {
      const q = toPage(p.x, p.y), s = clamp(cam.s * Math.exp(-e.deltaY * 0.01), pageScale(L) * 0.8, 8);
      cam.s = s; cam.cx = q.x - (p.x - vw / 2) / s; cam.cy = q.y - (p.y - vh / 2) / s;
    } else { cam.cx += e.deltaX / cam.s; cam.cy += e.deltaY / cam.s; }
    Object.assign(tgt, cam); redraw();
    clearTimeout(followTimer);
    followTimer = setTimeout(() => { pointers.clear(); endGesture(); }, 250);
  }, { passive: false });

  /* After a stroke near the right edge, slide along the line; after a pause, step back to see the page. */
  function follow(st) {
    const d = doc();
    if (d.view !== 'close') return;
    const L = lay(), b = T.bbox(st), cy = (b[1] + b[3]) / 2;
    const row = T.rowAt(L, cy), right = b[2] - st.w * 0.7;
    const sx = (right - cam.cx) * cam.s + vw / 2;
    const rowChanged = row !== d.focus.row;
    d.focus.row = row;
    if (right > L.W - L.mr - L.xh * 0.4) { $('#nextLine').classList.add('nudge'); }
    if (sx > vw * 0.68 || rowChanged) {
      if (sx > vw * 0.68) d.focus.x = Math.min(right + L.xh * 0.2, L.W - L.mr);
      followTimer = setTimeout(() => { if (!pointers.size) aimClose(); }, 380);
    }
  }
  function armStepBack() {
    clearTimeout(stepTimer);
    if (!S.stepBack || doc().view !== 'close') return;
    stepTimer = setTimeout(() => { if (!pointers.size && !live) aimPage(); }, S.stepBack * 1000);
  }
  function nextLine() {
    const d = doc(), L = lay();
    $('#nextLine').classList.remove('nudge');
    if (d.focus.row >= L.rows - 1) { toast('That was the last line. Share the page or clear it.'); return; }
    d.focus = { row: d.focus.row + 1, x: L.ml };
    aimClose(); save();
  }

  /* ---------- practice feedback ---------- */
  const recent = [], pageLog = []; // last strokes for the live summary; every judged stroke on this page for Finish
  function judge(st) {
    const L = lay(), p = st.pts, n = p.length / 4;
    let minY = Infinity, maxY = -Infinity, sx = 0, sy = 0;
    for (let i = 0; i < n; i++) { const y = p[i * 4 + 1]; minY = Math.min(minY, y); maxY = Math.max(maxY, y); sx += p[i * 4]; sy += y; }
    if (maxY - minY < L.xh * 0.4) return; // dots and crossbars are not judged
    const b = T.band(L, T.rowAt(L, sy / n)), tol = L.xh * 0.16;
    const chips = [];

    // slant of the longest downward run
    let best = null, i0 = 0;
    for (let i = 1; i <= n; i++) {
      const goingDown = i < n && p[i * 4 + 1] - p[i * 4 - 3] > -0.3;
      if (!goingDown) {
        const dy = p[(i - 1) * 4 + 1] - p[i0 * 4 + 1];
        if (!best || dy > best.dy) best = { dy, dx: p[(i - 1) * 4] - p[i0 * 4] };
        i0 = i;
      }
    }
    const aimSl = L.sc.slant;
    let slantOk = null;
    if (best && best.dy > L.xh * 0.45 && aimSl) {
      const ang = Math.round(Math.atan2(best.dy, -best.dx) * 180 / Math.PI), diff = ang - aimSl;
      slantOk = Math.abs(diff) <= 4;
      chips.push(slantOk ? { ok: true, t: `Slant ${ang}°` } : { t: `Slant ${ang}°, aim ${aimSl}°: ${diff < 0 ? 'stand it up' : 'lean it more'}` });
    }
    // does it start and end on the lines?
    const near = (y, ys) => ys.some(v => Math.abs(y - v) <= tol);
    const topOk = near(minY, [b.top, b.waist]), botOk = near(maxY, [b.base, b.bottom]);
    if (topOk && botOk) chips.push({ ok: true, t: 'On the lines' });
    else if (!botOk) chips.push({ t: maxY < b.base ? 'Stops short of the baseline' : 'Runs past the baseline' });
    else chips.push({ t: minY > b.waist ? 'Start at the top line' : 'Goes above the top line' });
    // tracing accuracy
    let traced = null;
    const g = S.drill !== 'word' && S.drill !== 'lines' && T.ghosts(L, S.drill)[b.i];
    if (g && g.length) {
      let hit = 0;
      for (let i = 0; i < n; i++) {
        const x = p[i * 4], y = p[i * 4 + 1];
        let found = false;
        for (const q of g) {
          for (let k = 0; k < q.length - 2 && !found; k += 2) if (segDist(x, y, q[k], q[k + 1], q[k + 2], q[k + 3]) <= L.xh * 0.2) found = true;
          if (found) break;
        }
        if (found) hit++;
      }
      traced = Math.round((hit / n) * 100);
      chips.push(traced >= 80 ? { ok: true, t: `On the guide ${traced}%` } : { t: `On the guide ${traced}%` });
    }
    recent.push({ slantOk, lines: topOk && botOk, traced });
    pageLog.push(recent[recent.length - 1]);
    if (recent.length > 12) recent.shift();
    showFeedback(chips);
  }
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }
  let fbTimer = 0;
  function showFeedback(chips) {
    fb.replaceChildren(...chips.map(c => {
      const s = document.createElement('span');
      s.className = 'chip' + (c.ok ? ' ok' : '');
      s.textContent = (c.ok ? '✓ ' : '') + c.t;
      return s;
    }));
    fb.classList.add('show');
    clearTimeout(fbTimer);
    fbTimer = setTimeout(showSummary, 2600);
  }
  function showSummary() {
    if (S.canvas !== 'practice' || !recent.length || !S.feedback) { hideFeedback(); return; }
    const n = recent.length, lines = recent.filter(r => r.lines).length;
    const sl = recent.filter(r => r.slantOk !== null), slOk = sl.filter(r => r.slantOk).length;
    const parts = [`Last ${n}: on the lines ${lines}/${n}`];
    if (sl.length) parts.push(`slant ${slOk}/${sl.length}`);
    showHint(parts.join(' · '));
  }
  function showHint(text) {
    const s = document.createElement('span');
    s.className = 'chip quiet'; s.textContent = text;
    fb.replaceChildren(s); fb.classList.add('show');
    clearTimeout(fbTimer);
  }
  function hideFeedback() { fb.classList.remove('show'); clearTimeout(fbTimer); }

  /* ---------- chrome: tabs, top bar, sheets ---------- */
  function syncChrome() {
    const d = doc(), L = lay(), styleTab = S.tab === 'style';
    $$('.tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === S.tab ? 'page' : 'false'));
    $('#writeView').hidden = styleTab;
    $('#styleView').hidden = !styleTab;
    $('#topTitle').textContent = S.canvas === 'practice' ? (T.DRILLS.find(x => x.id === S.drill) || T.DRILLS[0]).name : L.sc.name;
    $('#penLabel').textContent = penSummary();
    const page = d.view === 'page';
    $('#zoomBtn').setAttribute('aria-label', page ? 'Zoom in to write' : 'See the whole page');
    $('#zoomBtn').classList.toggle('page', page);
    $('#zoomTxt').textContent = page ? 'Write' : 'Page';
    $('#nextLine').hidden = page;
    $('#pageHint').hidden = !page;
    $('#undo').disabled = !d.past.length;
    $('#redo').disabled = !d.future.length;
  }
  function penSummary() {
    const p = S.pen;
    return T.PENS[p.k].short + (p.k === 'broad' ? ` ${p.a}°` : '');
  }

  function setTab(tab) {
    if (tab !== 'style') {
      if (tab !== S.canvas) { live = null; S.canvas = tab; layoutKey = ''; baseKey = ''; recent.length = 0; pageLog.length = 0; sel.clear(); hist.length = 0; fut.length = 0; hideFeedback(); }
    }
    S.tab = tab;
    syncChrome(); save();
    if (tab === 'style') { renderPreview(); return; }
    resize();
    introHint();
  }
  function introHint() {
    if (S.canvas === 'practice') {
      const dr = T.DRILLS.find(x => x.id === S.drill) || T.DRILLS[0];
      showHint(dr.hint);
      fbTimer = setTimeout(hideFeedback, 5000);
    } else hideFeedback();
  }
  $$('.tabs button').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));

  let openSheet = null;
  function sheet(id) {
    closeSheet();
    openSheet = $('#' + id);
    openSheet.hidden = false;
    openSheet.style.transform = '';
    openSheet.scrollTop = 0;
    $('#scrim').hidden = false;
    requestAnimationFrame(() => { openSheet.classList.add('open'); $('#scrim').classList.add('open'); });
  }
  function closeSheet() {
    if (!openSheet) return;
    const s = openSheet; openSheet = null;
    s.classList.remove('open'); $('#scrim').classList.remove('open');
    setTimeout(() => { if (openSheet !== s) { s.hidden = true; if (!openSheet) $('#scrim').hidden = true; } }, 260);
  }
  $('#scrim').addEventListener('click', () => { if (!$('#onboard').classList.contains('open')) closeSheet(); });
  $$('[data-close]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); closeSheet(); }));
  addEventListener('keydown', e => { if (e.key === 'Escape' && openSheet && openSheet.id !== 'onboard') closeSheet(); });
  /* Android app: the back button closes the open sheet first, then sends the app to the background. */
  const nativeApp = X.isNative() && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (nativeApp) nativeApp.addListener('backButton', () => {
    if (openSheet) { if (openSheet.id !== 'onboard') closeSheet(); }
    else nativeApp.minimizeApp();
  });
  /* Drag a sheet down by its header to dismiss it. */
  $$('.sheet-head').forEach(h => {
    let drag = null;
    h.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      const s = h.closest('.sheet');
      if (s.id === 'onboard') return;
      drag = { s, y: e.clientY, dy: 0, t: performance.now() };
      s.classList.add('dragging');
      try { h.setPointerCapture(e.pointerId); } catch (_) { /* synthetic pointers */ }
    });
    h.addEventListener('pointermove', e => {
      if (!drag) return;
      drag.dy = Math.max(0, e.clientY - drag.y);
      drag.s.style.transform = `translateY(${drag.dy}px)`;
    });
    const end = () => {
      if (!drag) return;
      const { s, dy, t } = drag; drag = null;
      s.classList.remove('dragging');
      const fast = dy / Math.max(1, performance.now() - t) > 0.5;
      if (dy > 90 || (fast && dy > 24)) { s.style.transform = 'translateY(100%)'; closeSheet(); }
      else s.style.transform = '';
    };
    h.addEventListener('pointerup', end);
    h.addEventListener('pointercancel', end);
  });

  let toastTimer;
  function toast(t) {
    const el = $('#toast');
    el.textContent = t; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function seg(el, value, onPick) {
    $$('button', el).forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.v === String(value)));
      b.onclick = () => { onPick(b.dataset.v); seg(el, b.dataset.v, onPick); };
    });
  }

  /* top bar */
  $('#undo').addEventListener('click', undo);
  $('#redo').addEventListener('click', redo);
  /* Write and Practice undo: each change (a stroke, an erase, a cleared page) keeps the stroke list from before it. */
  function remember(d) { d.past.push(d.strokes.slice()); if (d.past.length > 300) d.past.shift(); d.future = []; }
  function undo() {
    const d = doc();
    if (!d.past.length) return;
    d.future.push(d.strokes); d.strokes = d.past.pop();
    changed(); syncChrome();
  }
  function redo() {
    const d = doc();
    if (!d.future.length) return;
    d.past.push(d.strokes); d.strokes = d.future.pop();
    changed(); syncChrome();
  }
  addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || S.tab === 'style') return;
    e.preventDefault(); e.shiftKey ? redo() : undo();
  });
  $('#topTitle').parentElement.addEventListener('click', () => (S.canvas === 'practice' ? openDrills() : openPen()));
  $('#penBtn').addEventListener('click', () => { if (S.eraser) setEraser(false); openPen(); });
  $('#moreBtn').addEventListener('click', openMore);
  $('#zoomBtn').addEventListener('click', () => { clearTimeout(stepTimer); doc().view === 'page' ? aimClose() : aimPage(); save(); });
  $('#nextLine').addEventListener('click', nextLine);

  /* ---------- eraser ----------
   * Rubs out the part of a stroke under the circle (or whole strokes, set in Settings). The pieces either side
   * stay as strokes of their own. A stylus's eraser end works too. One rub is one undo step. */
  const RUB_R = 16; // screen pixels
  let rub = null;
  function startRub(e, p) {
    rub = { id: e.pointerId, before: doc().strokes, last: toPage(p.x, p.y), at: p };
    hideFeedback();
    rubAt(rub.last);
    redraw();
  }
  function rubAt(q) {
    const d = doc(), out = T.erase(d.strokes, q.x, q.y, RUB_R / cam.s, S.eraseMode === 'whole');
    if (out !== d.strokes) { d.strokes = out; ver++; }
  }
  function moveRub(p) {
    const q = toPage(p.x, p.y), from = rub.last, r = RUB_R / cam.s;
    const n = Math.max(1, Math.ceil(Math.hypot(q.x - from.x, q.y - from.y) / (r * 0.5)));
    for (let j = 1; j <= n; j++) rubAt({ x: from.x + (q.x - from.x) * j / n, y: from.y + (q.y - from.y) * j / n });
    rub.last = q; rub.at = p;
    redraw();
  }
  function endRub() {
    const d = doc(), r = rub;
    rub = null;
    if (d.strokes !== r.before) { d.past.push(r.before); if (d.past.length > 300) d.past.shift(); d.future = []; changed(); }
    syncChrome(); redraw();
  }
  function setEraser(on) {
    S.eraser = on;
    $('#eraserBtn').setAttribute('aria-pressed', String(on));
    $('#eraserBtn').setAttribute('aria-label', on ? 'Eraser on. Tap to write again' : 'Eraser');
    save();
  }
  $('#eraserBtn').addEventListener('click', () => {
    setEraser(!S.eraser);
    if (S.eraser && doc().view === 'page' && !penSeen) aimClose();
    toast(S.eraser ? (S.eraseMode === 'whole' ? 'Eraser on: removes whole strokes' : 'Eraser on: rubs out what you touch') : 'Pen on');
  });

  /* drills sheet */
  function openDrills() {
    const list = $('#drillList');
    list.replaceChildren(...T.DRILLS.map(dr => {
      const b = document.createElement('button');
      b.className = 'row-item'; b.setAttribute('aria-pressed', String(dr.id === S.drill));
      b.innerHTML = '<span class="ri-title"></span><span class="ri-sub"></span>';
      b.firstChild.textContent = dr.name; b.lastChild.textContent = dr.hint;
      b.onclick = () => { S.drill = dr.id; recent.length = 0; baseKey = ''; changed(); syncChrome(); openDrills(); introHint(); };
      return b;
    }));
    $('#wordRow').hidden = S.drill !== 'word';
    $('#wordInput').value = S.word;
    if (!openSheet || openSheet.id !== 'drillSheet') sheet('drillSheet');
  }
  $('#wordInput').addEventListener('input', e => { S.word = e.target.value.slice(0, 24); baseKey = ''; changed(); });

  /* pen sheet */
  function openPen() {
    const d = doc();
    const list = $('#scriptList');
    list.replaceChildren(...Object.entries(T.SCRIPTS).map(([id, sc]) => {
      const b = document.createElement('button');
      b.className = 'row-item'; b.setAttribute('aria-pressed', String(id === d.g.script));
      b.innerHTML = '<span class="ri-title"></span><span class="ri-sub"></span>';
      b.firstChild.textContent = sc.name; b.lastChild.textContent = sc.about;
      b.onclick = () => {
        d.g.script = id; layoutKey = ''; S.pen = { k: sc.pen, a: sc.angle || S.pen.a, ws: 1 };
        changed(); aim(); syncChrome(); openPen();
      };
      return b;
    }));
    seg($('#penSeg'), S.pen.k, v => { S.pen.k = v; penChanged(); });
    seg($('#sizeSeg'), d.g.size, v => { d.g.size = v; layoutKey = ''; changed(); aim(); });
    $('#angle').value = S.pen.a; $('#angleVal').textContent = S.pen.a + '°';
    $('#angleRow').hidden = S.pen.k !== 'broad';
    $('#width').value = Math.round(S.pen.ws * 100); $('#widthVal').textContent = Math.round(S.pen.ws * 100) + '%';
    $('#guidesSw').checked = S.guides;
    drawPenSample();
    if (!openSheet || openSheet.id !== 'penSheet') sheet('penSheet');
  }
  function penChanged() {
    $('#angleRow').hidden = S.pen.k !== 'broad';
    $('#angleVal').textContent = S.pen.a + '°';
    $('#widthVal').textContent = Math.round(S.pen.ws * 100) + '%';
    drawPenSample(); syncChrome(); save();
  }
  $('#angle').addEventListener('input', e => { S.pen.a = +e.target.value; penChanged(); });
  $('#width').addEventListener('input', e => { S.pen.ws = +e.target.value / 100; penChanged(); });
  $('#guidesSw').addEventListener('change', e => { S.guides = e.target.checked; changed(); });
  function drawPenSample() {
    const c = $('#penSample'), r = c.getBoundingClientRect(), k = Math.min(3, devicePixelRatio || 1);
    c.width = Math.round(r.width * k) || 600; c.height = Math.round(r.height * k) || 160;
    const g = c.getContext('2d'), W = c.width / k, H = c.height / k, xh = H * 0.34;
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    const L = lay();
    const st = { k: S.pen.k, a: S.pen.a, w: xh * nibRatio(S.pen.k, L.sc) * S.pen.ws, h: xh, pr: false, pts: [] };
    let t = 0;
    for (let u = 0; u <= 1; u += 0.004) {
      const x = 16 + u * (W - 32), y = H / 2 - Math.sin(u * Math.PI * 6) * xh * 0.9;
      const dy = Math.cos(u * Math.PI * 6); // going down when the sine is falling
      t += dy < 0 ? 9 : 3; // slow on the way down, quick on the way up, like a real hand
      st.pts.push(x, y, 1, t);
    }
    g.fillStyle = g.strokeStyle = '#1d1d1f';
    T.paint(g, T.shape(st, st.pts.length / 4, true));
  }

  /* more sheet */
  function openMore() {
    seg($('#levelSeg'), S.level || 'new', v => { applyLevel(v, false); });
    seg($('#stepSeg'), String(S.stepBack), v => { S.stepBack = +v; save(); });
    seg($('#eraseSeg'), S.eraseMode || 'part', v => { S.eraseMode = v; save(); });
    $('#feedbackSw').checked = S.feedback;
    sheet('moreSheet');
  }
  $('#feedbackSw').addEventListener('change', e => { S.feedback = e.target.checked; if (!S.feedback) hideFeedback(); save(); });
  function newPage(msg) {
    const d = doc();
    if (!d.strokes.length) { closeSheet(); return; }
    remember(d); d.strokes = []; d.focus = { row: 0, x: lay().ml };
    recent.length = 0; pageLog.length = 0; sel.clear(); hist.length = 0; fut.length = 0;
    changed(); closeSheet();
    d.view = 'close'; aim(); syncChrome();
    toast(msg);
  }
  $('#clearBtn').addEventListener('click', () => newPage('Page cleared. Undo brings it back.'));

  /* ---------- finish: step back, see the page and how it went, then share it or start again ---------- */
  function openFinish() {
    const d = doc();
    if (!d.strokes.length) { toast('Write something first.'); return; }
    clearTimeout(stepTimer);
    hideFeedback();
    aimPage(); save();
    // a small picture of the page as it will be shared
    const c = $('#finPv'), f = X.FORMATS[S.style.fmt], r = Math.min(2, devicePixelRatio || 1);
    const h = Math.min(220, innerHeight * 0.28), w = Math.round(h * f.w / f.h);
    c.style.width = w + 'px'; c.style.height = Math.round(h) + 'px';
    c.width = Math.round(w * r); c.height = Math.round(h * r);
    X.render(c, d, Object.assign({}, S.style, { layout: 'fit' }));
    const stats = [], n = pageLog.length;
    let tip = '';
    if (S.canvas === 'practice' && n) {
      const lines = pageLog.filter(x => x.lines).length;
      const sl = pageLog.filter(x => x.slantOk !== null), slOk = sl.filter(x => x.slantOk).length;
      const tr = pageLog.filter(x => x.traced !== null);
      const avgTr = tr.length ? Math.round(tr.reduce((a, x) => a + x.traced, 0) / tr.length) : null;
      stats.push([n, 'strokes checked'], [pct(lines, n), 'on the lines']);
      if (sl.length) stats.push([pct(slOk, sl.length), 'right slant']);
      if (avgTr !== null) stats.push([avgTr + '%', 'on the guide']);
      const worst = [[lines / n, 'Start each stroke on the top line and land it on the baseline.'],
        [sl.length ? slOk / sl.length : 1, 'Watch the thin slant lines and keep every downstroke parallel to them.'],
        [avgTr !== null ? avgTr / 100 : 1, 'Go slower and stay on the grey guide; speed comes later.']].sort((a, b) => a[0] - b[0])[0];
      tip = worst[0] >= 0.8 ? 'Steady work. Try the next drill or a bigger challenge in Write.' : worst[1];
      $('#finTitle').textContent = worst[0] >= 0.8 ? 'Nice work' : 'Practice done';
    } else {
      stats.push([d.strokes.length, 'strokes']);
      $('#finTitle').textContent = 'Your page';
      tip = 'Pick the ink, paper and effect, then share it.';
    }
    $('#finStats').replaceChildren(...stats.map(([v, l]) => {
      const el = document.createElement('div');
      el.className = 'stat';
      const b = document.createElement('b'); b.textContent = v;
      const s = document.createElement('span'); s.textContent = l;
      el.append(b, s);
      return el;
    }));
    $('#finTip').textContent = tip;
    sheet('finishSheet');
  }
  const pct = (a, b) => Math.round((a / b) * 100) + '%';
  $('#finishBtn').addEventListener('click', openFinish);
  $('#finStyle').addEventListener('click', () => { closeSheet(); setTab('style'); });
  $('#finNew').addEventListener('click', () => newPage('New page. Undo brings the old one back.'));

  /* ---------- onboarding: where are you starting? ---------- */
  function applyLevel(lv, jump) {
    const p = LEVELS[lv];
    S.level = lv; S.drill = p.drill; S.stepBack = p.stepBack; S.feedback = p.feedback;
    save();
    if (jump) setTab(p.tab);
  }
  $$('#onboard [data-level]').forEach(b => b.addEventListener('click', () => { applyLevel(b.dataset.level, true); closeSheet(); introHint(); }));
  $('#fastTrack').addEventListener('click', () => { applyLevel('lots', true); closeSheet(); });

  /* ---------- style view ----------
   * The preview is also the editing surface: tap a word to select it, tap more words to group them, tap a selected
   * word again to narrow it to the one stroke under your finger. Drag to move, pinch to resize and rotate.
   * With nothing selected, drag and pinch move and zoom the whole composition. */
  const pv = $('#pv'), pctx = pv.getContext('2d');
  let lastF = { k: 1, ox: 0, oy: 0 };
  const sel = new Set();
  const hist = [], fut = [];

  function renderPreview(light) {
    const f = X.FORMATS[S.style.fmt], wrap = $('#pvWrap').getBoundingClientRect();
    if (!light) {
      const k = Math.min((wrap.width - 32) / f.w, (wrap.height - 24) / f.h);
      const cw = Math.max(60, Math.floor(f.w * k)), ch = Math.max(60, Math.floor(f.h * k)), r = Math.min(2, devicePixelRatio || 1);
      pv.style.width = cw + 'px'; pv.style.height = ch + 'px';
      if (pv.width !== Math.round(cw * r) || pv.height !== Math.round(ch * r)) { pv.width = Math.round(cw * r); pv.height = Math.round(ch * r); }
      pv.classList.toggle('clear', S.style.paper === 'transparent' && !X.hasPhoto(S.style));
    }
    for (const st of sel) if (!doc().strokes.includes(st)) sel.delete(st);
    lastF = X.render(pv, doc(), S.style);
    drawSelection();
    if (!light) syncStyleControls();
  }
  /* A dashed box around the selection, drawn on the preview only (never exported). */
  function drawSelection() {
    if (!sel.size) return;
    const b = T.bboxAll([...sel]), F = lastF, u = pv.width / pv.clientWidth;
    const x0 = b[0] * F.k + F.ox - 4 * u, y0 = b[1] * F.k + F.oy - 4 * u, x1 = b[2] * F.k + F.ox + 4 * u, y1 = b[3] * F.k + F.oy + 4 * u;
    pctx.save();
    pctx.setTransform(1, 0, 0, 1, 0, 0);
    pctx.lineWidth = 1.5 * u;
    pctx.setLineDash([5 * u, 4 * u]);
    pctx.strokeStyle = '#ffffff'; pctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    pctx.lineDashOffset = 4.5 * u; pctx.strokeStyle = '#0066cc'; pctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    pctx.setLineDash([]);
    pctx.fillStyle = '#0066cc';
    for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { pctx.beginPath(); pctx.arc(x, y, 3.5 * u, 0, Math.PI * 2); pctx.fill(); }
    pctx.restore();
  }

  /* undo for style edits: a snapshot of the stroke list, each stroke's placement and look, and the page style */
  function snap() {
    const d = doc();
    return { strokes: d.strokes.slice(), ms: d.strokes.map(s => s.m), os: d.strokes.map(s => s.o), lns: d.strokes.map(s => s.ln), style: JSON.stringify(S.style) };
  }
  function same(a, b) {
    return a.style === b.style && a.strokes.length === b.strokes.length &&
      a.strokes.every((s, i) => s === b.strokes[i] && a.ms[i] === b.ms[i] && a.os[i] === b.os[i] && a.lns[i] === b.lns[i]);
  }
  function commit(before) {
    if (same(before, snap())) return;
    hist.push(before); if (hist.length > 60) hist.shift();
    fut.length = 0;
    styleChanged();
  }
  function restore(s) {
    const d = doc();
    d.strokes = s.strokes.slice();
    s.strokes.forEach((st, i) => { st.m = s.ms[i]; st.o = s.os[i]; st.ln = s.lns[i]; });
    Object.assign(S.style, JSON.parse(s.style));
    styleChanged();
  }
  function styleChanged() { baseKey = ''; ver++; save(); renderPreview(); }
  $('#sUndo').addEventListener('click', () => { if (hist.length) { fut.push(snap()); restore(hist.pop()); } });
  $('#sRedo').addEventListener('click', () => { if (fut.length) { hist.push(snap()); restore(fut.pop()); } });
  /* Every page-style control records an undo step. */
  const edit = fn => { const b = snap(); fn(); commit(b); };

  /* Moving or zooming anything switches the layout to Custom, keeping the current view. */
  function ensureFree() {
    if (S.style.layout !== 'free') { S.style.cam = X.camOf(lastF, pv.width, pv.height); S.style.layout = 'free'; }
    return Object.assign({}, S.style.cam);
  }

  const wordOf = i => { const st = doc().strokes, w = T.words(st, lay()); return st.filter((_, j) => w[j] === w[i]); };
  function tap(i) {
    if (i < 0) sel.clear();
    else {
      const st = doc().strokes[i], word = wordOf(i);
      if (!sel.has(st)) word.forEach(x => sel.add(x));
      else if (word.length > 1 && word.every(x => sel.has(x))) { word.forEach(x => sel.delete(x)); sel.add(st); }
      else sel.delete(st);
    }
    renderPreview();
  }

  const pvPtr = new Map();
  let gest = null;
  function pvPoint(e) { const r = pv.getBoundingClientRect(), k = pv.width / r.width; return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }; }
  const toPg = (F, p) => ({ x: (p.x - F.ox) / F.k, y: (p.y - F.oy) / F.k });
  const bases = () => new Map([...sel].map(s => [s, s.m || null]));
  const ID = [1, 0, 0, 1, 0, 0];
  pv.addEventListener('pointerdown', e => {
    e.preventDefault();
    try { pv.setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ }
    pvPtr.set(e.pointerId, pvPoint(e));
    if (pvPtr.size === 1) {
      const p = pvPoint(e), q = toPg(lastF, p), u = pv.width / pv.clientWidth;
      gest = { kind: 'one', F: lastF, start: p, moved: false, hit: T.hit(doc().strokes, q.x, q.y, (10 * u) / lastF.k), before: snap() };
    } else if (pvPtr.size === 2 && gest) {
      const [a, b] = [...pvPtr.values()];
      gest = { kind: 'two', F: lastF, before: gest.before, d0: Math.max(8, Math.hypot(b.x - a.x, b.y - a.y)),
        a0: Math.atan2(b.y - a.y, b.x - a.x), m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
      if (sel.size) gest.base = bases();
      else { gest.cam0 = ensureFree(); gest.F = lastF; }
    }
  });
  pv.addEventListener('pointermove', e => {
    if (!pvPtr.has(e.pointerId) || !gest) return;
    const p = pvPoint(e);
    pvPtr.set(e.pointerId, p);
    const u = pv.width / pv.clientWidth;
    if (gest.kind === 'one') {
      if (!gest.moved) {
        if (Math.hypot(p.x - gest.start.x, p.y - gest.start.y) < 6 * u) return;
        gest.moved = true;
        if (gest.hit >= 0) {
          const st = doc().strokes[gest.hit];
          if (!sel.has(st)) { sel.clear(); wordOf(gest.hit).forEach(x => sel.add(x)); }
          gest.mode = 'move'; gest.base = bases();
        } else gest.mode = 'pan';
        gest.cam0 = ensureFree();
        gest.F = X.frame(doc(), lay(), pv.width, pv.height, S.style);
      }
      const dx = (p.x - gest.start.x) / gest.F.k, dy = (p.y - gest.start.y) / gest.F.k;
      if (gest.mode === 'move') for (const [st, m] of gest.base) st.m = T.M.mul(T.M.move(dx, dy), m || ID);
      else S.style.cam = { cx: gest.cam0.cx - dx, cy: gest.cam0.cy - dy, z: gest.cam0.z };
    } else if (gest.kind === 'two' && pvPtr.size >= 2) {
      const [a, b] = [...pvPtr.values()];
      const s = Math.max(8, Math.hypot(b.x - a.x, b.y - a.y)) / gest.d0, ang = Math.atan2(b.y - a.y, b.x - a.x) - gest.a0;
      const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, F = gest.F, P0 = toPg(F, gest.m0);
      if (gest.base) {
        const Tm = T.M.mul(T.M.move((m.x - gest.m0.x) / F.k, (m.y - gest.m0.y) / F.k), T.M.about(P0.x, P0.y, s, ang));
        for (const [st, m0] of gest.base) st.m = T.M.mul(Tm, m0 || ID);
      } else {
        const k = clamp(F.k * s, F.k * 0.2, F.k * 8), ox = m.x - P0.x * k, oy = m.y - P0.y * k;
        S.style.cam = { cx: (pv.width / 2 - ox) / k, cy: (pv.height / 2 - oy) / k, z: k * 1080 / pv.width };
      }
    }
    renderPreview(true);
  });
  function pvUp(e) {
    if (!pvPtr.has(e.pointerId)) return;
    pvPtr.delete(e.pointerId);
    if (!gest) return;
    if (gest.kind === 'one' && !gest.moved && e.type === 'pointerup') { tap(gest.hit); gest = null; return; }
    if (pvPtr.size === 0) { const b = gest.before; gest = null; commit(b); }
    else if (gest.kind === 'two') gest = { kind: 'idle', before: gest.before }; // one finger left: wait for both up
  }
  pv.addEventListener('pointerup', pvUp);
  pv.addEventListener('pointercancel', pvUp);
  pv.addEventListener('wheel', e => { // desktop: wheel zooms the composition or the selection
    e.preventDefault();
    const before = snap(), p = pvPoint(e), s = Math.exp(-e.deltaY * 0.0015);
    if (sel.size) {
      const q = toPg(lastF, p), Tm = T.M.about(q.x, q.y, s, 0);
      for (const st of sel) st.m = T.M.mul(Tm, st.m || ID);
    } else {
      ensureFree();
      const F = X.frame(doc(), lay(), pv.width, pv.height, S.style), P = toPg(F, p), k = F.k * s;
      const ox = p.x - P.x * k, oy = p.y - P.y * k;
      S.style.cam = { cx: (pv.width / 2 - ox) / k, cy: (pv.height / 2 - oy) / k, z: k * 1080 / pv.width };
    }
    commit(before);
  }, { passive: false });
  addEventListener('keydown', e => {
    if (S.tab !== 'style' || openSheet || e.target.closest('input')) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel.size) { e.preventDefault(); delSel(); }
    else if (e.key === 'Escape' && sel.size) { sel.clear(); renderPreview(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); $(e.shiftKey ? '#sRedo' : '#sUndo').click(); }
  });

  /* ---- selection actions ---- */
  function selBox() { return T.bboxAll([...sel]); }
  function delSel() {
    edit(() => { const d = doc(); remember(d); d.strokes = d.strokes.filter(s => !sel.has(s)); sel.clear(); });
    toast('Deleted. Undo brings it back.');
  }
  $('#selDone').addEventListener('click', () => { sel.clear(); renderPreview(); });
  $('#selDel').addEventListener('click', delSel);
  $('#selDup').addEventListener('click', () => edit(() => {
    const d = doc(), b = selBox(), off = (b[3] - b[1]) * 0.25 + 8;
    const ids = new Map(), fresh = id => { if (!ids.has(id)) ids.set(id, newLineId()); return ids.get(id); };
    const copies = d.strokes.filter(s => sel.has(s)).map(s => Object.assign({}, s, { m: T.M.mul(T.M.move(off, off), s.m || ID),
      o: s.o && Object.assign({}, s.o), ln: s.ln && Object.assign({}, s.ln, { id: fresh(s.ln.id) }) }));
    d.strokes.push(...copies);
    sel.clear(); copies.forEach(c => sel.add(c));
  }));
  $('#selFront').addEventListener('click', () => edit(() => {
    const d = doc();
    d.strokes = d.strokes.filter(s => !sel.has(s)).concat(d.strokes.filter(s => sel.has(s)));
  }));
  $('#selCenter').addEventListener('click', () => edit(() => {
    const b = selBox(), F = lastF, cx = (pv.width / 2 - F.ox) / F.k, cy = (pv.height / 2 - F.oy) / F.k;
    ensureFree();
    const Tm = T.M.move(cx - (b[0] + b[2]) / 2, cy - (b[1] + b[3]) / 2);
    for (const st of sel) st.m = T.M.mul(Tm, st.m || ID);
  }));
  /* Size and rotate sliders work from where the drag started, then snap back to neutral. */
  function sliderEdit(input, make, neutral) {
    let start = null;
    const begin = () => { if (!start) { const b = selBox(); start = { before: snap(), base: bases(), c: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] }; ensureFree(); } };
    input.addEventListener('pointerdown', begin);
    input.addEventListener('focus', begin);
    input.addEventListener('input', () => {
      begin();
      const Tm = make(start.c, +input.value);
      for (const [st, m] of start.base) st.m = T.M.mul(Tm, m || ID);
      renderPreview(true);
    });
    input.addEventListener('change', () => { if (!start) return; const b = start.before; start = null; input.value = neutral; commit(b); });
  }
  sliderEdit($('#selSize'), (c, v) => T.M.about(c[0], c[1], v / 100, 0), 100);
  sliderEdit($('#selRot'), (c, v) => T.M.about(c[0], c[1], 1, v * Math.PI / 180), 0);
  /* Look of the selection: overrides on top of the page style. */
  function setLook(patch) {
    edit(() => { for (const st of sel) { const o = Object.assign({}, st.o, patch); for (const k in o) if (o[k] == null) delete o[k]; st.o = Object.keys(o).length ? o : undefined; } });
  }
  const newLineId = () => 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  /* Lines behind the selection: the selected strokes become one line group (split from any larger one). */
  function setLines(patch) {
    edit(() => {
      if (patch === null) { for (const st of sel) st.ln = undefined; return; }
      const list = [...sel], first = list[0].ln, id = first && list.every(s => s.ln && s.ln.id === first.id) &&
        doc().strokes.every(s => !s.ln || s.ln.id !== first.id || sel.has(s)) ? first.id : newLineId();
      const keep = first || { s: 'base', wt: 'm' };
      for (const st of list) st.ln = Object.assign({ s: keep.s, wt: keep.wt, c: keep.c }, patch, { id });
    });
  }
  $('#selReset').addEventListener('click', () => edit(() => { for (const st of sel) st.o = undefined; }));

  function swatches(el, list, value, onPick) {
    el.replaceChildren(...list.map(c => {
      const b = document.createElement('button');
      b.className = 'sw' + (c === 'transparent' ? ' clear' : '');
      if (c !== 'transparent') b.style.background = c;
      b.setAttribute('aria-label', c === 'transparent' ? 'Transparent' : c);
      b.setAttribute('aria-pressed', String(c === value));
      b.onclick = () => onPick(c);
      return b;
    }), customSwatch(value, list, onPick));
  }
  function customSwatch(value, list, onPick) {
    const l = document.createElement('label');
    l.className = 'sw custom';
    l.setAttribute('aria-pressed', String(!!value && !list.includes(value)));
    l.title = 'Pick any color';
    const i = document.createElement('input');
    i.type = 'color'; i.value = /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#888888';
    i.setAttribute('aria-label', 'Custom color');
    i.addEventListener('change', () => onPick(i.value));
    l.appendChild(i);
    return l;
  }
  function fxChips(el, value, onPick) {
    el.replaceChildren(...Object.entries(X.EFFECTS).map(([id, name]) => {
      const b = document.createElement('button');
      b.className = 'fx'; b.textContent = name; b.setAttribute('aria-pressed', String(id === value));
      b.onclick = () => onPick(id);
      return b;
    }));
  }
  function lineChips(el, value, withNone, onPick) {
    const opts = (withNone ? [['none', 'None']] : []).concat(Object.entries(T.LINES));
    el.replaceChildren(...opts.map(([id, name]) => {
      const b = document.createElement('button');
      b.className = 'fx'; b.textContent = name; b.setAttribute('aria-pressed', String(id === value));
      b.onclick = () => onPick(id);
      return b;
    }));
  }
  function commonLn(key) {
    let v;
    for (const st of sel) { const x = st.ln ? st.ln[key] : null; if (v === undefined) v = x; else if (v !== x) return null; }
    return v || null;
  }
  /* What the selection has in common, or null where it differs. */
  function common(key) {
    let v;
    for (const st of sel) { const x = (st.o && st.o[key]) || S.style[key]; if (v === undefined) v = x; else if (v !== x) return null; }
    return v;
  }

  function syncStyleControls() {
    const st = S.style, has = sel.size > 0;
    $('#pageCtl').hidden = has;
    $('#selCtl').hidden = !has;
    $('#sUndo').disabled = !hist.length;
    $('#sRedo').disabled = !fut.length;
    const f = X.FORMATS[st.fmt];
    if (has) {
      const w = T.words(doc().strokes, lay()), ids = new Set(doc().strokes.map((s, i) => sel.has(s) ? w[i] : null).filter(x => x !== null));
      const allWords = [...ids].every(id => doc().strokes.every((s, i) => w[i] !== id || sel.has(s)));
      $('#selTitle').textContent = allWords ? `${ids.size} word${ids.size > 1 ? 's' : ''} selected` : `${sel.size} stroke${sel.size > 1 ? 's' : ''} selected`;
      swatches($('#selInk'), INKS, common('ink'), c => setLook({ ink: c }));
      const fx = common('fx');
      fxChips($('#selFx'), fx, id => setLook({ fx: id }));
      $('#selInk2Group').hidden = !(fx === 'twotone' || fx === 'glow');
      $('#selInk2Label').textContent = fx === 'glow' ? 'Glow color' : 'Second color';
      swatches($('#selInk2'), INKS, common('ink2'), c => setLook({ ink2: c }));
      $('#selReset').hidden = ![...sel].some(s => s.o);
      const lnS = commonLn('s');
      lineChips($('#selLines'), lnS || 'none', true, v => setLines(v === 'none' ? null : { s: v }));
      $('#selLnMore').hidden = !lnS;
      if (lnS) {
        seg($('#selLnWt'), commonLn('wt') || 'm', v => setLines({ wt: v }));
        swatches($('#selLnColor'), INKS, commonLn('c') || common('ink'), c => setLines({ c }));
      }
      $('#pvNote').textContent = 'Drag to move · pinch or use the sliders to resize and rotate · tap a word again to edit one stroke';
      return;
    }
    $('#pvNote').textContent = doc().strokes.length ? `Tap a word to edit it, tap more to group them · ${f.note}` : `Nothing written yet · ${f.note}`;
    seg($('#fmtSeg'), st.fmt, v => edit(() => { st.fmt = v; }));
    seg($('#layoutSeg'), st.layout, v => edit(() => {
      if (v === 'free') st.cam = X.camOf(lastF, pv.width, pv.height);
      st.layout = v;
    }));
    swatches($('#inkSw'), INKS, st.ink, c => edit(() => { st.ink = c; }));
    swatches($('#ink2Sw'), INKS, st.ink2, c => edit(() => { st.ink2 = c; }));
    swatches($('#paperSw'), PAPERS, st.photo ? null : st.paper, c => edit(() => { st.paper = c; st.photo = false; }));
    fxChips($('#fxChips'), st.fx, id => edit(() => {
      st.fx = id;
      if (id === 'glow' && st.ink2 === '#0066cc' && st.paper === '#ffffff' && !st.photo) { st.paper = '#000000'; st.ink = '#ffffff'; st.ink2 = '#2997ff'; }
    }));
    $('#ink2Group').hidden = !(st.fx === 'twotone' || st.fx === 'glow');
    $('#ink2Label').textContent = st.fx === 'glow' ? 'Glow color' : 'Second color';
    $('#grainSw').checked = st.grain;
    $('#exGuidesSw').checked = st.guides;
    $('#gStyleGroup').hidden = !st.guides;
    lineChips($('#gStyle'), st.gstyle || 'guides', false, v => edit(() => { st.gstyle = v; }));
    const pic = X.hasPhoto(st);
    $('#photoBtn').setAttribute('aria-pressed', String(pic));
    $('#photoTxt').textContent = pic ? 'Change photo' : 'Use a photo';
    $('#photoOff').hidden = !pic;
    $('#shadeRow').hidden = !pic;
    $('#grainRow').hidden = pic;
    $('#shade').value = Math.round((st.shade || 0) * 100);
    $('#shadeVal').textContent = shadeText(st.shade || 0);
  }
  const shadeText = v => (Math.abs(v) < 0.02 ? 'None' : v < 0 ? `Darker ${Math.round(-v * 100)}%` : `Lighter ${Math.round(v * 100)}%`);
  $('#grainSw').addEventListener('change', e => edit(() => { S.style.grain = e.target.checked; }));
  $('#exGuidesSw').addEventListener('change', e => edit(() => { S.style.guides = e.target.checked; }));
  new ResizeObserver(() => { if (S.tab === 'style') renderPreview(); }).observe($('#pvWrap'));

  /* ---- background photo: scaled down, kept in memory and, if it fits, in this browser ---- */
  const PHOTO_KEY = 'inkline.photo';
  function usePhoto(src, remember) {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      X.setPhoto(c);
      if (remember) {
        try { localStorage.setItem(PHOTO_KEY, c.toDataURL('image/jpeg', 0.85)); }
        catch (e) { toast('Photo is too big to keep after closing; it works for now.'); }
        edit(() => { S.style.photo = true; if (S.style.shade == null) S.style.shade = 0; });
      } else if (S.tab === 'style') renderPreview();
    };
    img.onerror = () => toast('That file is not an image this browser can open.');
    img.src = src;
  }
  $('#photoIn').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const r = new FileReader();
    r.onload = () => usePhoto(r.result, true);
    r.readAsDataURL(file);
  });
  $('#photoOff').addEventListener('click', () => edit(() => { S.style.photo = false; }));
  let shadeStart = null;
  $('#shade').addEventListener('input', e => {
    if (!shadeStart) shadeStart = snap();
    S.style.shade = +e.target.value / 100;
    $('#shadeVal').textContent = shadeText(S.style.shade);
    renderPreview(true);
  });
  $('#shade').addEventListener('change', () => { if (shadeStart) { const b = shadeStart; shadeStart = null; commit(b); } });
  if (S.style.photo) {
    let saved = null;
    try { saved = localStorage.getItem(PHOTO_KEY); } catch (e) { /* no storage */ }
    if (saved) usePhoto(saved, false); else S.style.photo = false;
  }

  /* ---------- share ---------- */
  /* The image is made before the button is tapped: iOS only opens the share sheet straight from a tap. */
  let imgFile = null, vidFile = null, making = false, prepNo = 0;
  async function prepareShare() {
    const no = ++prepNo, st = S.style, f = X.FORMATS[st.fmt], ig = X.nativeShare();
    imgFile = null; vidFile = null;
    seg($('#shareFmt'), st.fmt, v => { edit(() => { st.fmt = v; }); prepareShare(); });
    $('#shareNote').textContent = `${f.w} × ${f.h} · ${f.note}${st.paper === 'transparent' ? ' · transparent' : ''}`;
    $('#shareImg').textContent = 'Preparing…'; $('#shareImg').disabled = true;
    $('#igNote').textContent = ig
      ? `In the share sheet tap Instagram, then ${st.fmt === 'story' ? 'Stories' : 'Feed'}. Save Image puts it in Photos.`
      : app.inFrame ? 'Open the full app to share straight to Instagram.' : 'Saves a PNG. Post it from your photos.';
    $('#shareInstall').hidden = app.standalone || ig && !app.isIOS;
    $('#makeVid').hidden = !X.videoType();
    $('#makeVid').textContent = 'Make write-on video'; $('#makeVid').disabled = false;
    $('#vidNote').textContent = X.videoType() && !X.videoType().startsWith('video/mp4') ? 'This browser makes WebM video. Instagram wants MP4, so use a phone for video.' : 'Replays your strokes in the order you wrote them.';
    const file = await X.makeImage(doc(), st);
    if (no !== prepNo) return;
    imgFile = file;
    $('#shareImg').textContent = ig ? 'Share to Instagram' : X.canShareFiles() ? 'Share image' : 'Save image';
    $('#shareImg').disabled = false;
  }
  $('#shareBtn').addEventListener('click', () => {
    if (!doc().strokes.length) { toast('Write something first.'); return; }
    sheet('shareSheet');
    prepareShare();
  });
  $('#shareInstall').addEventListener('click', () => openInstall());
  function shareMsg(r, what) {
    if (r === 'saved') toast(`${what} saved to Downloads.`);
    else if (r === 'busy') toast('One moment, then try again.');
    else if (r === 'host') toast('This app cannot save files. Open Inkline in a browser to save.');
    else if (r === 'failed') toast('Could not open the share sheet. Try again.');
  }
  $('#shareImg').addEventListener('click', async () => {
    if (!imgFile) return;
    const r = await X.share(imgFile);
    shareMsg(r, 'Image');
  });
  $('#makeVid').addEventListener('click', async () => {
    if (vidFile) { const r = await X.share(vidFile); shareMsg(r, 'Video'); return; }
    if (making) return;
    making = true;
    const b = $('#makeVid');
    b.disabled = true;
    try {
      vidFile = await X.makeVideo(doc(), S.style, p => { b.textContent = `Recording… ${Math.round(p * 100)}%`; });
      b.textContent = `${X.canShareFiles() ? 'Share' : 'Save'} video`;
    } catch (e) { b.textContent = 'Video failed'; toast(e.message || 'Video failed'); }
    b.disabled = false; making = false;
  });

  /* ---------- get the app ----------
   * Inkline is a web app that installs to the Home Screen. iPhones only do that from the browser's Share menu, so
   * the sheet shows those steps; Android browsers offer a one-tap install prompt. */
  const APP_URL = 'https://e1caro.github.io/torchnep/inkline/';
  const app = {
    standalone: X.isNative() || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
    inFrame: (() => { try { return window.top !== window; } catch (e) { return true; } })(),
    isIOS: /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    prompt: null,
  };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); app.prompt = e; });
  addEventListener('appinstalled', () => { app.prompt = null; toast('Inkline is on your Home Screen.'); });
  function openInstall() {
    const frame = app.inFrame && !app.standalone;
    $('#installFrame').hidden = !frame;
    $('#openApp').href = APP_URL;
    $('#appUrl').textContent = APP_URL;
    $('#installDone').hidden = !app.standalone;
    $('#installIos').hidden = app.standalone || frame || !app.isIOS;
    $('#installNow').hidden = app.standalone || frame || !app.prompt;
    $('#installOther').hidden = app.standalone || frame || app.isIOS || !!app.prompt;
    S.installAsked = true; save();
    sheet('installSheet');
  }
  $('#installNow').addEventListener('click', async () => {
    if (!app.prompt) return;
    app.prompt.prompt();
    const r = await app.prompt.userChoice.catch(() => null);
    app.prompt = null;
    if (r && r.outcome === 'accepted') closeSheet();
  });
  $('#installBtn').addEventListener('click', () => openInstall());
  $('#installBtn').hidden = app.standalone;

  /* ---------- start ---------- */
  if (S.tab !== 'style' && S.tab !== S.canvas) S.tab = S.canvas;
  setEraser(!!S.eraser);
  syncChrome();
  resize();
  if (S.tab === 'style') renderPreview();
  if (!S.level) sheet('onboard');
  else if (app.isIOS && !app.standalone && !app.inFrame && !S.installAsked) openInstall(); // once, on the second visit
  else introHint();

  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__inkline = { S, docs, cam, aimPage, aimClose }; // for tests
})();
