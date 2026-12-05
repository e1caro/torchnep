/* Inkline ink: page geometry, guide lines, practice drills and the pen models that turn recorded points into ink.
 * Everything here works in page units: the page is 1080 wide and 1350 tall (an Instagram 4:5 post).
 * A stroke is { k: pen kind, a: nib angle in degrees, w: nib width, h: x-height, pr: true if a real stylus,
 *               pts: flat [x, y, pressure, ms since stroke start, ...] }. */
(function () {
  'use strict';

  const SCRIPTS = {
    italic: { name: 'Italic', pen: 'broad', angle: 40, nib: 0.2, slant: 83, asc: 0.8, desc: 0.8,
      font: 'italic 400 100px Palatino, "Palatino Linotype", "Book Antiqua", Georgia, serif',
      about: 'Broad nib at 40°. The classic first hand.' },
    gothic: { name: 'Blackletter', pen: 'broad', angle: 35, nib: 0.22, slant: 90, asc: 0.45, desc: 0.45,
      font: '400 100px "Old English Text MT", UnifrakturMaguntia, Georgia, serif',
      about: 'Broad nib, upright and dense.' },
    copper: { name: 'Copperplate', pen: 'pointed', angle: 0, nib: 0.26, slant: 55, asc: 1.5, desc: 1.5,
      font: 'italic 400 100px "Snell Roundhand", "Segoe Script", "Brush Script MT", cursive',
      about: 'Pointed nib: heavy on the way down, hairline on the way up.' },
    brush: { name: 'Modern brush', pen: 'brush', angle: 0, nib: 0.3, slant: null, asc: 1.0, desc: 0.9,
      font: 'italic 400 100px "Brush Script MT", "Segoe Script", "Snell Roundhand", cursive',
      about: 'Brush pen: slow strokes swell, quick strokes thin out.' },
    hand: { name: 'Handwriting', pen: 'mono', angle: 0, nib: 0.09, slant: null, asc: 0.9, desc: 0.9,
      font: 'italic 400 100px Georgia, serif',
      about: 'Fineliner with an even line.' },
  };
  const PENS = {
    broad: { name: 'Broad nib', short: 'Broad', nib: 0.2 },
    pointed: { name: 'Pointed nib', short: 'Pointed', nib: 0.26 },
    brush: { name: 'Brush pen', short: 'Brush', nib: 0.3 },
    mono: { name: 'Fineliner', short: 'Fineliner', nib: 0.09 },
  };
  const SIZES = { s: 42, m: 56, l: 74 };
  const W = 1080, H = 1350;
  const RAD = Math.PI / 180;

  function layout(g) {
    const sc = SCRIPTS[g.script] || SCRIPTS.italic;
    const xh = SIZES[g.size] || SIZES.m;
    const ml = 80, mr = 80, top = 96, foot = 80;
    const gap = xh * 0.45;
    const rowH = xh * (sc.asc + 1 + sc.desc) + gap;
    const rows = Math.max(1, Math.floor((H - top - foot + gap) / rowH));
    return { W, H, ml, mr, top, xh, gap, rowH, rows, sc, asc: sc.asc, desc: sc.desc, key: g.script + g.size };
  }
  function band(L, i) {
    const top = L.top + i * L.rowH, waist = top + L.asc * L.xh, base = waist + L.xh;
    return { i, top, waist, base, bottom: base + L.desc * L.xh };
  }
  function rowAt(L, y) {
    return Math.max(0, Math.min(L.rows - 1, Math.floor((y - L.top + L.gap / 2) / L.rowH)));
  }
  /* How far right a slanted line moves while rising dy (slant in degrees from the baseline; 90 = upright). */
  function lean(dy, slant) { return slant && slant !== 90 ? dy / Math.tan(slant * RAD) : 0; }

  /* Guide lines for the rows between y0 and y1. px is one screen pixel in page units. */
  function drawGuides(c, L, y0, y1, px, col) {
    c.save();
    c.lineCap = 'butt';
    const x0 = L.ml - L.xh * 0.4, x1 = L.W - L.mr + L.xh * 0.4;
    const hline = (y, wd, color, dash) => {
      c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y);
      c.lineWidth = wd; c.strokeStyle = color; c.setLineDash(dash || []); c.stroke();
    };
    for (let i = 0; i < L.rows; i++) {
      const b = band(L, i);
      if (b.bottom < y0 || b.top > y1) continue;
      hline(b.top, px, col.soft, [6 * px, 6 * px]);
      hline(b.bottom, px, col.soft, [6 * px, 6 * px]);
      hline(b.waist, 1.2 * px, col.mid);
      hline(b.base, 1.8 * px, col.strong);
      const sl = L.sc.slant;
      if (sl && sl < 90) {
        c.setLineDash([]); c.lineWidth = px; c.strokeStyle = col.soft;
        c.beginPath();
        const rise = b.bottom - b.top, dx = lean(rise, sl);
        for (let x = L.ml; x + dx < x1; x += L.xh * 1.6) { c.moveTo(x, b.bottom); c.lineTo(x + dx, b.top); }
        c.stroke();
      }
    }
    c.restore();
  }

  /* Practice drills: faint shapes to trace, one list of polylines (flat x,y arrays) per row. */
  const DRILLS = [
    { id: 'downstrokes', name: 'Downstrokes', hint: 'Pull each stroke from the top line down to the baseline. Keep them all at the same slant.' },
    { id: 'ovals', name: 'Ovals', hint: 'Round o shapes, all leaning the same way. Start at the top and go left.' },
    { id: 'arches', name: 'Arches', hint: 'The n and m shape: up from the baseline, over the top and back down.' },
    { id: 'garlands', name: 'Garlands', hint: 'The u shape: down, round the bottom and back up.' },
    { id: 'word', name: 'Trace a word', hint: 'Trace the grey word, then copy it on the rest of the line.' },
    { id: 'lines', name: 'Blank lines', hint: 'Just the guide lines. Write anything.' },
  ];
  const ghostCache = new Map();
  function ghosts(L, drill) {
    const key = drill + '|' + L.key;
    if (ghostCache.has(key)) return ghostCache.get(key);
    const rows = [];
    const sl = L.sc.slant || 90, xh = L.xh, xEnd = L.W - L.mr;
    for (let i = 0; i < L.rows; i++) {
      const b = band(L, i), out = [];
      if (drill === 'downstrokes') {
        let n = 0;
        for (let x = L.ml + xh * 0.3; x + lean(b.base - b.top, sl) < xEnd; x += xh * 0.75, n++) {
          const top = n % 3 === 2 ? b.top : b.waist;
          out.push([x + lean(b.base - top, sl), top, x, b.base]);
        }
      } else if (drill === 'ovals') {
        const rx = xh * 0.33, ry = xh / 2, cy = b.waist + ry;
        for (let cx = L.ml + xh * 0.6; cx + rx * 2 < xEnd; cx += xh * 1.0) {
          const p = [];
          for (let k = 0; k <= 48; k++) {
            const th = -Math.PI / 2 - (k / 48) * Math.PI * 2 + 0.4; // start near the top, counter-clockwise
            const y = cy + ry * Math.sin(th);
            p.push(cx + rx * Math.cos(th) + lean(cy - y, sl), y);
          }
          out.push(p);
        }
      } else if (drill === 'arches' || drill === 'garlands') {
        const p = [], step = xh * 0.62;
        for (let u = 0; L.ml + u * step + xh < xEnd; u += 0.04) {
          const h = xh * Math.pow(Math.abs(Math.sin(Math.PI * u)), 0.75);
          const y = drill === 'arches' ? b.base - h : b.waist + h;
          p.push(L.ml + u * step + lean(b.base - y, sl), y);
        }
        out.push(p);
      }
      rows.push(out);
    }
    ghostCache.set(key, rows);
    return rows;
  }

  /* ---------- pen models ---------- */

  /* Catmull-Rom resampling of the first n raw points so no gap is longer than step. Returns flat x,y,f,t. */
  function dense(p, n, step) {
    const out = [];
    if (n <= 0) return out;
    const g = i => 4 * Math.max(0, Math.min(n - 1, i));
    for (let i = 0; i < n - 1; i++) {
      const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
      const x0 = p[a], y0 = p[a + 1], x1 = p[b], y1 = p[b + 1], x2 = p[c], y2 = p[c + 1], x3 = p[d], y3 = p[d + 1];
      const m = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / step));
      for (let k = 0; k < m; k++) {
        const t = k / m, t2 = t * t, t3 = t2 * t;
        out.push(
          0.5 * (2 * x1 + (x2 - x0) * t + (2 * x0 - 5 * x1 + 4 * x2 - x3) * t2 + (3 * x1 - x0 - 3 * x2 + x3) * t3),
          0.5 * (2 * y1 + (y2 - y0) * t + (2 * y0 - 5 * y1 + 4 * y2 - y3) * t2 + (3 * y1 - y0 - 3 * y2 + y3) * t3),
          p[b + 2] + (p[c + 2] - p[b + 2]) * t,
          p[b + 3] + (p[c + 3] - p[b + 3]) * t);
      }
    }
    const l = g(n - 1);
    out.push(p[l], p[l + 1], p[l + 2], p[l + 3]);
    return out;
  }

  /* Adds a quad wound clockwise, so overlapping pieces join under the nonzero fill rule. */
  function quad(P, ax, ay, bx, by, cx, cy, dx, dy) {
    const s = (ax * by - bx * ay) + (bx * cy - cx * by) + (cx * dy - dx * cy) + (dx * ay - ax * dy);
    if (Math.abs(s) < 1e-6) return;
    P.moveTo(ax, ay);
    if (s > 0) { P.lineTo(bx, by); P.lineTo(cx, cy); P.lineTo(dx, dy); }
    else { P.lineTo(dx, dy); P.lineTo(cx, cy); P.lineTo(bx, by); }
    P.closePath();
  }

  /* Broad nib: a flat edge held at a fixed angle. The ink is the area the edge sweeps, so thickness comes
   * from the direction of travel: across the edge is thick, along it is a hairline. */
  function broad(st, n) {
    const a = st.a * RAD, ux = Math.cos(a), uy = -Math.sin(a);
    const D = dense(st.pts, n, Math.max(0.5, st.w * 0.2));
    const m = D.length / 4, fill = new Path2D(), line = new Path2D();
    const half = i => 0.5 * st.w * (st.pr ? 0.8 + 0.3 * D[i * 4 + 2] : 1);
    for (let i = 0; i < m - 1; i++) {
      const x0 = D[i * 4], y0 = D[i * 4 + 1], x1 = D[i * 4 + 4], y1 = D[i * 4 + 5];
      const h0 = half(i), h1 = half(i + 1);
      quad(fill, x0 - ux * h0, y0 - uy * h0, x0 + ux * h0, y0 + uy * h0,
        x1 + ux * h1, y1 + uy * h1, x1 - ux * h1, y1 - uy * h1);
    }
    if (m) {
      line.moveTo(D[0], D[1]);
      for (let i = 1; i < m; i++) line.lineTo(D[i * 4], D[i * 4 + 1]);
      if (m === 1) line.lineTo(D[0] + 0.01, D[1]);
    }
    return { fill, line, hair: Math.max(0.7, st.w * 0.07) };
  }

  /* Round pens: a circle of changing radius dragged along the path. */
  function radii(st, D, m, done) {
    const r = new Float32Array(m), w = st.w, xh = st.h || 56;
    if (st.k === 'mono') { r.fill(w / 2); return r; }
    const cum = new Float32Array(m);
    let v = 3, dir = 0;
    const press = new Float32Array(m), down = new Float32Array(m);
    for (let i = 0; i < m; i++) {
      if (i > 0) {
        const dx = D[i * 4] - D[i * 4 - 4], dy = D[i * 4 + 1] - D[i * 4 - 3];
        const seg = Math.hypot(dx, dy), dt = D[i * 4 + 3] - D[i * 4 - 1];
        cum[i] = cum[i - 1] + seg;
        if (dt > 0.01 && seg > 0) v += ((seg / xh) * 1000 / dt - v) * 0.12; // speed in x-heights per second
        if (seg > 0) dir += (dy / seg - dir) * 0.25;
      }
      press[i] = st.pr ? Math.max(0.05, D[i * 4 + 2]) : Math.max(0.18, Math.min(1, 1.25 - v / 11));
      down[i] = Math.max(0, dir);
    }
    const L = cum[m - 1] || 0, tl = w * 1.6;
    for (let i = 0; i < m; i++) {
      let ri;
      if (st.k === 'pointed') {
        const hair = Math.max(0.35, w * 0.045);
        ri = hair + (w / 2 - hair) * press[i] * Math.pow(down[i], 1.3);
      } else {
        ri = (w / 2) * (0.22 + 0.78 * press[i]);
      }
      let t = Math.min(1, (cum[i] + w * 0.3) / tl);
      if (done) t = Math.min(t, (L - cum[i] + w * 0.3) / tl);
      r[i] = ri * (0.35 + 0.65 * Math.pow(Math.max(0, t), 0.7));
    }
    // smooth both ways so swells grow and fade instead of jumping
    for (let i = 1; i < m; i++) r[i] = r[i - 1] + (r[i] - r[i - 1]) * 0.3;
    for (let i = m - 2; i >= 0; i--) r[i] = r[i + 1] + (r[i] - r[i + 1]) * 0.3;
    return r;
  }
  function round(st, n, done) {
    const D = dense(st.pts, n, Math.max(0.4, st.w * 0.15));
    const m = D.length / 4, r = radii(st, D, m, done), fill = new Path2D();
    for (let i = 0; i < m; i++) {
      const x = D[i * 4], y = D[i * 4 + 1], ri = r[i];
      fill.moveTo(x + ri, y); fill.arc(x, y, ri, 0, Math.PI * 2);
      if (i < m - 1) {
        const x2 = D[i * 4 + 4], y2 = D[i * 4 + 5], r2 = r[i + 1];
        const dx = x2 - x, dy = y2 - y, len = Math.hypot(dx, dy);
        if (len > 1e-4) {
          const nx = -dy / len, ny = dx / len;
          quad(fill, x + nx * ri, y + ny * ri, x2 + nx * r2, y2 + ny * r2, x2 - nx * r2, y2 - ny * r2, x - nx * ri, y - ny * ri);
        }
      }
    }
    return { fill };
  }

  function shape(st, n, done) { return st.k === 'broad' ? broad(st, n) : round(st, n, done); }
  const shapes = new WeakMap();
  function shapeOf(st) {
    let s = shapes.get(st);
    if (!s) { s = shape(st, st.pts.length / 4, true); shapes.set(st, s); }
    return s;
  }
  /* Fills a shape with the current fillStyle (broad nibs also get their hairline with the strokeStyle). */
  function paint(c, sh) {
    c.fill(sh.fill);
    if (sh.line) { c.lineWidth = sh.hair; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(sh.line); }
  }
  const boxes = new WeakMap();
  function bbox(st) {
    let c = boxes.get(st);
    if (!c) {
      let b = [Infinity, Infinity, -Infinity, -Infinity];
      const p = st.pts;
      for (let i = 0; i < p.length; i += 4) {
        if (p[i] < b[0]) b[0] = p[i]; if (p[i + 1] < b[1]) b[1] = p[i + 1];
        if (p[i] > b[2]) b[2] = p[i]; if (p[i + 1] > b[3]) b[3] = p[i + 1];
      }
      const pad = st.w * 0.7 + 1;
      c = { raw: [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad], m: null, b: null };
      boxes.set(st, c);
    }
    if (!st.m) return c.raw;
    if (c.m !== st.m) { // moved, scaled or rotated: box the transformed corners
      const r = c.raw, xs = [], ys = [];
      for (const [x, y] of [[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]]]) {
        const q = M.apply(st.m, x, y); xs.push(q[0]); ys.push(q[1]);
      }
      c.m = st.m; c.b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    }
    return c.b;
  }

  /* The stroke's box before any placement. */
  function rawBox(st) { bbox(st); return boxes.get(st).raw; }

  /* Decorative lines under a stretch of writing, in page units: x0..x1 along band b (top, waist, base, bottom).
   * lw is the base line width. Uses the context's strokeStyle/fillStyle colour. */
  const LINES = { guides: 'Guides', base: 'Baseline', double: 'Double', dashed: 'Dashed', dotted: 'Dots', wave: 'Wave', zigzag: 'Zigzag', swash: 'Swash' };
  function drawLines(c, kind, x0, x1, b, xh, lw) {
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    const a0 = c.globalAlpha;
    const hl = (y, w, dash, alpha) => {
      c.globalAlpha = a0 * (alpha == null ? 1 : alpha);
      c.setLineDash(dash || []); c.lineWidth = w;
      c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
    };
    const path = (f, w) => {
      c.setLineDash([]); c.lineWidth = w; c.beginPath();
      const step = Math.max(0.5, xh * 0.03);
      for (let x = x0; x <= x1 + 1e-6; x += step) { const y = f(x); if (x === x0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.stroke();
    };
    const under = b.base + xh * 0.12;
    switch (kind) {
      case 'guides':
        hl(b.top, lw * 0.7, [lw * 4, lw * 4], 0.45); hl(b.bottom, lw * 0.7, [lw * 4, lw * 4], 0.45);
        hl(b.waist, lw * 0.8, null, 0.65); hl(b.base, lw * 1.2); break;
      case 'base': hl(b.base, lw); break;
      case 'double': hl(under - xh * 0.05, lw); hl(under + xh * 0.09, lw * 0.6); break;
      case 'dashed': hl(under, lw, [lw * 5, lw * 4]); break;
      case 'dotted': hl(under, lw * 1.8, [0.01, lw * 5]); break;
      case 'wave': path(x => under + Math.sin(((x - x0) / (xh * 0.9)) * Math.PI * 2) * xh * 0.07, lw); break;
      case 'zigzag': path(x => { const t = ((x - x0) / (xh * 0.45)) % 2; return under + ((t < 1 ? t : 2 - t) - 0.5) * xh * 0.16; }, lw); break;
      case 'swash': { // an underline flourish drawn with a broad nib: thin start, swelling middle, curled end
        const pts = [], n = 120, len = x1 - x0;
        for (let i = 0; i <= n; i++) {
          const u = i / n;
          let x = x0 + len * u, y = under + xh * 0.1 - Math.sin(u * Math.PI) * xh * 0.12;
          if (u > 0.85) { const v = (u - 0.85) / 0.15; x = x1 - xh * 0.3 + Math.cos(v * Math.PI * 1.2) * xh * 0.3; y = under - xh * 0.02 - Math.sin(v * Math.PI * 1.2) * xh * 0.22; }
          pts.push(x, y, 1, i * 8);
        }
        c.setLineDash([]);
        paint(c, broad({ k: 'broad', a: 30, w: Math.max(lw * 4, xh * 0.1), pts }, pts.length / 4));
        break;
      }
    }
    c.restore();
  }

  /* 2D affine transforms in the canvas order [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f.
   * A stroke's optional m places it on the page after styling (moved, resized, rotated). */
  const M = {
    mul: (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3],
      A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]],
    apply: (A, x, y) => [A[0] * x + A[2] * y + A[4], A[1] * x + A[3] * y + A[5]],
    inv: A => {
      const d = A[0] * A[3] - A[1] * A[2];
      return [A[3] / d, -A[1] / d, -A[2] / d, A[0] / d, (A[2] * A[5] - A[3] * A[4]) / d, (A[1] * A[4] - A[0] * A[5]) / d];
    },
    move: (dx, dy) => [1, 0, 0, 1, dx, dy],
    /* scale s and rotate rad around the point (px, py) */
    about: (px, py, s, rad) => {
      const c = Math.cos(rad) * s, n = Math.sin(rad) * s;
      return [c, n, -n, c, px - c * px + n * py, py - n * px - c * py];
    },
  };
  const ID = [1, 0, 0, 1, 0, 0];
  /* Applies T after a stroke's own placement. */
  function place(st, T) { st.m = M.mul(T, st.m || ID); }

  /* Paints a stroke with its placement. */
  function draw(c, st, sh) {
    if (!st.m) { paint(c, sh || shapeOf(st)); return; }
    c.save(); c.transform(st.m[0], st.m[1], st.m[2], st.m[3], st.m[4], st.m[5]);
    paint(c, sh || shapeOf(st));
    c.restore();
  }

  /* The topmost stroke within tol of page point (x, y), or -1. */
  function hit(strokes, x, y, tol) {
    for (let i = strokes.length - 1; i >= 0; i--) {
      const st = strokes[i], b = bbox(st);
      if (x < b[0] - tol || x > b[2] + tol || y < b[1] - tol || y > b[3] + tol) continue;
      let px = x, py = y, t = tol;
      if (st.m) { [px, py] = M.apply(M.inv(st.m), x, y); t = tol / Math.hypot(st.m[0], st.m[1]); }
      const p = st.pts, r = st.w * 0.6 + t;
      if (p.length === 4 && Math.hypot(px - p[0], py - p[1]) <= r) return i;
      for (let k = 0; k + 4 < p.length; k += 4) {
        const ax = p[k], ay = p[k + 1], dx = p[k + 4] - ax, dy = p[k + 5] - ay, l2 = dx * dx + dy * dy;
        const u = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
        if (Math.hypot(px - ax - u * dx, py - ay - u * dy) <= r) return i;
      }
    }
    return -1;
  }

  /* True if any part of raw points p passes within r of (x, y). */
  function near(p, x, y, r) {
    if (p.length === 4) return Math.hypot(x - p[0], y - p[1]) <= r;
    for (let k = 0; k + 4 < p.length; k += 4) {
      const ax = p[k], ay = p[k + 1], dx = p[k + 4] - ax, dy = p[k + 5] - ay, l2 = dx * dx + dy * dy;
      const u = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
      if (Math.hypot(x - ax - u * dx, y - ay - u * dy) <= r) return true;
    }
    return false;
  }
  /* The eraser: a circle of radius r at page point (x, y). whole = remove every stroke it touches; otherwise cut
   * the touched part out and keep the pieces either side as their own strokes (same pen, placement and look).
   * Returns the new stroke list, or the same list if nothing was touched. */
  function erase(strokes, x, y, r, whole) {
    let touched = false;
    const out = [];
    for (const st of strokes) {
      const b = bbox(st);
      if (x < b[0] - r || x > b[2] + r || y < b[1] - r || y > b[3] + r) { out.push(st); continue; }
      let px = x, py = y, rr = r;
      if (st.m) { [px, py] = M.apply(M.inv(st.m), x, y); rr = r / Math.hypot(st.m[0], st.m[1]); }
      rr += st.w * 0.3;
      if (!near(st.pts, px, py, rr)) { out.push(st); continue; }
      touched = true;
      if (whole) continue;
      // add points along long segments so the cut lands where the eraser is
      const p = st.pts, q = [], step = Math.max(0.3, rr / 3);
      for (let k = 0; k < p.length; k += 4) {
        q.push(p[k], p[k + 1], p[k + 2], p[k + 3]);
        if (k + 4 < p.length) {
          const n = Math.ceil(Math.hypot(p[k + 4] - p[k], p[k + 5] - p[k + 1]) / step);
          for (let j = 1; j < n; j++) {
            const u = j / n;
            q.push(p[k] + (p[k + 4] - p[k]) * u, p[k + 1] + (p[k + 5] - p[k + 1]) * u,
              p[k + 2] + (p[k + 6] - p[k + 2]) * u, p[k + 3] + (p[k + 7] - p[k + 3]) * u);
          }
        }
      }
      let cur = [];
      const keep = () => { if (cur.length >= 8) out.push(Object.assign({}, st, { pts: cur })); cur = []; };
      for (let k = 0; k < q.length; k += 4) {
        if (Math.hypot(q[k] - px, q[k + 1] - py) <= rr) keep();
        else cur.push(q[k], q[k + 1], q[k + 2], q[k + 3]);
      }
      keep();
    }
    return touched ? out : strokes;
  }

  /* Groups strokes into words, the way a reader would. Returns a word id per stroke index.
   * 1. Lines: strokes written on the same guide row (from where they were written) and placed together.
   * 2. Letters: along a line, strokes whose extents overlap sideways are one letter (an i and its dot, a t and its
   *    bar, joined cursive).
   * 3. Words: the gaps between letters fall into two kinds, small inside a word and wide between words. The cut is
   *    put in the biggest jump between the sorted gaps, so it adapts to tight or loose handwriting. */
  function words(strokes, L) {
    const id = new Array(strokes.length), lines = new Map();
    strokes.forEach((st, i) => {
      const p = st.pts;
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (let k = 0; k < p.length; k += 4) {
        if (p[k] < x0) x0 = p[k]; if (p[k] > x1) x1 = p[k];
        if (p[k + 1] < y0) y0 = p[k + 1]; if (p[k + 1] > y1) y1 = p[k + 1];
      }
      const xh = (L && L.xh) || st.h || 56, cy = (y0 + y1) / 2;
      // a tall stroke (ascender or descender) belongs to the row its x-height part sits in
      const row = L ? rowAt(L, Math.min(Math.max(cy, y0 + xh * 0.5), y1 - xh * 0.3)) : Math.round(cy / (xh * 3));
      const key = row + '|' + (st.m ? st.m.map(v => v.toFixed(2)).join(',') : '');
      if (!lines.has(key)) lines.set(key, { xh, items: [] });
      const pad = st.w * 0.35;
      lines.get(key).items.push({ i, x0: x0 - pad, x1: x1 + pad });
    });
    let next = 0;
    for (const { xh, items } of lines.values()) {
      items.sort((a, b) => a.x0 - b.x0);
      const letters = [];
      for (const it of items) {
        const b = letters[letters.length - 1];
        if (b && it.x0 <= b.x1 + xh * 0.05) { b.x1 = Math.max(b.x1, it.x1); b.items.push(it.i); }
        else letters.push({ x0: it.x0, x1: it.x1, items: [it.i] });
      }
      const gaps = letters.slice(1).map((b, j) => b.x0 - letters[j].x1);
      const big = xh * 0.5, sorted = gaps.slice().sort((a, b) => a - b);
      let cut = Infinity;
      if (sorted.length) {
        if (sorted[0] >= big) cut = sorted[0] - 1e-6; // every gap is a word gap (joined-up cursive)
        else {
          cut = Math.max(big, sorted[sorted.length - 1] + 1e-6); // until a word gap is found: one word
          let best = 0;
          for (let j = 0; j < sorted.length - 1; j++) {
            const lo = sorted[j], hi = sorted[j + 1];
            if (hi >= big * 0.8 && hi - lo > best) { best = hi - lo; cut = (lo + hi) / 2; }
          }
          cut = Math.min(Math.max(cut, xh * 0.35), xh * 1.2);
        }
      }
      let w = next++;
      letters.forEach((b, j) => { if (j > 0 && gaps[j - 1] > cut) w = next++; for (const i of b.items) id[i] = w; });
    }
    return id;
  }
  function bboxAll(strokes) {
    if (!strokes.length) return null;
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const st of strokes) {
      const s = bbox(st);
      b[0] = Math.min(b[0], s[0]); b[1] = Math.min(b[1], s[1]); b[2] = Math.max(b[2], s[2]); b[3] = Math.max(b[3], s[3]);
    }
    return b;
  }

  window.InklineInk = { SCRIPTS, PENS, SIZES, DRILLS, W, H, layout, band, rowAt, lean, drawGuides, ghosts,
    shape, shapeOf, paint, draw, bbox, bboxAll, rawBox, M, place, hit, words, erase, LINES, drawLines };
})();
