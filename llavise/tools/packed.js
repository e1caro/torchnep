// Only in the packed copy of the game (tools/pack.mjs). Some hosts serve a short list of file types and refuse the
// rest, so there the models and the effects travel as base64 text (<name>.b64.txt). This gives them back, as bytes,
// to whoever asks for the original name, by fetch or by XMLHttpRequest. The game itself does not know.
// INDEX: the small files that travel together, and in which of paquetes/<name>.txt; a package is let go a while after its last use.
(() => {
  const INDEX = /*INDEX*/{}, BASE = new URL('.', document.baseURI).href, open = new Map(), TYPE = { webp: 'image/webp', json: 'application/json' };
  const key = url => { try { const u = new URL(url, document.baseURI); u.search = u.hash = ''; if (u.href.startsWith(BASE)) return decodeURIComponent(u.href.slice(BASE.length)); const m = /\/((?:assets|story|vendor)\/.*)$/.exec(u.pathname); return m && decodeURIComponent(m[1]); } catch (e) { return null; } };
  const raw = t => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(t).buffer; const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  const packed = async k => {
    const name = INDEX[k]; let p = open.get(name); if (!p) { p = { ready: realFetch(BASE + 'paquetes/' + name + '.txt').then(r => { if (!r.ok) throw new Error(r.status + ' ' + name); return r.json(); }) }; p.ready.catch(() => open.delete(name)); open.set(name, p); }
    clearTimeout(p.t); p.t = setTimeout(() => open.delete(name), 40000); const v = (await p.ready)[k]; return v[0] === 't' ? new TextEncoder().encode(v.slice(1)).buffer : raw(v.slice(1));
  };
  const RX = /\.(glb|efkefc|efkmodel|efkmat)(\?[^#]*)?(#.*)?$/i, realFetch = window.fetch.bind(window), XHR = window.XMLHttpRequest;
  const bytes = async url => {
    const k = key(url); if (k in INDEX) return packed(k);
    const r = await realFetch(String(url).replace(/[?#].*$/, '') + '.b64.txt'); if (!r.ok) throw new Error(r.status + ' ' + url);
    return raw((await r.text()).trim());
  };
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input?.url ?? String(input); const k = key(url), inside = k != null && k in INDEX; if (!inside && !RX.test(url)) return realFetch(input, init);
    const b = await bytes(url); return new Response(b, { status: 200, headers: { 'Content-Type': (inside && TYPE[k.split('.').pop()]) || 'application/octet-stream', 'Content-Length': String(b.byteLength) } });
  };
  window.XMLHttpRequest = class extends XHR {
    open(method, url, ...rest) { this._packed = RX.test(String(url)) ? String(url) : null; if (!this._packed) super.open(method, url, ...rest); }
    send(body) {
      if (!this._packed) return super.send(body);
      const set = (k, value) => Object.defineProperty(this, k, { value, configurable: true });
      bytes(this._packed).then(b => { set('response', b); set('status', 200); set('readyState', 4); this.dispatchEvent(new ProgressEvent('load')); },
        () => { set('status', 404); set('readyState', 4); this.dispatchEvent(new ProgressEvent('error')); });
    }
  };
  window.__packed = true; window.__muestra = /*MUESTRA*/0;
})();
