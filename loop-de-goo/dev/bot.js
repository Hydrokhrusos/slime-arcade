/* Playtest bot. In the console: await bots(5, 'good') -> run summaries. Not loaded by the game. */
function botRun(skill = 'good', girl = 'pip', maxT = 900) {
  Save.d.sel = girl; Save.d.tut = 2; Game.start('classic'); const G = Game.G; G.paused = false;
  const TAU = Math.PI * 2, d = (a, b, x, y) => Math.hypot(a - x, b - y);
  let plan = null, loops = 0, hugs = 0, lastScore = 0, step = 1 / 144, react = skill === 'good' ? 85 : skill === 'ok' ? 60 : 0;
  const L0 = Save.d.stats.loops, H0 = Save.d.stats.hugs;
  while (!G.done && G.t < maxT) {
    const h = G.head, burrs = G.crit.filter(c => !c.cute && !c.gone && c.warn <= 0), cut = G.crit.filter(c => c.cute && !c.gone && c.warn <= 0);
    if (skill === 'random') { if (!plan || plan.t <= 0) plan = { x: 30 + Math.random() * 400, y: 30 + Math.random() * 400, t: .6 }; plan.t -= step; G.target = [plan.x, plan.y]; }
    else {
      const danger = burrs.find(b => d(b.x, b.y, h.x, h.y) < react);
      if (!plan || plan.t > 5 || G.trail.length <= 1 && plan.started && plan.t > .3) {
        let best = null;
        for (const a of cut) {
          const g = cut.filter(b => d(a.x, a.y, b.x, b.y) < (skill === 'good' ? 85 : 60)); let cx = 0, cy = 0; g.forEach(b => { cx += b.x; cy += b.y; }); cx /= g.length; cy /= g.length;
          let R = 34; g.forEach(b => R = Math.max(R, d(cx, cy, b.x, b.y) + b.r + 16)); R = Math.min(R, 105);
          const bad = burrs.some(b => d(b.x, b.y, cx, cy) < R + (skill === 'good' ? 25 : 5));
          const val = g.length - (bad ? 99 : 0) - d(cx, cy, h.x, h.y) / 400;
          if (!best || val > best.val) best = { val, cx, cy, R };
        }
        plan = best ? { ...best, a: Math.atan2(h.y - best.cy, h.x - best.cx), t: 0, started: false } : { cx: 240, cy: 240, R: 60, a: 0, t: 0 };
      }
      plan.t += step;
      const ph = Math.atan2(h.y - plan.cy, h.x - plan.cx), onRing = Math.abs(d(h.x, h.y, plan.cx, plan.cy) - plan.R) < 14;
      if (onRing) plan.started = true;
      const ta = plan.started ? ph + .55 : plan.a;
      G.target = [plan.cx + Math.cos(ta) * plan.R, plan.cy + Math.sin(ta) * plan.R];
      if (danger) { const a = Math.atan2(h.y - danger.y, h.x - danger.x); G.target = [h.x + Math.cos(a) * 80, h.y + Math.sin(a) * 80]; plan = null; }
    }
    Game._step(step);
  }
  const r = { skill, girl, score: G.score, time: Math.round(G.t), lv: G.lv, loops: Save.d.stats.loops - L0, hugs: Save.d.stats.hugs - H0, best: G.run.bestLoop, rushes: G.run.rushes };
  r.perLoop = +(r.hugs / Math.max(1, r.loops)).toFixed(2); return r;
}
async function bots(n = 5, skill = 'good', girl = 'pip') {
  const keep = JSON.stringify(Save.d), out = [];
  for (let i = 0; i < n; i++) out.push(botRun(skill, girl));
  localStorage.setItem('loop-de-goo-v1', keep); Object.assign(Save.d, JSON.parse(keep));
  const avg = k => Math.round(out.reduce((s, r) => s + r[k], 0) / out.length);
  return { avgScore: avg('score'), avgTime: avg('time'), avgLoops: avg('loops'), perLoop: +(out.reduce((s, r) => s + r.perLoop, 0) / n).toFixed(2), runs: out.map(r => `${r.score}/${r.time}s/lv${r.lv}/best${r.best}`) };
}
