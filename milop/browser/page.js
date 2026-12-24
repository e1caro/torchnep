() => {
  // What Milop sees and touches of a page. It runs inside the page each time it is needed and leaves behind only the
  // numbers of the things it has named.
  const KEY = '__milop', LIMIT = 9000;
  const clean = s => (s || '').replace(/[\s\u00a0\u200b]+/g, ' ').trim();
  const cut = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  const lower = s => clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  const seen = e => {
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    const c = getComputedStyle(e); return c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > .05;
  };
  // Of a page inside another, where it is on the window.
  const shift = e => { let x = 0, y = 0, w = e.ownerDocument.defaultView; while (w && w.frameElement) { const r = w.frameElement.getBoundingClientRect(); x += r.left; y += r.top; w = w.parent; } return [x, y]; };

  const nameOf = e => {
    const by = e.getAttribute('aria-labelledby'), root = e.getRootNode();
    // A label often has the field itself inside: its words are not part of the name.
    const words = l => { const c = l.cloneNode(true); for (const x of c.querySelectorAll('select,input,textarea,button,script,style')) x.remove(); return c.textContent; };
    const lab = e.labels && e.labels.length ? [...e.labels].map(words).join(' ') : '';
    const img = e.querySelector && e.querySelector('img[alt],svg title');
    return cut(clean(e.getAttribute('aria-label') || by && by.split(/\s+/).map(i => { const x = root.getElementById && root.getElementById(i); return x ? x.innerText : ''; }).join(' ')
      || lab || (/^(button|submit|reset)$/.test(e.type) && e.value) || (e.matches('input,select,textarea') ? '' : e.innerText) || e.placeholder || e.title || img && (img.alt || img.textContent) || e.name || ''), 160);
  };
  // What only the person may fill in.
  const secret = e => {
    if (!e.matches('input')) return '';
    const ac = e.autocomplete || '', t = lower([e.name, e.id, e.placeholder, e.getAttribute('aria-label'), e.labels && e.labels[0] && e.labels[0].innerText].join(' '));
    if (e.type === 'password' || /password/.test(ac)) return 'contraseña';
    if (/^cc-/.test(ac) || /\b(cvv|cvc|csc|iban)\b|card.?num|numero de (la )?tarjeta|(tarjeta|card).*(caduc|expir)|(caduc|expir).*(tarjeta|card)|cardnumber|securitycode|codigo de seguridad/.test(t)) return 'datos de la tarjeta';
    if (ac === 'one-time-code' || /\b(otp|sms ?code|codigo (sms|de verificacion))\b/.test(t)) return 'código que te mandan';
    return '';
  };
  const ROLES = 'button,link,option,gridcell,tab,menuitem,menuitemradio,checkbox,radio,switch,combobox,textbox,searchbox,slider,spinbutton'.split(',');
  const kindOf = e => {
    const t = e.tagName, role = e.getAttribute('role');
    if (t === 'SELECT') return 'lista';
    if (t === 'TEXTAREA' || e.isContentEditable && (!e.parentElement || !e.parentElement.isContentEditable)) return 'campo';
    if (t === 'INPUT') {
      if (/^(submit|button|image|reset)$/.test(e.type)) return 'botón';
      if (e.type === 'checkbox') return 'casilla'; if (e.type === 'radio') return 'opción';
      if (/^(hidden|file|color|range)$/.test(e.type)) return ''; return 'campo';
    }
    if (t === 'BUTTON' || t === 'SUMMARY') return 'botón';
    if (t === 'A' && e.hasAttribute('href')) return 'enlace';
    if (ROLES.includes(role)) return /checkbox|switch/.test(role) ? 'casilla' : /radio|option/.test(role) ? 'opción' : /box$/.test(role) ? 'campo' : role === 'link' ? 'enlace' : 'botón';
    if (e.hasAttribute('onclick') || getComputedStyle(e).cursor === 'pointer' && e.parentElement && getComputedStyle(e.parentElement).cursor !== 'pointer') {
      const s = clean(e.innerText); if (s && s.length < 90 && !e.querySelector('a[href],button,input,select')) return 'botón';
    }
    return '';
  };
  const off = e => e.disabled || e.getAttribute('aria-disabled') === 'true';
  const onNow = e => e.checked || e.getAttribute('aria-checked') === 'true' || e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-pressed') === 'true';
  const search = e => e.type === 'search' || e.getAttribute('role') === 'searchbox' || /\b(q|k|s|query|search|busc\w*|encuentra)\b/.test(lower([e.name, e.id, e.placeholder, e.getAttribute('aria-label')].join(' ').replace(/[_-]/g, ' ')));

  // Which detail of the person a field asks for, if it is one of those: «nombre» may be only a part of the name.
  const dataOf = e => {
    const by = { name: 'nombre_completo', 'given-name': 'nombre', 'family-name': 'apellidos', tel: 'telefono', 'tel-national': 'telefono', email: 'correo', 'street-address': 'direccion', 'address-line1': 'direccion', 'postal-code': 'codigo_postal', 'address-level2': 'ciudad' }[(e.autocomplete || '').split(' ').pop()];
    if (by) return by; if (!/^(text|email|tel|number|textarea)$/.test(e.type || 'text')) return '';
    for (const t of [lower(nameOf(e)), lower([e.name, e.id].join(' ').replace(/[_\-[\].]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2'))]) {
      if (/titular|tarjeta|empresa|usuario|user ?name|cupon|regalo|company/.test(t)) return '';
      const hit = [['codigo_postal', /\bcodigo postal\b|^c\.? ?p\.?\b|\bzip|post(al)? ?code/], ['correo', /\be-? ?mail\b|\bcorreo\b/], ['telefono', /\b(telefono|movil|tfno|phone|mobile)\b/], ['nombre_completo', /\bnombre (y|completo)\b|full ?name/], ['apellidos', /\bapellidos?\b|surname|last ?name/], ['nombre', /^(tu |su |el )?nombre\b|first ?name|^name\b/], ['direccion', /^(tu |su |la )?(direccion|domicilio|calle)\b|^(street|address)\b/], ['ciudad', /\b(ciudad|localidad|poblacion|municipio)\b|^city\b/]].find(([, re]) => re.test(t));
      if (hit) return hit[0];
    }
    return e.type === 'email' ? 'correo' : '';
  };

  // The box on top of the page, if there is one: nothing else can be used until it goes.
  const onTop = () => {
    const l = [...document.querySelectorAll('dialog[open],[role=dialog],[role=alertdialog],[aria-modal=true]')].filter(e => { if (!seen(e)) return false; const r = e.getBoundingClientRect(); return r.width * r.height > 24000 && r.bottom > 0 && r.top < innerHeight; });
    const at = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    return l.filter(e => e.contains(at)).pop() || l.filter(e => e.getAttribute('aria-modal') === 'true' || e.tagName === 'DIALOG').pop() || null;
  };

  const store = () => window[KEY] || (window[KEY] = { list: [], end: 0 });
  const of = n => store().list[n - 1];

  return {
    pulse: () => (document.readyState === 'complete' ? '' : 'loading ') + location.href + ' ' + (document.body ? document.body.innerText.length + ' ' + document.body.querySelectorAll('*').length : 0),

    cookies: () => {
      const box = [...document.querySelectorAll('[id*=cookie i],[class*=cookie i],[id*=consent i],[class*=consent i],[id*=onetrust],[id*=didomi],[class*=didomi],[id*=gdpr i],[id*=cmp i],[aria-label*=cookie i],[aria-label*=consent i],[role=dialog],[id*=sp_message],[class*=message-container]')]
        .filter(e => seen(e) && /cookie|privacidad|privacy|consent/i.test(e.innerText || '')).slice(0, 12);
      if (!box.length) return false;
      const all = [...new Set(box.flatMap(b => [...b.querySelectorAll('button,a,[role=button],input[type=button],input[type=submit]')]))].filter(seen).map(e => [e, lower(e.innerText || e.value || e.getAttribute('aria-label'))]);
      const want = [/^(rechazar|denegar|no acepto|no aceptar|reject|decline|deny|refuse)( |$)/, /^(solo|aceptar solo|usar solo|permitir solo|only) .*(necesari|esencial|imprescindib|necessary|essential|obligatori)/, /^(continuar|seguir|continue) (sin|without)/, /^(guardar|save|confirmar) .*(prefer|selec|eleccion|config)/, /^(aceptar|acepto|accept|entendido|de acuerdo|vale|ok|got it|agree)/];
      for (const re of want) { const hit = all.find(([, t]) => re.test(t)); if (hit) { hit[0].click(); return true; } }
      return false;
    },

    look: () => {
      const st = store(); st.list = []; const forms = []; let text = '', things = [], filled = 0, blank = false, hidden = [], below = false, above = false, last = 0;
      const top = onTop(), whole = lower((top || document.body).innerText).slice(0, 60000);
      const add = s => { text += s; };
      const walk = (node, x, y) => {
        if (below) return;
        if (node.nodeType === 3) {
          const s = node.nodeValue.replace(/[\s\u00a0]+/g, ' '); if (!s.trim()) { if (s && !/\s$/.test(text)) add(' '); return; }
          const p = node.parentElement; if (!p) return;
          const r = document.createRange(); r.selectNodeContents(node); const q = r.getBoundingClientRect();
          if (q.width < 2 || q.height < 2) return; if (q.bottom + y < -4) { above = true; return; }
          add(cut(s, 700)); last = Math.max(last, q.bottom + y); if (text.length > LIMIT) below = true; return;
        }
        if (node.nodeType !== 1) { if (node.nodeType === 11) for (const c of node.childNodes) walk(c, x, y); return; }
        const t = node.tagName; if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|SVG|svg|HEAD|META|LINK|VIDEO|AUDIO|CANVAS|IMG)$/.test(t)) return;
        const c = getComputedStyle(node); if (c.display === 'none' || node.getAttribute('aria-hidden') === 'true' && !node.querySelector('input')) return;
        const bad = c.visibility === 'hidden';
        if (t === 'IFRAME' || t === 'FRAME') {
          if (!seen(node)) return; let d = null; try { d = node.contentDocument; } catch { /* of another site */ }
          const r = node.getBoundingClientRect();
          if (d && d.body) { add('\n'); walk(d.body, x + r.left, y + r.top); add('\n'); }
          else if (/^https?:/.test(node.src) && r.width > 180 && r.height > 80) { st.list.push(node); const n = st.list.length, nm = cut(clean(node.title || node.name), 60); things.push({ N: n, Kind: 'marco', Name: nm }); add(`\n[${n}] marco de ${new URL(node.src).host}${nm ? ` «${nm}»` : ''}\n`); }
          return;
        }
        const kind = bad ? '' : kindOf(node);
        if (kind) {
          // Some boxes to tick are drawn by what is around them and are themselves out of sight.
          const drawn = seen(node) ? node : /^(casilla|opción)$/.test(kind) && node.labels && [...node.labels].find(seen);
          if (!drawn) { if (!/^(casilla|opción|campo|lista)$/.test(kind)) for (const k of node.childNodes) walk(k, x, y); return; }
          const r = drawn.getBoundingClientRect(); if (r.bottom + y < -4) { above = true; return; }
          const why = secret(node); if (why) { hidden.push(why); if (!node.value) blank = true; add(`\n(aquí va: ${why}. Solo lo rellena el usuario)\n`); return; }
          st.list.push(node); const n = st.list.length; let nm = nameOf(node), more = '';
          const o = { N: n, Kind: kind, Name: nm };
          if (kind === 'campo') { const v = clean(node.value != null ? node.value : node.innerText); o.Search = search(node); o.Date = node.type === 'date'; if (v && !o.Search) filled++; o.Val = cut(v, 120); if (!o.Search) o.Data = dataOf(node); if (v && node.validity && !node.validity.valid) o.Bad = true; more = v ? ` = "${cut(v, 60)}"` : ' (vacío)'; if (/^(date|time|month|datetime-local)$/.test(node.type)) more += ` (${{ date: 'fecha AAAA-MM-DD', time: 'hora HH:MM' }[node.type] || node.type})`; if (!v && !o.Search && (node.required || node.getAttribute('aria-required') === 'true' || /\*\s*$/.test(nm))) { o.Need = true; more += ' obligatorio'; } if (v && node.validity && !node.validity.valid) more += ` (no vale: ${cut(clean(node.validationMessage), 80)})`; }
          if (kind === 'lista') { const l = [...node.options], k = Math.max(0, node.selectedIndex); o.Val = cut(clean(l[k] && l[k].text), 80); o.Opts = l.slice(0, 60).map(p => p.disabled ? '' : cut(clean(p.text), 60)); o.Need = !!node.validity && node.validity.valueMissing; more = ` = "${cut(clean(l[k] && l[k].text), 40)}" opciones: ${l.slice(0, 26).map(p => cut(clean(p.text), 32)).join(' | ')}${l.length > 26 ? ' | …' : ''}`; if (k > 0) o.Set = true; }
          if (/^(casilla|opción)$/.test(kind) || onNow(node)) { o.On = !!onNow(node); o.Need = !!node.validity && node.validity.valueMissing; more = o.On ? ' (marcada)' : o.Need ? ' (sin marcar, obligatoria)' : ''; }
          if (off(node)) { o.Off = true; more += ' (no se puede pulsar)'; }
          o.Submit = kind === 'botón' && (node.type === 'submit' || node.type === 'image') && !!node.form;
          if (node.form) o.Form = forms.indexOf(node.form) + 1 || forms.push(node.form);
          if (kind === 'botón' && node.form && [...node.form.elements].some(q => /^(INPUT)$/.test(q.tagName) && !/^(hidden|submit|button|image|checkbox|radio)$/.test(q.type) && seen(q) && search(q) && !q.value)) { o.Idle = true; }
          things.push(o); add(`\n[${n}] ${kind} «${nm}»${more}\n`); last = Math.max(last, r.bottom + y); if (text.length > LIMIT) below = true;
          return;
        }
        const block = !/^(inline|contents)$/.test(c.display); if (block && !/\n$/.test(text)) add('\n');
        if (node.shadowRoot) walk(node.shadowRoot, x, y);
        for (const k of (t === 'SLOT' && node.assignedNodes().length ? node.assignedNodes() : node.childNodes)) walk(k, x, y);
        if (block && !/\n$/.test(text)) add('\n');
      };
      walk(top || document.body, 0, 0); st.end = last;
      const group = o => things.filter(x => (x.Form || 0) === (o.Form || 0)).map(x => x.Data);
      for (const o of things) { // a name on its own is the whole of it, and a city without an address is where one goes
        if (o.Data === 'nombre' && !group(o).includes('apellidos')) o.Data = 'nombre_completo';
        if (o.Data === 'ciudad' && !group(o).some(d => d === 'direccion' || d === 'codigo_postal')) o.Data = '';
      }
      const sums = [...whole.matchAll(/\b(?:total|importe)\b[^\d€]{0,60}?(\d{1,3}(?:[. ]\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?) ?(?:€|eur)/g)];
      return { URL: location.href, Title: cut(clean(document.title), 120), Text: text.replace(/[ \t]*\n[\s]*/g, '\n').replace(/ {2,}/g, ' ').trim(), Things: things,
        Above: above, Below: below || (!top && document.documentElement.scrollHeight - scrollY - innerHeight > 60 && last >= innerHeight), Box: !!top, Secret: [...new Set(hidden)].join(' y '), Blank: blank, Filled: filled,
        Total: sums.length ? sums[sums.length - 1][1] + ' €' : '', Pay: /(forma|metodo|datos|modo)s? de pago|direccion de (envio|entrega)|payment|tarjeta|paypal|bizum/.test(whole) };
    },

    spot: n => {
      const e = of(n); if (!e || !e.isConnected) return null;
      if (/^I?FRAME$/.test(e.tagName)) return { Open: e.src };
      const d = seen(e) ? e : e.labels && [...e.labels].find(seen) || e;
      if (e.target === '_blank') e.removeAttribute('target');
      d.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      const [x, y] = shift(d), r = d.getClientRects()[0] || d.getBoundingClientRect(), px = r.left + Math.min(r.width / 2, 400), py = r.top + r.height / 2;
      let at = d.getRootNode().elementFromPoint ? d.getRootNode().elementFromPoint(px, py) : null;
      // On a phone the page may be zoomed: where it is on the window, not in the page.
      const vv = visualViewport, z = vv ? vv.scale : 1;
      return { X: (x + px - (vv ? vv.offsetLeft : 0)) * z, Y: (y + py - (vv ? vv.offsetTop : 0)) * z, Clear: !!at && (d.contains(at) || at.contains(d)) };
    },
    // A finger on the window reaches the page in its own time: hit says when it has. If it does not come, strike presses
    // without it; should it come late after all, it is not let through, so that nothing is pressed twice.
    arm: n => {
      const e = of(n), st = store(), d = e && e.ownerDocument; st.hit = false; st.struck = 0; if (st.off) st.off(); if (!d) return;
      const on = x => { if (x.isTrusted && Date.now() - st.struck < 6000) { x.stopImmediatePropagation(); x.preventDefault(); } else if (st.hit) return; st.hit = true; if (x.isTrusted) st.off(); };
      st.off = () => d.removeEventListener('click', on, true); d.addEventListener('click', on, true);
    },
    hit: () => store().hit !== false,
    strike: n => { const st = store(), e = of(n); if (st.hit !== false || !e) return false; st.struck = Date.now(); e.click(); return true; },
    click: n => { const e = of(n); if (e) e.click(); },
    focus: (n, value) => {
      const e = of(n); e.focus();
      if (/^(date|time|month|week|datetime-local)$/.test(e.type)) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, value); for (const k of ['input', 'change']) e.dispatchEvent(new Event(k, { bubbles: true })); return true; }
      if (e.select) e.select(); else { const s = getSelection(); s.selectAllChildren(e); }
      return false;
    },
    // For a window without a keyboard to send keys with.
    type: text => {
      let d = document; while (d.activeElement && /^I?FRAME$/.test(d.activeElement.tagName)) d = d.activeElement.contentDocument;
      const e = d.activeElement; if (!e) return false; if (d.execCommand('insertText', false, text) && (e.value == null || e.value.includes(text))) return true;
      if (e.value == null) return false;
      Object.getOwnPropertyDescriptor(e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(e, text);
      for (const k of ['input', 'change']) e.dispatchEvent(new Event(k, { bubbles: true })); return true;
    },
    enter: () => {
      let d = document; while (d.activeElement && /^I?FRAME$/.test(d.activeElement.tagName)) d = d.activeElement.contentDocument;
      const e = d.activeElement, o = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }; if (!e) return;
      const go = ['keydown', 'keypress'].every(k => e.dispatchEvent(new KeyboardEvent(k, o))); if (go && e.form) e.form.requestSubmit(); e.dispatchEvent(new KeyboardEvent('keyup', o));
    },
    size: () => visualViewport.width * visualViewport.scale,
    poke: (x, y) => { const e = document.elementFromPoint(x, y); if (e) e.click(); },
    choose: (n, said) => {
      const e = of(n), w = lower(said); if (!e || e.tagName !== 'SELECT') return false; const l = [...e.options];
      const k = [t => t === w, t => t.startsWith(w), t => t.includes(w), t => t && w.includes(t)].map(f => l.findIndex(p => !p.disabled && f(lower(p.text)))).find(i => i >= 0);
      const at = k != null ? k : l.findIndex(p => lower(p.value) === w); if (at < 0) return false;
      e.selectedIndex = at; for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); return true;
    },
    scroll: how => { const top = onTop(), by = how === 'arriba' ? -innerHeight * .85 : Math.max(innerHeight * .5, store().end - 80); let e = top; while (e && e.scrollHeight <= e.clientHeight + 4) e = e.firstElementChild; (e || window).scrollBy({ top: by, behavior: 'instant' }); },
    back: () => { history.back(); },
  };
}
