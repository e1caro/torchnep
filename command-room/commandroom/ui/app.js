/* Command Room interface. It draws only what the local server reads; what is missing is said, never invented.
   The rail on the left holds the four areas and the places where work runs.
   Now = what needs you, what is running and the pipeline; from it you reach Launch (sending a step) and Jobs (the queues).
   Results, Reports and Library are the other three areas. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const NAV = [["overview", "Now"], ["results", "Results"], ["reports", "Reports"], ["library", "Library"]];
  const AREAS = [["overview", "Now"], ["launch", "Start something"], ["jobs", "Jobs"], ["results", "Results"], ["reports", "Reports"], ["library", "Library"]];
  const WORD = { todo: "ready to launch", sent: "sent", done: "done", failed: "failed", attention: "check first", waiting: "waiting" };
  const PLAIN = { todo: "to do", sent: "sent", done: "done", failed: "failed" };
  const GLYPH = {
    done: '<svg viewBox="0 0 16 16"><path d="M3.6 8.4l2.9 2.9 5.9-6.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    failed: '<svg viewBox="0 0 16 16"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    sent: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="4" fill="currentColor"/></svg>',
    attention: '<svg viewBox="0 0 30 30"><path d="M15 3.5l12.5 22h-25z" fill="currentColor"/><path d="M15 12v7M15 22v.6" stroke="var(--on)" stroke-width="2.6" stroke-linecap="round"/></svg>',
    todo: "", waiting: "",
  };
  const ICON = {
    x: '<svg viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    left: '<svg viewBox="0 0 12 12"><path d="M7.5 2L3.5 6l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    right: '<svg viewBox="0 0 12 12"><path d="M4.5 2l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    plus: '<svg viewBox="0 0 12 12"><path d="M6 2v8M2 6h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  };
  let S = null, lastKey = "", area = "overview", selected = null, rowSel = null, seen = {}, dirty = false, editing = false, place = null;
  let L = { step: null, options: null, plan: null, result: null, busy: "" };
  let libQuery = "", libPage = null, LIB = null, REP = null, repBusy = "", repAsk = null, lastStamp = null;
  /* Rows launched from Command Room come in groups under their material; a group can be closed, and that is remembered. */
  let closedGroups = new Set();
  try { closedGroups = new Set(JSON.parse(localStorage.getItem("cr-groups") || "[]")); } catch (e) { closedGroups = new Set(); }
  const groupKey = (l) => `${l.parent}|${l.group}`;
  const together = (st) => st.includes("failed") ? "failed" : st.length && st.every((x) => x === "done") ? "done" : st.some((x) => x === "sent" || x === "done") ? "sent" : "todo";
  const lampNote = (it) => { const parts = it.parts || [], said = [...new Set(parts.map((x) => x.brief).filter(Boolean))];
    if (said.length) return said.join(" \u00b7 ");
    const ids = parts.map((x) => x.job).filter(Boolean); return ids.length === 1 ? "job " + ids[0] : ids.length ? ids.length + " jobs" : ""; };

  /* ---------- helpers ---------- */
  const clock = (t) => new Date(t * 1000).toLocaleTimeString("en-GB");
  const when = (t) => { if (!t) return "unknown"; const d = typeof t === "number" ? new Date(t * 1000) : new Date(t);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); };
  async function get(path) { return (await fetch(path, { cache: "no-store" })).json(); }
  async function post(path, body) {
    const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || "the request failed");
    return j;
  }
  let toastTimer = null;
  function toast(text, bad) {
    const t = $("toast"); t.textContent = text; t.className = "toast" + (bad ? " bad" : ""); t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, bad ? 7000 : 3500);
  }
  async function act(fn) {
    try { const r = await fn(); if (r && r.message) toast(r.message); lastKey = ""; await load(true); return r; }
    catch (e) { toast(e.message, true); return null; }
  }
  const change = (op, args) => act(() => post("/api/pipeline", { op, args }));
  const P = () => S.pipeline;
  const stepById = (id) => P().steps.find((s) => s.id === id);
  const stageLabel = (id) => (P().stages.find((s) => s.id === id) || {}).label || id;
  const laneOf = (name) => P().lanes.find((l) => l.name === name);
  const at = (lane, stage) => P().steps.find((s) => s.name === lane && s.stage === stage);
  const badge = (state, text) => `<span class="badge ${state}"><i></i>${esc(text || WORD[state] || state)}</span>`;
  const typing = () => { const a = document.activeElement; return a && $("main").contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName); };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("drawer").hidden) $("drawer").hidden = true; });
  const healthOf = (j) => j.health || (j.state === "running" ? "running" : j.state);
  const running = () => (S.local ? S.local.live.filter((j) => healthOf(j) === "running") : []).concat((S.started || []).filter((r) => r.state === "running"));

  /* ---------- work: every job of this computer, every launch and every queue entry, each with one health ---------- */
  const HEALTH = { running: "running", stalled: "stalled", paused: "paused", queued: "queued", done: "finished", failed: "failed", stopped: "process gone" };
  const GROUPS = [["running", "Running"], ["stalled", "Stalled: no update for longer than its steps take"], ["paused", "Paused"], ["queued", "Waiting in a queue"], ["end", "Just finished"]];
  const groupOf = (h) => (["done", "failed", "stopped"].includes(h) ? "end" : h);
  const LAMP = {
    stalled: '<svg viewBox="0 0 16 16"><path d="M8 1.6l6.8 12.2H1.2z" fill="currentColor"/><path d="M8 6.3v3.4M8 11.7v.2" stroke="var(--on)" stroke-width="1.8" stroke-linecap="round"/></svg>',
    paused: '<svg viewBox="0 0 16 16"><rect x="3.5" y="3" width="3" height="10" rx="1" fill="currentColor"/><rect x="9.5" y="3" width="3" height="10" rx="1" fill="currentColor"/></svg>',
    done: GLYPH.done, failed: GLYPH.failed,
    stopped: '<svg viewBox="0 0 16 16"><rect x="4" y="4" width="8" height="8" rx="1.5" fill="currentColor"/></svg>',
  };
  const lamp = (h) => `<span class="lamp ${h}" aria-hidden="true">${LAMP[h] || ""}</span>`;
  const span = (s) => { s = Math.max(0, Math.round(s || 0)); const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : m ? `${m} min` : "under a minute"; };
  const hhmm = (t) => { const d = new Date(t * 1000), hm = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    return d.toDateString() === new Date().toDateString() ? hm : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + " " + hm; };
  const resultOf = (name) => (window.CRResults && window.CRResults.find ? window.CRResults.find(name) : null);
  function work() {
    const now = S.generated, out = [];
    for (const j of S.local ? S.local.live : []) {
      const h = healthOf(j), eta = h === "running" && j.eta != null ? j.eta : null;
      const time = h === "running" ? (eta != null ? [span(eta) + " left", "ends " + hhmm(now + eta)] : ["running", j.started ? "for " + span(now - j.started) : ""])
        : h === "stalled" ? ["no update", "for " + span(j.quiet)] : h === "paused" ? ["paused", j.paused ? "for " + span(now - j.paused) : ""]
        : [HEALTH[h] || h, span(j.quiet) + " ago"];
      const sub = h === "paused" ? [j.note, j.phase] : h === "running" ? [j.phase, j.metric] : [j.phase];
      out.push({ key: "j:" + j.name, health: h, name: j.name, says: j.says, sub: sub.filter(Boolean).join(" · "), pct: j.total ? Math.min(100, (100 * (j.step || 0)) / j.total) : null,
        steps: j.total ? `${j.step || 0} of ${j.total}` : "", time, eta, where: "This PC", place: "local", result: resultOf(j.name), order: j.started || j.updated || 0 });
    }
    for (const r of (S.started || []).filter((x) => x.state === "running"))
      out.push({ key: "r:" + r.id, health: "running", name: r.label, says: "started from Command Room", sub: r.last || "", pct: null, steps: "", time: ["running", "since " + hhmm(r.started)], eta: null, where: "This PC", place: "local", order: r.started || 0 });
    for (const c of S.clusters) for (const q of c.jobs || []) {
      if (!["running", "queued", "held"].includes(q.state)) continue;
      const h = q.state === "running" ? "running" : q.state === "held" ? "paused" : "queued";
      out.push({ key: "q:" + c.id + ":" + q.id, health: h, name: q.name, says: q.row ? "row " + q.row : "", sub: `job ${q.id}${q.nodes ? ", " + q.nodes + " nodes" : ""}`, pct: null, steps: "",
        time: h === "queued" ? ["queued", q.limit ? "limit " + q.limit : ""] : [q.elapsed || HEALTH[h], q.limit ? "of " + q.limit : ""], eta: null, where: c.label, place: c.id, order: Number(q.id) || 0 });
    }
    return out;
  }
  /* A row is drawn once; while only its progress and its time change, the bar is moved, not drawn again, so it slides. */
  const rowSig = (it) => JSON.stringify([it.health, it.name, it.says, it.sub, it.where, it.place, it.result, it.pct == null]);
  const rowInner = (it) => `${lamp(it.health)}<div class="wname"><b title="${esc(it.name)}">${esc(it.name)}</b><small title="${esc([it.says, it.sub].filter(Boolean).join(" · "))}">${esc([it.says, it.sub].filter(Boolean).join(" · "))}</small></div>
    <div class="wbar">${it.pct == null ? `<span class="wword">${esc(HEALTH[it.health])}${it.where === "This PC" ? "" : " on " + esc(it.where)}</span>` : `<span class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(it.pct)}" aria-label="${esc(it.name)}, ${esc(HEALTH[it.health])}"><i style="transform:scaleX(${(it.pct / 100).toFixed(4)})"></i></span><span class="wpct"><b>${Math.floor(it.pct)} %</b><small>${esc(it.steps)}</small></span>`}</div>
    <div class="wtime"><b>${esc(it.time[0])}</b><small>${esc(it.time[1] || "")}</small></div>
    <div class="wwhere"><button class="link wgo" data-act="goplace" data-id="${esc(it.place)}">${esc(it.where)}</button>${it.result ? `<button class="link" data-act="toresult" data-kind="${esc(it.result.kind)}" data-id="${esc(it.result.key)}" title="${esc(it.result.key)} in Results">${esc(it.result.text)}</button>` : ""}</div>`;
  let workSeen = null;
  function patchWork(host, items) {
    for (const [g, label] of GROUPS) {
      const its = items.filter((x) => groupOf(x.health) === g).sort((a, b) => a.order - b.order);
      let sec = host.querySelector(`[data-g="${g}"]`);
      if (!sec) { sec = document.createElement("section"); sec.className = "wgroup " + g; sec.dataset.g = g; sec.innerHTML = '<h3><span></span><em></em></h3><ul class="wlist"></ul>'; host.appendChild(sec); }
      sec.hidden = !its.length;
      sec.querySelector("h3 span").textContent = label; sec.querySelector("h3 em").textContent = its.length;
      const ul = sec.querySelector("ul"), keep = new Set(its.map((x) => x.key));
      [...ul.children].forEach((li) => { if (!keep.has(li.dataset.key)) li.remove(); });
      its.forEach((it, i) => {
        let li = [...ul.children].find((x) => x.dataset.key === it.key);
        const sig = rowSig(it);
        if (!li || li.dataset.sig !== sig) {
          const fresh = !li; if (!li) { li = document.createElement("li"); li.dataset.key = it.key; }
          li.className = "wrow " + it.health + (fresh && workSeen && !workSeen.has(it.key) ? " in" : ""); li.dataset.sig = sig; li.innerHTML = rowInner(it);
        } else {
          const m = li.querySelector(".meter");
          if (m && it.pct != null) { m.firstElementChild.style.transform = `scaleX(${(it.pct / 100).toFixed(4)})`; m.setAttribute("aria-valuenow", Math.round(it.pct));
            li.querySelector(".wpct b").textContent = Math.floor(it.pct) + " %"; li.querySelector(".wpct small").textContent = it.steps; }
          li.querySelector(".wtime b").textContent = it.time[0]; li.querySelector(".wtime small").textContent = it.time[1] || "";
        }
        if (ul.children[i] !== li) ul.insertBefore(li, ul.children[i] || null);
      });
    }
    let none = host.querySelector(".wnone");
    if (!items.length && !none) { none = document.createElement("p"); none.className = "quiet wnone"; none.textContent = "Nothing is running on this computer, and no queue that was read has a job."; host.appendChild(none); }
    if (items.length && none) none.remove();
    workSeen = new Set(items.map((x) => x.key));
  }
  /* the row of numbers on top: how many jobs are in each health, and what waits for him in the pipeline */
  function glance(items) {
    const n = (h) => items.filter((x) => x.health === h).length, p = P(), c = p.counts, failed = p.steps.filter((s) => s.view === "failed").length;
    const next = items.filter((x) => x.eta != null).sort((a, b) => a.eta - b.eta)[0], ended = items.filter((x) => groupOf(x.health) === "end").length;
    const needs = c.ready + c.attention + failed;
    const tile = (h, label, k, note, act, id) => `<button class="tile ${h}${k ? "" : " zero"}" data-act="${act}" data-id="${id}"><span class="tl">${lamp(h)}${esc(label)}</span><b>${k}</b><small>${esc(note)}</small></button>`;
    return tile("running", "Running", n("running"), next ? `next ends ${hhmm(S.generated + next.eta)}` : n("running") ? "no end time yet" : "nothing now", "jumpg", "running") +
      tile("stalled", "Stalled", n("stalled"), n("stalled") ? "no update lately" : "every job reports", "jumpg", "stalled") +
      tile("paused", "Paused", n("paused"), n("paused") ? "waiting to go on" : "none", "jumpg", "paused") +
      (n("queued") ? tile("queued", "Queued", n("queued"), "on a cluster", "jumpg", "queued") : tile("done", "Just finished", ended, ended ? "in the last 5 min" : "none lately", "jumpg", "end")) +
      tile(failed ? "failed" : needs ? "attention" : "done", "Needs you", needs, c.ready ? `${c.ready} ready to launch` : c.attention ? "check a step" : failed ? plural(failed, "step") + " failed" : "nothing", "jumpneeds", "");
  }
  const fresh = () => { const m = $("main"); m.classList.add("fresh"); setTimeout(() => m.classList.remove("fresh"), 320); };

  /* ---------- top bar ---------- */
  const root = document.documentElement;
  /* the window's own title bar takes the colour of the work area, so no light strip sits on top of the program */
  const setTheme = (t, keep) => { root.dataset.theme = t; $("themecolor").content = getComputedStyle(root).getPropertyValue("--bg").trim() || (t === "dark" ? "#000000" : "#ffffff"); $("theme").textContent = t === "dark" ? "Light theme" : "Dark theme"; if (keep) try { localStorage.setItem("cr-theme", t); } catch (e) { /* private mode */ } };
  let savedTheme = null; try { savedTheme = localStorage.getItem("cr-theme"); } catch (e) { /* private mode */ }
  /* until a theme is chosen here, it follows what the window asks for (?theme=dark), else the computer's */
  const askedTheme = new URLSearchParams(location.search).get("theme");
  setTheme(savedTheme || (["dark", "light"].includes(askedTheme) ? askedTheme : window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"), false);
  $("theme").addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark", true));
  /* the rail: four areas (Launch and Jobs belong to Now), then the places where work runs */
  function tabs() {
    const r = S ? running().length + S.clusters.reduce((n, c) => n + active(c), 0) : 0;
    $("tabs").innerHTML = NAV.map(([id, label]) => `<a href="#${id}" ${id === area || (id === "overview" && (area === "launch" || area === "jobs")) ? 'aria-current="page"' : ""}>${label}${id === "overview" && r ? `<em>${r} running</em>` : ""}</a>`).join("");
  }
  function chips() {
    const row = (id, cls, label, note, title) => `<a class="wplace ${cls}" href="#jobs" data-place="${esc(id)}" title="${esc(title)}" ${area === "jobs" && place === id ? 'aria-current="true"' : ""}><i></i><span>${esc(label)}</span><small>${esc(note)}</small></a>`;
    const c = S.clusters.map((x) => { const n = active(x), man = x.mode === "manual", cls = man ? (x.jobs ? (n ? "busy" : "on") : "") : !x.enabled ? "" : x.error ? "bad" : n ? "busy" : "on";
      return row(x.id, cls, x.label, man && !x.jobs ? "by hand" : !man && !x.enabled ? "off" : !man && x.error ? "not read" : !x.jobs ? "reading" : n ? n + " in the queue" : "queue empty", clusterLine(x)); }).join("");
    const r = running().length, live = S.local ? S.local.live : [], k = (h) => live.filter((j) => healthOf(j) === h).length;
    const note = [r ? r + " running" : "", k("stalled") ? k("stalled") + " stalled" : ""].filter(Boolean).join(", ") || (k("paused") ? k("paused") + " paused" : "");
    $("where").innerHTML = c + row("local", k("stalled") ? "bad" : r ? "busy" : S.local ? "on" : "", "This PC", S.local || r ? note || "idle" : "not set", "Jobs on this computer");
  }
  function go(to) { area = AREAS.some((a) => a[0] === to) ? to : "overview"; if (location.hash.slice(1) !== area) location.hash = area; tabs(); $("main").scrollTo(0, 0); fresh(); render(true); }
  document.addEventListener("click", (e) => { const c = e.target.closest("a.wplace[data-place]"); if (c) { place = c.dataset.place; if (area === "jobs") jobsArea(); } });
  window.addEventListener("hashchange", () => { const h = location.hash.slice(1).split("/")[0]; if (h !== area) go(h); });
  document.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); $("cmd").focus(); $("cmd").select(); } });
  $("cmd").addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !S) return;
    const q = e.target.value.trim().toLowerCase(); if (!q) return;
    const hit = AREAS.find(([id, label]) => label.toLowerCase().startsWith(q) || id.startsWith(q));
    e.target.value = ""; e.target.blur();
    if (hit) return go(hit[0]);
    const lane = P().lanes.find((l) => l.name.toLowerCase() === q) || P().lanes.find((l) => l.name.toLowerCase().includes(q));
    if (lane) { rowSel = lane.name; const first = P().steps.find((s) => s.name === lane.name); selected = first ? first.id : selected; inspect = true; openMats.add(matOf(lane.name)); return go("overview"); }
    if (/\?$/.test(q) || q.split(" ").length > 3) return openAsk(q);
    libQuery = q; libPage = null; go("library");
  });

  /* ---------- assistant: only when asked ---------- */
  let TALK = [], asking = false;
  function talk() {
    $("talk").innerHTML = TALK.map((m) => `<div class="msg ${m.who}"><b>${m.who === "you" ? "You" : m.who === "error" ? "Problem" : "Assistant"}</b><p>${esc(m.text).replace(/\n/g, "<br>")}</p></div>`).join("") + (asking ? '<p class="fine">Thinking</p>' : "");
    $("talk").scrollTop = $("talk").scrollHeight;
  }
  async function ask(q) {
    if (asking || !q.trim()) return;
    TALK.push({ who: "you", text: q.trim() }); asking = true; talk();
    try { const r = await post("/api/assistant", { question: q, step: selected }); TALK.push({ who: "claude", text: r.answer }); }
    catch (e) { TALK.push({ who: "error", text: e.message }); }
    asking = false; talk();
  }
  function openAsk(q) { $("drawer").hidden = false; talk(); const f = $("askform"); if (q) { f.q.value = q; } f.q.focus(); }
  $("askbtn").addEventListener("click", () => { if ($("drawer").hidden) openAsk(""); else $("drawer").hidden = true; });
  $("askclose").addEventListener("click", () => { $("drawer").hidden = true; });
  $("askform").addEventListener("submit", (e) => { e.preventDefault(); const q = e.target.q.value; e.target.q.value = ""; ask(q); });

  /* ---------- now: what needs you, what is running, and the pipeline with one line per material ---------- */
  let openMats = new Set(), inspect = false;
  try { openMats = new Set(JSON.parse(localStorage.getItem("cr-mats") || "[]")); } catch (e) { openMats = new Set(); }
  const keepMats = () => { try { localStorage.setItem("cr-mats", JSON.stringify([...openMats])); } catch (e) { /* private mode */ } };
  const matOf = (name) => { const l = laneOf(name); return l && l.parent && laneOf(l.parent) ? l.parent : name; };
  const plural = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const put = (el, html) => { if (el && el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; } };
  const wordOf = (it) => (it.source === "launch" ? PLAIN[it.view] : WORD[it.view]) || it.view;
  /* A pill is one process of one row: its colour and its mark are the state, its words say it too. */
  const pillOf = (state, extra, label, text, attrs) => { const tag = attrs ? "button" : "span";
    return `<${tag} class="pill ${state} ${extra}" ${attrs || ""}>${GLYPH[state] ? `<i>${GLYPH[state]}</i>` : ""}${label ? `<b>${esc(label)}</b>` : ""}${text ? `<span>${esc(text)}</span>` : ""}</${tag}>`; };
  const viewOf = (its) => { const v = its.map((x) => x.view);
    return v.includes("failed") ? "failed" : v.includes("attention") ? "attention" : v.includes("todo") ? "todo" : v.length && v.every((x) => x === "done") ? "done" : v.includes("sent") || v.includes("done") ? "sent" : v.includes("waiting") ? "waiting" : "none"; };
  const sumText = (its) => { const n = its.length, f = its.filter((x) => x.view === "failed").length, ok = its.filter((x) => x.view === "done").length;
    return n === 1 ? wordOf(its[0]) : f ? `${f} of ${n} failed` : `${ok} of ${n} done`; };
  const lineNote = (its) => { if (!its.length) return "no step yet"; const n = (v) => its.filter((x) => x.view === v).length;
    return n("failed") ? plural(n("failed"), "step") + " failed" : n("attention") ? "check first" : n("todo") ? "ready to launch" : n("sent") ? plural(n("sent"), "step") + " sent" : n("waiting") ? "waiting" : "all done"; };
  function overview(full) {
    const p = P(), n = p.stages.length, c = p.counts;
    if (full) {
      workSeen = null;
      $("main").innerHTML = `<div class="now"><header class="nowhead"><h1 id="status"></h1><p class="lead" id="nowlead" role="status" aria-atomic="true"></p></header>
        <div class="glance" id="glance" aria-label="At a glance"></div>
        <div class="duo"><section class="panel board" aria-labelledby="workhead"><div class="head"><h2 id="workhead">Work</h2><button class="link" data-act="goplace" data-id="local">All jobs and queues</button></div><div id="work"></div></section>
          <section class="panel" id="needs" aria-label="Needs you"></section></div>
        <section class="pipe" aria-label="Pipeline">
        <div class="head"><h2>Pipeline</h2><div class="pipesum" id="pipesum"></div><button class="plain" id="editbtn" data-act="editmode" aria-pressed="false">Edit</button></div>
        <div class="wallbox"><div class="wall" id="wall"></div></div>
        <p class="notice" id="notice" role="status"></p>
        <div class="editbox" id="editbox" hidden><div class="forms">
          <form id="addStage"><label>New process<input name="label" type="text" required maxlength="24" placeholder="Relaxation"></label>
            <label>Place it<select name="after"></select></label><button class="solid">Add process</button></form>
          <form id="addLane"><label>New material or variant<input name="name" type="text" required maxlength="24" placeholder="GaN"></label>
            <label>Variant of<select name="parent"></select></label><button class="solid">Add row</button></form>
        </div><p class="fine">While you edit, each process and each row shows its buttons to move or remove it, an empty place shows a button to add that step, and a row's name opens its settings.</p></div></section>
        <div class="inspect" id="inspect" hidden><section class="panel" id="selected"></section><section class="panel" id="rowbox"></section></div>
        <details class="history"><summary>Last changes on the board</summary><ul class="feed" id="feed"></ul></details></div>`;
      $("addStage").addEventListener("submit", (e) => { e.preventDefault(); const f = e.target; change("add_stage", { label: f.label.value, after: f.after.value }).then((r) => { if (r) f.label.value = ""; }); });
      $("addLane").addEventListener("submit", (e) => { e.preventDefault(); const f = e.target; change("add_lane", { name: f.name.value, parent: f.parent.value }).then((r) => { if (r) f.name.value = ""; }); });
    }
    /* the sentence says how the work stands; the tiles count it; the board lists it, one row per job */
    const items = work(), cnt = (h) => items.filter((x) => x.health === h).length, failed = p.steps.filter((s) => s.view === "failed");
    const next = items.filter((x) => x.eta != null).sort((a, b) => a.eta - b.eta)[0];
    $("status").textContent = cnt("stalled") ? `${plural(cnt("stalled"), "job")} stopped reporting` : next ? `${next.name} ends first, at ${hhmm(S.generated + next.eta)}`
      : cnt("running") ? `${plural(cnt("running"), "job")} running, none says when it ends` : cnt("paused") ? "Everything on this PC is paused" : "Nothing is running";
    const pipeSay = !S.board.available && !p.steps.length ? "The work board could not be read." : c.ready ? `${plural(c.ready, "step")} ${c.ready === 1 ? "is" : "are"} ready to launch.`
      : c.attention ? "A step needs a check before anything is ready." : failed.length ? `${plural(failed.length, "pipeline step")} failed.` : c.waiting ? "Every open step waits for earlier work." : "Nothing in the pipeline waits for you.";
    $("nowlead").textContent = [cnt("stalled") && next ? `${next.name} ends first, at ${hhmm(S.generated + next.eta)}.` : "", pipeSay].filter(Boolean).join(" ");
    put($("glance"), glance(items));
    patchWork($("work"), items);
    const open = p.next.map(stepById).filter(Boolean), byMat = {};
    failed.forEach((s) => { const k = stageLabel(s.stage) + "|" + matOf(s.name); byMat[k] = (byMat[k] || 0) + 1; });
    put($("needs"), `<h2>Needs you</h2>` +
      (open.length ? `<ul class="rows">${open.slice(0, 5).map((s) => `<li><button class="rowbtn" data-act="select" data-id="${esc(s.id)}"><b><span>${esc(stageLabel(s.stage))} of ${esc(s.name)}</span><em>${esc(WORD[s.view] || s.view)}</em></b>${s.rule ? `<small>${esc(s.rule)}</small>` : ""}</button>${s.kind && s.kind !== "waiting" ? `<button class="plain" data-act="tolaunch" data-id="${esc(s.id)}">Launch</button>` : ""}</li>`).join("")}</ul>${open.length > 5 ? `<p class="fine">And ${open.length - 5} more in the pipeline below.</p>` : ""}` : failed.length ? "" : `<p class="quiet">Nothing to launch and nothing to check first.</p>`) +
      Object.keys(byMat).map((k) => { const [st, m] = k.split("|"); return `<p class="flag">${badge("failed", `${plural(byMat[k], st + " step")} of ${m} failed`)}<button class="link" data-act="showmat" data-id="${esc(m)}">Show</button></p>`; }).join("") +
      `<div class="acts"><button class="solid" data-act="golaunch">Start something</button></div>`);
    const VIEWS = [["done", "done"], ["sent", "sent"], ["todo", "ready"], ["attention", "check first"], ["waiting", "waiting"], ["failed", "failed"]];
    const sum = VIEWS.map(([v, w]) => [v, w, p.steps.filter((s) => s.view === v).length]).filter((x) => x[2]);
    put($("pipesum"), sum.length ? `<span class="segbar" role="img" aria-label="Pipeline steps: ${sum.map((x) => x[2] + " " + x[1]).join(", ")}">${sum.map(([v, , k]) => `<i class="${v}" style="flex-grow:${k}"></i>`).join("")}</span><span class="seglegend">${sum.map(([v, w, k]) => badge(v, k + " " + w)).join("")}</span>` : "");
    /* the pipeline: a material is one line; its rows open under it */
    const wall = $("wall");
    wall.style.setProperty("--stages", n);
    const stepPill = (it, s, l, child) => { const changed = seen[it.id] && seen[it.id] !== it.view ? "changed" : "", word = wordOf(it), note = child ? lampNote(it) : "";
      return pillOf(it.view, changed + (child ? " sm" : ""), child ? "" : s.label, note ? word + ", " + note : word, `data-act="select" data-id="${esc(it.id)}" aria-pressed="false" title="${esc(it.label || s.label)} of ${esc(l.name)}: ${esc(it.rule || word)}"`); };
    const emptyCell = (l, s) => editing && !l.track ? `<button class="add" data-act="addstep" data-lane="${esc(l.name)}" data-stage="${esc(s.id)}" aria-label="Add ${esc(s.label)} to ${esc(l.name)}">${ICON.plus}<span>${esc(s.label)}</span></button>` : l.parent && laneOf(l.parent) ? "" : pillOf("none", "", "", s.label, "");
    const dropTool = (l) => `<span class="tools"><button class="icon" data-act="droplane" data-id="${esc(l.name)}" aria-label="${l.track ? "Hide" : "Remove"} the row ${esc(l.name)}">${ICON.x}</button></span>`;
    let h = "";
    if (editing) h += '<div class="corner">Material</div>' + p.stages.map((s, i) => `<div class="stagehead"><b>${esc(s.label)}</b><span class="tools">
      <button class="icon" data-act="move" data-dir="left" data-id="${esc(s.id)}" aria-label="Move ${esc(s.label)} left" ${i ? "" : "hidden"}>${ICON.left}</button>
      <button class="icon" data-act="move" data-dir="right" data-id="${esc(s.id)}" aria-label="Move ${esc(s.label)} right" ${i < n - 1 ? "" : "hidden"}>${ICON.right}</button>
      <button class="icon" data-act="dropstage" data-id="${esc(s.id)}" aria-label="Remove the process ${esc(s.label)}">${ICON.x}</button></span></div>`).join("") + '<div class="corner end"></div>';
    let lastGroup = null;
    for (const l of p.lanes) {
      if (!l.parent || !laneOf(l.parent)) {
        const kids = p.lanes.filter((x) => x.parent === l.name), isOpen = kids.length > 0 && openMats.has(l.name);
        const all = p.steps.filter((x) => x.name === l.name || kids.some((k) => k.name === x.name));
        h += `<div class="lanehead mat">${kids.length ? `<button class="twist" data-act="mat" data-id="${esc(l.name)}" aria-expanded="${isOpen}" aria-label="${isOpen ? "Close" : "Open"} the rows of ${esc(l.name)}">${ICON.right}</button>` : '<span class="twist"></span>'}<button class="lanebtn" data-act="row" data-id="${esc(l.name)}" aria-pressed="false" title="${esc(l.name)}">${esc(l.name)}</button><small>${esc([kids.length ? plural(kids.length, "row") : "", !l.parent && l.polar ? "polar" : "", l.potential ? "from a potential" : ""].filter(Boolean).join(", "))}</small>${dropTool(l)}</div>`;
        for (const s of p.stages) { const own = at(l.name, s.id), its = (own ? [own] : []).concat(kids.map((k) => at(k.name, s.id)).filter(Boolean));
          h += `<div class="cell">${isOpen || !its.length || (its.length === 1 && own) ? (own ? stepPill(own, s, l) : emptyCell(l, s)) : pillOf(viewOf(its), "", s.label, sumText(its), `data-act="mat" data-id="${esc(l.name)}" title="${esc(s.label)} of ${esc(l.name)} and its rows: open to see each one"`)}</div>`; }
        h += `<div class="cell end">${esc(lineNote(all))}</div>`;
        lastGroup = null; continue;
      }
      if (!openMats.has(l.parent)) continue;
      const gk = l.group ? groupKey(l) : null;
      if (gk && gk !== lastGroup) {
        const rows = p.lanes.filter((x) => x.group && groupKey(x) === gk), shut = closedGroups.has(gk), last = Math.max(...rows.map((x) => (x.track || {}).started || 0));
        h += `<div class="grouphead"><button class="grouptoggle" data-act="group" data-id="${esc(gk)}" aria-expanded="${!shut}">${ICON.right}<b>${esc(l.group)}</b></button><span>${plural(rows.length, "row")}, launched from Command Room, last ${when(last)}</span></div>`;
        if (shut) { h += `<div class="lanehead child"><button class="lanebtn" data-act="group" data-id="${esc(gk)}">${plural(rows.length, "row")}, closed</button></div>`;
          for (const s of p.stages) { const its = rows.map((x) => at(x.name, s.id)).filter(Boolean);
            h += `<div class="cell child">${its.length ? pillOf(viewOf(its), "sm", "", sumText(its), "") : ""}</div>`; }
          h += '<div class="cell child end"></div>'; }
      }
      lastGroup = gk;
      if (gk && closedGroups.has(gk)) continue;
      h += `<div class="lanehead child"><button class="lanebtn" data-act="row" data-id="${esc(l.name)}" aria-pressed="false" title="${esc(l.name)}">${esc(l.name)}</button>${dropTool(l)}</div>`;
      for (const s of p.stages) { const it = at(l.name, s.id); h += `<div class="cell child">${it ? stepPill(it, s, l, true) : emptyCell(l, s)}</div>`; }
      h += '<div class="cell child end"></div>';
    }
    put(wall, h || '<p class="quiet">The pipeline is empty. Press Edit to add a material and a process.</p>');
    seen = Object.fromEntries(p.steps.map((s) => [s.id, s.view]));
    const fill = (el, html) => { if (document.activeElement !== el) { const v = el.value; el.innerHTML = html; if ([...el.options].some((o) => o.value === v)) el.value = v; } };
    fill($("addStage").after, `<option value="__end">at the end</option><option value="__start">at the start</option>` + p.stages.map((s) => `<option value="${esc(s.id)}">after ${esc(s.label)}</option>`).join(""));
    fill($("addLane").parent, `<option value="">nothing, it is a material</option>` + p.lanes.filter((l) => !l.parent).map((l) => `<option>${esc(l.name)}</option>`).join(""));
    const hidden = p.hidden.lanes.map((l) => `<button class="link" data-act="showlane" data-id="${esc(l)}">bring back ${esc(l)}</button>`)
      .concat(p.hidden.steps.length ? [`<button class="link" data-act="showsteps">bring back ${p.hidden.steps.length} hidden step${p.hidden.steps.length === 1 ? "" : "s"}</button>`] : [])
      .concat((p.removed || []).map((s) => `<button class="link" data-act="backstage" data-id="${esc(s.label)}">bring back the process ${esc(s.label)}</button>`));
    /* what was hidden comes back from the edit mode, so the page is quiet the rest of the time */
    $("notice").innerHTML = (S.undo ? '<button class="link" data-act="undo">Undo the last change</button>' : "") +
      (S.board.available ? "" : "<span>The work board file is not set or could not be read, so its steps are missing.</span>") + (editing ? hidden.join("") : hidden.length ? `<span>${hidden.length === 1 ? "1 row or step is" : hidden.length + " rows or steps are"} hidden. Press Edit to bring one back.</span>` : "");
    $("feed").innerHTML = S.board.available ? (S.board.history.slice().reverse().slice(0, 7).map((x) => `<li><time>${when(x.t)}</time><span>${esc(x.text)}</span></li>`).join("") || "<li><span>No change recorded.</span></li>") : "<li><span>The board could not be read.</span></li>";
    details();
    applyEdit();
  }
  function applyEdit() {
    const m = document.querySelector(".pipe"); if (!m) return;
    m.classList.toggle("editing", editing); $("editbox").hidden = !editing;
    $("editbtn").setAttribute("aria-pressed", editing); $("editbtn").textContent = editing ? "Done editing" : "Edit";
  }
  function details() {
    const p = P(), todo = p.next.map(stepById).filter(Boolean);
    const sel = stepById(selected) || todo[0] || p.steps[0];
    selected = sel ? sel.id : null;
    if (!laneOf(rowSel)) rowSel = sel ? sel.name : (p.lanes[0] || {}).name || null;
    $("inspect").hidden = !inspect;
    document.querySelectorAll('#wall .pill[data-act="select"]').forEach((t) => t.setAttribute("aria-pressed", inspect && t.dataset.id === selected));
    document.querySelectorAll('#wall .lanebtn[data-act="row"]').forEach((t) => t.setAttribute("aria-pressed", inspect && t.dataset.id === rowSel));
    const shut = `<button class="icon" data-act="closeinspect" aria-label="Close the step and its row">${ICON.x}</button>`;
    const states = sel && sel.source === "board" ? ["todo", "sent", "done"] : ["todo", "sent", "done", "failed"];
    $("selected").innerHTML = !sel ? `<div class="head"><h2>No step yet</h2>${shut}</div><p class='fine'>The pipeline is empty. Add a row and a step.</p>` : sel.source === "launch" ? launchStep(sel, shut) : `<div class="head"><h2>${esc(stageLabel(sel.stage))} of ${esc(sel.name)}</h2>${shut}</div>
      <dl><dt>State</dt><dd>${badge(sel.view)}</dd><dt>Comes from</dt><dd>${sel.source === "board" ? "the work board" : "added in Command Room"}</dd>
      <dt>Last change</dt><dd>${when(sel.updated)}</dd>${sel.note ? `<dt>Note</dt><dd>${esc(sel.note)}</dd>` : ""}<dt>Rule</dt><dd>${esc(sel.rule || "Nothing to do here.")}</dd></dl>
      <div class="acts">${states.map((k) => `<button class="plain" data-act="state" data-id="${esc(sel.id)}" data-state="${k}" aria-pressed="${sel.state === k}">${PLAIN[k]}</button>`).join("")}</div>
      <div class="acts">${sel.kind && sel.kind !== "waiting" ? `<button class="solid" data-act="tolaunch" data-id="${esc(sel.id)}">Launch this step</button>` : ""}
        <button class="plain" data-act="dropstep" data-id="${esc(sel.id)}">${sel.source === "board" ? "Hide it here" : "Remove it"}</button></div>
      <p class="fine">${sel.source === "board" ? (S.settings.board.writable ? "Changing the state changes the work board, through its own command line." : "The board's command line is not set, so the state can only be read.") : "This step lives in Command Room only."}</p>`;
    const l = laneOf(rowSel), box = $("rowbox");
    if (box.contains(document.activeElement) && box.dataset.row === rowSel) return;
    box.dataset.row = rowSel || "";
    if (l && l.track) { box.innerHTML = launchRow(l); return; }
    box.innerHTML = !l ? "<h2>No row yet</h2>" : `<h2>The row ${esc(l.name)}</h2><form id="laneForm">
      <label class="field">Variant of<select name="parent"><option value="">nothing, it is a material</option>${p.lanes.filter((x) => !x.parent && x.name !== l.name).map((x) => `<option ${x.name === l.parent ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
      <label class="check"><input type="checkbox" name="polar" ${l.polar && !l.parent ? "checked" : ""} ${l.parent ? "disabled" : ""}> Polar (needs Born charges and --lr)</label>
      <label class="check"><input type="checkbox" name="potential" ${l.potential ? "checked" : ""}> Forces come from a potential, not VASP</label>
      <label class="field">Calculation folder on the cluster<input type="text" name="folder" value="${esc(l.folder)}" placeholder="/full/path/to/the/folder" spellcheck="false"></label>
      <div class="acts" style="margin-top:0"><button class="solid">Save</button>${S.clusters.filter((x) => x.enabled).map((x) => `<button type="button" class="plain" data-act="findfolders" data-id="${esc(x.id)}">Look on ${esc(x.label)}</button>`).join("")}</div>
      <div id="folderList"></div></form>`;
    if (l) $("laneForm").addEventListener("submit", (e) => { e.preventDefault(); const f = e.target;
      change("lane_props", { name: l.name, parent: f.parent.value, polar: f.polar.checked, potential: f.potential.checked, folder: f.folder.value }); });
  }
  /* A step that came from a launch: it is read (the launch, the queue, the results), so it has no state buttons. */
  function launchStep(sel, shut) {
    const l = laneOf(sel.name) || {}, t = l.track || {}, parts = sel.parts || [], first = parts.find((x) => x.result);
    return `<div class="head"><h2>${esc(sel.label || stageLabel(sel.stage))}</h2>${shut || ""}</div>
      <dl><dt>Of</dt><dd>${esc(sel.name)} (${esc(l.parent || "")})</dd><dt>State</dt><dd>${badge(sel.view, PLAIN[sel.view])}</dd><dt>Comes from</dt><dd>your launch \u201c${esc(t.launcher || "")}\u201d, ${when(t.started)}</dd></dl>
      <ul class="partlist">${parts.map((x) => `<li><b>${esc(x.label || (parts.length > 1 ? "part" : "all of it"))}</b>${x.job ? `<span class="num">job ${esc(x.job)}</span>` : ""}${badge(x.state, x.result ? "done" : x.word)}${x.elapsed ? `<span class="num">${esc(x.elapsed)}</span>` : ""}
        ${x.result ? `<button class="link" data-act="toresult" data-kind="${esc(x.result.kind)}" data-id="${esc(x.result.key)}">${esc(x.result.text || "See the result")}</button>` : x.wants ? `<span class="fine" style="margin:0">its result (${esc(x.wants.split(":")[1] || "")}) is not on this computer yet</span>` : ""}</li>`).join("")}</ul>
      <div class="acts">${first ? `<button class="solid" data-act="toresult" data-kind="${esc(first.result.kind)}" data-id="${esc(first.result.key)}">Open in Results</button>` : ""}<button class="plain" data-act="runlog" data-id="${esc(t.run || "")}">What the launch printed</button></div>
      <p class="fine">This step is read, not set by hand: from the launch on this computer, the queue of the cluster, and the results that came back.</p>`;
  }
  function launchRow(l) {
    const t = l.track, steps = P().steps.filter((s) => s.name === l.name);
    return `<h2>The row ${esc(l.name)}</h2><dl><dt>Under</dt><dd>${esc(l.parent)}, ${esc(l.group)}</dd><dt>Launched</dt><dd>${when(t.started)} with \u201c${esc(t.launcher)}\u201d</dd>
      <dt>The launch</dt><dd>${badge(runState[t.run_state] || "todo", runWord[t.run_state] || t.run_state)}</dd></dl><p class="mono cmdline">${esc(t.command)}</p>
      <ul class="partlist">${steps.map((s) => `<li><button class="link" data-act="select" data-id="${esc(s.id)}"><b>${esc(s.label || stageLabel(s.stage))}</b></button>${badge(s.view, PLAIN[s.view])}<span class="fine" style="margin:0;flex-basis:100%">${esc(s.rule)}</span></li>`).join("")}</ul>
      <div class="acts"><button class="plain" data-act="runlog" data-id="${esc(t.run)}">What the launch printed</button><button class="plain" data-act="droplane" data-id="${esc(l.name)}">Hide this row</button></div>
      <p class="fine">Hiding takes the row out of the pipeline only; \u201cbring back\u201d under the pipeline returns it. Nothing is deleted on this computer or on the cluster.</p>`;
  }
  function clusterLine(c) {
    if (c.mode === "manual") { if (!c.jobs) return "You run the commands here. Command Room never logs in.";
      const r = c.jobs.filter((j) => j.state === "running").length, w = c.jobs.filter((j) => j.state === "queued").length;
      return (c.jobs.length ? `${r} running, ${w} queued.` : "The queue is empty.") + ` From what you pasted ${when(c.read)}.`; }
    if (!c.configured) return "Its login is not in the local settings.";
    if (!c.enabled) return "Switched off. Command Room has not been allowed to read this queue.";
    if (c.error) return c.error;
    if (!c.jobs) return "Reading the queue";
    const run = c.jobs.filter((j) => j.state === "running").length, q = c.jobs.filter((j) => j.state === "queued").length;
    return c.jobs.length ? `${run} running, ${q} queued. Read ${when(c.read)}.` : `The queue is empty. Read ${when(c.read)}.`;
  }

  /* ---------- jobs: everything that runs, in one place ---------- */
  let SENDER = {};
  const copyBox = (text) => `<div class="copy"><pre class="out">${esc(text)}</pre><button type="button" class="plain" data-act="copy" data-copy="${esc(text)}">Copy</button></div>`;
  const manualPlan = (plan) => `<p class="callout">${esc(plan.where)} is run by you. Copy the command, run it there, and paste what it printed. Command Room never logs in.</p>
    ${plan.copy_dry ? `<p class="fine">1. The dry run</p>${copyBox(plan.copy_dry)}<textarea id="drypaste" placeholder="Paste here what the dry run printed"></textarea><div class="row-actions"><button class="solid" data-act="drypasted">Read what I pasted</button></div>` : ""}
    ${!plan.copy_dry || plan.dry_ok === true ? `<p class="fine">${plan.copy_dry ? "2. " : ""}The real command, for you to run</p>${copyBox(plan.copy_real)}<div class="row-actions"><button class="danger" data-act="marksent">I ran it</button></div>` : ""}`;
  const queueTable = (jobs) => `<table class="grid"><thead><tr><th>Job</th><th>Name</th><th>State</th><th>Elapsed</th><th>Limit</th><th>Nodes</th><th>Row</th></tr></thead><tbody>${jobs.map((j) => `<tr><td class="num">${esc(j.id)}</td><td class="num">${esc(j.name)}</td><td>${badge(j.state, j.state)}</td><td class="num">${esc(j.elapsed || "")}</td><td class="num">${esc(j.limit || "")}</td><td class="num">${esc(j.nodes || "")}</td><td>${esc(j.row || "")}</td></tr>`).join("")}</tbody></table>`;
  const active = (c) => (c.jobs ? c.jobs.filter((j) => j.state === "running" || j.state === "queued").length : 0);
  let RUNOUT = null, RUNTEXT = "";
  async function readRun() { if (!RUNOUT) return; const id = RUNOUT; try { const r = await get("/api/runs/log?id=" + encodeURIComponent(id)); if (RUNOUT === id) { RUNTEXT = r.text || ""; const el = $("runout"); if (el) { el.textContent = RUNTEXT || "(nothing printed yet)"; el.scrollTop = el.scrollHeight; } } } catch (e) { /* the next reading tries again */ } }
  const runState = { running: "sent", done: "done", failed: "failed", stopped: "todo", unknown: "todo", byhand: "sent" };
  const runWord = { running: "running", done: "finished", failed: "failed", stopped: "stopped", unknown: "ended while the program was closed", byhand: "run by you" };
  function startedBox() {
    const runs = S.started || [];
    const earlier = RUNOUT && !runs.some((r) => r.id === RUNOUT) ? `<tr><td colspan="5"><p class="fine" style="margin-top:0">What an earlier launch printed (${esc(RUNOUT)}) <button class="link" data-act="runout" data-id="${esc(RUNOUT)}">Hide</button> <button class="link" data-act="open" data-what="log" data-id="${esc(RUNOUT)}">Open the log</button></p><pre class="out" id="runout">${esc(RUNTEXT || "Reading")}</pre></td></tr>` : "";
    if (!runs.length && !earlier) return "";
    return `<h3>Started from Command Room</h3><table class="grid"><thead><tr><th>What</th><th>State</th><th>Started</th><th>Last line</th><th></th></tr></thead><tbody>${runs.map((r) => `<tr><td class="name">${esc(r.label)}${r.origin === "automatic" ? ` <span class="fine">automatic</span>` : ""}</td><td>${badge(runState[r.state] || "todo", runWord[r.state] || r.state)}</td><td class="num">${when(r.started)}</td><td class="mono last">${esc(r.last || "")}</td>
        <td class="act"><button class="plain" data-act="runout" data-id="${esc(r.id)}">${RUNOUT === r.id ? "Hide output" : "Output"}</button> ${r.state === "running" ? `<button class="plain" data-act="runstop" data-id="${esc(r.id)}">Stop</button>` : ""} <button class="link" data-act="open" data-what="log" data-id="${esc(r.id)}">Open the log</button></td></tr>
        ${RUNOUT === r.id ? `<tr><td colspan="5"><p class="mono cmdline">${esc(r.command)}</p><pre class="out" id="runout">${esc(RUNTEXT || "Reading")}</pre></td></tr>` : ""}`).join("")}${earlier}</tbody></table>`;
  }
  function fetchBox(c) {
    const f = c.fetch || {};
    if (!f.can) return `<h3>Finished results</h3><p class="empty">The result folders of ${esc(c.label)} are not in the local settings, so nothing can be fetched.</p>`;
    const r = f.result, got = r ? r.new.concat(r.updated) : [];
    return `<h3>Finished results</h3><div class="row-actions" style="margin-top:0"><button class="plain" data-act="fetch" data-id="${esc(c.id)}" ${f.busy || !c.enabled ? "disabled" : ""}>${f.busy ? "Fetching" : "Fetch now"}</button>
        <button class="${f.auto ? "plain" : "solid"}" data-act="autofetch" data-id="${esc(c.id)}" data-on="${f.auto ? "" : "1"}">${f.auto ? "Stop fetching automatically" : "Fetch automatically"}</button>
        <span class="fine" style="margin:0">${f.auto ? "On: finished results are copied to this computer when a job leaves the queue, and every half hour." : "Off: results are copied only when you press Fetch now."}</span></div>
      ${f.error ? `<p class="callout bad">${esc(f.error)}</p>` : ""}
      ${r ? `<p class="fine">Last look ${when(f.at)}: ${r.checked} finished result folder${r.checked === 1 ? "" : "s"} on ${esc(c.label)}, ${got.length ? got.length + " copied" : "nothing new"}.</p>${got.length ? `<ul class="got">${got.map((g) => `<li><b>${esc(g.material || "material not known")}</b> ${esc(g.run)}</li>`).join("")}</ul>` : ""}${r.errors.map((e) => `<p class="callout bad">${esc(e)}</p>`).join("")}` : `<p class="fine">${f.busy ? "Looking for finished results" : "Not looked yet in this session."}</p>`}`;
  }
  function sshPlace(c) {
    return `<div class="head"><h3 class="big">${esc(c.label)}</h3><span class="row-actions" style="margin:0 0 0 auto">${c.enabled ? `<button class="plain" data-act="queue" data-id="${esc(c.id)}">Read now</button>` : ""}
      <button class="${c.enabled ? "plain" : "solid"}" data-act="cluster" data-id="${esc(c.id)}" data-on="${c.enabled ? "" : "1"}" ${c.configured ? "" : "disabled"}>${c.enabled ? "Switch off" : "Allow reading"}</button></span></div>
      <p class="lead">${c.enabled ? "Command Room logs in with your key and reads the queue about once a minute while this window is open. Nothing is sent from this page." : "Switching it on is your permission for Command Room to log in with your key and read the queue."}</p>
      ${c.enabled && c.jobs && c.jobs.length ? queueTable(c.jobs) : `<p class="empty">${esc(clusterLine(c))}</p>`}${fetchBox(c)}`;
  }
  function manualPlace(c) {
    const cmds = SENDER[c.id];
    return `<div class="head"><h3 class="big">${esc(c.label)}</h3><span class="badge todo" style="margin-left:auto"><i></i>you run it</span></div>
      <p class="lead">Command Room never logs in here and never sees your password. Copy a command, run it yourself, and paste what it printed.</p>
      <div class="twocol"><div><h3>The queue</h3>${copyBox(c.command)}
        <textarea id="paste-${esc(c.id)}" placeholder="Paste here what it printed (leave it empty if it printed nothing)"></textarea>
        <div class="row-actions"><button class="solid" data-act="paste" data-id="${esc(c.id)}">Read what I pasted</button><span class="fine" style="margin:0">${c.jobs ? esc(clusterLine(c)) : ""}</span></div>
        ${c.jobs && c.jobs.length ? queueTable(c.jobs) : ""}</div>
      <div>${c.sender ? `<h3>Send a folder of calculations</h3><form data-sender="${esc(c.id)}"><label class="field">Folder, as you give it to your sender script<input type="text" name="folder" placeholder="MyJobs" spellcheck="false" required></label>
        <label class="field">Only these materials (optional, separated by commas)<input type="text" name="only" spellcheck="false"></label><button class="plain">Prepare the commands</button></form>
        ${cmds ? `<ol class="stepsdone"><li><span>See what it would do</span>${copyBox(cmds.dry)}</li><li><span>Send</span>${copyBox(cmds.send)}</li><li><span>How it is going</span>${copyBox(cmds.status)}</li><li><span>Bring the results back</span>${copyBox(cmds.collect)}</li></ol>` : ""}` : "<h3>Send a folder of calculations</h3><p class='empty'>The sender script is not set in the local settings.</p>"}</div></div>`;
  }
  function localPlace(loc) {
    if (loc === null) return `<div class="head"><h3 class="big">This computer</h3></div><p class="empty">The folder with the job files is not set in the local settings.</p>${startedBox()}`;
    const rank = (it) => GROUPS.findIndex((g) => g[0] === groupOf(it.health));
    const mine = work().filter((x) => x.key.startsWith("j:")).sort((a, b) => rank(a) - rank(b) || a.order - b.order);
    const ended = { done: ["done", "finished"], failed: ["failed", "failed"], stopped: ["todo", "process gone"], stalled: ["attention", "stopped reporting"] };
    return `<div class="head"><h3 class="big">This computer</h3></div><p class="lead">Jobs that report their progress through the job tracker. A finished job, or one whose process is gone, stays here for 5 minutes. A job that stops reporting is marked stalled, and after a day without news it moves to the list below. A job paused with <span class="mono">jobtrack.py pause</span> stays until it moves again.</p>
      ${mine.length ? `<div class="wbox"><ul class="wlist">${mine.map((it) => `<li class="wrow ${it.health}">${rowInner(it)}</li>`).join("")}</ul></div>` : `<p class="empty">No job is reporting progress.</p>`}
      ${startedBox()}
      ${loc.history.length ? `<h3>Earlier</h3><table class="grid"><thead><tr><th>Name</th><th>Project</th><th>State</th><th>Last step</th><th>Last report</th><th>Last update</th></tr></thead><tbody>${loc.history.map((j) => { const e = ended[healthOf(j)] || [j.state, j.state];
        return `<tr><td class="num">${esc(j.name)}${j.says ? `<span class="says">${esc(j.says)}</span>` : ""}</td><td>${esc(j.project || "")}</td><td>${badge(e[0], e[1])}</td><td class="num">${j.step || 0}/${j.total || "?"}</td><td class="num">${esc(j.metric || "")}</td><td class="num">${when(j.updated)}</td></tr>`; }).join("")}</tbody></table>` : ""}`;
  }
  function jobsArea() {
    const loc = S.local, ids = S.clusters.map((c) => c.id).concat(["local"]), run = running().length;
    if (!ids.includes(place)) place = (S.clusters.find((c) => active(c)) || {}).id || (run ? "local" : ids[0]);
    chips();
    const tiles = S.clusters.map((c) => { const n = active(c), man = c.mode === "manual", known = !!c.jobs;
      const cls = man ? (known ? (n ? "busy" : "on") : "") : !c.enabled ? "" : c.error ? "bad" : n ? "busy" : "on";
      return `<button class="place ${cls}" data-act="place" data-id="${esc(c.id)}" aria-pressed="${place === c.id}"><b><i></i>${esc(c.label)}<em>${known ? n : "–"}</em></b><span>${man ? (known ? "from what you pasted" : "you run it") : !c.enabled ? "switched off" : c.error ? "could not be read" : known ? "running or queued" : "reading"}</span></button>`; }).join("") +
      `<button class="place ${run ? "busy" : loc ? "on" : ""}" data-act="place" data-id="local" aria-pressed="${place === "local"}"><b><i></i>This computer<em>${loc ? run : "–"}</em></b><span>${loc ? "running now" : "not set"}</span></button>`;
    const c = S.clusters.find((x) => x.id === place);
    $("main").innerHTML = `<div class="area"><a class="back" href="#overview">${ICON.left}Now</a><h1>Jobs</h1><p class="lead">Three places where work runs. Choose one to see its queue.</p>
      <div class="places jobplaces">${tiles}</div><section class="panel">${place === "local" ? localPlace(loc) : c.mode === "manual" ? manualPlace(c) : sshPlace(c)}</section></div>`;
    if (RUNOUT) readRun();
  }

  /* ---------- launch: choose the process, then the launcher; a plan, a dry run, then your click ---------- */
  let CAT = null, catStamp = null, LP = { process: null, launcher: null, q: "", plan: null, result: null, busy: "", values: {} };
  const STAGE_OF = { send: "vasp", fit: "training", bte: "shengbte" }, SHELL = { bash: "Git Bash", wsl: "WSL", powershell: "PowerShell" };
  const openSteps = () => { const p = P(); return p.next.map(stepById).filter(Boolean).concat(p.steps.filter((s) => s.state === "failed")); };
  const stepsOf = (id) => openSteps().filter((s) => STAGE_OF[id] ? s.stage === STAGE_OF[id] : id === "other" && !Object.values(STAGE_OF).includes(s.stage));
  const launcherById = (id) => CAT && CAT.launchers.concat(CAT.guide).find((x) => x.id === id);
  const byHand = (x) => x.copy || (S.clusters.find((c) => c.id === x.contacts) || {}).mode === "manual";
  /* Results can open a launcher with its fields filled in (for example the models you selected); you still prepare the plan, run the dry run and click. */
  window.CRLaunch = async (id, values) => {
    try { if (!CAT) CAT = await get("/api/launchers"); } catch (e) { toast("The launchers could not be read.", true); return; }
    const x = launcherById(id);
    if (!x) { toast("That launcher is not in your launchers file any more.", true); return; }
    LP = { ...LP, process: x.process, launcher: id, plan: null, result: null, values: values || {} };
    L = { step: null, options: null, plan: null, result: null, busy: "" };
    go("launch");
  };
  async function pickStep(id) {
    L = { step: id, options: null, plan: null, result: null, busy: "" }; LP.launcher = null; LP.plan = null; LP.result = null;
    const st = stepById(id); if (st) LP.process = Object.keys(STAGE_OF).find((k) => STAGE_OF[k] === st.stage) || "other";
    try { L.options = await get("/api/launch/options?step=" + encodeURIComponent(id)); if (L.options.error) { toast(L.options.error, true); L.options = null; } } catch (e) { toast("The step could not be read.", true); }
    launchArea();
  }
  function stepPanel() {
    const o = L.options, plan = L.plan, on = o.clusters.filter((c) => c.enabled);
    return `<div class="panel"><h2>${esc(o.stage.label)} of ${esc(o.step.name)}</h2><p class="lead">${esc(o.step.rule || "")}</p>
        ${!o.actions.length ? `<p class="callout">This process has no command yet. Write the command it runs:</p><form id="cmdForm"><textarea name="command" placeholder="python my_script.py"></textarea><div class="row-actions"><button class="solid">Save the command</button></div></form>` : `
        <form id="planForm">
          <label class="field">Action<select name="action">${o.actions.map((a) => `<option value="${esc(a.id)}">${esc(a.label)}</option>`).join("")}</select></label>
          <div id="fields"></div>
          <label class="field">Where it runs<select name="cluster">${o.clusters.map((c) => `<option value="${esc(c.id)}">${esc(c.label)}${c.manual ? " (you run it)" : c.enabled ? "" : " (switched off)"}</option>`).join("")}</select></label>
          <label class="field">Calculation folder<input type="text" name="folder" value="${esc(o.folder)}" placeholder="/full/path/to/the/calculation/folder" spellcheck="false"></label>
          <label class="check"><input type="checkbox" name="remember" checked> Remember this folder for ${esc(o.step.name)}</label>
          <div class="row-actions" style="margin-bottom:0"><button class="solid">Prepare the plan</button></div>
        </form>`}</div>
        ${plan ? `<div class="panel" style="margin-top:14px"><h2>The plan</h2><dl><dt>Where</dt><dd>${esc(plan.where)}</dd><dt>Folder</dt><dd class="mono">${esc(plan.folder)}</dd><dt>Action</dt><dd>${esc(plan.label)}</dd></dl>
          ${plan.dry ? `<p class="fine">Dry run</p><pre class="out">${esc(plan.dry)}</pre>` : ""}<p class="fine">${plan.mode === "read" ? "Command (it only reads)" : "Command that really runs"}</p><pre class="out">${esc(plan.real)}</pre>
          ${plan.notes.map((n) => `<p class="callout">${esc(n)}</p>`).join("")}
          ${!plan.manual && !on.some((c) => c.id === plan.cluster) ? `<p class="callout bad">${esc(plan.where)} is switched off. Allow reading it in Jobs to run the dry run.</p>` : ""}
          ${plan.manual ? manualPlan(plan) : ""}<div class="row-actions" ${plan.manual ? "hidden" : ""}>${plan.dry || plan.mode === "read" ? `<button class="solid" data-act="dry" ${L.busy ? "disabled" : ""}>${plan.mode === "read" ? "Run it (it only reads)" : "Run the dry run"}</button>` : ""}
            ${plan.mode !== "read" ? `<button class="danger" data-act="submit" ${L.busy || (plan.dry && plan.dry_ok !== true) ? "disabled" : ""}>${plan.mode === "submit" ? "Send it to " + esc(plan.where) : "Run it on " + esc(plan.where)}</button>` : ""}
            ${L.busy ? `<span class="fine">${esc(L.busy)}</span>` : ""}</div>
          ${plan.dry_output !== null ? `<p class="callout ${plan.dry_ok ? "good" : "bad"}">${plan.dry_ok ? "The dry run finished without an error. Read what it would do:" : "The dry run reported a problem. Nothing can be sent until it passes:"}</p><pre class="out">${esc(plan.dry_output || "(no output)")}</pre>` : ""}</div>` : ""}
        ${L.result ? `<div class="panel" style="margin-top:14px"><p class="callout ${L.result.ok ? "good" : "bad"}">${L.result.ok ? "Done. " + esc(L.result.board || "") : "The command reported an error."}</p><pre class="out">${esc(L.result.output || "(no output)")}</pre></div>` : ""}`;
  }
  function launcherPanel(x) {
    const plan = LP.plan, hand = byHand(x), contact = S.clusters.find((c) => c.id === x.contacts);
    const field = (f) => { const v = LP.values[f.name] != null ? LP.values[f.name] : f.default;
      if (f.switch) return `<label class="check"><input type="checkbox" name="${f.name}" ${v === "1" ? "checked" : ""}> ${esc(f.label)}</label>`;
      if (f.choices.length) return `<label class="field">${esc(f.label)}<select name="${f.name}">${f.required ? "" : `<option value=""></option>`}${f.choices.map((c) => `<option ${c === v ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></label>`;
      return `<label class="field" title="${esc(f.help || "")}">${esc(f.label)}<input type="text" name="${f.name}" value="${esc(v || "")}" placeholder="${esc(f.help || "")}" spellcheck="false" ${f.required ? "required" : ""}></label>`; };
    const link = x.sends && openSteps().length ? `<label class="field">Mark this step as sent when it starts<select name="__step"><option value="">no step</option>${openSteps().map((s) => `<option value="${esc(s.id)}" ${LP.values.__step === s.id ? "selected" : ""}>${esc(stageLabel(s.stage))} of ${esc(s.name)}</option>`).join("")}</select></label>` : "";
    return `<div class="panel"><h2>${esc(x.label)}</h2><p class="lead">${esc(x.what)}</p>
        <dl><dt>Kind</dt><dd>${x.source === "guide" ? "Command of your guide" : "Launcher"}</dd><dt>Runs</dt><dd>${hand ? "you run it" + (contact ? ", it needs " + esc(contact.label) : "") : esc(SHELL[x.shell]) + " on this computer" + (contact ? ", and connects to " + esc(contact.label) : "")}</dd>
          ${x.cwd ? `<dt>In</dt><dd><span class="mono">${esc(x.cwd)}</span> <button class="link" data-act="open" data-what="launcher" data-id="${esc(x.id)}">Open folder</button></dd>` : ""}
          ${x.runs_on ? `<dt>Your guide says</dt><dd>${esc(x.runs_on)}</dd>` : ""}</dl>
        ${x.usage ? `<p class="fine">How it is used</p><pre class="out">${esc(x.usage)}</pre>` : ""}${x.notes ? `<p class="fine">${esc(x.notes)}</p>` : ""}
        ${contact && !hand && !contact.enabled ? `<p class="callout bad">${esc(contact.label)} is switched off. Allow reading it in Jobs before starting something that connects to it.</p>` : ""}
        ${x.tracked ? `<p class="callout">What you start here gets its own rows in the pipeline (Now), under its material, and its results are linked from there.</p>` : ""}
        <form id="lform">${x.fields.map(field).join("")}${link}<div class="row-actions" style="margin-bottom:0"><button class="solid">Prepare the plan</button></div></form></div>
      ${plan ? `<div class="panel" style="margin-top:14px"><h2>The plan</h2><dl><dt>Where</dt><dd>${esc(plan.where)}</dd>${plan.folder ? `<dt>Folder</dt><dd class="mono">${esc(plan.folder)}</dd>` : ""}</dl>
          ${plan.dry ? `<p class="fine">Dry run</p><pre class="out">${esc(plan.dry)}</pre>` : ""}<p class="fine">Command that really runs</p><pre class="out">${esc(plan.real)}</pre>
          ${plan.notes.map((n) => `<p class="callout">${esc(n)}</p>`).join("")}
          ${plan.manual ? manualPlan(plan) : `<div class="row-actions">${plan.dry ? `<button class="solid" data-act="ldry" ${LP.busy ? "disabled" : ""}>Run the dry run</button>` : ""}
            <button class="danger" data-act="lrun" ${LP.busy || (plan.sends && plan.dry && plan.dry_ok !== true) ? "disabled" : ""}>${plan.sends ? "Send it" : "Run it on this computer"}</button>${LP.busy ? `<span class="fine">${esc(LP.busy)}</span>` : ""}</div>`}
          ${plan.dry_output !== null ? `<p class="callout ${plan.dry_ok ? "good" : "bad"}">${plan.dry_ok ? "The dry run finished without an error. Read what it would do:" : "The dry run reported a problem:"}</p><pre class="out">${esc(plan.dry_output || "(no output)")}</pre>` : ""}</div>` : ""}
      ${LP.result ? `<div class="panel" style="margin-top:14px"><p class="callout good">${esc(LP.result.output || "Done.")} ${esc(LP.result.board || "")}</p>${LP.result.run ? `<div class="row-actions" style="margin-bottom:0"><button class="plain" data-act="tojobs">See it in Jobs</button>${LP.result.tracked ? `<button class="plain" data-act="tooverview">See it in the pipeline</button>` : ""}</div>` : ""}</div>` : ""}`;
  }
  function launchArea() {
    if (!CAT) { $("main").innerHTML = `<div class="area"><a class="back" href="#overview">${ICON.left}Now</a><h1>Start something</h1><p class="lead">Reading your launchers</p></div>`;
      get("/api/launchers").then((c) => { CAT = c; if (area === "launch") launchArea(); }).catch(() => toast("The launchers could not be read.", true)); return; }
    const procs = CAT.processes.concat(CAT.guide.length ? [{ id: "guide", label: "Any command", what: "Every script of your guide, with one free command line." }] : []);
    const count = (id) => id === "guide" ? CAT.guide.length : CAT.launchers.filter((x) => x.process === id).length + stepsOf(id).length;
    if (!LP.process || !procs.some((x) => x.id === LP.process)) LP.process = (procs.find((x) => count(x.id)) || procs[0]).id;
    const q = LP.q.toLowerCase(), steps = stepsOf(LP.process);
    const mine = LP.process === "guide" ? CAT.guide.filter((x) => !q || (x.label + " " + x.what + " " + (x.section || "")).toLowerCase().includes(q)) : CAT.launchers.filter((x) => x.process === LP.process);
    const x = LP.launcher ? launcherById(LP.launcher) : null;
    const left = (LP.process === "guide" ? `<label class="field">Search your guide<input type="text" id="guideq" value="${esc(LP.q)}" placeholder="report, collect, kappa" spellcheck="false"></label>` : "") +
      (steps.length ? `<h2>Steps waiting in the pipeline</h2><ul class="list">${steps.map((s) => `<li><button data-act="pick" data-id="${esc(s.id)}" aria-current="${!LP.launcher && s.id === L.step}">${esc(stageLabel(s.stage))} of ${esc(s.name)}<span>${WORD[s.view]}</span></button></li>`).join("")}</ul>` : "") +
      (mine.length ? `<h2>${LP.process === "guide" ? `${mine.length} command${mine.length === 1 ? "" : "s"}` : "Your launchers"}</h2><ul class="list">${mine.slice(0, 80).map((m) => `<li><button data-act="launcher" data-id="${esc(m.id)}" aria-current="${m.id === LP.launcher}">${esc(m.label)}<span>${byHand(m) ? "you run it" : SHELL[m.shell]}</span></button></li>`).join("")}</ul>` : "") +
      (!steps.length && !mine.length ? `<p class="empty">${LP.process === "guide" ? "No command matches." : "Nothing is described for this process yet."}</p>` : "");
    const right = x ? launcherPanel(x) : L.step && L.options ? stepPanel() : `<div class="panel"><p class="lead" style="margin:0">Choose what to start. It is prepared as a plan: the exact command and where it runs, with a dry run first when the launcher has one. Nothing starts before your click.</p></div>`;
    $("main").innerHTML = `<div class="area"><a class="back" href="#overview">${ICON.left}Now</a><h1>Start something</h1><p class="lead">Choose the kind of work, then the way to do it.</p>
      <div class="ptiles">${procs.map((p) => `<button class="ptile ${count(p.id) ? "" : "none"}" data-act="proc" data-id="${esc(p.id)}" aria-pressed="${p.id === LP.process}" title="${esc(p.what || "")}"><b>${esc(p.label)}</b><em>${count(p.id)}</em></button>`).join("")}</div>
      <div class="split"><div>${left}</div><div>${right}</div></div>
      <p class="fine">The launchers are your own scripts, described in a file of yours${CAT.file ? "" : " (not written yet)"}. <button class="link" data-act="open" data-what="launchers">Open the launcher file</button>. Changes you save there appear here by themselves.</p></div>`;
    const gq = $("guideq");
    if (gq) gq.addEventListener("input", (e) => { LP.q = e.target.value; const pos = e.target.selectionStart; launchArea(); const i = $("guideq"); i.focus(); i.setSelectionRange(pos, pos); });
    const lf = $("lform");
    if (lf && x) lf.addEventListener("submit", async (e) => { e.preventDefault(); const values = {};
      x.fields.forEach((f) => { const el = lf.elements[f.name]; values[f.name] = f.switch ? (el.checked ? "1" : "") : el.value; });
      const step = lf.elements.__step ? lf.elements.__step.value : ""; LP.values = { ...values, __step: step };
      try { LP.plan = (await post("/api/launch/local", { launcher: x.id, values, step })).plan; LP.result = null; } catch (err) { toast(err.message, true); } launchArea(); });
    const pf = $("planForm"), o = L.options, plan = L.plan;
    if (pf) {
      const fields = () => { const a = o.actions.find((y) => y.id === pf.action.value) || {}; const f = a.fields || [];
        $("fields").innerHTML = (f.includes("n") ? `<label class="field">Number of structures<input type="number" name="n" min="1" step="1" required></label>` : "") +
          (f.includes("c3") ? `<label class="field">Target distance of the 3rd order, in Å (empty = the value in hipipe.cfg)<input type="number" name="c3" min="0" step="0.01"></label><label class="field">Target distance of the 4th order, in Å<input type="number" name="c4" min="0" step="0.01"></label>` : ""); };
      fields(); pf.action.addEventListener("change", fields);
      if (plan) { pf.action.value = plan.action; fields(); pf.cluster.value = plan.cluster; pf.folder.value = plan.folder; }
      else { const en = o.clusters.find((c) => c.enabled); if (en) pf.cluster.value = en.id; }
      pf.addEventListener("submit", async (e) => { e.preventDefault(); const fd = {}; ["n", "c3", "c4"].forEach((k) => { if (pf[k]) fd[k] = pf[k].value; });
        try { const r = await post("/api/launch/prepare", { step: L.step, action: pf.action.value, cluster: pf.cluster.value, folder: pf.folder.value.trim(), fields: fd, remember: pf.remember.checked }); L.plan = r.plan; L.result = null; }
        catch (err) { toast(err.message, true); } launchArea(); });
    }
    const cf = $("cmdForm");
    if (cf) cf.addEventListener("submit", (e) => { e.preventDefault(); change("stage_command", { id: o.stage.id, command: cf.command.value }).then(() => pickStep(L.step)); });
  }
  async function dryRun() { L.busy = "Asking the cluster"; launchArea(); try { L.plan = (await post("/api/launch/dry", { token: L.plan.token })).plan; } catch (e) { toast(e.message, true); } L.busy = ""; launchArea(); }
  async function submitPlan() {
    L.busy = "Sending"; launchArea();
    try { L.result = await post("/api/launch/submit", { token: L.plan.token, confirm: L.plan.token }); L.plan = null; lastKey = ""; load(true); } catch (e) { toast(e.message, true); }
    L.busy = ""; launchArea();
  }
  async function localDry() { LP.busy = "Running the dry run on this computer"; launchArea(); try { LP.plan = (await post("/api/launch/dry", { token: LP.plan.token })).plan; } catch (e) { toast(e.message, true); } LP.busy = ""; launchArea(); }
  async function localRun() {
    LP.busy = "Starting"; launchArea();
    try { LP.result = await post("/api/launch/submit", { token: LP.plan.token, confirm: LP.plan.token }); LP.plan = null; lastKey = ""; load(true); } catch (e) { toast(e.message, true); }
    LP.busy = ""; launchArea();
  }

  /* ---------- reports and library ---------- */
  async function reportsArea(refresh) {
    if (!REP || refresh) { const [list, res] = await Promise.all([get("/api/reports"), get("/api/results")]); REP = { list: list.reports, kappa: res.kappa, runs: res.potentials }; }
    const mats = [...new Set(REP.kappa.map((r) => r.material || ""))], sources = [...new Set(REP.kappa.map((r) => r.source))];
    const ask = (key, text, n) => `<span class="askrow">${text} <button class="danger" data-act="repremove" data-id="${esc(key)}">Remove${n > 1 ? " all " + n : ""}</button> <button class="plain" data-act="repkeep">Keep</button></span>`;
    $("main").innerHTML = `<div class="area"><h1>Reports</h1><p class="lead">PDF reports in the layout of your own: a cover, then one topic per page with the figure, a table and how to read it. Every number is read from a result file. The same graphs are live in <a class="link" href="#results">Results</a>, where you can hover them and switch runs.</p>
      <div class="cards"><div class="card"><h3>Thermal conductivity of the runs</h3>${REP.kappa.length ? `<form id="repK"><label class="field">Material<select name="material">${mats.map((m) => `<option value="${esc(m)}">${esc(m || "not known")}</option>`).join("")}</select></label><label class="field">Reference<select name="reference">${sources.map((s) => `<option ${s === "DFT" ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></label>
          <label class="field">Solution<select name="which"><option value="conv">iterative (converged)</option><option value="rta">relaxation time (RTA)</option></select></label>
          <button class="solid" ${repBusy ? "disabled" : ""}>Build the report</button></form>` : "<p>No ShengBTE result was found on this computer.</p>"}</div>
        <div class="card"><h3>A training run of a potential</h3>${REP.runs.length ? `<form id="repP"><label class="field">Run (best held-out error first)<select name="name">${[...new Set(REP.runs.map((r) => r.element || ""))].map((el) => `<optgroup label="${esc(el || "Element not known")}">${REP.runs.filter((r) => (r.element || "") === el).slice(0, 40).map((r) => `<option>${esc(r.name)}</option>`).join("")}</optgroup>`).join("")}</select></label>
          <button class="solid" ${repBusy ? "disabled" : ""}>Build the report</button></form>` : "<p>No training run was found on this computer.</p>"}</div></div>
      ${repBusy ? `<p class="fine">${esc(repBusy)}</p>` : ""}
      <h3>Reports made here <button class="link" data-act="open" data-what="reports">Open the folder</button></h3>${REP.list.length ? `<table class="grid"><thead><tr><th>File</th><th>Made</th><th>Size</th><th></th></tr></thead><tbody>${REP.list.map((f) => `<tr><td><a class="link" href="/reports/${encodeURIComponent(f.name)}" target="_blank" rel="noopener">${esc(f.name)}</a></td><td class="num">${when(f.modified)}</td><td class="num">${Math.round(f.size / 1024)} kB</td>
        <td class="act">${repAsk === f.name ? ask(f.name, "Remove this file for good?", 1) : `<button class="plain" data-act="repask" data-id="${esc(f.name)}">Remove</button>`}</td></tr>`).join("")}</tbody></table>
        <p class="fine">${repAsk === "*" ? ask("*", `Remove all ${REP.list.length} files for good?`, REP.list.length) : REP.list.length > 1 ? `<button class="link" data-act="repask" data-id="*">Remove all ${REP.list.length} reports</button>` : ""} A removed report cannot be brought back, but it can be built again from the same results.</p>` : "<p class='lead'>None yet.</p>"}</div>`;
    const build = async (body) => { repBusy = "Drawing the pages"; reportsArea(); try { const r = await post("/api/reports/build", body); toast(r.message); } catch (e) { toast(e.message, true); } repBusy = ""; reportsArea(true); };
    if ($("repK")) $("repK").addEventListener("submit", (e) => { e.preventDefault(); build({ kind: "kappa", material: e.target.material.value, reference: e.target.reference.value, which: e.target.which.value }); });
    if ($("repP")) $("repP").addEventListener("submit", (e) => { e.preventDefault(); build({ kind: "potential", name: e.target.name.value }); });
  }
  async function libraryArea() {
    if (!LIB) LIB = (await get("/api/library")).pages;
    const q = libQuery.toLowerCase();
    const hits = LIB.filter((p) => !q || (p.title + " " + p.tags.join(" ") + " " + p.text.join(" ")).toLowerCase().includes(q));
    const page = LIB.find((p) => p.id === libPage) || hits[0];
    $("main").innerHTML = `<div class="area"><h1>Library</h1><p class="lead">The rules and explanations this program uses, each with its source.</p><div class="split"><div><label class="field">Search<input type="text" id="libq" value="${esc(libQuery)}" placeholder="cutoffs, polar, rfe"></label>
      <ul class="list">${hits.map((p) => `<li><button data-act="page" data-id="${p.id}" aria-current="${!!page && p.id === page.id}">${esc(p.title)}</button></li>`).join("") || "<li><button disabled>Nothing found</button></li>"}</ul></div>
      <div class="panel page">${page ? `<h2>${esc(page.title)}</h2><div class="tagrow">${page.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>${page.text.map((t) => `<p>${esc(t)}</p>`).join("")}<p class="source">Source: ${esc(page.source)}</p>` : "<p class='lead'>No page matches.</p>"}</div></div></div>`;
    $("libq").addEventListener("input", (e) => { libQuery = e.target.value; libPage = null; const pos = e.target.selectionStart; libraryArea().then(() => { const i = $("libq"); i.focus(); i.setSelectionRange(pos, pos); }); });
  }

  /* ---------- render and events ---------- */
  function render(full) {
    if (!S) return;
    tabs(); chips();
    if (!full && typing()) { dirty = true; return; }
    dirty = false;
    if (area === "overview") overview(full || !$("wall"));
    else if (area === "jobs") jobsArea();
    else if (area === "launch") { if (full) launchArea(); }
    else if (area === "results") { if (full) window.CRResults.render($("main"), get); }
    else if (area === "reports") { if (full) reportsArea(true); }
    else if (area === "library") { if (full) libraryArea(); }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]"); if (!b || !S) return;
    const id = b.dataset.id, a = b.dataset.act;
    const show = (el) => { if (el) el.scrollIntoView({ block: "nearest" }); };
    if (a === "select") { selected = id; const s = stepById(id); if (s) { rowSel = s.name; openMats.add(matOf(s.name)); keepMats(); } inspect = true; $("rowbox").dataset.row = ""; overview(false); show($("inspect")); }
    else if (a === "row") { rowSel = id; const s = P().steps.find((x) => x.name === id); if (s) selected = s.id; inspect = true; $("rowbox").dataset.row = ""; details(); show($("inspect")); }
    else if (a === "closeinspect") { inspect = false; details(); }
    else if (a === "mat") { if (openMats.has(id)) openMats.delete(id); else openMats.add(id); keepMats(); overview(false); }
    else if (a === "showmat") { openMats.add(id); keepMats(); overview(false); show([...document.querySelectorAll("#wall .lanebtn")].find((x) => x.dataset.id === id)); }
    else if (a === "goplace") { place = id; go("jobs"); }
    else if (a === "jumpg" || a === "jumpneeds") { const t = a === "jumpneeds" ? $("needs") : document.querySelector(`#work [data-g="${id}"]:not([hidden])`);
      if (t) { t.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" }); t.classList.remove("flash"); void t.offsetWidth; t.classList.add("flash"); } }
    else if (a === "golaunch") go("launch");
    else if (a === "editmode") { editing = !editing; overview(false); }
    else if (a === "place") { place = id; jobsArea(); }
    else if (a === "proc") { LP = { ...LP, process: id, launcher: null, plan: null, result: null, values: {} }; L = { step: null, options: null, plan: null, result: null, busy: "" }; launchArea(); }
    else if (a === "launcher") { LP = { ...LP, launcher: id, plan: null, result: null, values: {} }; L = { step: null, options: null, plan: null, result: null, busy: "" }; launchArea(); }
    else if (a === "ldry") localDry();
    else if (a === "lrun") localRun();
    else if (a === "tojobs") { place = "local"; go("jobs"); }
    else if (a === "tooverview") go("overview");
    else if (a === "group") { if (closedGroups.has(id)) closedGroups.delete(id); else closedGroups.add(id); try { localStorage.setItem("cr-groups", JSON.stringify([...closedGroups])); } catch (err) { /* private mode */ } overview(false); }
    else if (a === "toresult") { window.CRResults.focus(b.dataset.kind, id); go("results"); }
    else if (a === "runlog") { place = "local"; RUNOUT = id; RUNTEXT = ""; go("jobs"); }
    else if (a === "open") post("/api/open", { what: b.dataset.what, id: id || "" }).then((r) => toast(r.message)).catch((err) => toast(err.message, true));
    else if (a === "runout") { RUNOUT = RUNOUT === id ? null : id; RUNTEXT = ""; jobsArea(); if (RUNOUT) readRun(); }
    else if (a === "runstop") act(() => post("/api/runs/stop", { id }));
    else if (a === "fetch") act(() => post("/api/fetch", { id }));
    else if (a === "autofetch") act(() => post("/api/autofetch", { id, on: !!b.dataset.on }));
    else if (a === "repask") { repAsk = id; reportsArea(); }
    else if (a === "repkeep") { repAsk = null; reportsArea(); }
    else if (a === "repremove") { repAsk = null; post("/api/reports/remove", id === "*" ? { names: REP.list.map((f) => f.name) } : { name: id }).then((r) => { toast(r.message); reportsArea(true); }).catch((err) => { toast(err.message, true); reportsArea(true); }); }
    else if (a === "undo") act(() => post("/api/undo"));
    else if (a === "dropstage") change("remove_stage", { id });
    else if (a === "backstage") change("add_stage", { label: id, after: "__end" });
    else if (a === "move") change("move_stage", { id, direction: b.dataset.dir });
    else if (a === "droplane") change("remove_lane", { name: id });
    else if (a === "showlane") change("show_lane", { name: id });
    else if (a === "showsteps") change("show_steps", {});
    else if (a === "addstep") change("add_step", { stage: b.dataset.stage, name: b.dataset.lane });
    else if (a === "state") change("set_state", { id, state: b.dataset.state });
    else if (a === "dropstep") { selected = null; change("remove_step", { id }); }
    else if (a === "tolaunch") { area = "launch"; location.hash = "launch"; tabs(); $("main").scrollTo(0, 0); pickStep(id); }
    else if (a === "pick") pickStep(id);
    else if (a === "dry") dryRun();
    else if (a === "submit") submitPlan();
    else if (a === "copy") navigator.clipboard.writeText(b.dataset.copy).then(() => toast("Copied."), () => toast("Could not copy: select the text and copy it by hand.", true));
    else if (a === "paste") { const t = $("paste-" + id); act(() => post("/api/paste", { id, text: t ? t.value : "" })); }
    else if (a === "drypasted") { const cur = LP.launcher ? LP : L; post("/api/launch/pasted", { token: cur.plan.token, text: $("drypaste").value }).then((r) => { cur.plan = r.plan; launchArea(); }).catch((err) => toast(err.message, true)); }
    else if (a === "marksent") { const cur = LP.launcher ? LP : L; post("/api/launch/sent", { token: cur.plan.token }).then((r) => { cur.result = r; cur.plan = null; lastKey = ""; load(true); launchArea(); }).catch((err) => toast(err.message, true)); }
    else if (a === "cluster") act(() => post("/api/cluster", { id, enabled: !!b.dataset.on }));
    else if (a === "queue") act(() => post("/api/queue", { id }));
    else if (a === "page") { libPage = id; libraryArea(); }
    else if (a === "usefolder") { const f = $("laneForm"); if (f) f.folder.value = id; }
    else if (a === "findfolders") { const l = laneOf(rowSel); const mat = l.parent || l.name; $("folderList").innerHTML = "<p class='fine'>Looking on the cluster</p>";
      post("/api/folders", { cluster: id, material: mat }).then((r) => { $("folderList").innerHTML = r.folders.length ? `<ul class="list">${r.folders.map((f) => `<li><button type="button" data-act="usefolder" data-id="${esc(f)}"><span class="mono">${esc(f)}</span></button></li>`).join("")}</ul>` : "<p class='fine'>No calculation folder was found for this material.</p>"; })
        .catch((err) => { $("folderList").innerHTML = `<p class="callout bad">${esc(err.message)}</p>`; }); }
  });
  document.addEventListener("submit", (e) => { const f = e.target.closest("[data-sender]"); if (!f) return; e.preventDefault();
    post("/api/sender", { id: f.dataset.sender, folder: f.folder.value, only: f.only.value }).then((r) => { SENDER[f.dataset.sender] = r.commands; jobsArea(); }).catch((err) => toast(err.message, true)); });
  document.addEventListener("focusout", () => { if (dirty) setTimeout(() => { if (dirty && !typing()) render(false); }, 150); });

  async function load(force) {
    try {
      const s = await get("/api/state"), live = $("live");
      live.className = "live"; live.removeAttribute("role"); live.lastElementChild.textContent = clock(s.generated);
      $("topnote").textContent = "";
      const key = JSON.stringify([s.pipeline, s.local, s.clusters, s.board, s.settings, s.undo, s.started]);
      const cs = JSON.stringify(s.launchers_stamp || null);
      if (catStamp !== null && cs !== catStamp) { CAT = null; if (area === "launch" && !typing()) launchArea(); }
      catStamp = cs;
      if (RUNOUT && area === "jobs") readRun();
      const first = !S; S = s;
      const stamp = JSON.stringify(s.results_stamp || null);
      if (lastStamp === null) { lastStamp = stamp; window.CRResults.refresh(get).catch(() => {}); }
      else if (stamp !== lastStamp) { lastStamp = stamp; REP = null;
        window.CRResults.refresh(get).then((n) => { if (n.sections.length) toast("New section in Results: " + n.sections.join(", ")); else if (n.runs.length) toast(n.runs.length === 1 ? "New result: " + n.runs[0] : n.runs.length + " new results in Results"); }).catch(() => {}); }
      if (first) { fresh(); render(true); lastKey = key; }
      else if (key !== lastKey || force) { lastKey = key; render(false); }
    } catch (e) { $("live").className = "live lost"; $("live").setAttribute("role", "status"); $("live").lastElementChild.textContent = "no contact with the local server"; $("topnote").textContent = "No contact with the local server. Command Room tries again by itself."; }
  }
  area = (location.hash.slice(1).split("/")[0]) || "overview"; if (!AREAS.some((a) => a[0] === area)) area = "overview";
  load(); setInterval(load, 3000);
})();
