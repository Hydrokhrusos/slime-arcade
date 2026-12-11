'use strict';
/* Loop de Goo's song and sound effects, played through the shared synth (shared/synth.js).
   Hugs play rising notes in key with the tune, one per critter in the loop. */
const Sound = (() => {
  let rush = false, playing = false;
  // I  V  vi  IV  in D, twice, the second time ending on a lift
  const CH = [[62, 66, 69], [57, 61, 64, 69], [59, 62, 66], [55, 59, 62, 67], [62, 66, 69], [57, 61, 64, 69], [59, 62, 66, 71], [57, 61, 64, 67]];
  const BASS = [38, 45, 47, 43, 38, 45, 47, 45];
  const MEL = [
    [78, , 81, , 78, , 76, , 74, , , , 76, , 78, ,], [76, , , , 73, , 76, , 81, , , , 80, , 81, ,], [83, , , 81, , , 78, , 81, , 78, , 74, , , ,], [79, , 78, , 76, , 74, , 76, , , , , , , ,],
    [74, , 78, , 81, , 86, , 85, , 83, , 81, , , ,], [81, , 79, , 78, , 76, , 73, , 76, , 81, , , ,], [83, , 85, , 86, , 83, , 81, , 78, , 83, , , ,], [81, , , , 85, , , , 88, , , , , , , ,]];
  const SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93, 95];   // D major pentatonic
  const S = Synth({ bpm: 132, musicLevel: .5, gaps: { cut: .08, voice: .3, spawn: .12 } }, ({ tone, noise, puni, hz, now, mus, sfx }) => ({
    beat(s, t) {
      const bar = (s >> 4) % 8, i = s & 15, c = CH[bar];
      if (i % 4 === 0) tone(mus, 'triangle', hz(BASS[bar] + (i === 8 ? 12 : 0)), t, .22, .45);
      if (i === 0) for (const n of c) tone(mus, 'sine', hz(n), t, 1.8, .065, { att: .1 });
      if (i % 4 === 2) for (const n of c) tone(mus, 'triangle', hz(n + 12), t, .09, .045);
      const m = MEL[bar][i];
      if (m && (playing || i % 4 === 0)) { tone(mus, 'square', hz(m), t, .22, playing ? .05 : .03, { lp: 2600 }); tone(mus, 'sine', hz(m + 12), t, .35, .06); }
      if (playing) {
        if (i % 4 === 0) tone(mus, 'sine', 140, t, .16, .5, { to: 44 });
        if (i % 8 === 4) noise(mus, t, .12, .18, 'bandpass', 2000, .8);
        if (i % 2 === 0) noise(mus, t, .03, i % 4 === 2 ? .11 : .045, 'highpass', 8500);
      }
      if (rush) { tone(mus, 'square', hz(c[i % c.length] + 24), t, .08, .03, { lp: 4500 }); if (i % 2 === 1) noise(mus, t, .03, .07, 'highpass', 9000); }
    },
    sounds: {
      hug(n, i) {                                   // i: which critter in the loop, n: how many
        const t = now() + i * Math.max(.035, .09 - n * .004), m = SCALE[Math.min(SCALE.length - 1, i)];
        tone(sfx, 'triangle', hz(m + 12), t, .22, .2); tone(sfx, 'sine', hz(m + 24), t, .3, .08);
        tone(sfx, 'sine', 300 + i * 40, t, .09, .18, { to: 900 + i * 60 });
      },
      close(n) { const t = now(); tone(sfx, 'sine', 260, t, .16, .3, { to: 620 }); noise(sfx, t, .1, .12, 'bandpass', 1500, 2); if (n >= 5) [0, 4, 7, 12].forEach((k, i) => tone(sfx, 'square', hz(74 + k + (n >= 9 ? 5 : 0)), t + .25 + i * .06, .3, .06, { lp: 3200 })); },
      whiff() { const t = now(); tone(sfx, 'sine', 420, t, .12, .12, { to: 300 }); },
      burst() { const t = now(); noise(sfx, t, .25, .3, 'highpass', 1800); tone(sfx, 'triangle', 400, t, .3, .22, { to: 120 }); tone(sfx, 'triangle', 330, t + .14, .25, .15, { to: 150 }); },
      cut() { const t = now(); noise(sfx, t, .06, .3, 'highpass', 4200); tone(sfx, 'square', 900, t, .05, .06, { to: 400, lp: 3000 }); },
      hurt() { const t = now(); tone(sfx, 'sawtooth', 300, t, .3, .2, { to: 90, lp: 1400 }); noise(sfx, t, .2, .25, 'bandpass', 700, 1); },
      voice(k) { puni(now() + .03, 820 - k * 30); },
      fizz() { const t = now(); noise(sfx, t, .5, .32, 'bandpass', 3000, .6); tone(sfx, 'sine', 180, t, .35, .45, { to: 50 }); for (let i = 0; i < 8; i++) tone(sfx, 'sine', 900 + Math.random() * 1400, t + .05 + i * .035, .05, .06); },
      glim() { const t = now();[86, 90, 93, 98].forEach((n, i) => tone(sfx, 'triangle', hz(n), t + i * .05, .3, .1)); },
      power() { const t = now(); tone(sfx, 'sine', 500, t, .25, .25, { to: 1300 }); tone(sfx, 'triangle', 760, t + .08, .3, .15, { to: 1900 }); },
      rush() { const t = now();[62, 66, 69, 74, 78, 81, 86].forEach((n, i) => { tone(sfx, 'square', hz(n), t + i * .05, .3, .09, { lp: 3600 }); tone(sfx, 'sine', hz(n + 12), t + i * .05, .4, .11); }); noise(sfx, t, .7, .12, 'highpass', 5000); },
      level() { const t = now();[74, 78, 81, 86].forEach((n, i) => tone(sfx, 'triangle', hz(n), t + i * .08, .3, .16)); },
      spawn() { const t = now(); tone(sfx, 'sine', 1200, t, .05, .03, { to: 1600 }); },
      buy() { const t = now();[78, 85, 90].forEach((n, i) => tone(sfx, 'triangle', hz(n), t + i * .07, .3, .2)); },
      mission() { const t = now();[81, 86, 90, 93].forEach((n, i) => { tone(sfx, 'triangle', hz(n), t + i * .07, .3, .16); }); },
      over() { const t = now();[78, 76, 73, 69, 66].forEach((n, i) => tone(sfx, 'triangle', hz(n), t + i * .15, .4, .2)); },
      best() { const t = now();[74, 78, 81, 86, 81, 86, 90].forEach((n, i) => { tone(sfx, 'square', hz(n), t + i * .09, .24, .08, { lp: 3800 }); tone(sfx, 'triangle', hz(n), t + i * .09, .34, .17); }); },
      tally() { const t = now(); tone(sfx, 'triangle', 1150, t, .04, .08); }
    }
  }));
  return Object.defineProperties(S, { rush: { set(v) { rush = v; } }, playing: { set(v) { playing = v; } } });
})();
