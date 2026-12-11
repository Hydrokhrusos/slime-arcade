'use strict';
/* The jar: rules, loop, rendering and input. ui.js owns the DOM and is told what happened. */
const LINE = 62, HOLD_Y = -48;
const DROPS = [0, .27, .25, .2, .16, .12];
const Game = (() => {
  const cv = document.getElementById('cv'), c = cv.getContext('2d');
  const calmMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const POP_FONT = '"Mochiy Pop One","Arial Rounded MT Bold",sans-serif';
  let W = 1, H = 1, dpr = 1, dprCap = 2, T = 0, time = 0, state = 'title';
  const V = { s: 1, x: 0, y: 0, wide: false };       // jar view: world -> css pixels
  const jar = new World(JAR_W, JAR_H, { lid: -260 });
  let pile = null, pileS = 1;                        // the heap on the title screen
  let run = null, aim = JAR_W / 2, aimShow = JAR_W / 2, parts = [], pops = [], rings = [], shake = 0, slow = 0, target = null, hoverS = null;
  const held = { e1: 0, v1: 0 }, partner = { expr: 'normal', pose: 'idle', t: 0, talk: 0 };
  let rnd = Math.random, idleT = 0, endT = 0;
  const S = () => Save.d;
  // The daily jar is ranked, so everyone plays it with the same partner: a guest picked from the date, at a set perk level
  const DAILY_LV = 3;
  let guest = 0;                                     // today's guest during a daily, 0 otherwise
  const dailyGuest = (d = Save.today()) => 1 + [...d].reduce((h, ch) => h * 31 + ch.charCodeAt(0) >>> 0, 11) % TOP;
  const who = () => guest || S().partner;
  const perk = id => GIRLS[who()].id !== id ? 0 : guest ? DAILY_LV : heartLevel(S().love[S().partner]);
  const oneOf = a => a[Math.floor(Math.random() * a.length)];
  const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* ---------- layout ---------- */
  function layout() {
    W = window.innerWidth || 800; H = window.innerHeight || 600; dpr = Math.min(dprCap, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    V.wide = W / H > 1.12 && (W >= 860 || H < 560); document.body.classList.toggle('wide', V.wide);
    const top = V.wide ? 14 : 74, bottom = V.wide ? 16 : 122, uw = JAR_W + 44, uh = JAR_H + 108 + 60;
    V.s = Math.max(.3, Math.min((W - 8) / uw, (H - top - bottom) / uh));
    V.x = (W - JAR_W * V.s) / 2;
    V.y = top + (H - top - bottom - uh * V.s) * .5 + 108 * V.s;
    T = Math.round(Math.min(V.y + (JAR_H + 16) * V.s, H - 40));
    const was = pileS; pileS = Math.max(.62, Math.min(1.15, Math.sqrt(W * H) / 950));
    if (!pile) makePile(); else { pile.w = W / pileS; pile.h = (H - 16) / pileS; for (const s of pile.list) { s.x *= was / pileS; s.y = Math.min(s.y, pile.h - s.r); } }
    UI.place(V, W, H);
  }
  function makePile() {
    pile = new World(W / pileS, (H - 16) / pileS);
    pile.onHit = (a, b, v) => { if (state === 'title' && v > 260) Sound.play('plop', v * .6, a.r); };
    const n = Math.max(11, Math.min(28, Math.round(W * H / pileS / pileS / 42000)));
    for (let i = 0; i < n; i++) {
      const t = i < 11 ? 11 - i : 1 + (i * 5) % 7; if (t > 9 && W < 600) continue;
      const r = RADII[t] * (t > 8 ? .78 : .95);
      pile.add(new Slime(t, r + Math.random() * (pile.w - r * 2), -r - i * 95, r));
    }
    for (let i = 0; i < 620; i++) pile.step(1 / 120);  // start with most of them already landed
  }

  /* ---------- a round ---------- */
  function pick() {
    const free = run.mode !== 'daily';               // the daily jar stays the same for everyone
    // the guest's Starfall rolls from its own stream, one roll per pick, so it never shifts the drops
    if (perk('luna') && (free ? Math.random() : seeded(run.seed + 7919 * ++run.picks)()) < perk('luna') * .015) { if (!free) { rnd(); rnd(); } return { tier: 0 }; }   // same draws as any pick, so a resumed daily lines up
    if (free && run.fever > 0 && Math.random() < .6) { const o = jar.list.filter(s => s.tier > 0 && s.tier <= 5); if (o.length) return { tier: oneOf(o).tier, sparkle: Math.random() < .12 }; }
    let q = rnd(), t = 1; while (t < 5 && q > DROPS[t]) q -= DROPS[t++];
    const sparkle = rnd() < .06;
    return { tier: Math.min(t, run.drops < 4 ? 3 : 5), sparkle };
  }
  const bestFor = m => m === 'daily' ? (S().daily.date === Save.today() ? S().daily.best : 0) : S().best[m] || 0;
  function start(m, saved) {
    jar.list.length = 0; parts = []; pops = []; rings = []; target = null; shake = slow = idleT = 0;
    // a run keeps the date it started on, so a daily resumed or finished after midnight stays on its own jar
    const date = saved && saved.date || Save.today();
    guest = m === 'daily' ? dailyGuest(date) : 0;
    const extra = id => { const l = perk(id); return l ? (l >= 4 ? 2 : 1) : 0; };
    run = {
      mode: m, score: 0, shown: 0, drops: 0, chain: 0, chainT: 0, idle: 0, bestChain: 0, top: 1, merges: 0, sparkles: 0,
      meter: perk('pip') * 10, need: 100, fever: 0, feverMax: 10, fevers: 0, danger: 0, lim: 2.6, safe: 0, cool: .3, time: 120, jig: 0,
      skills: { jiggle: 1 + extra('sora'), grow: 1 + extra('viola'), pop: 1 + extra('peach') }, gain: {}, fresh: [], rescued: false, over: false, start: bestFor(m), picks: 0, ticket: null
    };
    run.date = date; run.seed = [...date].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 7);
    rnd = m === 'daily' ? seeded(run.seed) : Math.random;
    if (saved) {
      const { list, cur, next, date, ...r } = saved; Object.assign(run, r);
      if (m === 'daily') for (let i = 0; i < (run.drops + 2) * 2; i++) rnd();
      for (const q of list) { const s = new Slime(q[0], q[1], q[2], q[0] ? RADII[q[0]] : 30, { sparkle: !!q[3], rainbow: !q[0] }); s.touched = true; jar.add(s); }
      run.cur = cur; run.next = next; run.safe = 1.5; run.shown = run.score;
    } else { run.cur = pick(); run.next = pick(); }
    if (m === 'daily' && !run.ticket) { const r = run; r.ticketP = Scores.begin('squish', date).then(t => (r.ticket = t)); }   // lets this run post its score once
    delete S().runs[m]; state = 'play'; aim = aimShow = JAR_W / 2; Sound.calm = m !== 'rush'; Sound.fever = run.fever > 0;
    UI.enter(); UI.skills(); UI.next(); react('excited', 'wave', 1.8); say(saved ? 'Welcome back!' : oneOf(GIRLS[who()].lines));
    if (guest && !saved) UI.toast(`Today's guest: ${GIRLS[guest].name}. ${GIRLS[guest].perk[1](DAILY_LV)}`);
  }
  const KEEP = ['cur', 'next', 'score', 'drops', 'top', 'meter', 'need', 'fever', 'feverMax', 'fevers', 'time', 'skills', 'gain', 'sparkles', 'merges', 'rescued', 'mode', 'bestChain', 'start', 'fresh', 'picks', 'ticket'];
  function pack() {
    const o = {}; for (const k of KEEP) o[k] = run[k];
    o.list = jar.list.map(s => [s.tier, Math.round(s.x), Math.round(s.y), s.sparkle ? 1 : 0]); return o;
  }
  function keep() { if (run && !run.over && (state === 'play' || state === 'pause')) { if (run.drops) S().runs[run.mode] = { ...pack(), date: run.date }; else delete S().runs[run.mode]; } Save.write(); }

  const radius = p => p.tier ? RADII[p.tier] : 30;
  const clampAim = x => { const r = radius(run.cur); return Math.max(r + 1, Math.min(JAR_W - r - 1, x)); };
  function drop() {
    if (state !== 'play' || run.cool > 0 || run.over || target) return;
    idleT = 0;
    const p = run.cur, s = new Slime(p.tier, clampAim(aim) + (Math.random() - .5) * .4, HOLD_Y, radius(p), { sparkle: !!p.sparkle, rainbow: !p.tier });
    s.vy = 260; s.feel('wow', .5); s.v1 = -3; jar.add(s);
    if (++run.idle > 1) run.chainT = 0;               // a chain needs merges, not just speed: two misses end it
    run.drops++; run.cur = run.next; run.next = pick(); run.cool = run.fever > 0 ? .38 : .5; held.v1 = 5; Sound.play('drop'); UI.next();
    if (!S().taught && run.drops > 2) { S().taught = true; UI.teach(false); }
    if (run.drops % 10 === 0) keep();
  }
  function swap() { if (state !== 'play' || run.cool > 0 || target) return; [run.cur, run.next] = [run.next, run.cur]; held.v1 = 5; Sound.play('tap'); UI.next(); }

  jar.onHit = (a, b, v) => Sound.play('plop', v, a.r);
  jar.onPair = (a, b) => {
    if (a.partner || b.partner || a.grow < .6 || b.grow < .6 || !run || run.over) return;
    if (a.rainbow || b.rainbow || a.tier === b.tier) { a.partner = b; b.partner = a; a.mergeT = b.mergeT = .085; a.feel('love', 1); b.feel('love', 1); }
  };
  const chainMult = () => 1 + Math.min(10, run.chain - 1) * .2 * (1 + perk('ember') * .1);
  const chainTime = () => 1.6 + perk('citra') * .15;
  function meet(t) { if (S().seen[t]) return; S().seen[t] = 1; run.fresh.push(t); UI.banner(t); react('excited', 'cheer', 2.5); }
  function finishMerge(a, b) {
    const L = jar.list; L.splice(L.indexOf(a), 1); L.splice(L.indexOf(b), 1);
    const wild = a.rainbow || b.rainbow, t = a.rainbow && b.rainbow ? 5 : Math.max(a.tier, b.tier), nt = t + 1;
    const ra = a.r * a.r, rb = b.r * b.r, x = (a.x * ra + b.x * rb) / (ra + rb), y = (a.y * ra + b.y * rb) / (ra + rb);
    run.chain = run.chainT > 0 ? run.chain + 1 : 1; run.chainT = chainTime(); run.idle = 0; run.merges++; run.bestChain = Math.max(run.bestChain, run.chain);
    Save.bump('merges'); if (run.chain === 4) Save.bump('chain4'); if (run.chain === 7) Save.bump('chain7'); if (wild) Save.bump('rainbows');
    const spark = a.sparkle || b.sparkle; if (spark) { run.sparkles++; Save.bump('sparkles'); }
    const pts = Math.round((nt > TOP ? 600 : 2 * Math.pow(1.66, nt - 2)) * chainMult() * (run.fever > 0 ? 2 : 1) * (spark ? 3 : 1) * (1 + perk('regina') * .06)) * 10;
    love(t, 1);
    if (nt > TOP) royal(x, y); else {
      const s = new Slime(nt, x, y, RADII[nt], { grow: 0, touched: true }); s.vy = -60; s.v1 = (Math.random() - .5) * 8; s.v2 = (Math.random() - .5) * 6; s.feel('happy', 1.1); jar.add(s);
      love(nt, affectionFor(nt)); Save.bump('made' + nt); run.top = Math.max(run.top, nt); meet(nt);
      for (const o of L) if (o !== s) {              // neighbours get a jelly shockwave
        const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - (d - o.r) / (RADII[nt] * 1.9));
        if (f > 0) { const k = Math.min(1, f); o.vx += dx / d * k * 130; o.vy += dy / d * k * 130; o.kick(dx / d, dy / d, k * 5); }
      }
    }
    splash(x, y, nt, spark); score(pts, x, y, nt); Sound.play('merge', nt, run.chain); if (nt > 3 && nt <= TOP) Sound.play('voice', nt);
    shake = Math.max(shake, nt > 7 ? 9 : nt > 5 ? 4 : 0); if (nt >= 9) slow = .32;
    if (run.fever <= 0) { run.meter += 4 + run.chain * 1.3 + nt * .6; if (run.meter >= run.need) party(); }
    if (run.chain >= 3) {
      pops = pops.filter(p => !p.chain); pops.push({ x: JAR_W / 2, y: 150, t: 0, life: 1, txt: run.chain + ' chain!', chain: true, big: Math.min(1.5, .8 + run.chain * .08), col: run.chain > 5 ? '#ff4f7b' : '#f08a00' });
      if (run.chain === 4 || run.chain === 7) { react('happy', 'cheer', 1.8); say(oneOf(['Keep going!', 'Look at us GO!', run.chain + ' in a row!', 'More! More!'])); }
    }
  }
  function love(t, n) {
    if (!t) return; const was = heartLevel(S().love[t]); S().love[t] += n; run.gain[t] = (run.gain[t] || 0) + n;
    if (heartLevel(S().love[t]) > was) UI.toast(`${GIRLS[t].name} reached ${was + 1} hearts`); Save.soon();
  }
  function score(p, x, y, t) { run.score += p; Save.bump('points', p); pops.push({ x, y, t: 0, life: .95, txt: '+' + p.toLocaleString('en'), big: .34 + Math.min(.4, t * .035), col: GIRLS[Math.min(t, TOP)].hairD }); }
  function royal(x, y) {                             // two queens meet: both ascend and tidy up the small fry
    Sound.play('best'); shake = 16; slow = .5; UI.toast('Royal wobble! Two queens become one legend.'); react('love', 'cheer', 3);
    for (const s of [...jar.list]) if (s.tier && s.tier <= 4) popOut(s);
    for (let i = 0; i < 5; i++) rings.push({ x, y, t: -i * .2, r: 140, col: GIRLS[1 + i * 2].hair });
  }
  function popOut(s) {
    const i = jar.list.indexOf(s); if (i < 0) return; jar.list.splice(i, 1);
    if (s.partner) { s.partner.partner = null; s.partner = null; } splash(s.x, s.y, Math.max(1, s.tier), false); Sound.play('pop');
  }
  function party() {
    run.meter = 0; run.need *= 1.1; run.fevers++; run.feverMax = run.fever = 10 + perk('mochi'); run.danger = 0; Save.bump('fevers');
    const k = ['jiggle', 'grow', 'pop'].sort((a, b) => run.skills[a] - run.skills[b])[0]; run.skills[k] = Math.min(5, run.skills[k] + 1);
    run.next = { tier: 0 }; UI.next(); UI.skills(k); Sound.fever = true; Sound.play('fever'); UI.party(true, SKILLS[k].name); react('excited', 'cheer', 4); say('Jelly Party!');
    for (const s of jar.list) { s.feel('happy', 1.4); s.vy -= 140; }
  }
  function skill(k) {
    if (state !== 'play' || run.over) return;
    if (target === k) { target = null; UI.skills(); return; }
    if (!run.skills[k]) { Sound.play('no'); UI.toast(`No ${SKILLS[k].name} left. Every Jelly Party brings a new skill.`); return; }
    if (!jar.list.some(s => s.tier)) { Sound.play('no'); UI.toast('Drop a few slimes in first.'); return; }
    if (k === 'jiggle') { target = null; run.skills.jiggle--; run.jig = .8; run.safe = 2.6; run.danger = 0; Sound.play('skill'); for (const s of jar.list) s.feel('wow', 1); react('wow', 'worry', 1.2); }
    else { target = k; hoverS = null; Sound.play('tap'); }
    UI.skills();
  }
  function useOn(s) {
    const k = target;
    if (!s.tier || s.partner || (k === 'grow' && s.tier >= TOP)) { Sound.play('no'); return; }
    target = null; run.skills[k]--; UI.skills(); Sound.play('skill');
    if (k === 'pop') { popOut(s); return; }
    const nt = s.tier + 1; jar.list.splice(jar.list.indexOf(s), 1);
    const n = new Slime(nt, s.x, s.y, RADII[nt], { grow: .3, sparkle: s.sparkle, touched: true }); n.feel('excited', 1.4); jar.add(n);
    run.top = Math.max(run.top, nt); love(nt, 1); Save.bump('made' + nt); splash(s.x, s.y, nt, true); meet(nt);
  }
  function splash(x, y, t, spark) {
    const k = Math.min(t, TOP), g = GIRLS[k], r = RADII[k], n = calmMotion ? 5 : Math.min(26, 8 + t * 2); rings.push({ x, y, t: 0, r: r * 1.5, col: g.hairL });
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = 90 + Math.random() * 260;
      parts.push({ x: x + Math.cos(a) * r * .5, y: y + Math.sin(a) * r * .5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, r: 3 + Math.random() * (3 + t * .5), t: 0, life: .5 + Math.random() * .45, col: i % 3 ? g.hair : g.hairL, k: spark && i % 2 ? 2 : i % 6 === 0 ? 1 : 0 });
    }
    if (parts.length > 320) parts.splice(0, parts.length - 320);
  }
  function react(e, p, t) { partner.expr = e; partner.pose = p; partner.t = t; }
  function say(txt) { partner.talk = .9; UI.say(txt); Sound.play('talk', who()); }

  function overflow() {
    run.over = true; target = null; UI.skills(); Sound.fever = false; UI.party(false);
    if (run.mode === 'classic' && !run.rescued && S().dew >= 60 && jar.list.length > 8) { state = 'rescue'; UI.rescue(); } else finish();
  }
  function rescue(yes) {
    if (state !== 'rescue') return; if (!yes) { finish(); return; }
    S().dew -= 60; run.rescued = true; run.over = false; run.danger = 0; run.safe = 3; state = 'play'; Save.soon();
    for (const s of jar.list.filter(s => s.tier).sort((a, b) => a.tier - b.tier).slice(0, Math.max(6, Math.round(jar.list.length * .45)))) popOut(s);
    say('Phew! Let us keep going!'); react('happy', 'cheer', 2);
  }
  function finish() { state = 'ending'; run.over = true; run.fever = 0; endT = .7; Sound.fever = false; Sound.calm = true; Sound.play('over'); react('worry', 'worry', 3); for (const s of jar.list) s.feel('worry', 2); }
  function settle() {
    const d = S(), m = run.mode, prev = run.start, dew = Math.max(1, Math.round((run.score / 400 + run.sparkles * 2 + run.fevers * 5) * (1 + perk('berri') * .08)));
    d.dew += dew; Save.bump('runs'); love(who(), 10);
    const best = run.score > prev && (m !== 'daily' || run.date >= d.daily.date);   // a daily from before the saved day is too old to count
    if (best) { if (m === 'daily') d.daily = { date: run.date, best: run.score }; else d.best[m] = run.score; }
    delete d.runs[m]; Save.write(); state = 'result'; run.shown = run.score; Sound.play(best ? 'best' : 'buy'); UI.result(run, dew, best, prev);
  }

  /* ---------- loop ---------- */
  let last = 0, acc = 0, slowFrames = 0;
  function frame(ms) {
    requestAnimationFrame(frame); const gap = (ms - last) / 1000 || 0, dt = Math.min(.05, gap); last = ms;
    if (gap > .028 && gap < .12) { if (++slowFrames > 70 && dprCap > 1) { dprCap = dprCap > 1.5 ? 1.5 : 1; slowFrames = 0; layout(); } } else slowFrames = Math.max(0, slowFrames - 2);
    update(dt); render(); UI.tick(time, dt);
  }
  function update(dt) {
    time += dt; partner.talk = Math.max(0, partner.talk - dt);
    if (partner.t > 0 && (partner.t -= dt) <= 0) { partner.expr = 'normal'; partner.pose = 'idle'; }
    if (state === 'title') { acc = Math.min(acc + dt, .05); while (acc > 1 / 120) { pile.step(1 / 120); acc -= 1 / 120; } moods(pile.list, dt); fx(dt); return; }
    if (state === 'pause' || state === 'rescue' || state === 'result') { fx(dt); return; }
    let sdt = dt; if (slow > 0) { slow -= dt; sdt *= .3; }
    acc = Math.min(acc + sdt, .06); while (acc > 1 / 120) { tickJar(1 / 120); acc -= 1 / 120; }
    moods(jar.list, dt); fx(dt); run.shown += (run.score - run.shown) * Math.min(1, dt * 11); if (run.score - run.shown < 1) run.shown = run.score;
    if (state === 'ending') {                        // everyone hops out, one by one, for a few bonus points
      endT -= dt; if (endT > 0) return;
      const s = jar.list.reduce((a, b) => !a || b.y - b.r < a.y - a.r ? b : a, null);
      if (s) { run.score += s.tier * 10; popOut(s); endT = Math.max(.03, .11 - .002 * jar.list.length); } else settle();
      return;
    }
    run.cool = Math.max(0, run.cool - dt); idleT += dt; aim = clampAim(aim); aimShow += (aim - aimShow) * Math.min(1, dt * 26);
    held.v1 += (-260 * held.e1 - 9 * held.v1 + (aim - aimShow) * .12) * dt; held.e1 = Math.max(-.25, Math.min(.25, held.e1 + held.v1 * dt));
    if (run.chainT > 0) run.chainT -= dt;
    if (run.fever > 0) {
      run.fever -= dt;
      if (!calmMotion && Math.random() < dt * 14) parts.push({ x: Math.random() * JAR_W, y: JAR_H, vx: 0, vy: -180 - Math.random() * 160, r: 6, t: 0, life: 1.6, col: GIRLS[1 + Math.floor(Math.random() * 11)].hair, k: 1 + Math.floor(Math.random() * 2), up: 1 });
      if (run.fever <= 0) { Sound.fever = false; UI.party(false); }
    }
    if (run.mode === 'rush') {
      const a = Math.ceil(run.time); run.time = Math.max(0, run.time - dt); const b = Math.ceil(run.time); if (a !== b && b < 10 && b > 0) Sound.play('warn');
      if (run.time <= 0) { UI.party(false); finish(); return; }
    }
    run.safe = Math.max(0, run.safe - dt); let hot = false;
    for (const s of jar.list) { s.over = s.touched && s.age > .9 && !s.partner && s.y - s.r < LINE; if (s.over) hot = true; }
    run.lim = 2.6 + perk('minty') * .4;
    if (hot && run.fever <= 0 && run.safe <= 0) {
      const p = run.danger; run.danger += dt; if (Math.floor(p * 2) !== Math.floor(run.danger * 2)) Sound.play('warn');
      if (p < .6 && run.danger >= .6) { react('worry', 'worry', 2.5); say(oneOf(['Careful, careful!', "It's getting full!", 'Quick, merge something!'])); }
      if (run.danger > run.lim) overflow();
    } else run.danger = Math.max(0, run.danger - dt * 2.5);
  }
  function tickJar(dt) {
    if (run.jig > 0) {
      const was = Math.floor(run.jig * 5); run.jig -= dt; const now = Math.floor(run.jig * 5);
      if (was !== now) { const d = now % 2 ? 1 : -1; shake = Math.max(shake, 10); for (const s of jar.list) { s.vx += d * (260 + Math.random() * 300); s.vy -= 200 + Math.random() * 330; } }
    }
    jar.step(dt);
    for (const s of [...jar.list]) {
      const o = s.partner; if (!o) continue;
      if (!jar.list.includes(o) || !jar.list.includes(s)) { if (!jar.list.includes(o)) s.partner = null; continue; }
      s.mergeT -= dt; s.vx += (o.x - s.x) * 176 * dt; s.vy += (o.y - s.y) * 176 * dt; if (s.mergeT <= 0) finishMerge(s, o);
    }
  }
  function moods(L, dt) {
    const title = state === 'title', cur = state === 'play' ? run.cur.tier : -1, gx = title ? ptr.x / pileS : aimShow, gy = title ? ptr.y / pileS : HOLD_Y;
    for (const s of L) {
      s.moodT -= dt; s.blink -= dt; if (s.blink < -.13) s.blink = 1.8 + Math.random() * 4.5;
      if (s.load > .34 && s.ex !== 'squish' && s.moodT <= 0) s.feel('squish', .5);
      let ex = 'normal';
      if (s.moodT > 0) ex = s.mood; else if (s.over) ex = 'worry'; else if (s.vy > 420) ex = 'wow'; else if (cur > 0 && s.tier === cur) ex = 'excited'; else if (state === 'play' && idleT > 9) ex = 'sleepy';
      if (ex === 'normal' && s.blink < 0) ex = 'blink'; s.ex = ex;
      const dx = gx - s.x, dy = gy - s.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, dt * 8); s.lx += (dx / d - s.lx) * k; s.ly += (dy / d - s.ly) * k;
    }
  }
  function fx(dt) {
    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (!p.up) p.vy += 620 * dt; }
    parts = parts.filter(p => p.t < p.life); for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < p.life);
    for (const r of rings) r.t += dt * 2.6; rings = rings.filter(r => r.t < 1); shake = Math.max(0, shake - dt * 30);
  }

  /* ---------- drawing ---------- */
  function slimes(L, scale) {
    const wear = S().wear, M = L.map(s => ({ s, m: slimeMatrix(s, time), p: slimePath(s, time), o: { t: time + s.seed, tilt: s.tilt, scale: scale * Math.min(1.4, dpr), expr: s.ex || 'normal', lx: s.lx, ly: s.ly, sparkle: s.sparkle, outfit: wear[s.tier] } }));
    for (const { s, m, o } of M) if (!s.rainbow) Art.drawBallBack(c, s.tier, s.x, s.y, s.r, m, o);
    for (const { s } of M) if (s.partner && s.partner.partner === s && s.x <= s.partner.x) neck(s, s.partner);
    for (const { s, m, p, o } of M) s.rainbow ? Art.drawRainbow(c, s.x, s.y, s.r, p, m, time, o.expr === 'normal' ? 'excited' : o.expr) : Art.drawBall(c, s.tier, s.x, s.y, s.r, p, m, o);
  }
  function neck(a, b) {                              // surface tension between two sisters about to join
    const g = GIRLS[a.tier || b.tier || TOP], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, w = Math.min(a.r, b.r) * .75, nx = -dy / d * w, ny = dx / d * w, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    c.beginPath(); c.moveTo(a.x + nx, a.y + ny); c.quadraticCurveTo(mx + nx * .5, my + ny * .5, b.x + nx, b.y + ny); c.lineTo(b.x - nx, b.y - ny); c.quadraticCurveTo(mx - nx * .5, my - ny * .5, a.x - nx, a.y - ny); c.closePath();
    c.fillStyle = g.hair; c.fill(); c.strokeStyle = g.line; c.lineWidth = 2; c.stroke();
  }
  function drawFx() {
    for (const r of rings) if (r.t > 0) { const q = r.r * (.4 + r.t); c.globalAlpha = 1 - r.t; c.strokeStyle = '#fff'; c.lineWidth = 9 * (1 - r.t) + 1; Art.el(c, r.x, r.y, q, q); c.stroke(); c.strokeStyle = r.col; c.lineWidth *= .5; c.stroke(); }
    for (const p of parts) {
      const k = 1 - p.t / p.life; c.globalAlpha = Math.min(1, k * 2); c.fillStyle = p.k === 2 ? '#ffe25e' : p.col;
      if (p.k === 1) Art.heart(c, p.x, p.y, p.r * 1.3); else if (p.k === 2) Art.star(c, p.x, p.y, p.r * 1.7, .45, 5, p.t * 6); else Art.el(c, p.x, p.y, p.r * k + 1, p.r * k + 1); c.fill();
    }
    c.globalAlpha = 1; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const p of pops) {
      const u = p.t / p.life, sc = p.big * (u < .18 ? .5 + u / .18 * .65 : 1.15 - Math.min(.15, (u - .18) * .6)); c.save(); c.translate(Math.max(70, Math.min(JAR_W - 70, p.x)), p.y - u * 46); c.scale(sc, sc); c.globalAlpha = u > .7 ? (1 - u) / .3 : 1;
      c.font = '48px ' + POP_FONT; c.lineWidth = 13; c.strokeStyle = '#fff'; c.strokeText(p.txt, 0, 0); c.fillStyle = p.col; c.fillText(p.txt, 0, 0); c.restore();
    }
    c.globalAlpha = 1;
  }
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  function jarBack() {
    const g = 13; c.fillStyle = 'rgba(30,20,60,.16)'; Art.el(c, JAR_W / 2, JAR_H + 52, JAR_W * .56, 12); c.fill();
    rr(-g, -4, JAR_W + g * 2, JAR_H + g + 4, [8, 8, 34, 34]); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill();
    c.fillStyle = run.fever > 0 ? `hsla(${(time * 60) % 360},95%,80%,.55)` : 'rgba(255,255,255,.34)'; rr(0, 0, JAR_W, JAR_H, [0, 0, 16, 16]); c.fill();
    if (run.fever > 0) { c.save(); c.clip(); c.translate(JAR_W / 2, JAR_H); c.rotate(time * .35); for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-70, -900); c.lineTo(70, -900); c.fill(); } c.restore(); }
    const hot = run.danger > 0; c.globalAlpha = hot ? .7 + .3 * Math.sin(time * 14) : .45; c.strokeStyle = hot ? '#ff2f5f' : ROOMS.find(r => r.id === S().room).ui.ink; c.lineWidth = hot ? 5 : 3.5; c.setLineDash([13, 11]); c.lineCap = 'round'; c.beginPath(); c.moveTo(8, LINE); c.lineTo(JAR_W - 8, LINE); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  }
  function jarFront() {
    const g = 13, room = ROOMS.find(r => r.id === S().room).ui, R = JAR_W + g / 2, B = JAR_H + g / 2; c.lineJoin = c.lineCap = 'round';
    c.beginPath(); c.moveTo(-g / 2, 0); c.lineTo(-g / 2, JAR_H - 22); c.quadraticCurveTo(-g / 2, B, 24, B); c.lineTo(JAR_W - 24, B); c.quadraticCurveTo(R, B, R, JAR_H - 22); c.lineTo(R, 0);
    c.strokeStyle = room.ink; c.lineWidth = g + 5; c.stroke(); c.strokeStyle = '#e9fdff'; c.lineWidth = g - 1; c.stroke(); c.strokeStyle = 'rgba(120,205,225,.5)'; c.lineWidth = 4; c.stroke();
    c.lineWidth = 3; c.strokeStyle = room.ink; for (const x of [-g / 2, R]) { rr(x - 15, -14, 30, 20, 10); c.fillStyle = '#e9fdff'; c.fill(); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.5)'; rr(12, 84, 11, JAR_H * .45, 6); c.fill(); rr(12, 98 + JAR_H * .45, 11, 34, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.28)'; rr(JAR_W - 22, 84, 9, JAR_H * .6, 5); c.fill();
    // base, with the party meter set into it
    const y = JAR_H + 12; rr(-20, y, JAR_W + 40, 40, 15); c.fillStyle = room.accent; c.fill(); c.lineWidth = 3; c.strokeStyle = room.ink; c.stroke(); c.fillStyle = 'rgba(255,255,255,.35)'; rr(-10, y + 4, JAR_W + 20, 4, 2); c.fill();
    const on = run.fever > 0, f = on ? run.fever / run.feverMax : Math.min(1, run.meter / run.need), x0 = 122, w = JAR_W - 126;
    rr(x0, y + 13, w, 17, 9); c.fillStyle = 'rgba(40,0,30,.4)'; c.fill();
    if (f > .01) { c.save(); c.clip(); c.fillStyle = on ? Art.lin(c, x0, 0, x0 + w, 0, '#8ff0ff', '#fff59a', '#ffb0dc') : Art.lin(c, x0, 0, x0 + w, 0, '#ffd23e', '#fff6c0'); rr(x0, y + 13, Math.max(17, w * f), 17, 9); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x0, y + 15, Math.max(0, w * f - 7), 4); c.restore(); }
    c.fillStyle = '#fff'; c.font = '17px ' + POP_FONT; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(on ? 'Party! ×2' : 'Jelly Party', 0, y + 22, 114);
    if (run.chainT > 0 && run.chain > 1) { rr(JAR_W - 76, 12, 64, 32, 16); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#ffb020'; rr(JAR_W - 68, 35, Math.max(4, 48 * run.chainT / chainTime()), 4, 2); c.fill(); c.fillStyle = room.ink; c.textAlign = 'center'; c.font = '16px ' + POP_FONT; c.fillText('×' + +chainMult().toFixed(2), JAR_W - 44, 25); }
    if (run.danger > .3) { c.beginPath(); c.arc(JAR_W / 2, 26, 17, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.max(0, 1 - run.danger / run.lim)); c.strokeStyle = '#fff'; c.lineWidth = 11; c.stroke(); c.strokeStyle = '#ff2f5f'; c.lineWidth = 6; c.stroke(); }
  }
  function hold() {
    if (state !== 'play' && state !== 'pause') return; const p = run.cur, r = radius(p), x = aimShow, y = HOLD_Y;
    if (!target) {
      let hy = JAR_H - r; for (const s of jar.list) { const dx = Math.abs(s.x - x); if (dx < s.r + r * .5) hy = Math.min(hy, s.y - Math.sqrt(Math.max(0, (s.r + r) ** 2 - dx * dx))); }
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.lineCap = 'round'; c.setLineDash([1, 13]); c.lineDashOffset = -time * 26; c.beginPath(); c.moveTo(x, y + r + 8); c.lineTo(x, Math.max(y + r + 8, hy)); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
      if (hy > y + r * 2) { c.globalAlpha = .4; c.lineWidth = 3; Art.el(c, x, hy, r, r); c.stroke(); c.globalAlpha = 1; }
    }
    const R = r * (1 - Math.min(1, run.cool / .5) * .45), m = [1 + held.e1, 0, 0, 1 - held.e1], yy = y + Math.sin(time * 3) * 2, path = Art.circlePath(R, a => 1 + held.e1 * Math.cos(2 * a)), o = { t: time, scale: V.s, tilt: Math.max(-.35, Math.min(.35, (aim - aimShow) * .012)), expr: time % 3.7 < .12 ? 'blink' : 'normal', lx: 0, ly: 1, sparkle: p.sparkle, outfit: S().wear[p.tier] };
    c.globalAlpha = target ? .45 : 1; if (!p.tier) Art.drawRainbow(c, x, yy, R, path, m, time); else { Art.drawBallBack(c, p.tier, x, yy, R, m, o); Art.drawBall(c, p.tier, x, yy, R, path, m, o); } c.globalAlpha = 1;
  }
  function person(t, x, base, z, o) { c.save(); c.translate(x, base - 2.45 * z); c.scale(z, z); Art.drawPortrait(c, t, { t: time, outfit: S().wear[t], ...o }); c.restore(); }
  function render() {
    const room = S().room; Rooms.paint(room, W, H, dpr, state === 'title' ? Math.round(H * .8) : T);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(dpr, 0, 0, dpr, 0, 0); Rooms.ambient(c, room, W, H, time, calmMotion || W < 600);
    const blink = time % 4.3 < .13 ? 'blink' : 'normal';
    if (state === 'title') {
      if (V.wide) { const z = Math.min(W * .088, H * .155); person(S().partner, W * .14, H * .9, z, { expr: blink, pose: 'wave', lx: .5 }); person(S().partner === 4 ? 7 : 4, W * .86, H * .9, z, { expr: 'happy', pose: 'cheer' }); }
      c.save(); c.scale(pileS, pileS); slimes(pile.list, pileS); drawFx(); c.restore(); return;
    }
    const side = V.x - 24 * V.s;                     // partner stands on the counter beside the jar
    if (side > 104) {
      const z = Math.min(side * (V.wide ? .8 : .96) / 2.9, V.s * 112), base = Math.min(H - 10, T + (H - T) * .6), x = side * .5;
      person(who(), x, base, z, { expr: partner.t > 0 ? partner.expr : blink, pose: partner.pose, lx: .8, ly: -.2, talk: partner.talk > 0 ? Math.abs(Math.sin(time * 17)) : 0 }); UI.bubble(x, base - 2.45 * z - z * 1.5, side);
    } else UI.bubble(0, 0, 0);
    const sh = S().set.shake && !calmMotion ? shake : 0; c.save(); c.translate(V.x + (Math.random() - .5) * sh, V.y + (Math.random() - .5) * sh); c.scale(V.s, V.s);
    jarBack(); slimes(jar.list, V.s); hold(); jarFront();
    if (target) {
      c.fillStyle = 'rgba(20,10,50,.22)'; rr(0, 0, JAR_W, JAR_H, 16); c.fill();
      const s = hoverS; if (s && s.tier && jar.list.includes(s)) { const q = s.r + 7 + Math.sin(time * 9) * 3; c.lineWidth = 6; c.strokeStyle = target === 'pop' ? '#ff4f7b' : '#ffe25e'; Art.el(c, s.x, s.y, q, q); c.stroke(); }
    }
    drawFx(); c.restore();
  }

  /* ---------- input ---------- */
  const ptr = { x: 0, y: 0, down: false, grab: null };
  const wx = e => (e.clientX - V.x) / V.s, wy = e => (e.clientY - V.y) / V.s;
  const hit = (L, x, y) => { let b = null, bd = 9; for (const s of L) { const d = Math.hypot(s.x - x, s.y - y) - s.r; if (d < bd) { bd = d; b = s; } } return b; };
  function poke(s) {
    s.feel(Math.random() < .5 ? 'happy' : 'love', 1.2); s.kick(0, 1, 9); s.vy -= 420; s.vx += (Math.random() - .5) * 300; Save.bump('pokes'); Sound.play('voice', s.tier);
    for (let i = 0; i < 5; i++) parts.push({ x: s.x, y: s.y - s.r, vx: (Math.random() - .5) * 160, vy: -120 - Math.random() * 120, r: 6, t: 0, life: .9, col: '#ff5f8c', k: 1 });
  }
  cv.addEventListener('pointerdown', e => {
    Sound.init(); ptr.down = true; ptr.x = e.clientX; ptr.y = e.clientY; try { cv.setPointerCapture(e.pointerId); } catch { }
    if (state === 'title') { const s = hit(pile.list, ptr.x / pileS, ptr.y / pileS); if (s) { ptr.grab = s; poke(s); } }
    else if (state === 'play') { aim = wx(e); hoverS = hit(jar.list, wx(e), wy(e)); }
  });
  cv.addEventListener('pointermove', e => {
    ptr.x = e.clientX; ptr.y = e.clientY;
    if (state === 'play') { aim = wx(e); if (target) hoverS = hit(jar.list, wx(e), wy(e)); }
    else if (state === 'title' && ptr.down && ptr.grab) { const s = ptr.grab; s.vx = (ptr.x / pileS - s.x) * 12; s.vy = (ptr.y / pileS - s.y) * 12; }
  });
  const up = e => {
    if (!ptr.down) return; ptr.down = false; ptr.grab = null; if (state !== 'play' || e.type === 'pointercancel') return;
    if (target) { const s = hit(jar.list, wx(e), wy(e)); if (s) useOn(s); else { target = null; UI.skills(); } return; }
    aim = wx(e); drop();
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const keys = { l: 0, r: 0 };
  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase(), f = e.target; if (f.matches && f.matches('input')) { if (k === 'escape') UI.key(k, e); return; }
    if (UI.key(k, e) || state !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'arrowleft' || k === 'a') keys.l = 1; else if (k === 'arrowright' || k === 'd') keys.r = 1;
    else if (k === ' ' || k === 'arrowdown' || k === 's') { if (f.blur && f !== document.body) f.blur(); drop(); }
    else if (k === 'c' || k === 'x') swap(); else if (k === '1') skill('jiggle'); else if (k === '2') skill('grow'); else if (k === '3') skill('pop'); else return;
    e.preventDefault();
  });
  window.addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') keys.l = 0; if (k === 'arrowright' || k === 'd') keys.r = 0; });
  setInterval(() => { if (state === 'play' && (keys.l || keys.r)) aim = clampAim(aim + (keys.r - keys.l) * 6); }, 16);
  window.addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { keep(); if (state === 'play') pause(true); } }); window.addEventListener('pagehide', keep);

  function pause(on) { if (on && state === 'play') { target = null; UI.skills(); state = 'pause'; keys.l = keys.r = 0; keep(); UI.pause(); } else if (!on && state === 'pause') state = 'play'; }
  function home() { keep(); state = 'title'; guest = 0; target = null; run = null; jar.list.length = 0; parts = []; pops = []; rings = []; Sound.fever = false; Sound.calm = true; UI.home(); }
  function quit() { if (state === 'pause') finish(); }
  function cancel() { if (!target) return false; target = null; UI.skills(); return true; }
  function boot() { layout(); requestAnimationFrame(t => { last = t; frame(t); }); }
  return { boot, start, drop, swap, skill, pause, home, quit, rescue, keep, cancel, bestFor, dailyGuest, DAILY_LV, layout, update, render, party, calmMotion, get run() { return run; }, get state() { return state; }, get target() { return target; }, get jar() { return jar; }, set aim(v) { aim = v; } };
})();
