'use strict';
/* Progress lives in this browser's localStorage; every access tolerates it being missing. */
const Save = (() => {
  const KEY = 'squish-sisters-v1';
  const fresh = () => ({
    v: 1, best: { classic: 0, rush: 0 }, daily: { date: '', best: 0 }, dew: 0, love: Array(12).fill(0),
    seen: [0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0], partner: 2, room: 'ramune', rooms: ['ramune'], outfits: [], wear: {},
    stats: {}, quests: [], questN: 0, lastQuest: '', gifted: 0, set: { music: .6, sfx: .8, shake: true }, runs: {}, taught: false
  });
  let d = fresh(), pend = 0;
  function merge(o) {
    if (!o || o.v !== 1) return;
    const f = fresh();
    for (const k in f) if (o[k] !== undefined && o[k] !== null) f[k] = (f[k] && typeof f[k] === 'object' && !Array.isArray(f[k])) ? Object.assign(f[k], o[k]) : o[k];
    d = f;
  }
  function load(hot) {
    try { merge(JSON.parse(localStorage.getItem(KEY))); } catch { }
    if (hot && hot.v === 1) merge(hot);
    deal();
  }
  function write() { clearTimeout(pend); pend = 0; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { } }
  function soon() { if (!pend) pend = setTimeout(write, 400); }
  const stat = k => d.stats[k] || 0;
  function bump(k, n = 1) { d.stats[k] = stat(k) + n; soon(); }
  function deal() {                                 // keep three quests on the board, hard ones only later
    while (d.quests.length < 3) {
      const open = QUEST_POOL.filter(q => !d.quests.some(x => x.id === q.id) && q.id !== d.lastQuest && (d.questN > 4 || !/made9|made10|chain7/.test(q.stat)));
      const q = open[Math.floor(Math.random() * open.length)];
      d.quests.push({ id: q.id, base: stat(q.stat) });
    }
  }
  const quests = () => d.quests.map(x => {
    const q = QUEST_POOL.find(p => p.id === x.id), got = Math.min(q.n, Math.max(0, stat(q.stat) - x.base));
    return { ...q, got, done: got >= q.n };
  });
  function claim(id) {
    const q = quests().find(x => x.id === id); if (!q || !q.done) return 0;
    d.quests = d.quests.filter(x => x.id !== id); d.lastQuest = id; d.questN++; d.dew += q.pay; deal(); write(); return q.pay;
  }
  function reset() { d = fresh(); deal(); write(); }
  const today = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; };
  return { load, write, soon, bump, stat, quests, claim, reset, today, get d() { return d; } };
})();
