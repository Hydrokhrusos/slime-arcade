'use strict';
/* Painted backdrops. Each room is drawn once per resize; only its drifting bits animate. */
const Rooms = (() => {
  const { el, lin, star, TAU } = Art;
  const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  function cloud(c, x, y, s, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, 30 * s, 0, TAU); c.arc(x + 34 * s, y - 16 * s, 36 * s, 0, TAU); c.arc(x + 74 * s, y - 4 * s, 30 * s, 0, TAU); c.arc(x + 100 * s, y + 8 * s, 20 * s, 0, TAU); c.rect(x - 10 * s, y, 112 * s, 28 * s); c.fill(); }
  function table(c, W, H, y, a, b, edge) { c.fillStyle = lin(c, 0, y, 0, H, a, b); c.fillRect(0, y, W, H - y); c.fillStyle = edge; c.fillRect(0, y, W, Math.max(5, H * .009)); }
  const D = {
    ramune(c, W, H, u, T) {
      c.fillStyle = lin(c, 0, 0, 0, T, '#9be7ea', '#c9f4ea'); c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.26)'; for (let x = 0; x < W; x += 88 * u) c.fillRect(x, 0, 44 * u, T);
      // shop window
      const ww = Math.min(W * .8, 980 * u), wx = (W - ww) / 2, wy = H * .13, wh = T * .62;
      c.fillStyle = '#fff'; c.beginPath(); c.roundRect(wx - 14 * u, wy - 14 * u, ww + 28 * u, wh + 28 * u, 30 * u); c.fill();
      c.save(); c.beginPath(); c.roundRect(wx, wy, ww, wh, 20 * u); c.clip(); c.fillStyle = lin(c, 0, wy, 0, wy + wh, '#4fb8f2', '#c8f1ff'); c.fillRect(wx, wy, ww, wh);
      cloud(c, wx + ww * .06, wy + wh * .42, 1.5 * u, '#fff'); cloud(c, wx + ww * .74, wy + wh * .3, 1.25 * u, '#fff'); cloud(c, wx + ww * .42, wy + wh * .66, 1.1 * u, 'rgba(255,255,255,.75)');
      c.fillStyle = '#7fd9a8'; c.beginPath(); c.moveTo(wx, wy + wh); for (let i = 0; i <= 8; i++) c.quadraticCurveTo(wx + ww * (i - .5) / 8, wy + wh * (.66 + .05 * (i % 2)), wx + ww * i / 8, wy + wh * .84); c.lineTo(wx + ww, wy + wh); c.fill();
      c.fillStyle = '#58c08c'; c.beginPath(); c.moveTo(wx, wy + wh); for (let i = 0; i <= 5; i++) c.quadraticCurveTo(wx + ww * (i - .5) / 5, wy + wh * .78, wx + ww * i / 5, wy + wh * .93); c.lineTo(wx + ww, wy + wh); c.fill(); c.restore();
      c.fillStyle = '#fff'; for (const k of [1 / 4, 3 / 4]) c.fillRect(wx + ww * k - 6 * u, wy, 12 * u, wh);
      // awning
      const n = Math.ceil(W / (70 * u)), aw = W / n, ah = H * .085; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#fff' : '#ff6d91'; c.beginPath(); c.rect(i * aw, 0, aw + 1, ah); c.ellipse(i * aw + aw / 2, ah, aw / 2, 18 * u, 0, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(13,74,92,.1)'; c.fillRect(0, 0, W, 8 * u);
      table(c, W, H, T, '#ffcf8f', '#f2a862', '#fff0cf'); props(c, W, T, u, (x, s, i) => bottle(c, x, T + 6 * u, s, ['#58c9e8', '#ff8fb1', '#8be0a8', '#ffd45c'][i % 4]));
    },
    sakura(c, W, H, u, T) {
      c.fillStyle = lin(c, 0, 0, 0, T, '#ffc2d8', '#fff0ea'); c.fillRect(0, 0, W, H);
      c.fillStyle = '#ffdbe4'; el(c, W * .22, T, W * .42, T * .4); c.fill(); c.fillStyle = '#f8c6d6'; el(c, W * .86, T, W * .4, T * .5); c.fill();
      c.fillStyle = '#b9e0a0'; el(c, W * .5, T * 1.05, W * .9, T * .2); c.fill();
      const r = rng(7); for (const s of [-1, 1]) { c.save(); c.translate(s < 0 ? 0 : W, 0); c.scale(s < 0 ? 1 : -1, 1); c.strokeStyle = '#7b4a55'; c.lineCap = 'round'; c.lineWidth = 46 * u; c.beginPath(); c.moveTo(-10 * u, T); c.quadraticCurveTo(60 * u, T * .6, 6 * u, T * .28); c.stroke(); c.lineWidth = 20 * u; c.beginPath(); c.moveTo(24 * u, T * .5); c.quadraticCurveTo(140 * u, T * .36, 240 * u, T * .26); c.stroke(); for (let i = 0; i < 120; i++) { const a = r() * 420 * u, b = r() * T * .42 * (1 - a / (520 * u)) + 4; c.fillStyle = ['#ff9dbd', '#ffb9d0', '#ffd3e0', '#fff'][i % 4]; el(c, a - 30 * u, b, (16 + r() * 24) * u, (14 + r() * 18) * u, r() * 3); c.fill(); } c.restore(); }
      table(c, W, H, T, '#e8556f', '#c93a5a', '#ffc6d0'); c.fillStyle = 'rgba(255,255,255,.22)'; const q = 64 * u; for (let x = 0; x < W; x += q * 2) c.fillRect(x, T, q, H - T); for (let y = T; y < H; y += q * 2) c.fillRect(0, y, W, q);
      props(c, W, T, u, (x, s) => dango(c, x, T + 10 * u, s));
    },
    onsen(c, W, H, u, T) {
      c.fillStyle = lin(c, 0, 0, 0, T, '#ff7d7a', '#ffb56b', '#ffe6a3'); c.fillRect(0, 0, W, H);
      c.fillStyle = '#fff3c4'; el(c, W * .5, T * .62, 120 * u, 120 * u); c.fill(); c.fillStyle = 'rgba(255,243,196,.3)'; el(c, W * .5, T * .62, 175 * u, 175 * u); c.fill();
      c.fillStyle = '#d9677f'; c.beginPath(); c.moveTo(W * .02, T); c.quadraticCurveTo(W * .2, T * .6, W * .27, T * .36); c.lineTo(W * .33, T * .36); c.quadraticCurveTo(W * .42, T * .62, W * .62, T); c.fill(); c.fillStyle = '#fff0ea'; c.beginPath(); c.moveTo(W * .245, T * .46); c.quadraticCurveTo(W * .26, T * .4, W * .27, T * .36); c.lineTo(W * .33, T * .36); c.quadraticCurveTo(W * .34, T * .4, W * .36, T * .47); c.lineTo(W * .33, T * .44); c.lineTo(W * .3, T * .49); c.lineTo(W * .275, T * .44); c.fill();
      c.fillStyle = '#b04a6c'; el(c, W * .85, T * 1.05, W * .36, T * .4); c.fill(); c.fillStyle = '#8f3a5c'; el(c, W * .1, T * 1.1, W * .3, T * .3); c.fill();
      c.strokeStyle = '#6d2a48'; c.lineWidth = 9 * u; for (let x = 0; x < W + 40; x += 30 * u) { c.beginPath(); c.moveTo(x, T * .86); c.lineTo(x, T); c.stroke(); } c.lineWidth = 7 * u; c.beginPath(); c.moveTo(0, T * .9); c.lineTo(W, T * .9); c.stroke();
      table(c, W, H, T, '#8fe0d8', '#3fa8b5', '#e8fffa'); const r = rng(11); for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(255,255,255,.35)'; el(c, r() * W, T + 14 * u + r() * (H - T), (20 + r() * 40) * u, 3 * u); c.fill(); }
      props(c, W, T, u, (x, s) => lantern(c, x, T + 6 * u, s, '#ffe9b0'));
    },
    night(c, W, H, u, T) {
      c.fillStyle = lin(c, 0, 0, 0, T, '#191a55', '#4a3f9e', '#c46aa8'); c.fillRect(0, 0, W, H); const r = rng(5); c.fillStyle = '#fff'; for (let i = 0; i < 150; i++) { const q = r(); c.globalAlpha = .3 + r() * .7; if (q > .93) { star(c, r() * W, r() * T * .7, 6 * u, .3, 4); } else el(c, r() * W, r() * T * .75, 1.4 * u + q * u, 1.4 * u + q * u); c.fill(); } c.globalAlpha = 1;
      c.fillStyle = 'rgba(255,240,190,.2)'; el(c, W * .8, T * .25, 118 * u, 118 * u); c.fill(); c.fillStyle = '#fff3c9'; el(c, W * .8, T * .25, 84 * u, 84 * u); c.fill(); c.fillStyle = '#f2dba0'; for (const [x, y, q] of [[-26, -18, 15], [22, 18, 21], [30, -32, 9]]) { el(c, W * .8 + x * u, T * .25 + y * u, q * u, q * u); c.fill(); }
      c.fillStyle = '#2b2566'; el(c, W * .15, T, W * .4, T * .3); c.fill(); el(c, W * .85, T, W * .44, T * .24); c.fill();
      const gx = W * .17, gy = T * 1.0, g = 1.25 * u; c.fillStyle = '#e5405e'; c.fillRect(gx - 92 * g, gy - 210 * g, 18 * g, 210 * g); c.fillRect(gx + 74 * g, gy - 210 * g, 18 * g, 210 * g); c.fillRect(gx - 106 * g, gy - 176 * g, 212 * g, 15 * g); c.beginPath(); c.moveTo(gx - 136 * g, gy - 240 * g); c.quadraticCurveTo(gx, gy - 212 * g, gx + 136 * g, gy - 240 * g); c.lineTo(gx + 122 * g, gy - 206 * g); c.quadraticCurveTo(gx, gy - 190 * g, gx - 122 * g, gy - 206 * g); c.fill();
      c.strokeStyle = '#191a55'; c.lineWidth = 3 * u; for (const y of [.1, .2]) { c.beginPath(); c.moveTo(0, H * y * .5); c.quadraticCurveTo(W / 2, H * y * 1.4, W, H * y * .5); c.stroke(); for (let i = 1; i < 10; i++) { const k = i / 10, yy = H * y * .5 * (1 - k) ** 2 + 2 * k * (1 - k) * H * y * 1.4 + k * k * H * y * .5; lantern(c, W * k, yy + 44 * u, .42, ['#ff7a8f', '#ffd36b', '#8fe0ff'][i % 3]); } }
      table(c, W, H, T, '#7a3f6b', '#43235c', '#ffb18f'); props(c, W, T, u, (x, s) => lantern(c, x, T + 6 * u, s, '#ffcf73'));
    }
  };
  let U = 1;
  function props(c, W, T, u, f) { U = u; if (W < 900 * u) return; [.035, .085, .915, .965].forEach((k, i) => f(W * k, (i % 3 ? 1.15 : .9), i)); }
  function bottle(c, x, y, s, q) { const u = U * s; c.save(); c.translate(x, y); c.scale(u, u); c.fillStyle = 'rgba(120,60,10,.18)'; el(c, 0, 2, 36, 7); c.fill(); c.fillStyle = lin(c, -28, 0, 28, 0, '#fff', q, q); c.beginPath(); c.moveTo(-26, 0); c.lineTo(-26, -70); c.bezierCurveTo(-26, -92, -11, -92, -13, -108); c.bezierCurveTo(-20, -118, -14, -130, -11, -138); c.lineTo(11, -138); c.bezierCurveTo(14, -130, 20, -118, 13, -108); c.bezierCurveTo(11, -92, 26, -92, 26, -70); c.lineTo(26, 0); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(-26, -62, 52, 34); c.fillStyle = '#ff4f7b'; Art.heart(c, 0, -45, 10); c.fill(); c.fillStyle = q; c.beginPath(); c.roundRect(-14, -150, 28, 14, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; el(c, 0, -116, 8, 8); c.fill(); c.restore(); }
  function dango(c, x, y, s) { const u = U * s; c.save(); c.translate(x, y); c.scale(u, u); c.fillStyle = 'rgba(80,0,30,.2)'; el(c, 0, 0, 34, 7); c.fill(); c.strokeStyle = '#d9a566'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -134); c.stroke(); ['#a7d98a', '#fff', '#ff9dbd'].forEach((q, i) => { c.fillStyle = q; el(c, 0, -32 - i * 38, 25, 22); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; el(c, -9, -40 - i * 38, 6, 4, -.5); c.fill(); }); c.restore(); }
  function lantern(c, x, y, s, q) { const u = U * s; c.save(); c.translate(x, y); c.scale(u, u); const g = c.createRadialGradient(0, -50, 5, 0, -50, 95); g.addColorStop(0, 'rgba(255,220,130,.5)'); g.addColorStop(1, 'rgba(255,220,130,0)'); c.fillStyle = g; c.fillRect(-95, -145, 190, 190); c.fillStyle = q; el(c, 0, -50, 36, 42); c.fill(); c.strokeStyle = 'rgba(120,30,40,.3)'; c.lineWidth = 3; for (const k of [14, 28]) { el(c, 0, -50, k, 42); c.stroke(); } c.fillStyle = '#4a2340'; c.fillRect(-17, -98, 34, 9); c.fillRect(-17, -12, 34, 9); c.restore(); }

  const cv = document.getElementById('bg') || document.createElement('canvas'); let key = '';   // its own layer, so it is never redrawn per frame
  function paint(id, W, H, dpr, T) { const k = [id, W, H, dpr, T].join(); if (k === key) return; key = k; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); const c = cv.getContext('2d'); c.scale(dpr, dpr); U = Math.min(1.2, H / 900); D[id](c, W, H, U, T); }
  const bits = Array.from({ length: 26 }, (_, i) => ({ x: (i * .618) % 1, y: (i * .377) % 1, s: .5 + (i * .29) % .8, p: i * 1.7 }));
  function ambient(c, id, W, H, t, few) {
    const n = few ? 10 : 26; for (let i = 0; i < n; i++) {
      const b = bits[i]; let x = b.x * W, y;
      if (id === 'ramune') { y = H * (1 - (b.y + t * .03 * b.s) % 1); x += Math.sin(t * .8 + b.p) * 14; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.6; el(c, x, y, 7 * b.s, 7 * b.s); c.stroke(); }
      else if (id === 'sakura') { y = H * ((b.y + t * .05 * b.s) % 1); x = ((b.x + t * .018) % 1) * W + Math.sin(t + b.p) * 24; c.fillStyle = i % 2 ? '#ff9dbd' : '#fff'; el(c, x, y, 7 * b.s, 4 * b.s, t * b.s + b.p); c.fill(); }
      else if (id === 'onsen') { y = H * (.95 - ((b.y + t * .04 * b.s) % 1) * .5); c.fillStyle = `rgba(255,255,255,${.12 * Math.sin(((b.y + t * .04 * b.s) % 1) * Math.PI)})`; el(c, x + Math.sin(t * .5 + b.p) * 20, y, 70 * b.s, 34 * b.s); c.fill(); }
      else { y = H * (.45 + b.y * .5) + Math.sin(t * .7 + b.p) * 20; x += Math.cos(t * .4 + b.p) * 40; const a = .5 + .5 * Math.sin(t * 2 + b.p); c.fillStyle = `rgba(255,240,140,${a * .25})`; el(c, x, y, 10, 10); c.fill(); c.fillStyle = `rgba(255,250,190,${a})`; el(c, x, y, 2.6, 2.6); c.fill(); }
    }
  }
  function thumb(canvas, id) { const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, o = U; U = H / 620; D[id](c, W, H, H / 620, H * .82); U = o; }
  return { paint, ambient, thumb };
})();
