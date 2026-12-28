// Only in the packed copy of the game (tools/pack.mjs). Some hosts serve a short list of file types and refuse the
// rest, so there the models and the effects travel as base64 text (<name>.b64.txt). This gives them back, as bytes,
// to whoever asks for the original name, by fetch or by XMLHttpRequest. The game itself does not know.
(() => {
  const RX = /\.(glb|efkefc|efkmodel|efkmat)(\?[^#]*)?(#.*)?$/i, realFetch = window.fetch.bind(window), XHR = window.XMLHttpRequest;
  const bytes = async url => {
    const r = await realFetch(String(url).replace(/[?#].*$/, '') + '.b64.txt'); if (!r.ok) throw new Error(r.status + ' ' + url);
    const t = (await r.text()).trim(); if (Uint8Array.fromBase64) return Uint8Array.fromBase64(t).buffer;
    const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer;
  };
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input?.url ?? String(input); if (!RX.test(url)) return realFetch(input, init);
    const b = await bytes(url); return new Response(b, { status: 200, headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(b.byteLength) } });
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
  window.__packed = true;
})();
