'use strict';
/* Menus, HUD and pop-ups. */
const UI = (() => {
  const $ = s => document.querySelector(s), dlg = $('#dlg'), S = () => Save.d, num = n => Math.round(n).toLocaleString('en');
  const ICON = {
    jiggle: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><rect x="9" y="7" width="14" height="19" rx="4" fill="#8fe6f2"/><path d="M12 5h8M4 11c-2 3 2 5 0 9M28 11c2 3-2 5 0 9"/></svg>',
    grow: '<svg viewBox="0 0 32 32" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><path d="M16 3 28 16h-7v11H11V16H4z" fill="#8be8ae"/></svg>',
    pop: '<svg viewBox="0 0 32 32" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"><path d="m16 2 3.4 7.6L27 6l-2.600 8L31 18l-7.500 2.200L24 28l-7-4.500L10 29l.5-8L2 18.500 8.500 14 5 6.500l8 3z" fill="#ff9dbd"/></svg>'
  };
  const heartSvg = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C3 14 2 10 3 7c1.500-4 7-4 9 0 2-4 7.500-4 9 0 1 3 0 7-9 14z" fill="${on ? 'var(--accent)' : '#fff'}" stroke="var(--ink)" stroke-width="2.200" stroke-linejoin="round"/></svg>`;
  let live = [], clock = 0, who = 2, line = '', lineT = 0, sayT = 0, partyT = 0, banT = 0, banQ = [], banTier = 0, shownScore = -1, kind = '', sideOk = false;

  function boot() {
    dlg.addEventListener('cancel', e => { e.preventDefault(); back(); });
    dlg.addEventListener('click', e => { if (e.target === dlg && ['sisters', 'rooms', 'quests', 'settings', 'scores'].includes(kind)) { const r = dlg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) back(); } });
    document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; Sound.init(); const [f, ...a] = b.dataset.do.split(':'); act[f](...a); });
    $('#next').addEventListener('click', e => { Sound.init(); Game.swap(); e.currentTarget.blur(); });
    $('#pausebtn').addEventListener('click', () => Game.pause(true));
    if (document.fonts && document.fonts.load) document.fonts.load('20px "Mochiy Pop One"').catch(() => { });
    theme();
  }
  function theme() { const u = ROOMS.find(r => r.id === S().room).ui, s = document.documentElement.style; s.setProperty('--bg', u.bg); s.setProperty('--ink', u.ink); s.setProperty('--accent', u.accent); if (S().room === 'night') s.setProperty('--bg', '#cfc8ff'); }

  /* ---------- HUD ---------- */
  function place(V, W) { const side = Math.max(0, V.x - 24 * V.s); document.documentElement.style.setProperty('--side', side + 'px'); evo(); }
  function enter() {
    close(); $('#title').hidden = true; $('#hud').hidden = false; $('#modeName').textContent = MODES[Game.run.mode].name; $('#timer').hidden = Game.run.mode !== 'rush'; shownScore = -1;
    $('#party').hidden = true; $('#banner').hidden = true; banQ = []; banT = 0; teach(!S().taught); evo();
  }
  function teach(on) { $('#teach').hidden = !on; }
  function skills(gain) {
    const run = Game.run; if (!run) return;
    $('#skills').innerHTML = Object.entries(SKILLS).map(([k, s]) => `<button type="button" class="skill${run.skills[k] ? '' : ' empty'}${Game.target === k ? ' on' : ''}${gain === k ? ' gain' : ''}" data-do="skill:${k}" aria-label="${s.name}: ${s.hint}. ${run.skills[k]} left">${ICON[k]}<span>${s.name} <kbd>${s.key}</kbd><small>${Game.target === k ? 'Tap a slime' : s.hint}</small></span><b class="n">${run.skills[k]}</b></button>`).join('');
  }
  function next() {
    const c = $('#nextcv').getContext('2d'), p = Game.run.next, r = p.tier ? Math.min(60, 34 + p.tier * 5) : 48; c.clearRect(0, 0, 160, 160);
    if (p.tier) Art.drawIcon(c, p.tier, 80, 90, r, { t: 1, sparkle: p.sparkle, outfit: S().wear[p.tier] }); else Art.drawRainbow(c, 80, 84, r, Art.circlePath(r), Art.ID, 1);
  }
  function fit(cv, w, h) { const d = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(w * d); cv.height = Math.round(h * d); const c = cv.getContext('2d'); c.scale(d, d); return c; }
  function evo() {                                   // merge order: a ring on wide screens, a strip on narrow ones
    const cv = $('#evo'), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const c = fit(cv, w, h), ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim(), seen = S().seen;
    const one = (i, x, y, r) => seen[i] ? Art.drawIcon(c, i, x, y, r, { t: 1, scale: .9 }) : Art.drawUnknown(c, x, y, r, ink);
    if (h > 90) {
      const R = Math.min(w, h) / 2, cx = w / 2, cy = h / 2; c.fillStyle = 'rgba(255,255,255,.72)'; Art.el(c, cx, cy, R, R); c.fill();
      for (let i = 1; i <= TOP; i++) { const a = -Math.PI / 2 + (i - 1) / TOP * 6.283, r = R * (.1 + i * .0075); one(i, cx + Math.cos(a) * R * .76, cy + Math.sin(a) * R * .76, r); }
      c.fillStyle = ink; c.textAlign = 'center'; c.font = `${Math.max(13, R * .13)}px "Mochiy Pop One",sans-serif`; c.fillText('Merge', cx, cy - R * .03); c.fillText('order', cx, cy + R * .14);
    } else { c.fillStyle = 'rgba(255,255,255,.72)'; c.beginPath(); c.roundRect(0, 0, w, h, h / 2); c.fill(); const q = (w - 16) / TOP; for (let i = 1; i <= TOP; i++) one(i, 8 + q * (i - .5), h / 2 + 3, Math.min(q * .4, 8.5 + i * .55)); }
  }
  function party(on, skill) { const p = $('#party'); p.hidden = true; if (on) { void p.offsetWidth; p.querySelector('span').textContent = `Double points. +1 ${skill}`; p.hidden = false; partyT = 2; } }
  function say(t) { const b = $('#say'); b.textContent = t; b.hidden = !sideOk; sayT = 2.8; }
  function bubble(x, y, side) { sideOk = side > 0; const b = $('#say'); if (!sideOk || sayT <= 0) { b.hidden = true; return; } b.hidden = false; b.style.maxWidth = Math.min(230, side - 8) + 'px'; b.style.width = 'max-content'; const w = b.offsetWidth, h = b.offsetHeight; b.style.transform = `translate(${Math.max(4, x - w / 2)}px, ${Math.max($('#scorebox').offsetHeight + 34, y - h)}px)`; }
  function banner(t) { banQ.push(t); evo(); }
  function toast(t) { const d = document.createElement('div'); d.textContent = t; const box = $('#toasts'); box.append(d); while (box.children.length > 2) box.firstChild.remove(); setTimeout(() => d.remove(), 2800); }

  function portrait(cv, tier, o, t) { const c = cv.getContext('2d'), W = cv.width, H = cv.height, z = Math.min(W / 3.05, H / 4.25); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.translate(W / 2, H - 2.58 * z); c.scale(z, z); Art.drawPortrait(c, tier, { t, outfit: S().wear[tier], ...o }); }
  function tick(t, dt) {
    clock = t; const run = Game.run;
    if (run && !$('#hud').hidden) {
      const s = Math.round(run.shown); if (s !== shownScore) { shownScore = s; $('#score').textContent = num(s); $('#bestline').textContent = run.start > s ? 'Best ' + num(run.start) : run.start ? 'New best!' : 'First round'; }
      if (run.mode === 'rush') { const q = Math.ceil(run.time), e = $('#timer'), v = `${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}`; if (e.textContent !== v) e.textContent = v; e.classList.toggle('low', q <= 10); }
    }
    if (sayT > 0) sayT -= dt; if (partyT > 0 && (partyT -= dt) <= 0) $('#party').hidden = true; if (lineT > 0 && (lineT -= dt) <= 0) { const b = $('.stage span'); if (b) b.hidden = true; }
    if (banT > 0) { if ((banT -= dt) <= 0) $('#banner').hidden = true; else portrait($('#banner canvas'), banTier, { expr: 'happy', pose: 'cheer' }, t); }
    else if (banQ.length && Game.state === 'play') { banTier = banQ.shift(); banT = 2.7; const g = GIRLS[banTier], b = $('#banner'); b.querySelector('b').textContent = g.name; b.querySelector('i').textContent = g.kind; b.hidden = false; }
    for (const l of live) if (l.cv.isConnected) portrait(l.cv, l.tier, typeof l.o === 'function' ? l.o(t) : l.o, t);
  }

  /* ---------- dialogs ---------- */
  function open(k, html, slim) { kind = k; live = []; dlg.className = slim ? 'slim' : ''; dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; const f = dlg.querySelector('[data-focus]'); if (f) f.focus({ focusVisible: false }); else dlg.focus(); }
  function close() { live = []; kind = ''; if (dlg.open) dlg.close(); }
  function back() { if (kind === 'pause') act.resume(); else if (kind === 'result') act.home(); else if (kind === 'rescue') act.rescue('no'); else if (kind === 'settings' && Game.state === 'pause') pause(); else if (kind === 'reset') settings(); else { close(); if (Game.state === 'title') home(); } }
  const head = (t, purse) => `<div class="head"><h2>${t}</h2>${purse ? `<b class="dew">${num(S().dew)}</b>` : ''}<button type="button" class="round" data-do="back" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>`;

  function home() {
    $('#title').hidden = false; $('#hud').hidden = true; $('#banner').hidden = true; banQ = []; banT = 0; close();
    $('#purse').innerHTML = `<span class="dew">${num(S().dew)}</span>`;
    if (S().runs.daily && S().runs.daily.date !== Save.today()) delete S().runs.daily;
    const r = S().runs, ready = Save.quests().filter(q => q.done).length, go = m => r[m] ? 'cont:' + m : 'play:' + m;
    const sub = m => { const b = Game.bestFor(m); return r[m] ? `Continue, ${num(r[m].score)}` : b ? 'Best ' + num(b) : { classic: 'Fill the jar', rush: '120 seconds' }[m]; };
    const daily = r.daily ? `Continue, ${num(r.daily.score)}` : 'Guest: ' + GIRLS[Game.dailyGuest()].name;
    const gift = S().dew >= SNACKS[0].cost && S().stats.runs && !S().gifted;
    $('#menu').innerHTML = `<button type="button" class="btn hot big" data-do="${go('classic')}">${r.classic ? 'Continue' : 'Play'}<small>${r.classic ? num(r.classic.score) + ' points so far' : sub('classic')}</small></button><button type="button" class="btn half" data-do="${go('rush')}">Rush<small>${sub('rush')}</small></button><button type="button" class="btn half" data-do="${go('daily')}">Daily jar<small>${daily}</small></button>` +
      `<div class="tabs"><button type="button" class="btn tab" data-do="sisters">Sisters${gift ? '<span class="badge">!</span>' : ''}</button><button type="button" class="btn tab" data-do="rooms">Rooms</button><button type="button" class="btn tab" data-do="quests">Quests${ready ? `<span class="badge">${ready}</span>` : ''}</button>${Scores.on ? '<button type="button" class="btn tab" data-do="scores">Scores</button>' : ''}<button type="button" class="btn tab" data-do="settings">Options</button></div>`;
  }

  function sisters() {
    S().gifted = 1; const g = GIRLS[who], met = S().seen[who], love = S().love[who], lv = heartLevel(love), nextAt = HEART_STEPS[lv], prev = HEART_STEPS[lv - 1], f = nextAt ? (love - prev) / (nextAt - prev) : 1, mine = S().partner === who, top = dlg.open && kind === 'sisters' ? dlg.scrollTop : 0;
    const roster = `<div class="roster">${GIRLS.slice(1).map((q, i) => `<button type="button" data-do="who:${i + 1}" aria-pressed="${who === i + 1}" aria-label="${S().seen[i + 1] ? q.name : 'Not met yet'}"><canvas width="110" height="110" data-icon="${i + 1}"></canvas></button>`).join('')}</div>`;
    const info = !met ? `<h2>Not met yet</h2><p>Merge two ${S().seen[who - 1] ? GIRLS[who - 1].name + 's' : 'of the sister before her'} to meet her.</p>` : `
      <h2>${g.name}</h2><div>${g.kind}</div>
      <div class="hearts" role="img" aria-label="${lv} of 5 hearts">${[1, 2, 3, 4, 5].map(i => heartSvg(i <= lv)).join('')}<span class="bar"><i style="width:${f * 100}%"></i></span><span>${nextAt ? `${num(love)}/${nextAt}` : 'Full'}</span></div>
      <p>${g.bio}</p>
      <div class="perk"><b>${g.perk[0]}</b><br>${g.perk[1](lv)}${lv < 5 ? '. Grows with hearts.' : ''}</div>
      <div class="stackb" style="margin-top:12px"><button type="button" class="btn ${mine ? '' : 'hot'}" data-do="partner" ${mine ? 'disabled' : ''}>${mine ? 'Your partner' : `Play with ${g.name}`}</button></div>
      <h3>Give a snack</h3><div class="row">${SNACKS.map(s => `<button type="button" class="chip" data-do="snack:${s.id}" ${S().dew < s.cost || lv > 4 ? 'disabled style="opacity:.5"' : ''}>${s.name}<br><span class="dew">${s.cost}</span></button>`).join('')}</div>`;
    const rest = !met ? '' : `<h3>Outfits</h3><div class="fits">${OUTFITS.map(o => { const own = S().outfits.includes(o.id), on = S().wear[who] === o.id; return `<button type="button" class="chip" data-do="outfit:${o.id}" aria-pressed="${on}"><canvas width="132" height="132" data-fit="${o.id}"></canvas>${o.name}<br>${own ? (on ? 'Wearing' : 'Wear') : `<span class="dew">${o.cost}</span>`}</button>`; }).join('')}</div>
      <h3>${g.name}'s diary</h3><ol class="diary">${g.diary.map((d, i) => i < lv ? `<li>${d}</li>` : `<li class="no">Opens at ${i + 1} hearts</li>`).join('')}</ol>`;
    open('sisters', head('Sisters', true) + `<div class="in">${roster}<div class="who"><button type="button" class="stage" data-do="pet" style="--a:${Art.mix(g.hairL, '#ffffff', .3)};--b:${g.skin2}" aria-label="Pat ${met ? g.name : 'her'}"><canvas width="500" height="600"></canvas><span ${line ? '' : 'hidden'}></span></button><div>${info}</div></div>${rest}</div>`);
    if (line) { $('.stage span').textContent = line; }
    dlg.querySelectorAll('[data-icon]').forEach(cv => { const i = +cv.dataset.icon, c = cv.getContext('2d'); S().seen[i] ? Art.drawIcon(c, i, 55, 62, 34, { t: 1 }) : Art.drawUnknown(c, 55, 58, 32, getComputedStyle(dlg).color.startsWith('#') ? undefined : '#0d4a5c'); });
    dlg.querySelectorAll('[data-fit]').forEach(cv => Art.drawIcon(cv.getContext('2d'), who, 66, 80, 46, { t: 1, outfit: cv.dataset.fit }));
    const cv = dlg.querySelector('.stage canvas');
    if (met) live = [{ cv, tier: who, o: t => ({ expr: lineT > 0 ? (petN % 3 === 2 ? 'love' : 'happy') : t % 4 < .13 ? 'blink' : 'normal', pose: lineT > 0 ? ['cheer', 'wave', 'shy'][petN % 3] : 'idle', talk: lineT > 1.8 ? Math.abs(Math.sin(t * 17)) : 0 }) }]; else Art.drawUnknown(cv.getContext('2d'), 250, 320, 150);
    dlg.scrollTop = top;
  }
  let petN = 0;
  function speak(t) { line = t; lineT = 2.8; petN++; Sound.play('talk', who); const b = $('.stage span'); if (b) { b.textContent = t; b.hidden = false; } }
  function rooms() {
    open('rooms', head('Rooms', true) + `<div class="in"><div class="rooms">${ROOMS.map(r => { const own = S().rooms.includes(r.id); return `<button type="button" class="roomc" data-do="room:${r.id}" aria-pressed="${S().room === r.id}"><canvas width="640" height="400" data-room="${r.id}"></canvas><div><b>${r.name}</b><span>${S().room === r.id ? 'Here now' : own ? 'Visit' : `<span class="dew">${r.cost}</span>`}</span></div></button>`; }).join('')}</div></div>`);
    dlg.querySelectorAll('[data-room]').forEach(cv => Rooms.thumb(cv, cv.dataset.room));
  }
  function quests() { open('quests', head('Quests', true) + `<div class="in">${Save.quests().map(q => `<div class="quest"><span>${q.text}</span><button type="button" class="btn ${q.done ? 'hot' : ''}" data-do="claim:${q.id}" ${q.done ? '' : 'disabled'}><span class="dew">${q.pay}</span></button><div class="hearts"><span class="bar"><i style="width:${q.got / q.n * 100}%"></i></span><span>${num(q.got)}/${num(q.n)}</span></div></div>`).join('')}<p>Spend dew on snacks, outfits and rooms. Finished quests are replaced straight away.</p></div>`, true); }
  function settings() {
    const s = S().set; open('settings', head('Options') + `<div class="in"><label class="set">Music<input id="vmusic" type="range" min="0" max="1" step=".05" value="${s.music}"></label><label class="set">Sounds<input id="vsfx" type="range" min="0" max="1" step=".05" value="${s.sfx}"></label><label class="set">Shake<input id="vshake" type="checkbox" ${s.shake ? 'checked' : ''}></label>
      <h3>How to play</h3><p>Two matching sisters merge into the next one up. Keep every drop merging to build a chain, and fill the Jelly Party meter for double points, a Rainbow Jelly and a new skill. If anyone stays above the dashed line for too long, the round ends.</p><p>Rainbow Jelly merges with whoever she touches first. Sparkly slimes are worth triple.</p>
      <p class="mouse"><kbd>←</kbd> <kbd>→</kbd> aim, <kbd>Space</kbd> drop, <kbd>C</kbd> swap, <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> skills, <kbd>P</kbd> pause, <kbd>M</kbd> mute</p>
      <p>Progress is saved in this browser only. Daily scores you post appear publicly with the name you type.</p>${Game.state === 'title' ? '<button type="button" class="chip" data-do="askreset">Erase progress</button>' : ''}</div>`, true);
    const set = () => { s.music = +$('#vmusic').value; s.sfx = +$('#vsfx').value; s.shake = $('#vshake').checked; Sound.volume(s.music, s.sfx); Save.soon(); };
    for (const i of ['#vmusic', '#vsfx', '#vshake']) $(i).addEventListener('input', set); $('#vsfx').addEventListener('change', () => Sound.play('merge', 4, 1));
  }
  function scores() {
    const g = GIRLS[Game.dailyGuest()];
    open('scores', head('Daily jar') + '<div class="in"><div id="lbbox"></div></div>', true);
    Scores.boards($('#lbbox'), 'squish', `Only the daily jar is ranked. Everyone gets the same drops and today's guest, ${g.name}: ${g.perk[1](Game.DAILY_LV).toLowerCase()}. `);
  }
  function pause() { open('pause', `<div class="in center"><h2>Paused</h2><p>${num(Game.run.score)} points so far</p><div class="stackb"><button type="button" class="btn hot big" data-do="resume" data-focus>Back to the jar</button><button type="button" class="btn" data-do="settings">Options</button><button type="button" class="btn" data-do="home">Save and leave</button><button type="button" class="btn" data-do="quit">End this round</button></div></div>`, true); }
  function rescue() {
    open('rescue', `<div class="in center"><canvas id="rcv" width="340" height="420" style="width:150px;height:185px"></canvas><h2>The jar is overflowing!</h2><p>Send the smallest slimes home and keep your ${num(Game.run.score)} points? This works once per round. You have <span class="dew">${num(S().dew)}</span>.</p><div class="stackb"><button type="button" class="btn hot big" data-do="rescue:yes">Rescue for <span class="dew">60</span></button><button type="button" class="btn" data-do="rescue:no">Finish the round</button></div></div>`, true);
    live = [{ cv: $('#rcv'), tier: S().partner, o: { expr: 'worry', pose: 'worry' } }];
  }
  function result(run, dew, best, prev) {
    const gains = Object.entries(run.gain).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 4), done = Save.quests().filter(q => q.done).length, star = run.top, unseen = S().seen.findIndex((s, i) => i && !s);
    const chase = best ? (run.top < TOP ? `Next up: reach ${S().seen[run.top + 1] ? GIRLS[run.top + 1].name : 'a sister you have not met'}.` : 'You made the queen!') : `${num(prev - run.score)} points short of your best.`;
    open('result', `<div class="in"><div class="res"><canvas id="rcv" width="400" height="494"></canvas><div>${best ? '<span class="newbest">New best!</span>' : ''}<div class="total" id="total">0</div><ul class="earn"><li>Biggest sister: ${GIRLS[star].name}</li><li>Longest chain: ${run.bestChain || 0}</li><li>Earned <span class="dew">${dew}</span></li></ul></div></div>
      <div class="gains">${gains.map(([t, n]) => `<span><canvas width="76" height="76" data-icon="${t}"></canvas>+${n}</span>`).join('')}</div><p>${chase}${unseen > 0 && !best ? ` ${11 - S().seen.filter(Boolean).length} sisters left to meet.` : ''}</p>
      <div id="lbres" hidden></div><div class="stackb"><button type="button" class="btn hot big" data-do="play:${run.mode}" data-focus>One more round</button><div class="row" style="justify-content:center"><button type="button" class="btn" data-do="home">Home</button><button type="button" class="btn" data-do="quests2">Quests${done ? ` (${done} ready)` : ''}</button></div></div></div>`, true);
    dlg.querySelectorAll('[data-icon]').forEach(cv => Art.drawIcon(cv.getContext('2d'), +cv.dataset.icon, 38, 44, 24, { t: 1 }));
    if (run.mode === 'daily') { const inp = Scores.post($('#lbres'), { game: 'squish', date: run.date, ticket: run.ticket || run.ticketP, score: run.score, stats: { date: run.date, drops: run.drops, merges: run.merges } }); if (inp && !inp.value) inp.focus(); }
    live = [{ cv: $('#rcv'), tier: star, o: t => ({ expr: best ? 'happy' : t % 4 < .13 ? 'blink' : 'normal', pose: best ? 'cheer' : 'wave' }) }];
    const el = $('#total'), t0 = performance.now(); let beat = 0; const roll = n => { if (!el.isConnected) return; const k = Math.min(1, Math.max(0, n - t0) / 900), e = 1 - (1 - k) ** 3; el.textContent = num(run.score * e); if (k < 1) { if (++beat % 4 === 0) Sound.play('tally'); requestAnimationFrame(roll); } }; requestAnimationFrame(roll);
  }

  const act = {
    back, home() { close(); Game.home(); }, sisters() { who = S().partner; line = ''; lineT = 0; Sound.play('tap'); sisters(); }, rooms() { Sound.play('tap'); rooms(); }, scores() { Sound.play('tap'); scores(); }, quests() { Sound.play('tap'); quests(); }, settings() { Sound.play('tap'); settings(); },
    quests2() { close(); Game.home(); quests(); }, play(m) { Sound.play('skill'); Game.start(m); }, cont(m) { Sound.play('skill'); Game.start(m, S().runs[m]); }, resume() { close(); Game.pause(false); }, quit() { close(); Game.quit(); }, rescue(a) { close(); Game.rescue(a === 'yes'); }, skill(k) { Game.skill(k); if (document.activeElement) document.activeElement.blur(); },
    who(i) { who = +i; line = ''; lineT = 0; Sound.play('tap'); if (S().seen[who]) Sound.play('voice', who); sisters(); },
    pet() { if (!S().seen[who]) return; const g = GIRLS[who]; speak(g.lines[petN % g.lines.length]); },
    partner() { S().partner = who; Save.soon(); Sound.play('buy'); speak("Yay! Let's go together!"); sisters(); },
    snack(id) { const s = SNACKS.find(x => x.id === id); if (S().dew < s.cost) return; const was = heartLevel(S().love[who]); S().dew -= s.cost; S().love[who] += s.love; Save.soon(); Sound.play('buy'); const up = heartLevel(S().love[who]) > was; speak(up ? 'A whole new heart! I wrote about it in my diary.' : ['Yum! More?', 'For me? Really?', 'Best. Snack. Ever.'][petN % 3]); if (up) Sound.play('best'); sisters(); },
    outfit(id) { const o = OUTFITS.find(x => x.id === id), own = S().outfits.includes(id); if (!own) { if (S().dew < o.cost) { Sound.play('no'); speak(`${o.cost - S().dew} more dew and it is mine!`); return; } S().dew -= o.cost; S().outfits.push(id); } if (S().wear[who] === id) delete S().wear[who]; else { S().wear[who] = id; speak('How do I look?'); } Sound.play(own ? 'tap' : 'buy'); Save.soon(); sisters(); },
    room(id) { const r = ROOMS.find(x => x.id === id); if (!S().rooms.includes(id)) { if (S().dew < r.cost) { Sound.play('no'); toast(`You need ${r.cost - S().dew} more dew.`); return; } S().dew -= r.cost; S().rooms.push(id); Sound.play('buy'); } else Sound.play('tap'); S().room = id; Save.soon(); theme(); rooms(); },
    claim(id) { if (Save.claim(id)) { Sound.play('buy'); quests(); } },
    askreset() { open('reset', `<div class="in center"><h2>Erase everything?</h2><p>All dew, hearts, outfits, rooms and best scores will be gone. This cannot be undone.</p><div class="stackb"><button type="button" class="btn hot" data-do="back" data-focus>Keep my progress</button><button type="button" class="btn" data-do="reset">Erase it all</button></div></div>`, true); },
    reset() { Save.reset(); Sound.volume(S().set.music, S().set.sfx); theme(); close(); home(); }
  };
  function key(k, e) {
    if (k === 'm' && !e.repeat) { const s = S().set, off = s.music > 0 || s.sfx > 0; if (off) { s.was = [s.music, s.sfx]; s.music = s.sfx = 0; } else [s.music, s.sfx] = s.was || [.6, .8]; Sound.volume(s.music, s.sfx); Save.soon(); toast(off ? 'Muted' : 'Sound on'); if (kind === 'settings') settings(); return true; }
    if (dlg.open) { if (k === 'p' && kind === 'pause') { act.resume(); return true; } return true; }
    if (k === 'escape' || k === 'p') { if (Game.cancel()) return true; Game.pause(true); return true; }
    return false;
  }
  return { boot, place, enter, teach, skills, next, party, say, bubble, banner, toast, tick, home, pause, rescue, result, key };
})();
