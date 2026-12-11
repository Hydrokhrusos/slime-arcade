'use strict';
/* Daily high scores, shared by both games. Talks to the score Worker in ../worker (see worker/README.md).
   Only daily runs are ranked. A run asks for a ticket when it starts and can post once, with a name, when it ends. */
const Scores = (() => {
  // The deployed Worker's address, e.g. 'https://slime-arcade-scores.you.workers.dev'. Left empty, boards stay hidden online.
  const PROD = 'https://slime-arcade-scores.hydrokhrusos.workers.dev';
  const API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://127.0.0.1:8787' : PROD;
  const NAME_MAX = 15;
  const num = n => Math.round(n).toLocaleString('en');
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { } return null; };
  const clean = s => [...String(s || '').normalize('NFC').toUpperCase().replace(/[^\p{L}\p{N} .\-_'!?]/gu, '').replace(/\s+/g, ' ').trimStart()].slice(0, NAME_MAX).join('');

  function player() {
    let id = store('slime-arcade-player');
    if (!/^[a-f0-9]{32}$/.test(id || '')) { id = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); store('slime-arcade-player', id); }
    return id;
  }
  async function call(path, body) {
    const r = await fetch(API + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
    const o = await r.json().catch(() => ({}));
    if (!r.ok && !o.error) o.error = 'server';
    return o;
  }

  // At the start of a daily run. Resolves to { token } or { why }; never rejects.
  function begin(game, date) {
    if (!API) return Promise.resolve({ why: 'off' });
    return new Promise(done => {
      let tries = 0;
      const go = () => call('/run', { game, player: player() })
        .then(o => done(o.token ? (o.day === date ? { token: o.token } : { why: 'clock' }) : { why: o.error || 'server' }))
        .catch(() => ++tries < 3 ? setTimeout(go, 3000) : done({ why: 'offline' }));
      go();
    });
  }

  const WHY = {
    offline: 'This run started while the scoreboard was out of reach, so it can\'t be posted.',
    clock: 'Your device\'s date doesn\'t match today\'s date (in UTC), so this run can\'t be posted.',
    posted: 'This run is already on the board.',
    expired: 'This run is too old to post.',
    banned: 'This browser can no longer post scores.',
    name: 'Try a different name.',
    'slow-down': 'Too many tries. Wait a minute and post again.',
    day: 'This run belongs to another day\'s board.'
  };
  const why = e => WHY[e] || (/^(time|stats|score|token)$/.test(e) ? 'The scoreboard didn\'t accept this run.' : 'Can\'t reach the scoreboard right now.');

  function list(o) {
    const rows = o.top.map(r => `<li class="${r.me ? 'me' : ''}"><span>${r.rank}</span><b>${esc(r.name)}</b><span>${num(r.score)}</span></li>`);
    if (o.me && !o.top.some(r => r.me)) rows.push(`<li class="gap" aria-hidden="true">⋯</li><li class="me"><span>${o.me.rank}</span><b>${esc(o.me.name)}</b><span>${num(o.me.score)}</span></li>`);
    return rows.length ? `<ol class="lb-list">${rows.join('')}</ol>` : '<p class="lb-msg">No scores yet. Be the first!</p>';
  }

  /* The results-screen panel: name entry, then the board with this run on it.
     opts: { game, date, ticket ({token} | {why} | a promise of one), score, stats } */
  function post(el, opts) {
    if (!API) { el.hidden = true; return; }
    el.hidden = false; el.className = 'lb';
    const saved = store('slime-arcade-name') || '';
    el.innerHTML = `<h3>Today's board</h3><form class="lb-post"><label for="lbname">Your name</label><div class="lb-row"><input id="lbname" maxlength="${NAME_MAX}" autocomplete="nickname" spellcheck="false" enterkeyhint="send" value="${esc(saved)}" placeholder="TYPE YOUR NAME"><button class="btn hot" type="submit">Post</button></div><p class="lb-msg" aria-live="polite"></p></form>`;
    const form = el.querySelector('form'), input = form.querySelector('input'), msg = form.querySelector('.lb-msg'), btn = form.querySelector('button');
    input.addEventListener('input', () => { const p = input.selectionStart, v = clean(input.value); if (v !== input.value) { input.value = v; input.setSelectionRange(p, p); } });
    let busy = false;
    form.addEventListener('submit', async e => {
      e.preventDefault(); if (busy) return;
      const name = clean(input.value).trim(); if (!name) { msg.textContent = 'Type a name first.'; input.focus(); return; }
      busy = true; btn.disabled = true; msg.textContent = 'Posting…';
      const t = await opts.ticket;
      if (!t || !t.token) { msg.textContent = why(t && t.why); busy = false; return; }
      let o; try { o = await call('/score', { token: t.token, name, score: Math.round(opts.score), stats: opts.stats }); } catch { o = { error: 'offline-now' }; }
      busy = false; btn.disabled = false;
      if (o.error) { msg.textContent = why(o.error); if (o.error === 'posted' || o.error === 'banned') form.remove(); return; }
      store('slime-arcade-name', name);
      const head = o.improved ? `You're <b>#${o.rank}</b> of ${num(o.total)} today!` : `Your best today is still ${num(o.best)}, <b>#${o.rank}</b> of ${num(o.total)}.`;
      form.outerHTML = `<p class="lb-msg">${head}</p><div class="lb-top"></div>`;
      show(el.querySelector('.lb-top'), opts.game, opts.date, 10);
    });
    Promise.resolve(opts.ticket).then(t => { if (t && !t.token && t.why !== 'off' && form.isConnected) { msg.textContent = why(t.why); btn.disabled = true; input.disabled = true; } });
    return input;
  }

  // A board into el. day defaults to today (UTC).
  async function show(el, game, day, n = 20) {
    el.innerHTML = '<p class="lb-msg">Loading…</p>';
    try {
      const o = await call(`/board?game=${game}&n=${n}&player=${player()}${day ? '&day=' + day : ''}`);
      if (o.error) throw 0;
      el.innerHTML = list(o) + (o.total > o.top.length ? `<p class="lb-msg">${num(o.total)} players</p>` : '');
    } catch { el.innerHTML = `<p class="lb-msg">${why('')}</p>`; }
  }

  // The scoreboard dialog body: today's and yesterday's boards.
  function boards(el, game, note = '') {
    const d = new Date(), today = d.toISOString().slice(0, 10); d.setUTCDate(d.getUTCDate() - 1); const yday = d.toISOString().slice(0, 10);
    el.className = 'lb';
    el.innerHTML = API ? `<div class="lb-tabs" role="group" aria-label="Day"><button type="button" aria-pressed="true" data-day="${today}">Today</button><button type="button" aria-pressed="false" data-day="${yday}">Yesterday</button></div><div class="lb-top"></div><p class="lb-note">${note}Boards turn over at midnight UTC.</p>`
      : '<p class="lb-msg">The scoreboard isn\'t switched on for this copy of the game.</p>';
    if (!API) return;
    const top = el.querySelector('.lb-top'), tabs = [...el.querySelectorAll('[data-day]')];
    const pickDay = b => { tabs.forEach(x => x.setAttribute('aria-pressed', x === b)); show(top, game, b.dataset.day); };
    tabs.forEach(b => b.addEventListener('click', () => pickDay(b))); pickDay(tabs[0]);
  }

  return { on: !!API, begin, post, show, boards, player };
})();
