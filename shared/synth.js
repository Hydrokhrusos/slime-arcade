'use strict';
/* The audio engine both games play through: a compressed master with music and effects buses, a 16th-note music
   scheduler, tone and noise voices and the sisters' "puni!" voice. Each game brings its own song and effects:

     const Sound = Synth({ bpm, musicLevel, gaps }, kit => ({ beat(step, time) { ... }, sounds: { name(...args) { ... } } }));

   kit: tone(bus, type, freq, time, dur, gain, opts), noise(bus, time, dur, gain, filterType, freq, q),
        puni(time, freq, opts), hz(midiNote), now(), and the bus names mus and sfx.
   gaps: the shortest time between two plays of one sound, by name. tap and no are built in; a game can override them. */
const Synth = (opt, build) => {
  let ac, master, noiseBuf, next = 0, step = 0, vol = { music: .6, sfx: .8 };
  const bus = {}, last = {}, gaps = opt.gaps || {}, level = opt.musicLevel ?? .5, S16 = 60 / opt.bpm / 4;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12), now = () => ac.currentTime;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => { }); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { ac = new A(); } catch { return; }
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(ac.destination);
    master = ac.createGain(); master.connect(comp); bus.mus = ac.createGain(); bus.sfx = ac.createGain(); bus.mus.connect(master); bus.sfx.connect(master); apply();
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    next = ac.currentTime + .1; setInterval(tick, 60);
  }
  function apply() { if (!ac) return; bus.mus.gain.value = vol.music * vol.music * level; bus.sfx.gain.value = vol.sfx * vol.sfx; }
  function tone(out, type, f, t, dur, g, o = {}) {
    const a = ac.createOscillator(), e = ac.createGain(); a.type = type; a.frequency.setValueAtTime(f, t);
    if (o.to) a.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || dur));
    e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g, t + (o.att || .006)); e.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let h = e; if (o.lp) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = o.lp; l.Q.value = o.q || .7; e.connect(l); h = l; }
    a.connect(e); h.connect(bus[out]); a.start(t); a.stop(t + dur + .03);
  }
  function noise(out, t, dur, g, type, f, q = 1) {
    const a = ac.createBufferSource(), e = ac.createGain(), l = ac.createBiquadFilter(); a.buffer = noiseBuf; l.type = type; l.frequency.value = f; l.Q.value = q;
    e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0001, t + dur); a.connect(l); l.connect(e); e.connect(bus[out]); a.start(t, Math.random() * .5, dur + .02);
  }
  function puni(t, f, { gap = .09, up = 1.1, gain = .16 } = {}) {   // two formants and a glide
    for (let i = 0; i < 2; i++) {
      const q = t + i * gap, b = f * (i ? 1.26 : 1), o = ac.createOscillator(), e = ac.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(b * .92, q); o.frequency.linearRampToValueAtTime(b * up, q + .07);
      e.gain.setValueAtTime(.0001, q); e.gain.linearRampToValueAtTime(gain, q + .015); e.gain.exponentialRampToValueAtTime(.0001, q + .1);
      for (const [ff, g] of i ? [[380, 1], [2700, .7]] : [[420, 1], [980, .6]]) { const l = ac.createBiquadFilter(), z = ac.createGain(); l.type = 'bandpass'; l.frequency.value = ff * 1.25; l.Q.value = 5; z.gain.value = g; o.connect(l); l.connect(z); z.connect(e); }
      e.connect(bus.sfx); o.start(q); o.stop(q + .13);
    }
  }
  const { beat, sounds } = build({ tone, noise, puni, hz, now, mus: 'mus', sfx: 'sfx' });
  function tick() {
    if (!ac || ac.state !== 'running') return;
    if (next < ac.currentTime - .3) next = ac.currentTime + .05;      // tab was asleep
    while (next < ac.currentTime + .16) { if (vol.music > 0) beat(step, next); step = (step + 1) % 256; next += S16; }
  }
  const P = {
    tap() { const t = now(); tone('sfx', 'sine', 700, t, .07, .16, { to: 1050 }); },
    no() { const t = now(); tone('sfx', 'triangle', 240, t, .12, .2); tone('sfx', 'triangle', 190, t + .1, .16, .2); },
    ...sounds
  };
  function play(n, ...a) { if (!ac || ac.state !== 'running' || vol.sfx <= 0) return; const t = ac.currentTime, gap = gaps[n] || 0; if (gap && t - (last[n] || 0) < gap) return; last[n] = t; P[n](...a); }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend().catch(() => { }) : ac.resume().catch(() => { }); });
  return { init, play, names: Object.keys(P), get ac() { return ac; }, get master() { return master; }, volume(m, s) { vol = { music: m, sfx: s }; apply(); } };
};
