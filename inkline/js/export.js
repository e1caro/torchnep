/* Inkline export: renders a page with the chosen ink, paper and effect at Instagram sizes, as an image
 * or as a "write-on" video that replays the strokes in the order and rhythm they were written. */
(function () {
  'use strict';
  const T = window.InklineInk;

  const FORMATS = {
    post: { name: 'Post', w: 1080, h: 1350, note: 'Instagram post · 4:5' },
    square: { name: 'Square', w: 1080, h: 1080, note: 'Square post · 1:1' },
    story: { name: 'Story', w: 1080, h: 1920, note: 'Story or reel · 9:16' },
  };
  const EFFECTS = {
    plain: 'Plain', gold: 'Gold foil', twotone: 'Two-tone', glow: 'Glow', shadow: 'Shadow', rough: 'Dry ink',
  };

  let noise = null;
  function noiseCanvas() {
    if (noise) return noise;
    noise = document.createElement('canvas');
    noise.width = noise.height = 256;
    const c = noise.getContext('2d'), im = c.createImageData(256, 256);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = Math.random() * 255;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
      im.data[i + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    return noise;
  }
  /* A speckle mask: mostly transparent with scattered opaque grains (used to wear the ink away). */
  let speckle = null;
  function speckleCanvas() {
    if (speckle) return speckle;
    speckle = document.createElement('canvas');
    speckle.width = speckle.height = 256;
    const c = speckle.getContext('2d'), im = c.createImageData(256, 256);
    for (let i = 0; i < im.data.length; i += 4) {
      const r = Math.random();
      im.data[i + 3] = r > 0.82 ? 255 : r > 0.7 ? 110 : 0;
    }
    c.putImageData(im, 0, 0);
    return speckle;
  }

  function luminance(hex) {
    const n = parseInt((hex || '#ffffff').slice(1), 16);
    const ch = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
  }
  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  /* Where the page lands on an OW x OH canvas: scale k and offset (ox, oy).
   * fit: the writing fills the frame; page: the whole page; free: wherever the person placed it (style.cam). */
  function frame(doc, L, OW, OH, style) {
    if (style.layout === 'free' && style.cam) {
      const k = style.cam.z * OW / 1080;
      return { k, ox: OW / 2 - style.cam.cx * k, oy: OH / 2 - style.cam.cy * k };
    }
    const bb = style.layout === 'fit' ? T.bboxAll(doc.strokes) : null;
    if (bb) {
      const pad = L.xh * 0.25;
      const bw = bb[2] - bb[0] + pad * 2, bh = bb[3] - bb[1] + pad * 2;
      const k = Math.min(OW * 0.82 / bw, OH * 0.82 / bh, (OW / L.W) * 4);
      return { k, ox: OW / 2 - ((bb[0] + bb[2]) / 2) * k, oy: OH / 2 - ((bb[1] + bb[3]) / 2) * k };
    }
    const k = Math.min(OW / L.W, OH / L.H);
    return { k, ox: (OW - L.W * k) / 2, oy: (OH - L.H * k) / 2 };
  }
  /* The free-layout camera that shows exactly what frame F shows. */
  function camOf(F, OW, OH) { return { cx: (OW / 2 - F.ox) / F.k, cy: (OH / 2 - F.oy) / F.k, z: F.k * 1080 / OW }; }

  /* A background photo (kept outside the saved style because it is large). */
  let photo = null;
  function setPhoto(img) { photo = img; }
  const hasPhoto = style => !!(style.photo && photo);
  function drawPhoto(o, OW, OH, shade) {
    const pw = photo.naturalWidth || photo.width, ph = photo.naturalHeight || photo.height;
    const s = Math.max(OW / pw, OH / ph);
    o.drawImage(photo, (OW - pw * s) / 2, (OH - ph * s) / 2, pw * s, ph * s);
    if (shade) { o.fillStyle = shade < 0 ? `rgba(0,0,0,${-shade * 0.7})` : `rgba(255,255,255,${shade * 0.7})`; o.fillRect(0, 0, OW, OH); }
  }

  const inkLayer = document.createElement('canvas');
  const LINE_W = { s: 1.5, m: 2.8, b: 5.5 }; // line weights in pixels of a 1080-wide image
  /* A stroke's own look: the page style with the stroke's overrides (o) on top. */
  const lookOf = (style, st) => (st.o ? Object.assign({}, style, st.o) : style);
  const lookKey = st => (st.o ? `${st.o.ink || ''}|${st.o.ink2 || ''}|${st.o.fx || ''}` : '');

  /* Draws the page onto canvas `out` at its current size and returns the frame it used.
   * opts.upto = { i, n }: draw strokes before i whole and only n points of stroke i (video frames).
   * opts.opaque: never leave the paper transparent (video). */
  function render(out, doc, style, opts) {
    opts = opts || {};
    const OW = out.width, OH = out.height, u = OW / 1080;
    const L = T.layout(doc.g), F = opts.frame || frame(doc, L, OW, OH, style);
    const o = out.getContext('2d');
    o.setTransform(1, 0, 0, 1, 0, 0);
    o.globalCompositeOperation = 'source-over';
    o.shadowColor = 'transparent';
    const pic = hasPhoto(style);
    const transparent = !pic && style.paper === 'transparent' && !opts.opaque;
    const paper = style.paper === 'transparent' ? '#ffffff' : style.paper;
    o.clearRect(0, 0, OW, OH);
    if (pic) drawPhoto(o, OW, OH, style.shade || 0);
    else if (!transparent) {
      o.fillStyle = paper; o.fillRect(0, 0, OW, OH);
      if (style.grain) {
        o.save();
        o.globalAlpha = luminance(paper) > 0.4 ? 0.07 : 0.1;
        o.globalCompositeOperation = luminance(paper) > 0.4 ? 'multiply' : 'screen';
        o.fillStyle = o.createPattern(noiseCanvas(), 'repeat');
        o.fillRect(0, 0, OW, OH);
        o.restore();
      }
    }
    if (style.guides) {
      o.setTransform(F.k, 0, 0, F.k, F.ox, F.oy);
      const dark = pic ? (style.shade || 0) < 0 : !transparent && luminance(paper) < 0.35;
      const base = dark ? '#ffffff' : '#0066cc';
      if (!style.gstyle || style.gstyle === 'guides') {
        T.drawGuides(o, L, -1e4, 1e4, 1.2 / F.k * u, { strong: rgba(base, 0.32), mid: rgba(base, 0.22), soft: rgba(base, 0.13) });
      } else {
        o.strokeStyle = o.fillStyle = rgba(base, 0.5);
        for (let i = 0; i < L.rows; i++) T.drawLines(o, style.gstyle, L.ml - L.xh * 0.4, L.W - L.mr + L.xh * 0.4, T.band(L, i), L.xh, 2 / F.k * u);
      }
      o.setTransform(1, 0, 0, 1, 0, 0);
    }

    // lines that belong to a group of strokes: drawn behind them, moving, scaling and turning with them
    const S = doc.strokes, lineGroups = new Map();
    for (const st of S) if (st.ln) { if (!lineGroups.has(st.ln.id)) lineGroups.set(st.ln.id, []); lineGroups.get(st.ln.id).push(st); }
    for (const list of lineGroups.values()) {
      const ln = list[0].ln;
      let x0 = Infinity, x1 = -Infinity, cy = 0;
      for (const st of list) { const r = T.rawBox(st); x0 = Math.min(x0, r[0]); x1 = Math.max(x1, r[2]); cy += (r[1] + r[3]) / 2; }
      const m = list[0].m, xh = L.xh, look = lookOf(style, list[0]);
      o.save();
      o.setTransform(F.k, 0, 0, F.k, F.ox, F.oy);
      if (m) o.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
      o.strokeStyle = o.fillStyle = ln.c || look.ink;
      T.drawLines(o, ln.s, x0 - xh * 0.2, x1 + xh * 0.2, T.band(L, T.rowAt(L, cy / list.length)), xh, (LINE_W[ln.wt] || LINE_W.m) / F.k * u);
      o.restore();
    }

    // strokes that share a look are inked together, in order of first appearance
    const last = opts.upto ? Math.min(opts.upto.i, S.length) : S.length;
    const groups = new Map();
    const add = (i, n) => {
      const k = lookKey(S[i]);
      if (!groups.has(k)) groups.set(k, { look: lookOf(style, S[i]), items: [] });
      groups.get(k).items.push([i, n]);
    };
    for (let i = 0; i < last; i++) add(i, 0);
    if (opts.upto && opts.upto.n > 0 && S[opts.upto.i]) add(opts.upto.i, opts.upto.n);
    for (const g of groups.values()) inkPass(o, S, g, F, OW, OH, u);
    return F;
  }

  function inkPass(o, S, g, F, OW, OH, u) {
    const look = g.look;
    // 1. the strokes in solid black on their own layer
    if (inkLayer.width !== OW || inkLayer.height !== OH) { inkLayer.width = OW; inkLayer.height = OH; }
    const ic = inkLayer.getContext('2d');
    ic.setTransform(1, 0, 0, 1, 0, 0);
    ic.globalCompositeOperation = 'source-over';
    ic.clearRect(0, 0, OW, OH);
    ic.setTransform(F.k, 0, 0, F.k, F.ox, F.oy);
    ic.fillStyle = ic.strokeStyle = '#000';
    const mine = [];
    for (const [i, n] of g.items) {
      T.draw(ic, S[i], n ? T.shape(S[i], n, false) : null);
      mine.push(S[i]);
    }

    // 2. colour it: everything drawn takes this look's fill
    ic.setTransform(1, 0, 0, 1, 0, 0);
    const bb = T.bboxAll(mine) || [0, 0, 1080, 1350];
    const bx0 = bb[0] * F.k + F.ox, by0 = bb[1] * F.k + F.oy, bx1 = bb[2] * F.k + F.ox, by1 = bb[3] * F.k + F.oy;
    ic.globalCompositeOperation = 'source-in';
    if (look.fx === 'gold') {
      const gr = ic.createLinearGradient(bx0, by0, bx1, by1);
      [['#7a5a16', 0], ['#e8cd7a', 0.22], ['#a8801f', 0.4], ['#f7e6a6', 0.58], ['#9b7422', 0.78], ['#d9b65a', 1]]
        .forEach(([c, s]) => gr.addColorStop(s, c));
      ic.fillStyle = gr;
    } else if (look.fx === 'twotone') {
      const gr = ic.createLinearGradient(bx0, by0, bx1, by1 * 0.25 + by0 * 0.75);
      gr.addColorStop(0, look.ink); gr.addColorStop(1, look.ink2);
      ic.fillStyle = gr;
    } else {
      ic.fillStyle = look.ink;
    }
    ic.fillRect(0, 0, OW, OH);
    if (look.fx === 'gold') { // foil sparkle
      ic.globalCompositeOperation = 'source-atop';
      ic.globalAlpha = 0.28;
      ic.fillStyle = ic.createPattern(noiseCanvas(), 'repeat');
      ic.fillRect(0, 0, OW, OH);
      ic.globalAlpha = 1;
    }
    if (look.fx === 'rough') { // dry brush: wear grains out of the ink
      ic.globalCompositeOperation = 'destination-out';
      ic.globalAlpha = 0.55;
      ic.fillStyle = ic.createPattern(speckleCanvas(), 'repeat');
      ic.fillRect(0, 0, OW, OH);
      ic.globalAlpha = 1;
    }
    ic.globalCompositeOperation = 'source-over';

    // 3. lay the ink on the page with its effect
    if (look.fx === 'shadow') {
      o.shadowColor = 'rgba(0,0,0,0.32)'; o.shadowBlur = 10 * u; o.shadowOffsetX = 4 * u; o.shadowOffsetY = 7 * u;
      o.drawImage(inkLayer, 0, 0);
    } else if (look.fx === 'glow') {
      o.shadowColor = look.ink2; o.shadowBlur = 26 * u;
      o.drawImage(inkLayer, 0, 0); o.drawImage(inkLayer, 0, 0);
      o.shadowBlur = 8 * u; o.drawImage(inkLayer, 0, 0);
    } else if (look.fx === 'gold') {
      o.shadowColor = 'rgba(90,60,10,0.45)'; o.shadowBlur = 2 * u; o.shadowOffsetY = 1.5 * u;
      o.drawImage(inkLayer, 0, 0);
    } else {
      o.drawImage(inkLayer, 0, 0);
    }
    o.shadowColor = 'transparent'; o.shadowBlur = 0; o.shadowOffsetX = o.shadowOffsetY = 0;
  }

  function stamp() {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  }

  function makeImage(doc, style) {
    const f = FORMATS[style.fmt] || FORMATS.post;
    const c = document.createElement('canvas');
    c.width = f.w; c.height = f.h;
    render(c, doc, style);
    return new Promise(res => c.toBlob(b => res(new File([b], `inkline-${stamp()}.png`, { type: 'image/png' })), 'image/png'));
  }

  function videoType() {
    if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return null;
    for (const t of ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']) {
      if (MediaRecorder.isTypeSupported(t)) return t;
    }
    return null;
  }

  /* Replays the strokes in real time onto a canvas and records it. Gaps between strokes are shortened and
   * the whole thing is sped up to last at most about 12 seconds. */
  function makeVideo(doc, style, onProgress) {
    const type = videoType();
    if (!type) return Promise.reject(new Error('This browser cannot record video.'));
    const f = FORMATS[style.fmt] || FORMATS.post;
    const c = document.createElement('canvas');
    c.width = f.w; c.height = f.h;
    c.style.cssText = 'position:fixed;left:-99999px;top:0;width:10px;height:10px;opacity:0;pointer-events:none';
    document.body.appendChild(c);
    const L = T.layout(doc.g), F = frame(doc, L, f.w, f.h, style);
    const items = [];
    let total = 0;
    for (const st of doc.strokes) {
      const p = st.pts, n = p.length / 4, d = Math.max(90, p[(n - 1) * 4 + 3] - p[3]);
      items.push({ st, start: total, d });
      total += d + 160;
    }
    const speed = Math.max(1.4, total / 11000), lead = 500, hold = 1600;
    const playMs = total / speed;
    const stream = c.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8e6 });
    const chunks = [];
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    return new Promise((resolve, reject) => {
      rec.onstop = () => {
        c.remove();
        const ext = type.startsWith('video/mp4') ? 'mp4' : 'webm';
        resolve(new File([new Blob(chunks, { type: type.split(';')[0] })], `inkline-${stamp()}.${ext}`, { type: type.split(';')[0] }));
      };
      rec.onerror = e => { c.remove(); reject(e.error || new Error('Recording failed')); };
      const t0 = performance.now();
      const draw = () => {
        const el = performance.now() - t0;
        const tt = Math.max(0, el - lead) * speed;
        let i = 0, n = 0;
        while (i < items.length && items[i].start + items[i].d <= tt) i++;
        if (i < items.length && tt > items[i].start) {
          const p = items[i].st.pts, t1 = p[3] + (tt - items[i].start);
          while (n < p.length / 4 && p[n * 4 + 3] <= t1) n++;
        }
        render(c, doc, style, { upto: { i, n }, opaque: true, frame: F });
        if (onProgress) onProgress(Math.min(1, el / (lead + playMs + hold)));
        if (el < lead + playMs + hold) setTimeout(draw, 1000 / 30);
        else setTimeout(() => rec.stop(), 120);
      };
      render(c, doc, style, { upto: { i: 0, n: 0 }, opaque: true, frame: F });
      rec.start(250);
      draw();
    });
  }

  /* Inside a Claude artifact the page may not download or use Web Share itself: the host's `downloads`
   * capability saves the file instead (in the Claude iOS app it opens the share sheet). */
  let hostSave = null;
  try {
    if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { hostSave = d; }, () => {});
  } catch (e) { /* not inside Claude */ }

  /* In the iPhone app (Capacitor) the file is written to the app's cache and handed to the native share sheet,
   * which lists Instagram, Save Image / Save Video and Messages. */
  const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  function toBase64(blob) {
    return new Promise((ok, fail) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result).split(',')[1]);
      r.onerror = () => fail(r.error);
      r.readAsDataURL(blob);
    });
  }
  async function nativeSend(file) {
    const { Filesystem, Share } = window.Capacitor.Plugins;
    const { uri } = await Filesystem.writeFile({ path: file.name, data: await toBase64(file), directory: 'CACHE' });
    try { await Share.share({ files: [uri] }); return 'shared'; }
    catch (e) { if (/cancel/i.test(String(e && e.message))) return 'cancelled'; throw e; }
  }

  /* Opens the phone's share sheet (Instagram, Photos, Messages...) or downloads the file. */
  async function share(file) {
    if (isNative()) {
      try { return await nativeSend(file); }
      catch (e) { return 'failed'; }
    }
    if (hostSave) {
      try { await hostSave.save({ filename: file.name, data: file }); return 'shared'; }
      catch (e) {
        if (e && e.code === 'declined') return 'cancelled';
        if (e && e.code === 'rate_limited') return 'busy';
        if (e && e.code === 'host_unavailable') return 'host';
      }
    }
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return 'shared'; }
      catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return 'saved';
  }
  const canShareFiles = () => !!(isNative() || hostSave || (navigator.canShare && navigator.share));
  /* True when the phone's own share sheet opens, which is where Instagram appears. */
  const nativeShare = () => isNative() || (!hostSave && !!(navigator.canShare && navigator.share));

  window.InklineExport = { FORMATS, EFFECTS, render, frame, camOf, setPhoto, hasPhoto, makeImage, makeVideo, videoType, share, canShareFiles, nativeShare, isNative, luminance, rgba };
})();
