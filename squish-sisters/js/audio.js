'use strict';
/* Squish Sisters' song and sound effects, played through the shared synth (shared/synth.js).
   A looping J-pop-ish tune, and merges that play in key with it. */
const Sound = (() => {
  let fever = false, calm = true;
  // Royal-road progression: IV  V  iii  vi  in C
  const CH = [[53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [60, 64, 67, 71], [60, 64, 67, 72]];
  const BASS = [41, 43, 40, 45, 41, 43, 36, 48];
  const MEL = [
    [76, , , 79, , , 77, , 76, , 72, , 74, , , ,], [74, , , 77, , , 76, , 74, , 71, , 67, , , ,], [71, , 74, , 76, , 79, , 78, , 76, , 74, , 71, ,], [72, , , , 76, , 72, , 69, , , , , , , ,],
    [81, , , 79, , , 77, , 76, , 77, , 79, , , ,], [83, , , 81, , , 79, , 77, , 79, , 74, , , ,], [84, , , , 83, , 79, , 76, , 79, , 72, , , ,], [72, , 74, , 76, , 79, , 84, , , , , , , ,]];
  const PENTA = [60, 62, 64, 67, 69];
  const S = Synth({ bpm: 124, musicLevel: .55, gaps: { plop: .045, voice: .09 } }, ({ tone, noise, puni, hz, now, mus, sfx }) => ({
    beat(s, t) {
      const bar = (s >> 4) % 8, i = s & 15, c = CH[bar], second = s >= 128;
      if (i % 8 === 0) tone(mus, 'triangle', hz(BASS[bar]), t, .34, .5); if (i === 6 || i === 14) tone(mus, 'triangle', hz(BASS[bar] + 12), t, .16, .32);
      if (i === 0) for (const n of c) tone(mus, 'sine', hz(n), t, 1.7, .075, { att: .12 });
      if (i % 4 === 2) for (const n of c) tone(mus, 'triangle', hz(n + 12), t, .11, .05);
      const m = MEL[bar][i]; if (m && (second || fever || !calm)) { tone(mus, 'square', hz(m), t, .26, .055, { lp: 2400 }); tone(mus, 'sine', hz(m + 12), t, .4, .07); }
      else if (m && i % 4 === 0) tone(mus, 'sine', hz(m), t, .5, .1);
      if (!calm || fever) { if (i % 8 === 0 || (fever && i % 4 === 0)) tone(mus, 'sine', 130, t, .17, .55, { to: 42 }); if (i % 8 === 4) { noise(mus, t, .13, .2, 'bandpass', 1900, .8); } if (i % 2 === 0) noise(mus, t, .035, i % 4 === 2 ? .12 : .05, 'highpass', 8200); }
      if (fever) tone(mus, 'square', hz(c[(i * 3) % 4] + 24), t, .09, .032, { lp: 4200 });
    },
    sounds: {
      drop() { const t = now(); tone(sfx, 'sine', 420, t, .14, .22, { to: 190 }); },
      plop(v, r) { const t = now(), f = 620 * Math.pow(20 / Math.max(18, r), .62); tone(sfx, 'sine', f * .8, t, .1, Math.min(.16, v * .00016), { to: f * 1.5 }); },
      merge(tier, chain) {
        const t = now(), n = PENTA[(tier + chain * 1) % 5] + 12 * Math.min(2, Math.floor((tier + chain) / 5));
        const base = 200 * Math.pow(.88, tier); tone(sfx, 'sine', base * .9, t, .16, .42, { to: base * 2.5, glide: .1 }); noise(sfx, t, .07, .1, 'bandpass', 1400 - tier * 70, 2);
        tone(sfx, 'triangle', hz(n + 12), t + .03, .34, .24); tone(sfx, 'sine', hz(n + 24), t + .03, .42, .11);
        if (chain > 1) { tone(sfx, 'triangle', hz(n + 16), t + .09, .32, .17); if (chain > 3) tone(sfx, 'triangle', hz(n + 19), t + .15, .34, .16); }
        if (tier >= 8) [0, 4, 7, 12, 16].forEach((k, i) => tone(sfx, 'triangle', hz(72 + k), t + .08 + i * .06, .6, .16));
      },
      voice(tier) { puni(now() + .04, 760 - tier * 34, { gap: .095, up: 1.08, gain: .2 }); },
      talk(tier) { const t = now(), f = 640 - tier * 26; for (let i = 0; i < 5; i++) tone(sfx, 'triangle', f * (1 + Math.random() * .3), t + i * .065, .06, .12, { lp: 2600 }); },
      fever() { const t = now();[60, 64, 67, 72, 76, 79, 84].forEach((n, i) => { tone(sfx, 'square', hz(n), t + i * .05, .3, .1, { lp: 3600 }); tone(sfx, 'sine', hz(n + 12), t + i * .05, .4, .12); }); noise(sfx, t, .7, .13, 'highpass', 5000); },
      skill() { const t = now(); tone(sfx, 'sine', 500, t, .25, .25, { to: 1300 }); tone(sfx, 'triangle', 760, t + .08, .3, .15, { to: 1900 }); },
      pop() { const t = now(); tone(sfx, 'sine', 880, t, .09, .35, { to: 210 }); noise(sfx, t, .09, .22, 'highpass', 2600); },
      buy() { const t = now();[76, 83, 88].forEach((n, i) => tone(sfx, 'triangle', hz(n), t + i * .07, .3, .2)); },
      warn() { const t = now(); tone(sfx, 'triangle', 620, t, .1, .13); },
      over() { const t = now();[76, 74, 71, 67, 64].forEach((n, i) => tone(sfx, 'triangle', hz(n), t + i * .15, .4, .22)); },
      best() { const t = now();[72, 76, 79, 84, 79, 84, 88].forEach((n, i) => { tone(sfx, 'square', hz(n), t + i * .09, .24, .09, { lp: 3800 }); tone(sfx, 'triangle', hz(n), t + i * .09, .34, .18); }); },
      tally() { const t = now(); tone(sfx, 'triangle', 1150, t, .04, .09); }
    }
  }));
  return Object.defineProperties(S, { fever: { set(v) { fever = v; } }, calm: { set(v) { calm = v; } } });
})();
