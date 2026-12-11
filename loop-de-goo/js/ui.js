'use strict';
/* Menus, HUD, missions and results. */
const UI = (() => {
  const $ = id => document.getElementById(id);
  const S = () => Save.d;
  const dlg = $('dlg'), body = $('dlgbody');
  const DEAL = ['l4', 's2', 'u3', 'h100', 't90', 'l6', 'g2', 'o40', 's6', 'k5', 'p5', 'f4', 'n60', 'c3', 'l9', 'r2', 's12', 't180', 'h400', 'k8', 's25'];
  const fmt = n => Math.round(n).toLocaleString();
  const girl = id => GIRLS.find(g => g && g.id === id);
  let portT = 0, portRaf = 0, hintShown = false, hintTimer = 0;

  /* ---------- missions ---------- */
  function deal() {
    const s = S(), active = s.missions.map(m => m.id), done = s.seen;
    while (s.missions.length < 3) {
      let id = DEAL.find(i => !active.includes(i) && !done.includes(i));
      if (!id) { const pool = MISSIONS.filter(m => !active.includes(m.id)); id = pool[Math.floor(Math.random() * pool.length)].id; }
      const m = MISSIONS.find(q => q.id === id); s.missions.push({ id, base: m.kind === 'life' ? s.stats[m.stat] || 0 : 0 }); active.push(id);
    }
  }
  function progress(e) {
    const m = MISSIONS.find(q => q.id === e.id); if (!m) return [0, 1, m];
    const v = m.kind === 'life' ? (S().stats[m.stat] || 0) - e.base : Game.missionStat(m.stat);
    return [Math.min(m.n, Math.floor(v)), m.n, m];
  }
  function missions() {
    const s = S(), G = Game.G; let any = false;
    for (let i = 0; i < s.missions.length; i++) {
      const [v, n, m] = progress(s.missions[i]); if (!m || v < n) continue;
      s.gum += m.pay; s.seen.push(m.id); if (G) G.missionsDone.push(m); s.missions.splice(i--, 1); any = true;
      toast(`Mission done: ${m.text}  +${m.pay} gumdrops`); Sound.play('mission');
    }
    if (any) { deal(); Save.write(); }
  }

  /* ---------- HUD ---------- */
  function hud(G) {
    $('hearts').innerHTML = Array.from({ length: Math.max(G.hearts, TUNE.hearts) }, (_, i) => `<i class="${i < G.hearts ? 'on' : ''}"></i>`).join('');
    $('bestline').textContent = G.mode === 'daily' ? `Daily best ${fmt(S().daily.date === Game.today() ? S().daily.best : 0)}` : `Best ${fmt(S().best)}`;
  }
  let shownScore = 0;
  function tick(G, dt) {
    shownScore += (G.score - shownScore) * Math.min(1, dt * 10); if (G.score - shownScore < 1) shownScore = G.score;
    $('score').textContent = fmt(shownScore);
    $('lv').textContent = `Level ${G.lv}`;
    const m = $('meter'); m.style.setProperty('--f', G.rushT > 0 ? G.rushT / (TUNE.rushTime + (G.girl === 'regina' ? 3 : 0)) : Math.min(1, G.rush)); m.classList.toggle('on', G.rushT > 0);
    const e = []; for (const k in G.eff) if (G.eff[k] > 0) e.push(`<span class="eff">${POWERS[k].name} ${Math.ceil(G.eff[k])}</span>`);
    const html = e.join(''); if ($('effs').innerHTML !== html) $('effs').innerHTML = html;
  }
  function party(on) { document.body.classList.toggle('rush', on); if (on) banner('Sugar Rush!', [], 'Double points, extra-long goo, and burrs can\'t snip it'); }
  function say(s, x, y, t) {
    const el = $('say');
    if (!s) { if (!el.hidden) el.hidden = true; return; }
    if (el.textContent !== s) el.textContent = s;
    el.hidden = false; el.style.opacity = Math.min(1, t * 3);
    const w = el.offsetWidth, h = el.offsetHeight; el.style.transform = `translate(${Math.max(6, Math.min(innerWidth - w - 6, x - w / 2))}px, ${Math.max(70, y - h - 8)}px)`;
  }
  function hint(s, secs) { hintShown = true; const el = $('hint'); el.textContent = s; el.hidden = false; clearTimeout(hintTimer); hintTimer = setTimeout(() => el.hidden = true, secs * 1000); }
  function toast(s) { const d = document.createElement('div'); d.textContent = s; $('toasts').append(d); setTimeout(() => d.remove(), 3000); }
  function banner(title, kinds, sub) {
    document.querySelector('.banner')?.remove();
    const b = document.createElement('div'); b.className = 'banner';
    b.innerHTML = `<b>${title}</b>${sub ? `<span>${sub}</span>` : ''}`;
    for (const k of kinds) {
      const d = CRITTERS[k], row = document.createElement('div'), c = document.createElement('canvas'); c.width = c.height = 96; row.className = 'newc';
      const x = c.getContext('2d'); x.scale(2, 2); Look.critter(x, k, 24, 22, 15, 0, { hue: 0, seed: 0, mood: 'normal', look: [0, .5], hp: k === 'chonk' ? 2 : 1, spin: 0, hop: 0, squash: 0 });
      row.append(c); const t = document.createElement('p'); t.innerHTML = `<b>New: ${d.name}</b> ${d.text}`; row.append(t); b.append(row);
    }
    document.body.append(b); setTimeout(() => b.remove(), kinds.length ? 3600 : 2400);
  }

  /* ---------- title ---------- */
  function owned() { return GIRLS.filter(g => g && S().owned.includes(g.id)); }
  function refreshTitle() {
    const s = S(), g = girl(s.sel), tal = TALENTS[g.id];
    $('gname').textContent = g.name; $('gtal').textContent = `${tal.talent}: ${tal.text}`;
    $('gbest').textContent = s.bests[g.id] ? `Her best: ${fmt(s.bests[g.id])}` : 'No runs yet';
    $('gumline').innerHTML = `<span class="gum"></span>${fmt(s.gum)} gumdrops${s.best ? ` &nbsp;·&nbsp; Best ${fmt(s.best)}` : ''}`;
    const dg = girl(Game.dailyGirl()), db = s.daily.date === Game.today() ? s.daily.best : 0;
    $('dailyinfo').textContent = `Guest: ${dg.name}${db ? ` · best ${fmt(db)}` : ' · +15 bonus'}`;
    const cheap = GIRLS.some(x => x && !s.owned.includes(x.id) && TALENTS[x.id].cost <= s.gum) || OUTFITS.some(o => !s.outfits.includes(o.id) && o.cost <= s.gum);
    $('sisbadge').hidden = !cheap;
    const one = owned().length < 2; $('prevgirl').style.visibility = $('nextgirl').style.visibility = one ? 'hidden' : '';
  }
  function drawPort(now) {
    portRaf = requestAnimationFrame(drawPort);
    const c = $('port'), x = c.getContext('2d'), t = now / 1000; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
    x.translate(160, 140); x.scale(92, 92);
    Art.drawPortrait(x, Game.tierOf(S().sel), { t, pose: portT > 0 ? 'cheer' : 'wave', expr: portT > 0 ? 'excited' : Math.sin(t * .7) > .97 ? 'blink' : 'happy', outfit: S().outfit });
    if (portT > 0) portT -= 1 / 60;
  }
  function showTitle() {
    $('title').hidden = false; $('hud').hidden = true; $('results').hidden = true; $('hint').hidden = true; say(null);
    document.body.classList.remove('rush'); document.body.classList.add('menu');
    refreshTitle(); cancelAnimationFrame(portRaf); portRaf = requestAnimationFrame(drawPort);
  }
  function cycle(d) { const o = owned(), i = o.findIndex(g => g.id === S().sel); S().sel = o[(i + d + o.length) % o.length].id; Save.write(); portT = .6; Sound.play('tap'); refreshTitle(); }
  function play(mode) {
    Sound.init(); cancelAnimationFrame(portRaf); dlg.open && dlg.close();
    $('title').hidden = true; $('results').hidden = true; $('hud').hidden = false; document.body.classList.remove('menu');
    hintShown = false; shownScore = 0; Game.start(mode); lastMode = mode;
  }
  let lastMode = 'classic';

  /* ---------- dialogs ---------- */
  function open(html, cls) { body.innerHTML = html; dlg.className = cls || ''; if (!dlg.open) dlg.showModal(); body.querySelector('[data-close]')?.addEventListener('click', close); }
  function close() { dlg.close(); }
  dlg.addEventListener('close', () => { if (Game.G && !Game.G.done && Game.G.paused && dlg.dataset.pause) resume(); delete dlg.dataset.pause; });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });

  function sisters() {
    const s = S();
    const cards = GIRLS.filter(Boolean).map((g, i) => {
      const t = TALENTS[g.id], has = s.owned.includes(g.id), sel = s.sel === g.id;
      return `<button class="sis${sel ? ' sel' : ''}${has ? '' : ' locked'}" data-g="${g.id}" type="button" style="--h:${g.hair}">
        <canvas width="120" height="120" data-icon="${i + 1}"></canvas><b>${g.name}</b><small>${g.kind}</small>
        <span class="tal"><em>${t.talent}</em> ${t.text}</span>
        <span class="price">${sel ? 'Playing' : has ? 'Pick her' : `<span class="gum"></span>${t.cost}`}</span></button>`;
    }).join('');
    const wear = [{ id: null, name: 'Nothing', cost: 0 }, ...OUTFITS].map(o => {
      const has = !o.id || s.outfits.includes(o.id), on = s.outfit === o.id;
      return `<button class="fit${on ? ' sel' : ''}" data-o="${o.id || ''}" type="button"><canvas width="96" height="96" data-fit="${o.id || ''}"></canvas><span>${o.name}</span><small>${on ? 'Wearing' : has ? 'Wear' : `<span class="gum"></span>${o.cost}`}</small></button>`;
    }).join('');
    open(`<header><h2>Sisters</h2><span class="purse"><span class="gum"></span>${fmt(s.gum)}</span><button class="round" data-close type="button" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
      <p class="lead">Every sister loops differently. Earn gumdrops from runs and missions.</p><div class="grid">${cards}</div>
      <h3>Wardrobe</h3><p class="lead">Outfits fit every sister.</p><div class="fits">${wear}</div>`, 'wide');
    body.querySelectorAll('[data-icon]').forEach(c => { const x = c.getContext('2d'), tier = +c.dataset.icon; Art.drawIcon(x, tier, 60, 62, 46, { expr: s.owned.includes(GIRLS[tier].id) ? 'happy' : 'sleepy', outfit: s.sel === GIRLS[tier].id ? s.outfit : null, scale: 1 }); });
    body.querySelectorAll('[data-fit]').forEach(c => { const x = c.getContext('2d'); Art.drawIcon(x, Game.tierOf(s.sel), 48, 52, 34, { expr: 'happy', outfit: c.dataset.fit || null, scale: 1 }); });
    body.querySelectorAll('.sis').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.g, t = TALENTS[id];
      if (!s.owned.includes(id)) { if (s.gum < t.cost) { Sound.play('no'); toast(`${t.cost - s.gum} more gumdrops for ${girl(id).name}`); return; } s.gum -= t.cost; s.owned.push(id); Sound.play('buy'); toast(`${girl(id).name} joined the picnic!`); }
      else Sound.play('tap');
      s.sel = id; Save.write(); portT = .8; sisters(); refreshTitle();
    }));
    body.querySelectorAll('.fit').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.o || null, o = OUTFITS.find(f => f.id === id);
      if (id && !s.outfits.includes(id)) { if (s.gum < o.cost) { Sound.play('no'); toast(`${o.cost - s.gum} more gumdrops`); return; } s.gum -= o.cost; s.outfits.push(id); Sound.play('buy'); }
      else Sound.play('tap');
      s.outfit = id; Save.write(); sisters(); refreshTitle();
    }));
  }
  function missionList() {
    return S().missions.map(e => { const [v, n, m] = progress(e); return `<li><span>${m.text}</span><i style="--p:${v / n}"></i><small>${fmt(v)} / ${fmt(n)}${m.kind === 'run' ? ' in one run' : ''}</small><em><span class="gum"></span>${m.pay}</em></li>`; }).join('');
  }
  function missionsDlg() {
    const st = S().stats;
    open(`<header><h2>Missions</h2><button class="round" data-close type="button" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
      <p class="lead">Finish one and a new one takes its place.</p><ul class="missions">${missionList()}</ul>
      <h3>Picnic diary</h3><ul class="stats"><li><b>${fmt(st.hugs)}</b>critters hugged</li><li><b>${fmt(st.loops)}</b>loops closed</li><li><b>${fmt(st.runs)}</b>runs</li><li><b>${fmt(st.glims)}</b>Glims caught</li><li><b>${fmt(S().best)}</b>best score</li><li><b>${Math.round(st.time / 60)}</b>minutes played</li></ul>`);
  }
  function howto() {
    open(`<header><h2>How to play</h2><button class="round" data-close type="button" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
      <ul class="how">
      <li><b>Steer</b> with the mouse, by dragging anywhere with a finger, or with the arrow keys or WASD.</li>
      <li><b>Cross your own goo trail</b> to close a loop. Every critter inside gets hugged.</li>
      <li><b>More critters, more points.</b> A loop's points are multiplied by how many it hugs. Loops close together make a streak.</li>
      <li><b>Burrs are spiky.</b> They snip your goo, a loop with one inside pops, and bumping into one costs a heart.</li>
      <li><b>Fizz</b> bursts when hugged and hugs everything nearby. <b>Chonks</b> need two loops. <b>Glims</b> are rare and worth a lot.</li>
      <li><b>Touch or loop a bubble</b> to pick up a power: heart, slow-mo, taffy goo or hard candy goo.</li>
      <li><b>Sugar Rush</b> fills as you score: double points and goo burrs can't snip.</li>
      <li>Pause with <kbd>P</kbd> or <kbd>Esc</kbd>.</li></ul>`);
  }
  function options() {
    const o = S().opts;
    open(`<header><h2>Options</h2><button class="round" data-close type="button" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
      <label class="opt">Music <input type="range" id="omus" min="0" max="1" step=".05" value="${o.music}"></label>
      <label class="opt">Sounds <input type="range" id="osfx" min="0" max="1" step=".05" value="${o.sfx}"></label>
      <label class="opt chk"><input type="checkbox" id="oshake" ${o.shake ? 'checked' : ''}> Screen shake</label>
      <p class="lead">Progress is saved in this browser only. Daily scores you post appear publicly with the name you type.</p>
      <div class="row"><button class="btn" id="ohow" type="button">How to play</button><button class="btn" id="oreset" type="button">Erase progress</button></div>`);
    $('omus').oninput = e => { o.music = +e.target.value; Sound.volume(o.music, o.sfx); Save.write(); };
    $('osfx').oninput = e => { o.sfx = +e.target.value; Sound.volume(o.music, o.sfx); Save.write(); };
    $('osfx').onchange = () => Sound.play('tap');
    $('oshake').onchange = e => { o.shake = e.target.checked; Save.write(); };
    $('ohow').onclick = howto;
    $('oreset').onclick = () => {
      open(`<header><h2>Erase progress?</h2></header><p class="lead">This deletes your gumdrops, sisters, outfits, missions and best scores in this browser. It can't be undone.</p><div class="row"><button class="btn" data-close type="button">Keep it</button><button class="btn hot" id="oyes" type="button">Erase</button></div>`);
      $('oyes').onclick = () => { Save.reset(); deal(); Save.now(); close(); showTitle(); };
    };
  }
  function scoresDlg() {
    const g = girl(Game.dailyGirl());
    open(`<header><h2>Daily run</h2><button class="round" data-close type="button" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header><div id="lbbox"></div>`);
    Scores.boards($('lbbox'), 'loop', `Only the daily run is ranked. Everyone plays as today's guest, ${g.name}, on the same size of blanket. `);
  }
  function pause() {
    const G = Game.G; if (!G || G.done) return; Game.paused = true; Sound.playing = false;
    dlg.dataset.pause = 1;
    open(`<header><h2>Paused</h2></header><ul class="missions small">${missionList()}</ul>
      <div class="col"><button class="btn big hot" id="presume" type="button">Keep going</button><button class="btn" id="prestart" type="button">Restart</button><button class="btn" id="pquit" type="button">Quit to menu</button></div>`);
    $('presume').onclick = close;
    $('prestart').onclick = () => { delete dlg.dataset.pause; close(); play(G.mode); };
    $('pquit').onclick = () => { delete dlg.dataset.pause; close(); Game.quit(); showTitle(); };
  }
  function resume() { const G = Game.G; if (!G) return; if (dlg.open) { delete dlg.dataset.pause; dlg.close(); } Game.paused = false; Sound.playing = !G.dead; }

  /* ---------- results ---------- */
  let tallyRaf = 0;
  function results(r) {
    $('hud').hidden = true; $('hint').hidden = true; say(null); document.body.classList.remove('rush');
    const g = girl(r.girl), s = S();
    $('results').hidden = false; $('rescard').style.setProperty('--h', g.hair);
    $('restitle').textContent = r.newBest ? (r.mode === 'daily' ? 'New daily best!' : 'New best score!') : pickT(['Picnic\'s over!', 'What a hug-fest!', 'So many hugs!']);
    const fc = $('resface'), fx = fc.getContext('2d'); fx.clearRect(0, 0, 200, 200); Art.drawIcon(fx, Game.tierOf(r.girl), 100, 104, 78, { expr: r.newBest ? 'love' : 'happy', outfit: s.outfit, scale: 1 });
    $('resbest').textContent = r.newBest ? `${g.name} is thrilled!` : `${r.mode === 'daily' ? 'Daily best' : 'Best'} ${fmt(r.best)}`;
    const mm = Math.floor(r.time / 60), ss = String(Math.floor(r.time % 60)).padStart(2, '0');
    $('resstats').innerHTML = `<li><b>${mm}:${ss}</b>time</li><li><b>${r.loop}</b>biggest hug</li><li><b>${r.mode === 'daily' ? 'Daily' : g.name}</b>${r.sisterBest && r.mode !== 'daily' ? 'her new best' : 'sister'}</li>`;
    $('resgum').innerHTML = `<span class="gum"></span>+${r.gum} gumdrops` + r.missions.map(m => `<div class="done">Mission done: ${m.text} <em>+${m.pay}</em></div>`).join('');
    const nextG = GIRLS.filter(x => x && !s.owned.includes(x.id)).sort((a, b) => TALENTS[a.id].cost - TALENTS[b.id].cost)[0];
    $('resunlock').innerHTML = nextG ? (s.gum >= TALENTS[nextG.id].cost ? `<b>You can unlock ${nextG.name} now!</b>` : `Next sister: ${nextG.name} <i style="--p:${s.gum / TALENTS[nextG.id].cost}"></i><small>${fmt(s.gum)} / ${fmt(TALENTS[nextG.id].cost)}</small>`) : '<b>Every sister is at the picnic!</b>';
    $('ressis').classList.toggle('hot', !!nextG && s.gum >= TALENTS[nextG.id].cost);
    // count up
    const t0 = performance.now(), dur = Math.min(1400, 400 + r.score / 20); let lastTick = 0;
    cancelAnimationFrame(tallyRaf);
    const run = now => { const u = Math.min(1, (now - t0) / dur), v = r.score * (1 - Math.pow(1 - u, 3)); $('restotal').textContent = fmt(v); if (now - lastTick > 70 && u < 1) { lastTick = now; Sound.play('tally'); } if (u < 1) tallyRaf = requestAnimationFrame(run); };
    tallyRaf = requestAnimationFrame(run);
    let inp = null;
    if (r.mode === 'daily') inp = Scores.post($('reslb'), { game: 'loop', date: r.date, ticket: r.ticket, score: r.score, stats: { date: r.date, time: r.time } });
    else $('reslb').hidden = true;
    setTimeout(() => (inp && !inp.value ? inp : $('again')).focus(), 50);
  }
  const pickT = a => a[Math.floor(Math.random() * a.length)];

  function boot() {
    Save.load(); deal(); Save.write();
    const o = S().opts; Sound.volume(o.music, o.sfx);
    $('play').onclick = () => play('classic');
    $('daily').onclick = () => play('daily');
    $('sisters').onclick = sisters; $('ressis').onclick = () => { showTitle(); sisters(); };
    $('missionsbtn').onclick = missionsDlg; $('optsbtn').onclick = options;
    if (Scores.on) $('scoresbtn').onclick = scoresDlg; else $('scoresbtn').hidden = true;
    $('prevgirl').onclick = () => cycle(-1); $('nextgirl').onclick = () => cycle(1);
    $('pausebtn').onclick = pause;
    $('again').onclick = () => play(lastMode); $('tomenu').onclick = () => { Game.quit(); showTitle(); };
    addEventListener('keydown', e => {
      if (dlg.open || e.target.matches?.('input')) return;
      if (!$('results').hidden && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); play(lastMode); }
      else if (!$('title').hidden && (e.code === 'Space' || e.code === 'Enter') && document.activeElement === document.body) { e.preventDefault(); play('classic'); }
      else if (!$('title').hidden && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) cycle(e.code === 'ArrowLeft' ? -1 : 1);
    });
    document.addEventListener('pointerdown', () => Sound.init(), { once: true });
    if (document.fonts) document.fonts.ready.then(() => Game.resize());
    showTitle();
  }
  return { boot, hud, tick, party, say, hint, toast, banner, missions, results, pause, resume, get hintShown() { return hintShown; } };
})();
