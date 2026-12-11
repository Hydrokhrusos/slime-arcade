'use strict';
/* Loop de Goo: steer a slime girl, close loops with her goo trail, hug everything inside. */
const Game = (() => {
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  const bg = document.getElementById('bg'), bctx = bg.getContext('2d');
  const TAU = Math.PI * 2;
  let W = 0, H = 0, DPR = 1, k = 1, ox = 0, oy = 0, AW = 900, AH = 560, area = 1;
  let G = null, last = 0, clock = 0, shake = 0, pointer = null, touchOff = null, keys = new Set(), raf = 0;
  let fair = false;                                  // the ranked daily plays on the same size of blanket on every screen
  const S = () => Save.d;

  /* ---------- small maths ---------- */
  const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy; let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t));
    const x = ax + dx * t, y = ay + dy * t; return [Math.hypot(px - x, py - y), x, y, t];
  }
  function segX(ax, ay, bx, by, cx, cy, dx, dy) {
    const r1 = bx - ax, r2 = by - ay, s1 = dx - cx, s2 = dy - cy, den = r1 * s2 - r2 * s1; if (!den) return null;
    const t = ((cx - ax) * s2 - (cy - ay) * s1) / den, u = ((cx - ax) * r2 - (cy - ay) * r1) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [ax + r1 * t, ay + r2 * t] : null;
  }
  function inPoly(x, y, P) {
    let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c;
  }
  function polyArea(P) { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += (P[j][0] + P[i][0]) * (P[j][1] - P[i][1]); return Math.abs(s / 2); }
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const pick = a => a[Math.floor(Math.random() * a.length)];
  // the daily run turns over at midnight UTC, so everyone everywhere gets the same one
  const today = () => new Date().toISOString().slice(0, 10);
  const seedOf = (s, salt) => [...s].reduce((h, ch) => h * 33 + ch.charCodeAt(0) >>> 0, 5381 + salt);
  // a spawn takes one number from the spawn stream and makes its own little stream from it,
  // so retries while finding a free spot never shift what comes after
  const fork = () => G.mode === 'daily' ? mulberry(G.rnd() * 4294967296 >>> 0) : Math.random;
  function dailyGirl(s = today()) { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return GIRLS[1 + h % TOP].id; }
  const tierOf = id => GIRLS.findIndex(g => g && g.id === id);

  /* ---------- layout ---------- */
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    for (const c of [cv, bg]) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); c.style.width = W + 'px'; c.style.height = H + 'px'; }
    const top = W < 560 ? 76 : 70, pad = W < 560 ? 8 : 14, aw = W - pad * 2, ah = H - top - pad;
    const base = fair ? ARENA_S : Math.min(aw, ah) < 560 ? 400 : ARENA_S;   // phones get a smaller field so everyone stays big enough to see
    let a = Math.max(aw, ah) / Math.min(aw, ah); a = fair ? 1.6 : Math.min(aw < ah ? 1.9 : 1.6, Math.max(1, a));
    if (aw >= ah) { k = Math.min(ah / base, aw / (base * a)); AW = base * a; AH = base; }
    else { k = Math.min(aw / base, ah / (base * a)); AW = base; AH = base * a; }
    ox = (W - AW * k) / 2; oy = top + (ah - AH * k) / 2; area = AW * AH / (ARENA_S * ARENA_S * 1.6);
    drawBg();
    if (G) for (const c of G.crit) { c.x = Math.min(AW - c.r, Math.max(c.r, c.x)); c.y = Math.min(AH - c.r, Math.max(c.r, c.y)); }
    if (G) { G.head.x = Math.min(AW - TUNE.headR, G.head.x); G.head.y = Math.min(AH - TUNE.headR, G.head.y); }
  }
  function drawBg() {
    bctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    Look.blanket(bctx, W, H, { x: ox, y: oy, w: AW * k, h: AH * k }, Math.max(.6, k), false);
  }
  const toWorld = (x, y) => [(x - ox) / k, (y - oy) / k];

  /* ---------- a run ---------- */
  function newRun(mode) {
    const date = today(), daily = mode === 'daily';
    const girl = daily ? dailyGirl(date) : S().sel, tal = girl;
    // separate streams: what spawns, how critters move, and when glims and powerups show up.
    // critter moves depend on where the player is, so they must not eat into the spawn stream
    const stream = salt => daily ? mulberry(seedOf(date, salt)) : Math.random;
    const hearts = TUNE.hearts + (tal === 'berri' ? 1 : 0);
    G = {
      mode, date, girl, tier: tierOf(girl), rnd: stream(0), ai: stream(1), tm: stream(2), t: 0, lv: 1, score: 0, shown: 0, hearts, maxHearts: hearts + 2, free: tal === 'sora', freeT: 0,
      head: { x: AW / 2, y: AH / 2, vx: 0, vy: 0, expr: 'happy', exprT: 1.5, hurtT: 0, blink: 2, say: null, sayT: 0 },
      target: null, trail: [], crit: [], powers: [], fx: [], texts: [], loops: [],
      rush: 0, rushT: 0, streak: 0, lastLoop: -9, eff: { clock: 0, taffy: 0, shield: 0 },
      spawnT: .3, powerT: 14, glimT: 10, introduced: new Set(), over: 0, dead: false, paused: false,
      run: { bestLoop: 0, score: 0, time: 0, glims: 0, bestFizz: 0, streak: 0, rushes: 0, noHit: 0, hitT: 0 },
      tutLoops: 0, hint: S().tut < 2 ? 0 : -1, missionsDone: [], gum: 0, ticket: null
    };
    if (daily) { const g = G; g.ticketP = Scores.begin('loop', date).then(t => (g.ticket = t)); }   // lets this run post its score once
    // a friendly first handful
    family('puff', 5);
    G.introduced.add('puff');
    Sound.playing = true; Sound.rush = false;
    UI.hud(G); say(TALENTS[girl].line, 2.2);
  }

  function spot(r, far, edge, rnd) {
    const h = G.head; let x, y, tries = 0;
    do {
      if (!edge) { x = r + 30 + rnd() * (AW - 2 * r - 60); y = r + 30 + rnd() * (AH - 2 * r - 60); }
      else { const e = Math.floor(rnd() * 4), u = rnd(); x = e < 2 ? r + 24 + u * (AW - 2 * r - 48) : (e === 2 ? r + 24 : AW - r - 24); y = e >= 2 ? r + 24 + u * (AH - 2 * r - 48) : (e === 0 ? r + 24 : AH - r - 24); }
    } while (tries++ < 30 && (dist(x, y, h.x, h.y) < far || !edge && G.crit.some(c => !c.cute && dist(c.x, c.y, x, y) < 90)));
    return [x, y];
  }
  // puffs and hoppers arrive as a little family
  function family(kind, n) {
    const rnd = fork(), [x, y] = spot(40, 150, false, rnd);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(), q = i ? 18 + rnd() * 22 : 0; spawn(kind, false, [Math.min(AW - 20, Math.max(20, x + Math.cos(a) * q)), Math.min(AH - 20, Math.max(20, y + Math.sin(a) * q))], rnd); }
  }
  function spawn(kind, instant, at, rnd = fork()) {
    const d = CRITTERS[kind];
    const [x, y] = at || spot(d.r, d.cute ? 110 : 230, !d.cute, rnd);
    const a = rnd() * TAU, sp = d.speed;
    const c = { k: kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: d.r, hp: kind === 'chonk' ? 2 : 1, hue: Math.floor(rnd() * 5), seed: rnd() * TAU, heading: a,
      mood: kind === 'chonk' ? 'sleep' : 'normal', look: [0, 0], warn: instant ? 0 : d.cute ? .45 : 1.1, life: kind === 'glim' ? (G.girl === 'luna' ? 11 : 7) : 0, age: 0, spin: 0, hop: 0, hopCd: 0, turnT: 0, squash: 0, cute: d.cute, gone: 0 };
    G.crit.push(c);
    if (!instant) Sound.play('spawn');
    return c;
  }
  function spawnPower() {
    const ks = ['clock', 'taffy', 'shield']; if (G.hearts < G.maxHearts) ks.push('heart', 'heart');
    const rnd = fork(), kind = ks[Math.floor(rnd() * ks.length)];
    let x, y, n = 0; do { x = 50 + rnd() * (AW - 100); y = 50 + rnd() * (AH - 100); } while (n++ < 20 && dist(x, y, G.head.x, G.head.y) < 140);
    G.powers.push({ k: kind, x, y, r: 16, life: 12, t: 0 });
  }

  function level() { return 1 + Math.floor(G.t / TUNE.levelTime); }
  function available(kind) { const it = INTRO.find(i => i.k === kind); return it && G.lv >= it.lv; }
  function burrsAllowed() { return S().tut >= 2 || G.tutLoops >= 2 || G.t > 30; }

  function director(dt) {
    const lv = level();
    if (lv !== G.lv) { G.lv = lv; Sound.play('level'); const nu = INTRO.filter(i => i.lv === lv); UI.banner(`Level ${lv}`, nu.map(i => i.k)); nu.forEach(i => G.introduced.add(i.k)); }
    const cuties = G.crit.filter(c => c.cute && !c.gone).length, burrs = G.crit.filter(c => !c.cute && !c.gone).length;
    const cuteT = Math.min(24, 8 + G.lv * 1.4 + (G.rushT > 0 ? 6 : 0)) * area;
    const burrT = !burrsAllowed() ? 0 : Math.min(12, 1 + (G.lv - 1) * .85) * area;
    G.spawnT -= dt;
    if (G.spawnT <= 0) {
      G.spawnT = .55;
      if (cuties < cuteT) {
        const w = [['puff', 6], ['hopper', available('hopper') ? 3 : 0], ['chonk', available('chonk') ? 1 : 0], ['fizz', available('fizz') && G.crit.filter(c => c.k === 'fizz').length < 2 ? (G.girl === 'viola' ? 1.8 : .8) : 0]];
        const kind = weighted(w);
        if (kind === 'puff' || kind === 'hopper') { family(kind, Math.min(Math.ceil(cuteT - cuties) + 1, 3 + Math.floor(G.rnd() * 3) + Math.floor(G.lv / 4))); G.spawnT = 1.1; }
        else spawn(kind);
      } else if (burrs < burrT) {
        const w = [['burr', 5], ['roller', available('roller') ? 2 : 0], ['grump', available('grump') && G.crit.filter(c => c.k === 'grump').length < 2 ? 1.2 : 0]];
        spawn(weighted(w)); G.spawnT = 1.1;
      }
      if (burrsAllowed() && !G.introduced.has('burr')) { G.introduced.add('burr'); }
    }
    if (available('glim')) { G.glimT -= dt; if (G.glimT <= 0) { G.glimT = (G.girl === 'luna' ? 5 : 15) + G.tm() * 6; spawn('glim'); } }
    G.powerT -= dt; if (G.powerT <= 0) { G.powerT = 15 + G.tm() * 8; spawnPower(); }
  }
  function weighted(w) { let s = 0; for (const [, v] of w) s += v; let r = G.rnd() * s; for (const [kk, v] of w) { if ((r -= v) <= 0) return kk; } return w[0][0]; }

  /* ---------- the girl and her goo ---------- */
  const speed = () => TUNE.speed * (G.girl === 'citra' ? 1.14 : 1);
  const stretch = () => (TUNE.stretch + Math.min(10, G.lv - 1) * TUNE.stretchPerLevel) * (G.girl === 'mochi' ? 1.35 : 1) * (G.eff.taffy > 0 ? 1.6 : 1) * (G.rushT > 0 ? 1.6 : 1);
  const hardGoo = () => G.eff.shield > 0 || G.rushT > 0;

  function moveHead(dt) {
    const h = G.head;
    let tx = h.x, ty = h.y;
    if (keys.size) { let dx = 0, dy = 0; if (keys.has('l')) dx--; if (keys.has('r')) dx++; if (keys.has('u')) dy--; if (keys.has('d')) dy++; const l = Math.hypot(dx, dy) || 1; tx = h.x + dx / l * 80; ty = h.y + dy / l * 80; G.target = null; }
    else if (G.target) { tx = G.target[0]; ty = G.target[1]; }
    const dx = tx - h.x, dy = ty - h.y, d = Math.hypot(dx, dy), sp = Math.min(speed(), d * 9);
    const vx = d > .5 ? dx / d * sp : 0, vy = d > .5 ? dy / d * sp : 0, a = Math.min(1, dt * 16);
    h.vx += (vx - h.vx) * a; h.vy += (vy - h.vy) * a;
    h.x += h.vx * dt; h.y += h.vy * dt;
    const r = TUNE.headR; if (h.x < r) { h.x = r; h.vx = 0; } if (h.x > AW - r) { h.x = AW - r; h.vx = 0; } if (h.y < r) { h.y = r; h.vy = 0; } if (h.y > AH - r) { h.y = AH - r; h.vy = 0; }
    // lay goo
    const T = G.trail, now = G.t, L = T[T.length - 1];
    if (!L || dist(L.x, L.y, h.x, h.y) >= 4) { T.push({ x: h.x, y: h.y, t: now }); if (T.length > 3) checkLoop(); }
    const life = stretch(); while (T.length && now - T[0].t > life) T.shift();
  }

  function checkLoop() {
    const T = G.trail, n = T.length, A = T[n - 2], B = T[n - 1];
    let acc = dist(A.x, A.y, B.x, B.y);
    for (let j = n - 3; j >= 1; j--) {
      const P = T[j - 1], Q = T[j]; acc += dist(P.x, P.y, Q.x, Q.y);
      if (acc < 36) continue;
      let X = segX(A.x, A.y, B.x, B.y, P.x, P.y, Q.x, Q.y);
      if (!X) { const [dd, x, y] = segDist(B.x, B.y, P.x, P.y, Q.x, Q.y); if (dd < 9) X = [x, y]; }
      if (!X) continue;
      const poly = [X]; for (let i = j; i < n - 1; i++) poly.push([T[i].x, T[i].y]); poly.push([B.x, B.y]);
      if (polyArea(poly) < 900) { T.splice(j, n - 1 - j); return; }
      closeLoop(poly); G.trail = [{ x: B.x, y: B.y, t: G.t }]; return;
    }
  }

  function closeLoop(poly) {
    const h = G.head; let cx = 0, cy = 0; for (const p of poly) { cx += p[0]; cy += p[1]; } cx /= poly.length; cy /= poly.length;
    const inside = G.crit.filter(c => !c.gone && c.warn <= 0 && inPoly(c.x, c.y, poly));
    const spiky = inside.filter(c => !c.cute);
    const col = GIRLS[G.tier].hair;
    S().stats.loops++;
    if (spiky.length && G.girl !== 'ember') {
      G.loops.push({ poly, life: .5, max: .5, col: '#ff6a6a', ok: false });
      for (const c of inside) if (c.cute) { const a = Math.atan2(c.y - cy, c.x - cx); c.vx += Math.cos(a) * 200; c.vy += Math.sin(a) * 200; c.mood = 'scared'; c.moodT = 1; }
      for (const b of spiky) { b.vx *= -1; b.vy *= -1; burstFx(b.x, b.y, '#ffb0b0', 10); }
      text(cx, cy, 'Pop!', 26, '#e8336d'); Sound.play('burst'); G.streak = 0; say(pick(SAY.pop), 1.4); h.expr = 'worry'; h.exprT = 1.2;
      return;
    }
    // gather: fizz bursts pull in everything around them, and can set off other fizz
    const got = new Set(inside.filter(c => c.cute)), toast = new Set(spiky), queue = [...got].filter(c => c.k === 'fizz');
    let fizzExtra = 0;
    while (queue.length) {
      const f = queue.shift(), R = 150 * (G.girl === 'viola' ? 1.3 : 1);
      G.loops.push({ ring: [f.x, f.y, R], life: .55, max: .55, col: '#7fd8ff', ok: true }); Sound.play('fizz'); shake = Math.max(shake, 9); burstFx(f.x, f.y, '#bfefff', 26);
      for (const c of G.crit) {
        if (c.gone || c.warn > 0 || got.has(c) || toast.has(c) || dist(c.x, c.y, f.x, f.y) > R + c.r) continue;
        if (c.cute) { got.add(c); fizzExtra++; if (c.k === 'fizz') queue.push(c); } else toast.add(c);
      }
    }
    const hits = [...got], pw = G.powers.filter(p => inPoly(p.x, p.y, poly));
    if (!hits.length && !toast.size) {
      G.loops.push({ poly, life: .35, max: .35, col, ok: true, faint: true });
      for (const p of pw) power(p);
      if (!pw.length) Sound.play('whiff');
      return;
    }
    G.loops.push({ poly, life: .6, max: .6, col, ok: true });
    let base = 0, n = 0;
    for (const c of hits) {
      if (c.k === 'chonk' && c.hp > 1) { c.hp = 1; c.r = 18; c.mood = 'dizzy'; c.moodT = 99; base += 20; n++; burstFx(c.x, c.y, '#fff', 12); continue; }
      base += CRITTERS[c.k].pts; n++; capture(c, cx, cy);
      if (c.k === 'glim') { G.run.glims++; S().stats.glims++; Sound.play('glim'); }
      if (c.k === 'chonk') S().stats.chonks++;
    }
    for (const b of toast) { base += CRITTERS[b.k].pts; capture(b, cx, cy); burstFx(b.x, b.y, '#ffb36b', 14); }
    for (const p of pw) power(p);
    G.streak = G.t - G.lastLoop <= TUNE.streakGap && n ? G.streak + 1 : n ? 1 : G.streak; if (n) G.lastLoop = G.t;
    const mult = Math.max(1, n), sMul = 1 + Math.min(10, G.streak - 1) * .1, rMul = G.rushT > 0 ? 2 : 1, royal = G.girl === 'regina' ? 1.25 : 1;
    const pts = Math.round(base * mult * sMul * rMul * royal);
    addScore(pts);
    if (G.rushT <= 0) { G.rush += pts / TUNE.rushNeed; if (G.rush >= 1) startRush(); }
    S().stats.hugs += n; G.run.bestLoop = Math.max(G.run.bestLoop, n); G.run.bestFizz = Math.max(G.run.bestFizz, fizzExtra); G.run.streak = Math.max(G.run.streak, G.streak);
    G.tutLoops++;
    // feedback
    text(cx, cy - 6, '+' + pts.toLocaleString(), 22 + Math.min(18, n * 2), '#fff', true);
    if (n >= 2) text(cx, cy + 26, comboName(n) + (G.streak > 1 ? `  streak ${G.streak}` : ''), 15 + Math.min(12, n), '#ffe066', true);
    else if (G.streak > 1) text(cx, cy + 22, `streak ${G.streak}`, 14, '#ffe066', true);
    Sound.play('close', n); for (let i = 0; i < Math.min(12, n); i++) Sound.play('hug', n, i);
    if (n >= 3) Sound.play('voice', G.tier);
    h.expr = n >= 4 ? 'love' : 'happy'; h.exprT = 1.2;
    if (n >= 5) { shake = Math.max(shake, 4 + n); say(pick(SAY.big), 1.6); } else if (n >= 2 && Math.random() < .4) say(pick(SAY.hug), 1.2);
    if (G.hint === 0 && G.tutLoops >= 2) G.hint = 1;
    UI.missions();
  }
  function capture(c, cx, cy) { c.gone = .32; c.fromX = c.x; c.fromY = c.y; c.toX = cx; c.toY = cy; }
  function power(p) {
    p.dead = true; S().stats.powers++; Sound.play('power'); burstFx(p.x, p.y, '#ffd6f0', 16);
    if (p.k === 'heart') { G.hearts = Math.min(G.maxHearts, G.hearts + 1); text(p.x, p.y, '+1 heart', 18, '#ff5f8c', true); }
    else { G.eff[p.k] = POWER_TIME[p.k]; text(p.x, p.y, POWERS[p.k].name + '!', 18, '#fff', true); }
    UI.hud(G);
  }
  function startRush() { G.rush = 0; G.rushT = TUNE.rushTime + (G.girl === 'regina' ? 3 : 0); G.run.rushes++; Sound.play('rush'); Sound.rush = true; UI.party(true); say(pick(SAY.rush), 1.5); }
  function addScore(p) { G.score += p; G.run.score = G.score; }

  function hurt(b) {
    const h = G.head;
    const a = Math.atan2(h.y - b.y, h.x - b.x); b.vx = -Math.cos(a) * Math.abs(CRITTERS[b.k].speed) * 1.5; b.vy = -Math.sin(a) * Math.abs(CRITTERS[b.k].speed) * 1.5;
    h.vx += Math.cos(a) * 300; h.vy += Math.sin(a) * 300; h.hurtT = TUNE.hurtGrace; G.trail = []; G.streak = 0; G.run.hitT = G.t;
    shake = 12; burstFx(h.x, h.y, '#ffb0c8', 18);
    if (G.free) { G.free = false; G.freeT = TUNE.nineLives; text(h.x, h.y - 30, 'Nine lives!', 18, '#fff', true); Sound.play('cut'); say('Nya. Missed me.', 1.4); return; }
    G.hearts--; Sound.play('hurt'); h.expr = 'squish'; h.exprT = 1; say(pick(SAY.hurt), 1.2); text(h.x, h.y - 30, '-1 heart', 18, '#ff5f8c', true); UI.hud(G);
    if (G.hearts <= 0) { G.dead = true; G.over = 1.2; h.expr = 'worry'; h.exprT = 9; Sound.playing = false; Sound.rush = false; UI.party(false); }
  }

  /* ---------- critters ---------- */
  function think(c, dt, cdt) {
    const h = G.head, d = CRITTERS[c.k], dx = h.x - c.x, dy = h.y - c.y, dd = Math.hypot(dx, dy) || 1;
    c.look = [dx / dd, dy / dd]; c.age += dt;
    if (c.moodT > 0 && (c.moodT -= dt) <= 0) c.mood = c.k === 'chonk' && c.hp > 1 ? 'sleep' : 'normal';
    let sp = d.speed;
    if (!c.cute) { sp *= Math.min(1.9, 1 + (G.lv - 1) * .07) * (G.girl === 'minty' ? .75 : 1); }
    if (c.k === 'glim' && G.girl === 'peach') sp *= .6;
    switch (c.k) {
      case 'puff': case 'chonk': case 'fizz': wander(c, cdt, sp, 1.6); break;
      case 'hopper':
        c.hopCd -= cdt; c.hop = Math.max(0, c.hop - cdt * 3);
        if (dd < 115 && c.hopCd <= 0 && G.girl !== 'peach') { c.vx = -dx / dd * 250; c.vy = -dy / dd * 250; c.hopCd = .9; c.hop = 1; c.mood = 'scared'; c.moodT = .7; }
        else if (c.hopCd < .5) wander(c, cdt, sp, 2); else { c.vx *= Math.pow(.05, cdt); c.vy *= Math.pow(.05, cdt); }
        break;
      case 'glim':
        c.turnT -= cdt; if (c.turnT <= 0) { c.turnT = .45 + G.ai() * .4; c.heading = G.ai() * TAU; if (dd < 140) c.heading = Math.atan2(-dy, -dx) + (G.ai() - .5) * 1.4; }
        c.vx += (Math.cos(c.heading) * sp - c.vx) * Math.min(1, cdt * 5); c.vy += (Math.sin(c.heading) * sp - c.vy) * Math.min(1, cdt * 5);
        c.life -= dt; if (c.life <= 0) { c.gone = .3; c.flyaway = true; }
        break;
      case 'burr': case 'roller': { const v = Math.hypot(c.vx, c.vy) || 1; c.vx += (c.vx / v * sp - c.vx) * Math.min(1, cdt * 2); c.vy += (c.vy / v * sp - c.vy) * Math.min(1, cdt * 2); c.spin += cdt * (c.k === 'roller' ? 6 : 1.5) * Math.sign(c.vx || 1); break; }
      case 'grump': { const a = Math.atan2(dy, dx); c.heading += Math.atan2(Math.sin(a - c.heading), Math.cos(a - c.heading)) * Math.min(1, cdt * .9); c.vx += (Math.cos(c.heading) * sp - c.vx) * Math.min(1, cdt * 3); c.vy += (Math.sin(c.heading) * sp - c.vy) * Math.min(1, cdt * 3); c.spin += cdt; break; }
    }
    c.x += c.vx * cdt; c.y += c.vy * cdt;
    if (c.x < c.r) { c.x = c.r; c.vx = Math.abs(c.vx); c.heading = Math.PI - c.heading; } if (c.x > AW - c.r) { c.x = AW - c.r; c.vx = -Math.abs(c.vx); c.heading = Math.PI - c.heading; }
    if (c.y < c.r) { c.y = c.r; c.vy = Math.abs(c.vy); c.heading = -c.heading; } if (c.y > AH - c.r) { c.y = AH - c.r; c.vy = -Math.abs(c.vy); c.heading = -c.heading; }
    c.squash += (Math.min(.12, Math.hypot(c.vx, c.vy) / 1200) * Math.sin(c.age * 9) - c.squash) * Math.min(1, dt * 8);
  }
  // cuties drift towards friends and away from burrs, so herds form
  function herd(c, dt) {
    let sx = 0, sy = 0, n = 0, fx = 0, fy = 0;
    for (const o of G.crit) {
      if (o === c || o.gone || o.warn > 0) continue;
      const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy);
      if (o.cute) { if (d < 130 && d > c.r + o.r + 6) { sx += dx; sy += dy; n++; } }
      else if (d < 85) { fx -= dx / d * (85 - d); fy -= dy / d * (85 - d); }
    }
    const m = 70; if (c.x < m) fx += (m - c.x) * .6; if (c.x > AW - m) fx -= (c.x - AW + m) * .6; if (c.y < m) fy += (m - c.y) * .6; if (c.y > AH - m) fy -= (c.y - AH + m) * .6;
    let want = null, w = 0;
    if (fx || fy) { want = Math.atan2(fy, fx); w = 3; }
    else if (n) { want = Math.atan2(sy, sx); w = .9; }
    if (want != null) c.heading += Math.atan2(Math.sin(want - c.heading), Math.cos(want - c.heading)) * Math.min(1, dt * w);
  }
  function wander(c, dt, sp, turn) {
    herd(c, dt);
    c.heading += (G.ai() - .5) * turn * dt * 4;
    c.vx += (Math.cos(c.heading) * sp - c.vx) * Math.min(1, dt * 2.5); c.vy += (Math.sin(c.heading) * sp - c.vy) * Math.min(1, dt * 2.5);
  }

  function collide(dt) {
    const T = G.trail, h = G.head, gw = TUNE.gooW * .5, live = G.crit.filter(c => !c.gone && c.warn <= 0);
    // critters keep apart
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r;
      if (d < m && d > 0) { const p = (m - d) / 2, ux = dx / d, uy = dy / d; a.x -= ux * p; a.y -= uy * p; b.x += ux * p; b.y += uy * p; }
    }
    for (const c of live) {
      const dh = dist(c.x, c.y, h.x, h.y);
      if (!c.cute) {
        if (h.hurtT <= 0 && !G.dead && dh < TUNE.headR * .78 + c.r * .85) { hurt(c); continue; }
        // burrs snip the goo, unless it is hard candy
        for (let j = T.length - 2; j >= 0; j--) {
          const P = T[j], Q = T[j + 1]; if (Math.abs(P.x - c.x) > 60 || Math.abs(P.y - c.y) > 60) continue;
          const [dd, x, y] = segDist(c.x, c.y, P.x, P.y, Q.x, Q.y);
          if (dd < c.r * .8 + gw) {
            if (hardGoo()) { const nx = (c.x - x) / (dd || 1), ny = (c.y - y) / (dd || 1), vn = c.vx * nx + c.vy * ny; if (vn < 0) { c.vx -= 2 * vn * nx; c.vy -= 2 * vn * ny; } c.x = x + nx * (c.r * .8 + gw + .5); c.y = y + ny * (c.r * .8 + gw + .5); break; }
            T.splice(0, j + 1); Sound.play('cut'); burstFx(x, y, GIRLS[G.tier].hair, 8); if (Math.random() < .3) say(pick(SAY.cut), 1); break;
          }
        }
      } else {
        if (dh < TUNE.headR + c.r) { const p = TUNE.headR + c.r - dh, ux = (c.x - h.x) / (dh || 1), uy = (c.y - h.y) / (dh || 1); c.x += ux * p; c.y += uy * p; c.vx += ux * 40; c.vy += uy * 40; }
        // goo is a soft wall for cuties
        for (let j = 0; j < T.length - 1; j++) {
          const P = T[j], Q = T[j + 1]; if (Math.abs(P.x - c.x) > 50 || Math.abs(P.y - c.y) > 50) continue;
          const [dd, x, y] = segDist(c.x, c.y, P.x, P.y, Q.x, Q.y), m = c.r + gw;
          if (dd < m && dd > 0) { const nx = (c.x - x) / dd, ny = (c.y - y) / dd, vn = c.vx * nx + c.vy * ny; c.x = x + nx * m; c.y = y + ny * m; if (vn < 0) { c.vx -= 1.6 * vn * nx; c.vy -= 1.6 * vn * ny; c.heading = Math.atan2(c.vy, c.vx); } }
        }
      }
    }
    for (const p of G.powers) if (!p.dead && dist(p.x, p.y, h.x, h.y) < TUNE.headR + p.r) power(p);
  }

  /* ---------- effects ---------- */
  function burstFx(x, y, col, n) { for (let i = 0; i < n && G.fx.length < 400; i++) { const a = Math.random() * TAU, s = 60 + Math.random() * 180; G.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .5 + Math.random() * .3, max: .8, col, size: 2 + Math.random() * 4, kind: Math.random() < .3 ? 'star' : 'dot' }); } }
  function heartsFx(x, y, n) { for (let i = 0; i < n && G.fx.length < 400; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, s = 80 + Math.random() * 160; G.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .9, max: .9, col: pick(['#ff5f8c', '#ff8fb1', '#ffd1e0']), size: 5 + Math.random() * 4, kind: 'heart' }); } }
  function text(x, y, s, size, col, pop) { G.texts.push({ x, y, s, size, col, life: 1.1, max: 1.1, pop }); }
  function say(s, t) { G.head.say = s; G.head.sayT = t; }

  /* ---------- step ---------- */
  function step(dt) {
    const h = G.head;
    if (G.over > 0) { G.over -= dt; dt *= .25; if (G.over <= 0) return finish(); }
    G.t += dt; G.run.time = G.t; G.run.noHit = G.t - G.run.hitT;
    for (const e in G.eff) if (G.eff[e] > 0) G.eff[e] = Math.max(0, G.eff[e] - dt);
    if (G.freeT > 0 && (G.freeT -= dt) <= 0 && !G.dead) { G.freeT = 0; G.free = true; text(h.x, h.y - 30, 'Nine lives ready', 16, '#bfd9ff', true); }
    if (G.rushT > 0 && (G.rushT -= dt) <= 0) { G.rushT = 0; Sound.rush = false; UI.party(false); }
    if (!G.dead) { director(dt); moveHead(dt); }
    if (h.hurtT > 0) h.hurtT -= dt;
    if (h.exprT > 0 && (h.exprT -= dt) <= 0) h.expr = 'normal';
    if ((h.blink -= dt) <= 0) h.blink = 2 + Math.random() * 3;
    if (h.sayT > 0) h.sayT -= dt;
    const cdt = dt * (G.eff.clock > 0 ? .4 : 1);
    for (const c of G.crit) {
      if (c.gone) {
        c.gone -= dt;
        if (!c.flyaway) { const u = 1 - Math.max(0, c.gone) / .32; c.x = c.fromX + (c.toX - c.fromX) * u * u; c.y = c.fromY + (c.toY - c.fromY) * u * u; }
        else c.y -= dt * 160;
        if (c.gone <= 0) { c.dead = true; if (!c.flyaway) heartsFx(c.x, c.y, c.cute ? 3 : 1); }
        continue;
      }
      if (c.warn > 0) { c.warn -= dt; continue; }
      think(c, dt, cdt);
    }
    if (!G.dead) collide(dt);
    G.crit = G.crit.filter(c => !c.dead);
    for (const p of G.powers) { p.t += dt; p.life -= dt; if (p.life <= 0) p.dead = true; }
    G.powers = G.powers.filter(p => !p.dead);
    for (const f of G.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= Math.pow(.15, dt); f.vy *= Math.pow(.15, dt); if (f.kind === 'heart') f.vy -= 40 * dt; f.life -= dt; }
    G.fx = G.fx.filter(f => f.life > 0);
    for (const t of G.texts) { t.y -= 34 * dt; t.life -= dt; } G.texts = G.texts.filter(t => t.life > 0);
    for (const l of G.loops) l.life -= dt; G.loops = G.loops.filter(l => l.life > 0);
    if (G.hint === 1 && burrsAllowed() && G.crit.some(c => !c.cute && c.warn <= 0)) { G.hint = 2; UI.hint('Spiky burrs snip your goo and bump you. Keep them out of your loops!', 5); S().tut = 2; Save.write(); }
    if (G.hint === 0 && G.t > .5 && !UI.hintShown) UI.hint(matchMedia('(pointer: coarse)').matches ? 'Drag anywhere to steer. Circle the puffs with your goo to hug them!' : 'Move your mouse to steer. Circle the puffs with your goo to hug them!', 7);
    missionTick(dt);
  }

  let missionClock = 0;
  function missionTick(dt) { if ((missionClock += dt) > .5) { missionClock = 0; UI.missions(); } }

  function finish() {
    const s = S(), first = !s.best, mode = G.mode, sc = G.score;
    let best;
    // a daily counts for the day it started on; one that started before the saved day is too old to count
    if (mode === 'daily' && G.date >= s.daily.date) { if (s.daily.date !== G.date) s.daily = { date: G.date, best: 0 }; best = sc > s.daily.best; if (best) s.daily.best = sc; }
    const overall = sc > s.best; if (overall) s.best = sc;
    const pb = sc > (s.bests[G.girl] || 0); if (pb) s.bests[G.girl] = sc;
    s.stats.runs++; s.stats.time += G.t;
    const gum = Math.floor(sc / 70) + (mode === 'daily' ? 15 : 0);
    s.gum += gum; G.gum = gum;
    UI.missions(); Save.now();
    G.done = true; Sound.play(overall && !first ? 'best' : 'over');
    UI.results({ score: sc, date: G.date, ticket: G.ticket || G.ticketP, best: mode === 'daily' ? s.daily.best : s.best, newBest: mode === 'daily' ? best : overall, sisterBest: pb, gum, time: G.t, loop: G.run.bestLoop, girl: G.girl, mode, missions: G.missionsDone });
  }

  /* ---------- drawing ---------- */
  const W2S = (c) => { c.setTransform(DPR * k, 0, 0, DPR * k, DPR * ox, DPR * oy); };
  function render(now) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    if (!G) return;
    const t = now / 1000;
    W2S(ctx);
    if (shake > .1 && S().opts.shake) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    ctx.save(); ctx.beginPath(); ctx.roundRect(0, 0, AW, AH, 26); ctx.clip();
    if (G.eff.clock > 0) { ctx.fillStyle = 'rgba(150,180,255,.12)'; ctx.fillRect(0, 0, AW, AH); }
    if (G.rushT > 0) { const g = ctx.createRadialGradient(AW / 2, AH / 2, 0, AW / 2, AH / 2, Math.max(AW, AH) * .7); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `hsla(${(t * 90) % 360},90%,75%,.35)`); ctx.fillStyle = g; ctx.fillRect(0, 0, AW, AH); }
    // loop flashes
    for (const l of G.loops) {
      const u = l.life / l.max; ctx.save();
      if (l.ring) { ctx.beginPath(); ctx.arc(l.ring[0], l.ring[1], l.ring[2] * (1.1 - u * .3), 0, TAU); ctx.fillStyle = `rgba(150,225,255,${u * .35})`; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = `rgba(40,140,220,${u})`; ctx.stroke(); }
      else { ctx.beginPath(); l.poly.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.globalAlpha = u * (l.faint ? .25 : .55); ctx.fillStyle = l.col; ctx.fill(); ctx.globalAlpha = u; ctx.lineWidth = l.ok ? 6 : 4; ctx.strokeStyle = l.ok ? '#fff' : '#ff4f6a'; ctx.setLineDash(l.ok ? [] : [10, 8]); ctx.stroke(); }
      ctx.restore();
    }
    drawGoo(t);
    // spawn markers
    for (const c of G.crit) if (c.warn > 0) {
      const u = 1 - c.warn / (c.cute ? .45 : 1.1);
      ctx.save(); ctx.translate(c.x, c.y);
      if (c.cute) { ctx.globalAlpha = u; Art.star(ctx, 0, 0, c.r * u * 1.4, .4, 4, t * 4); ctx.fillStyle = '#fff6b0'; ctx.fill(); }
      else { ctx.globalAlpha = .4 + .4 * Math.sin(t * 20); ctx.beginPath(); ctx.arc(0, 0, c.r * (1.6 - u * .6), 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = '#d23a5a'; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.fillStyle = 'rgba(210,58,90,.15)'; ctx.fill(); }
      ctx.restore();
    }
    for (const p of G.powers) { ctx.globalAlpha = p.life < 3 ? (Math.sin(p.t * 16) > 0 ? 1 : .35) : 1; Look.power(ctx, p.k, p.x, p.y, p.r, p.t); ctx.globalAlpha = 1; }
    const order = G.crit.filter(c => c.warn <= 0).sort((a, b) => a.y - b.y);
    for (const c of order) {
      const sc = c.gone ? Math.max(0, c.gone / .32) * (c.flyaway ? 1 : .9) + (c.flyaway ? 0 : .1) : Math.min(1, c.age * 5 + .2);
      if (c.flyaway) ctx.globalAlpha = Math.max(0, c.gone / .3);
      Look.critter(ctx, c.k, c.x, c.y, c.r, t + c.seed, { hue: c.hue, seed: c.seed, mood: c.gone && !c.flyaway ? 'happy' : c.mood, look: c.look, hp: c.hp, spin: c.spin, hop: c.hop, squash: c.squash, scale: sc });
      ctx.globalAlpha = 1;
    }
    drawHead(t);
    // particles and text
    for (const f of G.fx) {
      ctx.globalAlpha = Math.min(1, f.life / f.max * 1.6); ctx.fillStyle = f.col;
      if (f.kind === 'heart') { Art.heart(ctx, f.x, f.y, f.size); ctx.fill(); ctx.strokeStyle = '#a8264f'; ctx.lineWidth = 1.2; ctx.stroke(); }
      else if (f.kind === 'star') { Art.star(ctx, f.x, f.y, f.size * 1.4, .45, 4); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(f.x, f.y, f.size, 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const x of G.texts) {
      const u = 1 - x.life / x.max, s = x.pop ? (u < .15 ? .6 + u / .15 * .55 : u < .25 ? 1.15 - (u - .15) * 1.5 : 1) : 1;
      ctx.globalAlpha = Math.min(1, x.life / .3); ctx.font = `${x.size * s}px "Mochiy Pop One", sans-serif`;
      ctx.lineWidth = Math.max(4, x.size * .28); ctx.strokeStyle = '#3c2343'; ctx.strokeText(x.s, x.x, x.y); ctx.fillStyle = x.col; ctx.fillText(x.s, x.x, x.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (G.head.sayT > 0 && G.head.say && !G.done) UI.say(G.head.say, ox + G.head.x * k, oy + G.head.y * k - 34 * k, G.head.sayT);
    else UI.say(null);
    if (G.hint === 0 && G.t < 12) ghost(t);
  }
  function drawGoo(t) {
    const T = G.trail; if (T.length < 2) return;
    const g = GIRLS[G.tier], w = TUNE.gooW, n = T.length, life = stretch(), rush = G.rushT > 0, hard = hardGoo();
    ctx.lineCap = ctx.lineJoin = 'round';
    const path = (from) => { ctx.beginPath(); ctx.moveTo(T[from].x, T[from].y); for (let i = from + 1; i < n; i++) ctx.lineTo(T[i].x, T[i].y); ctx.lineTo(G.head.x, G.head.y); };
    // thin tail: the oldest part of the goo is fading
    const cut = Math.max(0, T.findIndex(p => G.t - p.t < life * .82));
    if (cut > 0) { ctx.beginPath(); ctx.moveTo(T[0].x, T[0].y); for (let i = 1; i <= cut; i++) ctx.lineTo(T[i].x, T[i].y); ctx.strokeStyle = g.line; ctx.lineWidth = w * .75; ctx.globalAlpha = .55; ctx.stroke(); ctx.strokeStyle = g.hair; ctx.lineWidth = w * .45; ctx.stroke(); ctx.globalAlpha = 1; }
    path(cut); ctx.strokeStyle = g.line; ctx.lineWidth = w + 5; ctx.stroke();
    if (rush) { const q = ctx.createLinearGradient(0, 0, AW, AH); for (let i = 0; i < 7; i++) q.addColorStop(i / 6, `hsl(${(t * 120 + i * 50) % 360},95%,72%)`); ctx.strokeStyle = q; }
    else ctx.strokeStyle = hard ? '#9ee9ff' : g.hair;
    ctx.lineWidth = w; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = w * .32; ctx.save(); ctx.translate(-w * .16, -w * .2); path(cut); ctx.stroke(); ctx.restore();
    if (hard) { ctx.setLineDash([2, 14]); ctx.strokeStyle = '#fff'; ctx.lineWidth = w * .5; path(cut); ctx.stroke(); ctx.setLineDash([]); }
    // drips
    ctx.fillStyle = g.hair; for (let i = cut + 3; i < n - 3; i += 9) { const p = T[i], u = (G.t - p.t) / life; ctx.beginPath(); ctx.arc(p.x + Math.sin(i) * 3, p.y + w * .55 + u * 6, w * .22 * (1 - u), 0, TAU); ctx.fill(); }
    // a glowing ring where the goo would close if you crossed it now
  }
  function drawHead(t) {
    const h = G.head, r = 22, v = Math.hypot(h.vx, h.vy), th = Math.atan2(h.vy, h.vx), s = 1 + Math.min(.2, v / speed() * .16);
    if (h.hurtT > 0 && Math.sin(t * 40) > 0) ctx.globalAlpha = .45;
    const c = Math.cos(th), sn = Math.sin(th), m = [c * c * s + sn * sn / s, c * sn * (s - 1 / s), c * sn * (s - 1 / s), sn * sn * s + c * c / s];
    const path = Art.circlePath(r, a => 1 / Math.sqrt(Math.pow(Math.cos(a - th) / s, 2) + Math.pow(Math.sin(a - th) * s, 2)));
    ctx.fillStyle = 'rgba(60,30,70,.18)'; Art.el(ctx, h.x, h.y + r * 1.02, r * .95, r * .3); ctx.fill();
    let ex = h.expr; if (ex === 'normal') { if (G.rushT > 0) ex = 'excited'; else if (G.crit.some(b => !b.cute && !b.gone && b.warn <= 0 && dist(b.x, b.y, h.x, h.y) < 85)) ex = 'worry'; else if (h.blink < .12) ex = 'blink'; }
    const o = { expr: ex, t, lx: v > 20 ? h.vx / v : 0, ly: v > 20 ? h.vy / v : 0, outfit: S().outfit, scale: k * 1.3, sparkle: G.rushT > 0 };
    Art.drawBallBack(ctx, G.tier, h.x, h.y, r, m, o); Art.drawBall(ctx, G.tier, h.x, h.y, r, path, m, o);
    if (G.eff.shield > 0) { ctx.beginPath(); ctx.arc(h.x, h.y, r * 1.35, 0, TAU); ctx.strokeStyle = 'rgba(120,220,255,.7)'; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  // first run: a dotted hand-drawn circle around the biggest group of puffs
  function ghost(t) {
    const cs = G.crit.filter(c => c.cute && !c.gone && c.warn <= 0); if (!cs.length) return;
    let best = cs[0], bn = 0; for (const a of cs) { const n = cs.filter(b => dist(a.x, a.y, b.x, b.y) < 110).length; if (n > bn) { bn = n; best = a; } }
    const g = cs.filter(b => dist(best.x, best.y, b.x, b.y) < 110); let cx = 0, cy = 0; g.forEach(b => { cx += b.x; cy += b.y; }); cx /= g.length; cy /= g.length;
    let R = 40; g.forEach(b => R = Math.max(R, dist(cx, cy, b.x, b.y) + b.r + 22));
    W2S(ctx); ctx.beginPath(); const sw = (t * 1.2) % 1.4; ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.min(1, sw) * TAU);
    ctx.setLineDash([3, 12]); ctx.lineCap = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(60,35,67,.5)'; ctx.stroke(); ctx.setLineDash([]);
  }

  /* ---------- loop ---------- */
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; clock += dt;
    if (G && !G.paused && !G.done) { const n = Math.ceil(dt / (1 / 100)); for (let i = 0; i < n && G && !G.done; i++) step(dt / n); }
    shake *= Math.pow(.02, dt);
    if (G && !G.done) UI.tick(G, dt);
    render(now);
  }

  /* ---------- input ---------- */
  function pointerTarget(e) { const [x, y] = toWorld(e.clientX, e.clientY); return e.pointerType === 'mouse' ? [x, y] : [x + touchOff[0], y + touchOff[1]]; }
  cv.addEventListener('pointerdown', e => {
    Sound.init(); if (!G || G.paused) return; pointer = e.pointerId; cv.setPointerCapture?.(e.pointerId);
    const [x, y] = toWorld(e.clientX, e.clientY); touchOff = e.pointerType === 'mouse' ? [0, 0] : [G.head.x - x, G.head.y - y];
    G.target = pointerTarget(e);
  });
  cv.addEventListener('pointermove', e => { if (!G || G.paused) return; if (e.pointerType === 'mouse' || pointer === e.pointerId) { if (!touchOff) touchOff = [0, 0]; if (e.pointerType === 'mouse') touchOff = [0, 0]; G.target = pointerTarget(e); } });
  const up = e => { if (pointer === e.pointerId) pointer = null; if (e.pointerType !== 'mouse' && G) G.target = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
  addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]')) return;
    const kk = KEYS[e.code];
    if (kk && G && !G.done) { keys.add(kk); e.preventDefault(); Sound.init(); return; }
    if ((e.code === 'Escape' || e.code === 'KeyP') && G && !G.done) { e.preventDefault(); G.paused ? UI.resume() : UI.pause(); }
  });
  addEventListener('keyup', e => { const kk = KEYS[e.code]; if (kk) keys.delete(kk); });
  addEventListener('blur', () => { keys.clear(); if (G && !G.done && !G.paused) UI.pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G && !G.done && !G.paused) UI.pause(); });
  addEventListener('resize', resize);

  function start(mode) { keys.clear(); if (fair !== (mode === 'daily')) { fair = !fair; G = null; resize(); } newRun(mode); last = 0; }
  function quit() { G = null; Sound.playing = false; Sound.rush = false; }
  resize(); raf = requestAnimationFrame(frame);
  return {
    start, quit, today, dailyGirl, tierOf, missionStat: (st) => G ? G.run[st] || 0 : 0,
    get G() { return G; }, set paused(v) { if (G) G.paused = v; }, resize,
    // test hooks
    _step: step, _hurt: hurt, _loop: (cx, cy, R, n = 40) => { if (!G) return; for (let i = 0; i <= n + 2; i++) { const a = i / n * TAU; G.head.x = cx + Math.cos(a) * R; G.head.y = cy + Math.sin(a) * R; G.trail.push({ x: G.head.x, y: G.head.y, t: G.t }); if (G.trail.length > 3) checkLoop(); } }
  };
})();
