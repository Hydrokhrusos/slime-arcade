// Playtest at high speed from the console: bot(mode, skill 0..1, maxSeconds, useSkills)
window.bot = (mode = 'classic', skill = .7, max = 1500, tools = false, pace = .6) => {
  Game.start(mode); let t = 0, think = 0; const dt = 1 / 60, R = Game.run;
  const scan = cur => {
    const L = Game.jar.list, r = cur ? RADII[cur] : 30; let best = { v: -1e9, x: JAR_W / 2 };
    for (let i = 0; i <= 30; i++) {
      const q = r + (JAR_W - 2 * r) * i / 30; let y = JAR_H - r; for (const s of L) { const d = Math.abs(s.x - q); if (d < s.r + r) y = Math.min(y, s.y - Math.sqrt((s.r + r) ** 2 - d * d)); }
      let v = y * .8 - q * .12;                       // low spots, big ones to the left
      for (const s of L) { const g = Math.hypot(s.x - q, s.y - y) - s.r - r; if (g < 10) { if (!cur) v += s.tier * 45; else if (s.tier === cur) v += 520; else if (s.tier < cur && s.y > y) v -= 130; else if (s.tier === cur + 1) v += 70; else v -= Math.abs(s.tier - cur) * 10; } }
      if (v > best.v) best = { v, x: q };
    }
    return best;
  };
  while (t < max && Game.state === 'play') {
    Game.update(dt); t += dt; think -= dt; if (Game.state !== 'play') break;
    if (tools && R.danger > 1 && R.safe <= 0 && R.skills.jiggle) Game.skill('jiggle');
    if (think <= 0 && R.cool <= 0) {
      let x = Math.random() * JAR_W;
      if (Math.random() < skill) { const a = scan(R.cur.tier), b = scan(R.next.tier); if (b.v > a.v + 60 && R.next.tier) { Game.swap(); x = b.x; } else x = a.x; }
      Game.aim = x; Game.drop(); think = pace * (1 + Math.random());
    }
  }
  return { sec: Math.round(t), score: R.score, drops: R.drops, top: R.top, fevers: R.fevers, chain: R.bestChain, sparkles: R.sparkles, n: Game.jar.list.length, state: Game.state };
};
window.bots = (mode, k, n, tools, pace) => { const o = []; for (let i = 0; i < n; i++) { Save.d.dew = 0; o.push(bot(mode, k, 1500, tools, pace)); } const m = f => Math.round(o.reduce((a, b) => a + b[f], 0) / n); return `${mode} skill ${k}: ${m('sec')}s, score ${m('score')} (max ${Math.max(...o.map(q => q.score))}), drops ${m('drops')}, tops ${o.map(q => q.top).sort((a, b) => a - b).join(',')}, parties ${m('fevers')}, chain ${m('chain')}`; };
