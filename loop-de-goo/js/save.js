'use strict';
/* Everything persists in localStorage under one key. */
const Save = (() => {
  const KEY = 'loop-de-goo-v1';
  const fresh = () => ({
    gum: 0, owned: ['pip'], sel: 'pip', outfits: [], outfit: null,
    best: 0, bests: {}, daily: { date: '', best: 0 },
    stats: { hugs: 0, loops: 0, chonks: 0, powers: 0, runs: 0, glims: 0, time: 0 },
    missions: [], seen: [], tut: 0,
    opts: { music: .6, sfx: .8, shake: true }
  });
  let d = fresh();
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && typeof s === 'object') { const f = fresh(); d = Object.assign(f, s); d.stats = Object.assign(f.stats, s.stats); d.opts = Object.assign(f.opts, s.opts); d.daily = Object.assign(f.daily, s.daily); }
    } catch { d = fresh(); }
    if (!d.owned.includes('pip')) d.owned.unshift('pip');
    if (!d.owned.includes(d.sel)) d.sel = 'pip';
    return d;
  }
  let pending = 0;
  function write() { clearTimeout(pending); pending = setTimeout(now, 120); }
  function now() { clearTimeout(pending); try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { } }
  function reset() { d = fresh(); now(); return d; }
  return { load, write, now, reset, get d() { return d; } };
})();
