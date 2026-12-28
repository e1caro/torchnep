// node tools/recorre_story.mjs [ch..]   walks every knot of the compiled scripts through every choice it can reach and reports
// what a reader would trip on: a knot that stops with an error, a line whose speaker nobody knows, leftovers of ink, empty choices.
import fs from 'fs'; import { Story } from '../vendor/inkjs/ink-full.mjs';
const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync('story').filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort();
const seen = new Map(), out = []; let lines = 0, knots = 0;
for (const id of ids) {
  const src = fs.readFileSync(`story/${id}.ink`, 'utf8'), names = [...src.matchAll(/^=== *(\w+)/gm)].map(m => m[1]), vars = [...src.matchAll(/^VAR (\w+) = (.+?)\s*$/gm)].map(m => [m[1], m[2]]), json = fs.readFileSync(`story/${id}.json`, 'utf8').replace(/^\uFEFF/, '');
  // every variable is tried with each value the script compares it with
  const vals = Object.fromEntries(vars.map(([k, d]) => { const v = new Set([d.replace(/"/g, '')]); for (const m of src.matchAll(new RegExp(`${k} *[=!]= *"([^"]*)"`, 'g'))) v.add(m[1]); if (/^(true|false)$/.test(d)) { v.clear(); v.add(true); v.add(false); } else if (/^-?\d+$/.test(d)) { v.clear(); for (const n of [+d, 0, 1, -1, 2, 3]) v.add(n); } return [k, [...v]]; }));
  for (const k of names) { knots++;
    for (let round = 0; round < 8; round++) { const st = new Story(json); st.onError = m => out.push(`${id}/${k}: ${m}`); for (const [v, L] of Object.entries(vals)) try { st.variablesState[v] = L[round % L.length]; } catch (e) { out.push(`${id}: ${v} ${e.message}`); }
      try { st.ChoosePathString(k); } catch (e) { out.push(`${id}/${k}: ${e.message}`); break; }
      const todo = [[st.state.ToJson(), 0]]; let n = 0;
      while (todo.length && n++ < 160) { const [state, depth] = todo.pop(); st.state.LoadJson(state);
        while (st.canContinue) { const s = st.Continue().trim(); if (!s) continue; lines++; const m = s.match(/^([^:«»¿¡.,]{2,32}): /); if (m) seen.set(m[1], (seen.get(m[1]) ?? new Set()).add(id)); if (/[{}|~]|->|\bundefined\b|\[|\]/.test(s)) out.push(`${id}/${k}: left over: ${s.slice(0, 120)}`); }
        st.currentChoices.forEach((c, i) => { if (!c.text.trim()) out.push(`${id}/${k}: empty choice`); if (depth < 7) { const keep = st.state.ToJson(); st.ChooseChoiceIndex(i); todo.push([st.state.ToJson(), depth + 1]); st.state.LoadJson(keep); } }); } } } }
console.log([...new Set(out)].join('\n') || 'nothing to report'); console.log(`${knots} knots, ${lines} lines read`); console.log([...seen].map(([k, v]) => `${k} (${[...v].join(' ')})`).sort().join(' · '));
