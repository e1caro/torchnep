'use strict';
// Weekly quests. Runs after game.js and shares its globals.

const weekStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
function wkState() {
  if (G.wk?.id !== weekId()) { G.wk = { id: weekId(), waterDays: 0, claimed: [] }; commit(); }
  return G.wk;
}

// ---------- weekly quests ----------
const WQ = [
  { id: 'w-train', t: 'Train 4 times this week', ico: 'lifter', n: 4, v: () => S.history.filter(h => h.t >= weekStart()).length, xp: 200, coins: 45 },
  { id: 'w-dungeon', t: 'Clear 2 dungeons', ico: 'gate', n: 2, v: () => S.history.filter(h => h.t >= weekStart() && h.dungeon).length, xp: 250, coins: 60, chest: 'wood', need: () => lvl() >= 2 },
  { id: 'w-weigh', t: 'Log your weight twice', ico: 'scale', n: 2, v: () => S.weights.filter(x => x.t >= weekStart()).length, xp: 100, coins: 23 },
];
window.claimWeekly = id => {
  const q = WQ.find(x => x.id === id), w = wkState();
  if (w.claimed.includes(id) || q.v() < q.n) return;
  w.claimed.push(id); if (q.chest) G.chests.push(q.chest);
  award(0, q.coins + coinsFor(q.xp)); sfx('claim'); checkAch(); flushLevelUp(earn);
};

// ---------- screen ----------
function earn() {
  if (needProfile()) return;
  ensureDay(); flushLevelUp();
  const w = wkState(), wq = WQ.filter(q => !q.need || q.need());
  view.innerHTML = `<div class="row between"><h1>Weekly quests</h1>${coinTag()}</div>
  ${wq.map(q => { const v = Math.min(q.n, q.v()), ok = v >= q.n, cl = w.claimed.includes(q.id);
    return `<div class="quest ${cl ? 'cl' : ok ? 'ok' : ''}"><div class="qi">${gi(q.ico)}</div><div class="grow"><div class="qt">${q.t}</div><div class="qbar"><i style="width:${v / q.n * 100}%"></i></div>
    <div class="mut">${v}/${q.n} · ${gi('coin', 'cn')} ${q.coins + coinsFor(q.xp)}${q.chest ? ' · chest' : ''}</div></div>${cl ? '<span class="chk">✓</span>' : ok ? `<button class="btn sm" onclick="claimWeekly('${q.id}')">Claim</button>` : ''}</div>`; }).join('')}
  <details class="card earnlist"><summary>Everything that pays</summary>
    ${[['lifter', 'Each exercise', 'up to 26 XP by its medal (stretches up to 5)'], ['swords', 'Workout cleared', '40 XP, + chest for dungeons'], ['trophy', 'New personal record', '20 XP each (40 with a level perk)'], ['flame', 'Training streak', 'up to ×1.5 XP'],
      ['gate', 'Dungeons', '×1.3 to ×3.5 XP, dungeon of the day ×1.5'], ['scroll', 'Daily quests', 'coins each, bonus chest for all of them'], ['calendar', 'Weekly quests', 'coins'],
      ['golem', 'Weekly boss', '100 coins + a chest'], ['scale', 'Weigh-in', '15 XP'], ['crate', 'Daily check-in', 'coins, silver chest on day 7'], ['medal', 'Badges', 'titles for your profile'],
      ['upgrade', 'Level-ups', 'a silver chest (golden every 5th), workouts, perks and level-only looks']]
      .map(([i, a, b]) => `<div class="row between"><span>${gi(i, 'hero')} ${a}</span><b class="mut">${b}</b></div>`).join('')}
  </details>`;
}

Object.assign(routes, { earn });
