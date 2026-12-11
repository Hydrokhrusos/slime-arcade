'use strict';
/* Critters, power bubbles and the picnic blanket. Everything is drawn around (0,0) at radius r. */
const Look = (() => {
  const { el, hex, mix, star, heart, TAU } = Art;
  const fs = (c, f, s, w) => { if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
  const PUFF = [['#ffd6e4', '#ff8fb4', '#b4406a'], ['#fff1c9', '#ffcf6b', '#a8701a'], ['#d8f8e8', '#7fe0b4', '#2c8a62'], ['#e8ddff', '#b49cff', '#5d3fb0'], ['#d9f1ff', '#86ccff', '#2d74b0']];
  const INK = '#3c2343';

  function face(c, r, mood, look, ink = INK) {
    const lx = (look ? look[0] : 0) * r * .12, ly = (look ? look[1] : 0) * r * .1;
    c.save(); c.translate(lx, ly);
    c.fillStyle = 'rgba(255,90,130,.45)'; el(c, -r * .52, r * .2, r * .17, r * .1); c.fill(); el(c, r * .52, r * .2, r * .17, r * .1); c.fill();
    c.lineCap = 'round';
    if (mood === 'sleep') { for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * .3, -r * .02, r * .13, .2, Math.PI - .2); fs(c, 0, ink, r * .08); } }
    else if (mood === 'happy') { for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * .3, r * .04, r * .13, Math.PI + .3, -.3); fs(c, 0, ink, r * .09); } }
    else if (mood === 'dizzy') { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * .3 - r * .1, -r * .12); c.lineTo(s * r * .3 + r * .1, r * .08); c.moveTo(s * r * .3 + r * .1, -r * .12); c.lineTo(s * r * .3 - r * .1, r * .08); fs(c, 0, ink, r * .08); } }
    else { for (const s of [-1, 1]) { el(c, s * r * .3, -r * .03, r * .12, r * .16); fs(c, ink); el(c, s * r * .3 - r * .04, -r * .09, r * .045, r * .06); fs(c, '#fff'); } }
    c.beginPath();
    if (mood === 'scared' || mood === 'dizzy') { el(c, 0, r * .3, r * .08, r * .1); fs(c, ink); }
    else { c.moveTo(-r * .1, r * .22); c.quadraticCurveTo(-r * .05, r * .32, 0, r * .24); c.quadraticCurveTo(r * .05, r * .32, r * .1, r * .22); fs(c, 0, ink, r * .065); }
    c.restore();
  }
  function grumpFace(c, r, look, ink) {
    const lx = (look ? look[0] : 0) * r * .14, ly = (look ? look[1] : 0) * r * .1;
    c.save(); c.translate(lx, ly); c.lineCap = 'round';
    for (const s of [-1, 1]) {
      el(c, s * r * .3, r * .02, r * .15, r * .15); fs(c, '#fff', ink, r * .05); el(c, s * r * .28 + lx * .3, r * .06, r * .07, r * .08); fs(c, ink);
      c.beginPath(); c.moveTo(s * r * .52, -r * .3); c.lineTo(s * r * .12, -r * .12); fs(c, 0, ink, r * .1);
    }
    c.beginPath(); c.moveTo(-r * .16, r * .38); c.quadraticCurveTo(0, r * .26, r * .16, r * .38); fs(c, 0, ink, r * .08);
    c.restore();
  }

  function puff(c, r, k, t, s) {
    const p = PUFF[s.hue % PUFF.length], n = 11, w = s.squash || 0;
    c.save(); c.scale(1 + w, 1 - w);
    el(c, -r * .42, r * .9, r * .26, r * .14); fs(c, p[1], p[2], r * .07); el(c, r * .42, r * .9, r * .26, r * .14); fs(c, p[1], p[2], r * .07);
    c.beginPath();
    for (let i = 0; i <= n; i++) { const a = i / n * TAU + s.seed, b = (i + .5) / n * TAU + s.seed; const q = r * (1.08 + .05 * Math.sin(t * 3 + i)); if (!i) c.moveTo(Math.cos(a) * r * .94, Math.sin(a) * r * .94); c.quadraticCurveTo(Math.cos(b) * q * 1.08, Math.sin(b) * q * 1.08, Math.cos(a + TAU / n) * r * .94, Math.sin(a + TAU / n) * r * .94); }
    const g = c.createRadialGradient(-r * .3, -r * .4, r * .1, 0, 0, r * 1.15); g.addColorStop(0, '#fff'); g.addColorStop(.45, p[0]); g.addColorStop(1, p[1]);
    fs(c, g, p[2], r * .1);
    if (k === 'chonk') { c.fillStyle = 'rgba(255,255,255,.7)'; el(c, -r * .4, -r * .5, r * .22, r * .1, -.6); c.fill(); }
    face(c, r, s.mood, s.look);
    if (s.hp > 1) { c.fillStyle = hex(p[2], .8); c.font = `${r * .5}px "Mochiy Pop One", sans-serif`; c.textAlign = 'center'; c.fillText('z', r * .8, -r * .8 - Math.sin(t * 2) * r * .1); }
    c.restore();
  }
  function hopper(c, r, t, s) {
    const p = PUFF[s.hue % PUFF.length], w = s.squash || 0;
    c.save(); c.scale(1 + w, 1 - w);
    for (const sx of [-1, 1]) { c.save(); c.translate(sx * r * .38, -r * .7); c.rotate(sx * (.25 + Math.sin(t * 4 + sx) * .08)); el(c, 0, -r * .45, r * .22, r * .6); fs(c, p[0], p[2], r * .09); el(c, 0, -r * .42, r * .1, r * .38); fs(c, p[1]); c.restore(); }
    el(c, 0, 0, r * 1.12, r * .95);
    const g = c.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(.4, p[0]); g.addColorStop(1, p[1]); fs(c, g, p[2], r * .1);
    c.fillStyle = 'rgba(255,255,255,.8)'; el(c, -r * .5, -r * .5, r * .22, r * .1, -.5); c.fill();
    face(c, r, s.mood, s.look);
    c.restore();
  }
  function glim(c, r, t, s) {
    c.save();
    const glow = c.createRadialGradient(0, 0, r * .4, 0, 0, r * 2.4); glow.addColorStop(0, 'rgba(255,240,150,.7)'); glow.addColorStop(1, 'rgba(255,240,150,0)'); c.fillStyle = glow; c.fillRect(-r * 2.4, -r * 2.4, r * 4.8, r * 4.8);
    c.rotate(Math.sin(t * 3) * .3); star(c, 0, 0, r * 1.35, .55); c.lineJoin = 'round';
    const g = c.createRadialGradient(-r * .3, -r * .3, 0, 0, 0, r * 1.4); g.addColorStop(0, '#fffbe0'); g.addColorStop(.5, '#ffe066'); g.addColorStop(1, '#ffb52e'); fs(c, g, '#a86410', r * .12);
    face(c, r * .85, s.mood === 'scared' ? 'scared' : 'happy', s.look, '#7a3e00');
    c.restore();
  }
  function fizz(c, r, t, s) {
    const q = 1 + Math.sin(t * 6) * .05; c.save(); c.scale(q, 1 / q);
    el(c, 0, 0, r * 1.1, r * 1.1); const g = c.createRadialGradient(-r * .3, -r * .4, r * .1, 0, 0, r * 1.2); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.5, 'rgba(150,230,255,.75)'); g.addColorStop(1, 'rgba(70,170,240,.85)'); fs(c, g, '#1d6aa8', r * .1);
    c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 6; i++) { const u = (t * .6 + i / 6) % 1; el(c, Math.sin(i * 2.7) * r * .55, r * (.9 - u * 1.8), r * .08 * (1 + i % 3 * .4), r * .08 * (1 + i % 3 * .4)); c.fill(); }
    c.restore();
    el(c, 0, r * .45, r * .3, r * .3); fs(c, 'rgba(255,255,255,.4)', 'rgba(29,106,168,.6)', r * .06);
    face(c, r * .9, s.mood === 'scared' ? 'scared' : 'normal', s.look, '#123f6b');
    c.fillStyle = 'rgba(255,255,255,.9)'; el(c, -r * .45, -r * .6, r * .25, r * .1, -.6); c.fill();
    c.restore();
  }
  const BURR = { burr: ['#c58a5a', '#7a4426', '#3d1e10'], roller: ['#e07aa8', '#9b2f63', '#4a0f2c'], grump: ['#a08ae0', '#5a3fa8', '#24164f'] };
  function burr(c, r, k, t, s) {
    const p = BURR[k], n = k === 'grump' ? 14 : 11, rot = s.spin || 0;
    c.save();
    c.beginPath();
    for (let i = 0; i < n; i++) { const a = rot + i / n * TAU, b = rot + (i + .5) / n * TAU; c.lineTo(Math.cos(a) * r * .86, Math.sin(a) * r * .86); c.lineTo(Math.cos(b) * r * 1.42, Math.sin(b) * r * 1.42); }
    c.closePath(); c.lineJoin = 'round'; fs(c, mix(p[0], '#ffffff', .2), p[2], r * .1);
    el(c, 0, 0, r, r); const g = c.createRadialGradient(-r * .3, -r * .4, r * .1, 0, 0, r * 1.1); g.addColorStop(0, mix(p[0], '#ffffff', .5)); g.addColorStop(.6, p[0]); g.addColorStop(1, p[1]); fs(c, g, p[2], r * .1);
    c.fillStyle = 'rgba(255,255,255,.55)'; el(c, -r * .4, -r * .5, r * .22, r * .1, -.6); c.fill();
    grumpFace(c, r * .9, s.look, p[2]);
    c.restore();
  }
  function critter(c, k, x, y, r, t, s) {
    c.save(); c.translate(x, y); if (s.scale != null) c.scale(s.scale, s.scale);
    // shadow
    c.fillStyle = 'rgba(60,30,70,.16)'; el(c, 0, r * 1.05, r * .9, r * .28); c.fill();
    if (k === 'puff' || k === 'chonk') puff(c, r, k, t, s);
    else if (k === 'hopper') { c.translate(0, -(s.hop || 0) * r * 1.2); hopper(c, r, t, s); }
    else if (k === 'glim') glim(c, r, t, s);
    else if (k === 'fizz') fizz(c, r, t, s);
    else burr(c, r, k, t, s);
    c.restore();
  }

  function power(c, k, x, y, r, t) {
    c.save(); c.translate(x, y + Math.sin(t * 2.5) * 3);
    el(c, 0, 0, r, r); const g = c.createRadialGradient(-r * .3, -r * .4, r * .1, 0, 0, r * 1.1); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,220,250,.5)'); fs(c, g, '#7a3a8a', r * .09);
    c.lineJoin = c.lineCap = 'round';
    if (k === 'heart') { heart(c, 0, r * .02, r * .55); fs(c, '#ff5f8c', '#8a1d44', r * .08); }
    else if (k === 'clock') { el(c, 0, 0, r * .52, r * .52); fs(c, '#fff8d8', '#6b4a12', r * .08); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r * .34); c.moveTo(0, 0); c.lineTo(r * .24, r * .1); fs(c, 0, '#6b4a12', r * .08); }
    else if (k === 'taffy') { c.rotate(-.6); c.beginPath(); c.roundRect(-r * .42, -r * .2, r * .84, r * .4, r * .2); fs(c, '#ff9fd0', '#8a1d5c', r * .08); c.beginPath(); c.moveTo(-r * .42, 0); c.lineTo(-r * .66, -r * .22); c.lineTo(-r * .66, r * .22); c.closePath(); c.moveTo(r * .42, 0); c.lineTo(r * .66, -r * .22); c.lineTo(r * .66, r * .22); c.closePath(); fs(c, '#ffd0ea', '#8a1d5c', r * .07); }
    else { c.beginPath(); c.moveTo(0, -r * .55); c.lineTo(r * .45, -r * .35); c.quadraticCurveTo(r * .45, r * .3, 0, r * .55); c.quadraticCurveTo(-r * .45, r * .3, -r * .45, -r * .35); c.closePath(); fs(c, '#8fe6ff', '#1d5a8a', r * .08); }
    c.fillStyle = 'rgba(255,255,255,.9)'; el(c, -r * .45, -r * .55, r * .22, r * .09, -.7); c.fill();
    c.restore();
  }

  /* The picnic blanket, drawn once per resize on the background canvas. */
  function blanket(c, W, H, A, s, night) {
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, night ? '#3a3f8f' : '#bdf2d6'); sky.addColorStop(1, night ? '#1f2463' : '#8fdcb4'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    // grass tufts and flowers outside the blanket
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 160; i++) {
      const x = rnd() * W, y = rnd() * H, q = (6 + rnd() * 8) * s;
      if (x > A.x - 10 && x < A.x + A.w + 10 && y > A.y - 10 && y < A.y + A.h + 10) continue;
      if (rnd() < .3) { c.fillStyle = ['#fff', '#ffd1e0', '#fff3a8', '#d9ccff'][i % 4]; for (let k = 0; k < 5; k++) { el(c, x + Math.cos(k * TAU / 5) * q * .45, y + Math.sin(k * TAU / 5) * q * .45, q * .35, q * .35); c.fill(); } c.fillStyle = '#ffc63d'; el(c, x, y, q * .25, q * .25); c.fill(); }
      else { c.strokeStyle = night ? 'rgba(160,170,255,.35)' : 'rgba(40,140,90,.35)'; c.lineWidth = 2 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - q * .4, y); c.lineTo(x - q * .6, y - q); c.moveTo(x, y); c.lineTo(x, y - q * 1.2); c.moveTo(x + q * .4, y); c.lineTo(x + q * .6, y - q); c.stroke(); }
    }
    const R = 26 * s;
    c.save(); c.shadowColor = 'rgba(40,40,80,.25)'; c.shadowBlur = 24 * s; c.shadowOffsetY = 8 * s;
    c.beginPath(); c.roundRect(A.x, A.y, A.w, A.h, R); c.fillStyle = night ? '#e9e4ff' : '#fff8f6'; c.fill(); c.restore();
    c.save(); c.beginPath(); c.roundRect(A.x, A.y, A.w, A.h, R); c.clip();
    const cell = 46 * s; c.fillStyle = night ? 'rgba(120,110,220,.13)' : 'rgba(255,120,160,.12)';
    for (let x = A.x; x < A.x + A.w; x += cell * 2) c.fillRect(x, A.y, cell, A.h);
    for (let y = A.y; y < A.y + A.h; y += cell * 2) c.fillRect(A.x, y, A.w, cell);
    const v = c.createRadialGradient(A.x + A.w / 2, A.y + A.h / 2, Math.min(A.w, A.h) * .3, A.x + A.w / 2, A.y + A.h / 2, Math.max(A.w, A.h) * .75);
    v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(255,200,220,.25)'); c.fillStyle = v; c.fillRect(A.x, A.y, A.w, A.h);
    c.restore();
    c.beginPath(); c.roundRect(A.x + 9 * s, A.y + 9 * s, A.w - 18 * s, A.h - 18 * s, R * .7); c.setLineDash([8 * s, 7 * s]); c.strokeStyle = night ? 'rgba(90,80,190,.4)' : 'rgba(230,90,130,.42)'; c.lineWidth = 2.5 * s; c.stroke(); c.setLineDash([]);
    c.beginPath(); c.roundRect(A.x, A.y, A.w, A.h, R); c.strokeStyle = '#3c2343'; c.lineWidth = 4 * s; c.stroke();
  }
  return { critter, power, blanket, PUFF };
})();
