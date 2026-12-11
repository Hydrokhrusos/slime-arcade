'use strict';
/* All character art is drawn here, in head units: radius 1, y down, origin at the head's centre. */
const Art = (() => {
  const TAU = Math.PI * 2;
  const cache = new Map();
  const memo = (k, f) => { let v = cache.get(k); if (!v) cache.set(k, v = f()); return v; };

  function el(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); }
  function fs(c, fill, stroke, lw) { if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
  function star(c, x, y, r, inner = .48, n = 5, rot = -Math.PI / 2) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.closePath();
  }
  function heart(c, x, y, s) {
    c.beginPath(); c.moveTo(x, y + s * .85);
    c.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .75, y - s * 1.1, x, y - s * .35);
    c.bezierCurveTo(x + s * .75, y - s * 1.1, x + s * 1.5, y - s * .1, x, y + s * .85); c.closePath();
  }
  function lin(c, x0, y0, x1, y1, ...stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function hex(h, a) { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; }
  function mix(a, b, t) {
    const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), f = s => Math.round((p >> s & 255) + ((q >> s & 255) - (p >> s & 255)) * t);
    return '#' + ((1 << 24) + (f(16) << 16) + (f(8) << 8) + f(0)).toString(16).slice(1);
  }

  /* ---------- hair ---------- */
  function fringe(p, g) {                         // the zigzag of slime-drip locks, left to right
    const b = g.bangs.map(q => [q[0], q[1] - .07]); p.lineTo(b[0][0], b[0][1]);
    for (let i = 1; i < b.length; i++) {
      const a = b[i - 1], q = b[i], down = q[1] > a[1];
      if (down) p.quadraticCurveTo(a[0] + (q[0] - a[0]) * .12, q[1] - (q[1] - a[1]) * .12, q[0], q[1]);
      else p.quadraticCurveTo(q[0] - (q[0] - a[0]) * .12, a[1] + (q[1] - a[1]) * .12, q[0], q[1]);
    }
  }
  // Ball: hair floods past the rim and is clipped by the squishy outline.
  function ballHair(g) {
    return memo('bh' + g.id, () => {
      const p = new Path2D(), s = g.side;
      p.moveTo(-1.5, -1.5); p.lineTo(-1.5, s);
      p.lineTo(-.97, s); p.quadraticCurveTo(-.8, s * .7, -.83, g.bangs[0][1] + .06);
      fringe(p, g);
      const e = g.bangs[g.bangs.length - 1];
      p.lineTo(.83, e[1] + .06); p.quadraticCurveTo(.8, s * .7, .97, s); p.lineTo(1.5, s); p.lineTo(1.5, -1.5); p.closePath();
      return p;
    });
  }
  // Portrait: a full cap of hair that sits proud of the skull.
  function capHair(g) {
    return memo('ch' + g.id, () => {
      const p = new Path2D(), s = g.side, e = g.bangs[g.bangs.length - 1];
      p.moveTo(-1.09, .0); p.bezierCurveTo(-1.16, s * .5, -1.2, s * .9, -1.02, s + .42);
      p.bezierCurveTo(-.86, s + .1, -.82, s * .5, -.85, g.bangs[0][1] + .05);
      fringe(p, g);
      p.lineTo(.85, e[1] + .05); p.bezierCurveTo(.82, s * .5, .86, s + .1, 1.02, s + .42);
      p.bezierCurveTo(1.2, s * .9, 1.16, s * .5, 1.09, 0);
      p.bezierCurveTo(1.12, -.72, .66, -1.13, 0, -1.13); p.bezierCurveTo(-.66, -1.13, -1.12, -.72, -1.09, 0); p.closePath();
      return p;
    });
  }
  function hairFill(c, g) {
    if (g.id === 'regina') return lin(c, -1, -1, 1, .8, '#fff0b8', '#ffb0dc', '#c79bff', '#8fe6ff');
    if (g.id === 'ember') return lin(c, 0, -1, 0, 1, '#d81f2c', '#f5402c', '#ff9a3a');
    if (g.id === 'luna') return lin(c, 0, -1, 0, 1, '#1d1a70', '#3a3aa8', '#7a5fd6');
    if (g.id === 'mochi') return lin(c, 0, -1, 0, .9, '#fffdfb', '#ffeef0', '#ffc9d6');
    return lin(c, 0, -1.05, 0, .9, mix(g.hair, g.hairL, .35), g.hair, mix(g.hair, g.hairD, .45));
  }
  const strands = memo('strands', () => {
    const p = new Path2D();
    for (const [x, y, cx, cy, x2, y2] of [[-.12, -.98, -.5, -.75, -.6, -.2], [.02, -.98, -.12, -.6, -.1, -.35], [.16, -.98, .46, -.75, .56, -.25], [-.3, -.95, -.86, -.6, -.9, .02], [.34, -.95, .86, -.6, .9, .02]]) { p.moveTo(x, y); p.quadraticCurveTo(cx, cy, x2, y2); }
    return p;
  });
  const shine = memo('shine', () => {             // the anime "angel ring"
    const p = new Path2D(); p.moveTo(-.74, -.44);
    p.quadraticCurveTo(0, -.86, .74, -.44);
    const n = 9; for (let i = 0; i <= n; i++) { const x = .74 - 1.48 * i / n, b = -.44 - (1 - (x / .74) ** 2) * .21; p.lineTo(x, b + (i % 2 ? .13 : .03)); }
    p.closePath(); return p;
  });
  function hairDetail(c, g, lod) {
    if (lod < 1) return;
    c.save(); c.lineCap = 'round';
    c.strokeStyle = hex(g.hairD, .42); c.lineWidth = .028; c.stroke(strands);
    c.fillStyle = hex(g.hairL, g.id === 'mochi' ? .95 : .62); c.fill(shine);
    if (g.id === 'luna') { c.fillStyle = '#fff7c9'; for (const [x, y, r] of [[-.62, -.2, .05], [-.3, -.72, .035], [.28, -.6, .055], [.6, -.1, .035], [.02, -.42, .03], [-.86, .3, .035], [.84, .36, .045], [.5, -.78, .025]]) { star(c, x, y, r, .4, 4); c.fill(); } }
    if (g.id === 'minty') { c.fillStyle = '#5a3527'; for (const [x, y, r] of [[-.66, -.22, .5], [-.2, -.6, -.4], [.32, -.74, .7], [.62, -.3, -.3], [.1, -.28, .2]]) { c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.moveTo(-.06, .04); c.lineTo(.0, -.05); c.lineTo(.065, .04); c.closePath(); c.lineJoin = 'round'; c.lineWidth = .03; c.strokeStyle = '#5a3527'; c.fill(); c.stroke(); c.restore(); } }
    if (g.id === 'berri') { c.fillStyle = '#fff3b8'; for (const [x, y] of [[-.66, -.3], [-.34, -.66], [.0, -.62], [.36, -.7], [.66, -.3], [-.9, .16], [.9, .16]]) { el(c, x, y, .026, .045, x * .4); c.fill(); } }
    c.restore();
  }

  /* ---------- behind the head ---------- */
  function shape(c, g, f, fill) { c.beginPath(); f(c); fs(c, fill || hairFill(c, g), g.line, .06); }
  function mirror(c, f) { f(1); c.save(); c.scale(-1, 1); f(-1); c.restore(); }
  function drawBack(c, g, full, t = 0) {
    c.save(); c.lineJoin = c.lineCap = 'round';
    const sway = Math.sin(t * 1.7) * .05;
    const L = full ? 1 : 0;                       // full = portrait length hair
    const b = g.back;
    if (full) {                                   // everyone has some back hair in portraits
      const len = { longest: 2.05, long: 1.7, hime: 1.6, drill: 1.2, twin: .95, cat: 1.15, bunny: 1.25, horns: 1.35 }[b] || 1.0;
      shape(c, g, c => {
        c.moveTo(-1.04, -.2); c.bezierCurveTo(-1.3, len * .5, -1.18 - sway, len * .85, -1.0 + sway, len + .12);
        c.quadraticCurveTo(-.8, len * .9, -.68 + sway, len + .02); c.quadraticCurveTo(-.5, len * .8, -.3, len * .92);
        c.lineTo(.3, len * .92); c.quadraticCurveTo(.5, len * .8, .68 + sway, len + .02);
        c.quadraticCurveTo(.8, len * .9, 1.0 + sway, len + .12); c.bezierCurveTo(1.18 - sway, len * .85, 1.3, len * .5, 1.04, -.2); c.closePath();
      }, lin(c, 0, 0, 0, len, g.hairD, mix(g.hairD, g.hair, .7)));
    }
    if (b === 'short') {                          // dewdrop cowlick
      c.save(); c.translate(.02, -.96); c.rotate(sway * 2.4);
      shape(c, g, c => { c.moveTo(-.16, .12); c.bezierCurveTo(-.1, -.2, .08, -.22, .12, -.46); c.bezierCurveTo(.34, -.3, .36, -.02, .16, .12); c.closePath(); });
      el(c, .17, -.18, .035, .07, .4); fs(c, 'rgba(255,255,255,.85)'); c.restore();
    }
    if (b === 'buns') {
      mirror(c, () => { el(c, .68, -.82, .33, .31, .5); fs(c, hairFill(c, g), g.line, .06); el(c, .76, -.94, .1, .06, .6); fs(c, 'rgba(255,255,255,.6)'); });
    }
    if (b === 'ponytail') {
      c.save(); c.translate(.82, -.62); c.rotate(sway * 1.6);
      const k = L ? 1.35 : 1;
      shape(c, g, c => { c.moveTo(-.1, -.2); c.bezierCurveTo(.3 * k, -.62 * k, .72 * k, -.2, .46 * k, .42 * k); c.quadraticCurveTo(.42 * k, .1, .24, .16); c.quadraticCurveTo(.2, .34, .04, .3); c.closePath(); });
      c.restore();
    }
    if (b === 'twin') {
      mirror(c, s => {
        c.save(); c.translate(.86, -.5); c.rotate(-.1 + sway * s);
        const k = L ? 1.9 : 1;
        shape(c, g, c => { c.moveTo(-.12, -.16); c.bezierCurveTo(.34, -.5, .62, .0, .34, .62 * k); c.quadraticCurveTo(.3, .4 * k, .18, .42 * k); c.quadraticCurveTo(.12, .5 * k, .02, .42 * k); c.quadraticCurveTo(.06, .2, -.1, .1); c.closePath(); });
        el(c, .03, -.1, .12, .15, -.5); fs(c, '#5a3527', g.line, .045); c.restore();
      });
    }
    if (b === 'cat') {
      mirror(c, s => {
        c.save(); c.translate(.56, -.78); c.rotate(.28 + sway * s * .8);
        shape(c, g, c => { c.moveTo(-.34, .22); c.quadraticCurveTo(-.2, -.42, .06, -.56); c.quadraticCurveTo(.34, -.3, .36, .28); c.closePath(); });
        c.beginPath(); c.moveTo(-.16, .12); c.quadraticCurveTo(-.08, -.26, .06, -.36); c.quadraticCurveTo(.2, -.18, .22, .14); c.closePath(); fs(c, '#ffc4da'); c.restore();
      });
    }
    if (b === 'bunny') {
      const k = L ? 1.25 : .82;
      mirror(c, s => {
        c.save(); c.translate(.36, -.86); c.rotate((s > 0 ? .2 : .42) + sway * s); c.scale(1, k);
        if (s < 0) { // one ear flops
          shape(c, g, c => { c.moveTo(-.2, .2); c.bezierCurveTo(-.3, -.5, -.16, -.86, .1, -.84); c.bezierCurveTo(.5, -.8, .74, -.42, .6, -.18); c.bezierCurveTo(.4, -.26, .24, -.3, .2, .2); c.closePath(); });
          c.beginPath(); c.moveTo(-.04, 0); c.bezierCurveTo(-.12, -.4, -.04, -.68, .12, -.68); c.bezierCurveTo(.3, -.66, .44, -.5, .48, -.38); c.bezierCurveTo(.24, -.46, .1, -.4, .06, 0); fs(c, '#ffb9cb');
        } else {
          shape(c, g, c => { c.moveTo(-.2, .2); c.bezierCurveTo(-.34, -.6, -.2, -1.12, .02, -1.12); c.bezierCurveTo(.26, -1.12, .36, -.6, .22, .2); c.closePath(); });
          el(c, .02, -.5, .1, .42, .02); fs(c, '#ffb9cb');
        }
        c.restore();
      });
    }
    if (b === 'horns') {
      mirror(c, () => {
        c.beginPath(); c.moveTo(.3, -.86); c.quadraticCurveTo(.4, -1.3, .84, -1.36); c.quadraticCurveTo(.68, -1.16, .74, -.62); c.closePath();
        fs(c, lin(c, .4, -.8, .8, -1.36, '#5c1020', '#a3243a', '#ffd27a'), g.line, .06);
      });
    }
    if (b === 'drill') {
      mirror(c, s => {
        const n = L ? 5 : 3; c.save(); c.translate(.98, -.3); c.rotate(sway * s * .7);
        for (let i = n - 1; i >= 0; i--) { const w = .3 - i * .035; el(c, .04 + (i % 2) * .04, i * .3, w, .21, -.35); fs(c, hairFill(c, g), g.line, .055); el(c, -.02 + (i % 2) * .04, i * .3 - .05, w * .45, .05, -.35); fs(c, 'rgba(255,255,255,.7)'); }
        c.restore();
      });
    }
    c.restore();
  }

  /* ---------- in front of the hair ---------- */
  function drawDeco(c, g, full, t = 0) {
    c.save(); c.lineJoin = c.lineCap = 'round';
    switch (g.id) {
      case 'pip': break;
      case 'berri':                               // strawberry calyx
        c.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI * (.12 + i * .19), x = Math.cos(a) * .46, y = -1.0 + Math.sin(a) * -.18; c.moveTo(0, -1.06); c.quadraticCurveTo(x * .7 - .06, y - .16, x, y + .1); c.quadraticCurveTo(x * .3, y + .06, 0, -1.0); }
        fs(c, '#4fc46a', '#1b6b38', .045); c.beginPath(); c.moveTo(0, -1.04); c.quadraticCurveTo(.02, -1.18, .1, -1.22); fs(c, 0, '#1b6b38', .08); break;
      case 'citra': {                             // lemon slice clip
        c.save(); c.translate(.66, -.56); c.rotate(.3); el(c, 0, 0, .25, .25); fs(c, '#fff8c9', g.line, .05); el(c, 0, 0, .19, .19); fs(c, '#ffdf3f');
        c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.moveTo(-Math.cos(a) * .19, -Math.sin(a) * .19); c.lineTo(Math.cos(a) * .19, Math.sin(a) * .19); } fs(c, 0, '#fff8c9', .035); c.restore(); break;
      }
      case 'minty':                               // mint leaves
        for (const [r, s] of [[-.5, 1], [.55, .85]]) { c.save(); c.translate(.0, -1.0); c.rotate(r); c.scale(s, s); c.beginPath(); c.moveTo(0, .06); c.quadraticCurveTo(-.22, -.18, 0, -.42); c.quadraticCurveTo(.22, -.18, 0, .06); fs(c, '#2bb37b', g.line, .045); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -.28); fs(c, 0, '#a8f5d2', .03); c.restore(); } break;
      case 'viola': {                             // witch hat, tilted
        c.save(); c.translate(.12, -.84); c.rotate(.2 + Math.sin(t * 1.3) * .015); const k = full ? 1.15 : .86; c.scale(k, k);
        c.beginPath(); c.moveTo(-.44, .02); c.bezierCurveTo(-.28, -.3, -.16, -.5, .06, -.78); c.bezierCurveTo(.2, -.94, .46, -.84, .5, -.66); c.bezierCurveTo(.34, -.72, .26, -.6, .32, -.4); c.quadraticCurveTo(.42, -.16, .46, .02); c.closePath(); fs(c, lin(c, -.4, 0, .4, -.7, '#4a1f9e', '#7a44dd'), g.line, .055);
        c.beginPath(); c.moveTo(-.4, -.05); c.quadraticCurveTo(0, .1, .44, -.05); c.lineTo(.4, -.2); c.quadraticCurveTo(0, -.06, -.33, -.2); c.closePath(); fs(c, '#ffcf57', g.line, .035);
        el(c, 0, .06, .78, .17); fs(c, lin(c, 0, -.1, 0, .22, '#7a44dd', '#4a1f9e'), g.line, .055);
        star(c, .02, -.1, .14); fs(c, '#fff3b5', g.line, .03); c.restore(); break;
      }
      case 'peach':                               // peach blossom
        for (const [x, y, s, r] of [[-.68, -.5, 1, 0], [-.42, -.72, .62, .5]]) {
          c.save(); c.translate(x, y); c.scale(s, s); c.rotate(r); for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); el(c, 0, -.15, .105, .135); fs(c, '#ffd5de', '#c8405f', .035); } el(c, 0, 0, .075, .075); fs(c, '#ffd049', '#c8405f', .03); c.restore();
        } break;
      case 'sora':                                // whisker marks
        mirror(c, () => { c.beginPath(); c.moveTo(.66, .38); c.lineTo(.9, .34); c.moveTo(.66, .47); c.lineTo(.89, .5); fs(c, 0, hex(g.line, .65), .03); }); break;
      case 'mochi':                               // kinako dust and a red bean pin
        el(c, -.62, -.58, .13, .16, .6); fs(c, '#a82c48', g.line, .04); el(c, -.4, -.7, .11, .14, 1.1); fs(c, '#c43a58', g.line, .04); el(c, -.66, -.64, .035, .05, .6); fs(c, '#fff'); break;
      case 'ember': break;
      case 'luna': {                              // crescent pin
        c.save(); c.translate(.56, -.62); c.rotate(-.3); c.beginPath(); c.arc(0, 0, .27, .6, 5.2); c.arc(.12, -.05, .2, 4.9, .95, true); c.closePath(); fs(c, '#ffe07a', '#8a5a00', .04); c.restore(); break;
      }
      case 'regina': {
        c.save(); c.translate(0, -.9); if (!full) c.scale(.9, .8); c.beginPath(); c.moveTo(-.44, .06); c.lineTo(-.54, -.36); c.lineTo(-.25, -.14); c.lineTo(0, -.5); c.lineTo(.25, -.14); c.lineTo(.54, -.36); c.lineTo(.44, .06); c.quadraticCurveTo(0, .18, -.44, .06); c.closePath(); fs(c, lin(c, 0, -.5, 0, .1, '#fff3a8', '#ffc83d'), '#8a4b12', .05);
        for (const [x, y, q] of [[-.54, -.38, '#8dfff0'], [0, -.53, '#ff5f9c'], [.54, -.38, '#8dfff0']]) { el(c, x, y, .075, .075); fs(c, q, '#8a4b12', .035); } heart(c, 0, -.1, .1); fs(c, '#ff5f9c', '#8a4b12', .03); c.restore(); break;
      }
    }
    c.restore();
  }

  function drawOutfit(c, id) {
    if (!id) return; c.save(); c.lineJoin = c.lineCap = 'round';
    const K = '#5b2340';
    switch (id) {
      case 'bow':
        c.translate(-.62, -.74); c.rotate(-.4);
        mirror(c, () => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(.2, -.36, .56, -.36, .5, -.02); c.bezierCurveTo(.56, .28, .2, .26, 0, 0); fs(c, '#ff4f7b', K, .05); c.beginPath(); c.moveTo(.1, -.02); c.lineTo(.3, -.08); fs(c, 0, K, .03); });
        el(c, 0, 0, .1, .12); fs(c, '#ff86a6', K, .05); break;
      case 'glasses':
        mirror(c, () => { el(c, .37, .2, .29, .29); fs(c, 'rgba(255,255,255,.16)', K, .05); c.beginPath(); c.moveTo(.22, .3); c.lineTo(.36, .04); fs(c, 0, 'rgba(255,255,255,.75)', .04); });
        c.beginPath(); c.moveTo(-.08, .18); c.quadraticCurveTo(0, .12, .08, .18); fs(c, 0, K, .05); break;
      case 'flowers':
        c.beginPath(); c.moveTo(-.84, -.4); c.quadraticCurveTo(0, -1.02, .84, -.4); fs(c, 0, '#3f9c5a', .09);
        [[-.78, -.46, '#ff8fb1'], [-.44, -.66, '#fff'], [0, -.74, '#ffd049'], [.44, -.66, '#ff8fb1'], [.78, -.46, '#fff']].forEach(([x, y, q], i) => { for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + i; el(c, x + Math.cos(a) * .1, y + Math.sin(a) * .1, .08, .08); fs(c, q, K, .025); } el(c, x, y, .055, .055); fs(c, i === 2 ? '#ff7a3d' : '#ffb92e'); }); break;
      case 'phones':
        c.beginPath(); c.arc(0, -.02, 1.06, Math.PI * 1.06, Math.PI * 1.94); fs(c, 0, K, .19); c.beginPath(); c.arc(0, -.02, 1.06, Math.PI * 1.06, Math.PI * 1.94); fs(c, 0, '#fff', .11);
        mirror(c, () => { c.beginPath(); c.roundRect(.84, -.3, .28, .52, .13); fs(c, '#ff5f8c', K, .05); el(c, 1.0, -.04, .06, .13); fs(c, '#ffd0dd'); }); break;
      case 'maid':
        c.beginPath(); c.moveTo(-.76, -.56); for (let i = 0; i < 6; i++) { const a = Math.PI * (1.2 + i * .12), b = Math.PI * (1.2 + (i + .5) * .12), e = Math.PI * (1.2 + (i + 1) * .12); c.quadraticCurveTo(Math.cos(b) * 1.3, Math.sin(b) * 1.34, Math.cos(e) * .95, Math.sin(e) * .95); } c.quadraticCurveTo(0, -.92, -.76, -.56); fs(c, '#fff', K, .045);
        c.beginPath(); c.arc(0, 0, .91, Math.PI * 1.2, Math.PI * 1.8); fs(c, 0, '#3b3047', .09); break;
      case 'shades':
        mirror(c, () => { star(c, .37, .2, .36, .56); fs(c, lin(c, 0, -.1, 0, .5, '#ff4f9a', '#ffb13d'), K, .05); c.beginPath(); c.moveTo(.26, .2); c.lineTo(.36, .02); fs(c, 0, 'rgba(255,255,255,.8)', .05); });
        c.beginPath(); c.moveTo(-.1, .14); c.lineTo(.1, .14); fs(c, 0, K, .06); break;
      case 'halo':
        el(c, 0, -1.24, .52, .14); fs(c, 0, '#c98a12', .15); el(c, 0, -1.24, .52, .14); fs(c, 0, '#ffe98a', .09); break;
      case 'tiara':
        c.translate(.46, -.92); c.rotate(.42); c.beginPath(); c.moveTo(-.24, .06); c.lineTo(-.3, -.26); c.lineTo(-.12, -.1); c.lineTo(0, -.34); c.lineTo(.12, -.1); c.lineTo(.3, -.26); c.lineTo(.24, .06); c.closePath(); fs(c, '#ffd049', '#8a4b12', .045); el(c, 0, -.02, .05, .05); fs(c, '#ff4f7b'); break;
    }
    c.restore();
  }

  /* ---------- face ---------- */
  function eye(c, g, s, ex, lx, ly, lod) {        // s: -1 left, 1 right (viewer's side)
    c.save(); c.translate(.375 * s, .2);
    const ink = g.line;
    c.lineCap = c.lineJoin = 'round';
    if (ex === 'happy') { c.beginPath(); c.moveTo(-.17, .07); c.quadraticCurveTo(0, -.2, .17, .07); fs(c, 0, ink, .07); c.restore(); return; }
    if (ex === 'blink') { c.beginPath(); c.moveTo(-.17, .02); c.quadraticCurveTo(0, .14, .17, .02); c.moveTo(.16 * s, .03); c.lineTo(.23 * s, .01); fs(c, 0, ink, .065); c.restore(); return; }
    if (ex === 'squish') { c.beginPath(); c.moveTo(.14 * s, -.12); c.lineTo(-.1 * s, .02); c.lineTo(.14 * s, .15); fs(c, 0, ink, .07); c.restore(); return; }
    if (ex === 'love') { heart(c, 0, .02, .23); fs(c, '#ff3d73', ink, .045); el(c, -.09, -.08, .05, .065, .5); fs(c, '#fff'); c.restore(); return; }
    const wow = ex === 'wow', sleepy = ex === 'sleepy', k = wow ? 1.06 : 1;
    el(c, 0, 0, .185 * k, .25 * k); fs(c, '#fff');
    const ix = lx * .035 - s * .012, iy = ly * .035 + (sleepy ? .05 : .012), ir = wow ? .72 : 1;
    c.fillStyle = memo('iris' + g.id, () => lin(c, 0, -.2, 0, .22, g.iris[0], mix(g.iris[0], g.iris[1], .45), g.iris[1]));
    c.beginPath(); c.ellipse(ix, iy, .148 * ir, .212 * ir, 0, 0, TAU); c.fill();
    if (lod > 0) { c.strokeStyle = hex(ink, .75); c.lineWidth = .022; c.stroke(); }
    c.fillStyle = mix(g.iris[0], '#000000', .45);
    if (g.pupil === 'heart' && lod > 0) { heart(c, ix, iy + .005, .085 * ir); c.fill(); }
    else if (g.pupil === 'star' && lod > 0) { star(c, ix, iy + .01, .1 * ir, .5); c.fill(); }
    else if (g.pupil === 'slit') { el(c, ix, iy, (wow || ex === 'excited' ? .06 : .034), .13 * ir); c.fill(); }
    else { el(c, ix, iy, .066 * ir, .1 * ir); c.fill(); }
    c.fillStyle = '#fff';
    el(c, ix - .055, iy - .095, .056, .07, .3); c.fill();
    if (lod > 0) { el(c, ix + .06, iy + .09, .028, .034); c.fill(); }
    if (ex === 'excited') { star(c, ix + .06, iy - .04, .07, .35, 4); c.fill(); }
    // lids and lashes
    if (sleepy) { c.beginPath(); c.moveTo(-.21, -.0); c.bezierCurveTo(-.2, -.32, .2, -.32, .21, 0); c.quadraticCurveTo(0, .02, -.21, 0); c.closePath(); fs(c, mix(g.skin, g.skin2, .35)); c.beginPath(); c.moveTo(-.2, -.0); c.quadraticCurveTo(0, .03, .2, 0); c.lineTo(.24 * s, .04); fs(c, 0, ink, .06); }
    else {
      c.save(); c.scale(s * k, k); c.beginPath(); c.moveTo(-.18, -.1); c.quadraticCurveTo(-.06, -.31, .1, -.265); c.quadraticCurveTo(.19, -.23, .2, -.1);
      c.lineTo(.27, -.14); c.quadraticCurveTo(.235, -.03, .185, .03); c.quadraticCurveTo(.185, -.14, .09, -.19); c.quadraticCurveTo(-.06, -.23, -.18, -.1); c.closePath(); fs(c, ink, ink, .016);
      if (lod > 0) { c.beginPath(); c.moveTo(.02, .25); c.quadraticCurveTo(.11, .245, .155, .17); fs(c, 0, hex(ink, .7), .024); }
      c.restore();
    }
    c.restore();
  }
  function brows(c, g, ex) {
    c.lineCap = 'round'; c.beginPath();
    for (const s of [-1, 1]) {
      const inner = ex === 'worry' ? -.24 : ex === 'wow' || ex === 'excited' ? -.24 : g.id === 'ember' || g.id === 'citra' ? -.11 : -.16, outer = ex === 'worry' ? -.1 : ex === 'wow' ? -.22 : g.id === 'ember' || g.id === 'citra' ? -.21 : -.15;
      c.moveTo(.24 * s, inner); c.quadraticCurveTo(.4 * s, Math.min(inner, outer) - .05, .52 * s, outer);
    }
    fs(c, 0, hex(g.line, .6), .03);
  }
  function mouth(c, g, ex, talk) {
    c.save(); c.translate(0, .52); c.lineCap = c.lineJoin = 'round';
    const ink = g.line, open = (w, h) => { c.beginPath(); c.moveTo(-w, -.02); c.quadraticCurveTo(0, .03, w, -.02); c.bezierCurveTo(w * .9, h * 1.15, -w * .9, h * 1.15, -w, -.02); c.closePath(); fs(c, '#b3264d', ink, .04); c.save(); c.clip(); el(c, 0, h * .9, w * .7, h * .42); fs(c, '#ff8fa8'); c.restore(); };
    if (talk || ex === 'happy' || ex === 'excited' || ex === 'love') { open(.15, talk ? .1 + talk * .12 : .21); if (g.id === 'ember' || g.id === 'sora') { c.beginPath(); c.moveTo(.06, 0); c.lineTo(.085, .065); c.lineTo(.115, -.005); c.closePath(); fs(c, '#fff'); } }
    else if (ex === 'wow') { el(c, 0, .06, .065, .085); fs(c, '#b3264d', ink, .04); }
    else if (ex === 'worry') { c.beginPath(); c.moveTo(-.15, .05); c.quadraticCurveTo(-.1, -.03, -.05, .04); c.quadraticCurveTo(0, .1, .05, .04); c.quadraticCurveTo(.1, -.03, .15, .05); fs(c, 0, ink, .042); }
    else if (ex === 'squish') { c.beginPath(); c.moveTo(-.1, .06); c.quadraticCurveTo(0, -.05, .1, .06); fs(c, 0, ink, .045); }
    else if (ex === 'sleepy') { el(c, .02, .05, .04, .03); fs(c, '#b3264d', ink, .03); }
    else if (g.id === 'sora' || g.id === 'mochi' || g.id === 'pip') { c.beginPath(); c.moveTo(-.13, .0); c.quadraticCurveTo(-.065, .09, 0, .0); c.quadraticCurveTo(.065, .09, .13, .0); fs(c, 0, ink, .04); }
    else if (g.id === 'ember' || g.id === 'citra') { c.beginPath(); c.moveTo(-.12, .03); c.quadraticCurveTo(.04, .08, .13, -.03); fs(c, 0, ink, .042); if (g.id === 'ember') { c.beginPath(); c.moveTo(.04, .045); c.lineTo(.065, .1); c.lineTo(.095, .02); c.closePath(); fs(c, '#fff', ink, .016); } }
    else { c.beginPath(); c.moveTo(-.12, .0); c.quadraticCurveTo(0, .1, .12, .0); fs(c, 0, ink, .042); }
    c.restore();
  }
  function drawFace(c, g, ex, o = {}) {
    const lod = o.lod ?? 2, lx = o.lx || 0, ly = o.ly || 0;
    c.save(); c.translate(lx * .03, ly * .025);
    const bl = ex === 'love' || ex === 'happy' ? .62 : .42;
    c.fillStyle = `rgba(255,74,120,${bl})`;
    el(c, -.62, .44, .15, .085); c.fill(); el(c, .62, .44, .15, .085); c.fill();
    if (lod > 1) { c.beginPath(); for (const s of [-1, 1]) for (let i = -1; i < 2; i++) { c.moveTo(s * .62 + i * .06 + .02, .41); c.lineTo(s * .62 + i * .06 - .02, .47); } c.lineCap = 'round'; fs(c, 0, 'rgba(225,40,90,.55)', .018); }
    const e = ex === 'worry' ? 'normal' : ex;
    eye(c, g, -1, e, lx, ly, lod); eye(c, g, 1, e, lx, ly, lod);
    mouth(c, g, ex === 'blink' ? 'normal' : ex, o.talk);
    c.restore();
  }
  function sweat(c, g) { c.beginPath(); c.moveTo(.8, -.34); c.quadraticCurveTo(.98, -.06, .82, -.02); c.quadraticCurveTo(.66, -.06, .8, -.34); fs(c, '#d6f6ff', '#3d8fb8', .035); }

  /* ---------- the ball version used in the jar ----------
     path: Path2D outline in world units relative to centre. m: [a,b,c,d] strain matrix for the features. */
  function drawBallBack(c, tier, x, y, r, m, o) {
    const g = GIRLS[tier]; c.save(); c.translate(x, y); c.transform(m[0], m[1], m[2], m[3], 0, 0); c.rotate(o.tilt || 0); c.scale(r, r);
    drawBack(c, g, false, o.t || 0); c.restore();
  }
  function drawBall(c, tier, x, y, r, path, m, o) {
    const g = GIRLS[tier], lod = r * (o.scale || 1) < 26 ? 0 : r * (o.scale || 1) < 60 ? 1 : 2;
    c.save(); c.translate(x, y);
    // gel body: light pools at the bottom, the way it does in real jelly
    c.save(); c.clip(path); c.save(); c.scale(r, r);
    c.fillStyle = memo('gel' + g.id, () => { const q = c.createRadialGradient(.12, .62, .05, 0, .1, 1.35); q.addColorStop(0, '#ffffff'); q.addColorStop(.35, g.skin); q.addColorStop(.8, g.skin2); q.addColorStop(1, g.hair); return q; });
    c.fillRect(-1.5, -1.5, 3, 3); c.restore();
    c.transform(m[0], m[1], m[2], m[3], 0, 0); c.rotate(o.tilt || 0); c.scale(r, r); c.lineJoin = 'round';
    if (lod > 0) { c.fillStyle = 'rgba(255,255,255,.55)'; const t = o.t || 0; for (let i = 0; i < 3; i++) { const u = (t * .12 + i * .37 + tier * .13) % 1; el(c, Math.sin(i * 2.4 + tier) * .55 + Math.sin(t + i) * .03, .95 - u * .5, .03 + i * .012, .03 + i * .012); c.globalAlpha = Math.sin(u * Math.PI) * .8; c.fill(); } c.globalAlpha = 1; }
    // soft shadow the fringe casts on the face
    c.save(); c.translate(0, .07); c.fillStyle = hex(g.hairD, .2); c.fill(ballHair(g)); c.restore();
    drawFace(c, g, o.expr, { lod, lx: o.lx, ly: o.ly, talk: o.talk });
    c.fillStyle = memo('hf' + g.id, () => hairFill(c, g)); c.strokeStyle = g.line; c.lineWidth = lod ? .05 : .07; c.fill(ballHair(g)); c.stroke(ballHair(g));
    hairDetail(c, g, lod);
    if (lod > 0 && o.expr !== 'happy') brows(c, g, o.expr);
    c.restore();
    // rim light, outline, gloss
    c.save(); c.clip(path); c.lineWidth = r * .17; c.strokeStyle = 'rgba(255,255,255,.34)'; c.stroke(path); c.restore();
    c.lineWidth = Math.max(1.6, r * .05); c.strokeStyle = g.line; c.lineJoin = 'round'; c.stroke(path);
    c.transform(m[0], m[1], m[2], m[3], 0, 0); c.scale(r, r);
    c.fillStyle = 'rgba(255,255,255,.88)'; el(c, -.56, -.6, .17, .085, -.78); c.fill(); if (lod > 0) { el(c, -.78, -.34, .045, .065, .4); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.5)'; el(c, .52, .79, .2, .045, -.55); c.fill();
    c.rotate(o.tilt || 0); drawDeco(c, g, false, o.t || 0); if (lod > 0 || o.outfit) drawOutfit(c, o.outfit);
    if (o.expr === 'worry' && lod > 0) sweat(c, g);
    if (o.sparkle) { const t = o.t || 0; c.fillStyle = '#fff6b0'; c.strokeStyle = '#e79a1c'; c.lineWidth = .025; for (let i = 0; i < 4; i++) { const a = t * .9 + i * TAU / 4, q = .09 + .07 * Math.sin(t * 5 + i * 2); star(c, Math.cos(a) * .95, Math.sin(a) * .95, Math.max(.03, q) + .03, .32, 4); c.fill(); c.stroke(); } }
    c.restore();
  }

  function circlePath(r, f) {                     // smooth closed outline; f(angle) -> radius multiplier
    const p = new Path2D(), n = r < 30 ? 18 : 28, X = [], Y = [];
    for (let i = 0; i < n; i++) { const a = i / n * TAU, q = r * (f ? f(a) : 1); X.push(Math.cos(a) * q); Y.push(Math.sin(a) * q); }
    p.moveTo((X[n - 1] + X[0]) / 2, (Y[n - 1] + Y[0]) / 2);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; p.quadraticCurveTo(X[i], Y[i], (X[i] + X[j]) / 2, (Y[i] + Y[j]) / 2); }
    p.closePath(); return p;
  }
  const ID = [1, 0, 0, 1];
  function drawIcon(c, tier, x, y, r, o = {}) {   // a resting ball: next bubble, evolution chart
    const p = circlePath(r, a => 1 + .02 * Math.cos(2 * a)), q = Object.assign({ expr: 'normal', scale: 1 }, o);
    drawBallBack(c, tier, x, y, r, ID, q); drawBall(c, tier, x, y, r, p, ID, q);
  }
  function drawRainbow(c, x, y, r, path, m, t, expr) {
    c.save(); c.translate(x, y); c.save(); c.clip(path); c.rotate(t * .8);
    const q = c.createConicGradient ? c.createConicGradient(0, 0, 0) : c.createLinearGradient(-r, -r, r, r);
    ['#ff8fb1', '#ffc65c', '#fff59a', '#8ff0b5', '#86dcff', '#c6a2ff', '#ff8fb1'].forEach((s, i, a) => q.addColorStop(i / (a.length - 1), s));
    c.fillStyle = q; c.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 3.2); c.restore();
    c.save(); c.clip(path); const w = c.createRadialGradient(0, r * .2, 0, 0, 0, r * 1.1); w.addColorStop(0, 'rgba(255,255,255,.95)'); w.addColorStop(.55, 'rgba(255,255,255,.5)'); w.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = w; c.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 3.2); c.restore();
    c.lineWidth = Math.max(1.6, r * .05); c.strokeStyle = '#7c2a78'; c.stroke(path);
    c.transform(m[0], m[1], m[2], m[3], 0, 0); c.scale(r, r); drawFace(c, GIRLS[TOP], expr || 'excited', { lod: 1 });
    star(c, 0, -.62, .3 + .03 * Math.sin(t * 5), .5); c.lineJoin = 'round'; fs(c, '#fff3a8', '#b06a12', .05);
    c.fillStyle = 'rgba(255,255,255,.9)'; el(c, -.6, -.55, .15, .08, -.78); c.fill(); c.restore();
  }

  /* ---------- full-body portrait: origin at head centre, puddle reaches y = 2.45 ---------- */
  const headPath = memo('head', () => { const p = new Path2D(); p.moveTo(0, -1); p.bezierCurveTo(.58, -1, .98, -.56, .98, .06); p.bezierCurveTo(.98, .56, .5, .95, 0, .95); p.bezierCurveTo(-.5, .95, -.98, .56, -.98, .06); p.bezierCurveTo(-.98, -.56, -.58, -1, 0, -1); p.closePath(); return p; });
  function arm(c, g, s, pose, t) {
    const w = Math.sin(t * 2.2 + s) * .03; let e, h;
    if (pose === 'cheer') { const k = Math.sin(t * 9 + (s > 0 ? 0 : 1)) * .07; e = [.86 * s, 1.22]; h = [1.2 * s, .72 + k]; }
    else if (pose === 'shy') { e = [.66 * s, 1.5]; h = [.2 * s, 1.52 + w]; }
    else if (pose === 'worry') { e = [.74 * s, 1.36]; h = [.52 * s, .98 + w]; }
    else if (pose === 'wave' && s > 0) { e = [.9, 1.3]; h = [1.24 + Math.sin(t * 7) * .09, .9]; }
    else { e = [.72 * s, 1.5]; h = [.92 * s, 1.78 + w]; }
    const P = () => { c.beginPath(); c.moveTo(.4 * s, 1.2); c.quadraticCurveTo(e[0], e[1], h[0], h[1]); };
    P(); fs(c, 0, g.line, .25); P(); fs(c, 0, mix(g.skin, g.skin2, .3), .16);
    el(c, h[0], h[1], .12, .12); fs(c, mix(g.skin, g.skin2, .15), g.line, .045); P(); fs(c, 0, mix(g.skin, g.skin2, .3), .155);
    el(c, .43 * s, 1.2, .19, .17, .5 * s); fs(c, hairFill(c, g), g.line, .05); el(c, .4 * s - .04, 1.13, .05, .03, -.5); fs(c, 'rgba(255,255,255,.8)');
  }
  function drawPortrait(c, tier, o = {}) {
    const g = GIRLS[tier], t = o.t || 0, pose = o.pose || 'idle', ex = o.expr || 'normal', br = Math.sin(t * 2.2) * .012;
    c.save(); c.lineJoin = c.lineCap = 'round';
    const wob = Math.sin(t * 1.6) * .02;
    // shadow and puddle
    el(c, 0, 2.43, 1.42, .16); fs(c, hex(g.hairD, .28));
    c.beginPath(); c.moveTo(-1.26, 2.3); c.bezierCurveTo(-1.42, 2.46, -1.1, 2.5, -.8, 2.47); c.bezierCurveTo(-.4, 2.56, .3, 2.54, .7, 2.48); c.bezierCurveTo(1.1, 2.52, 1.46, 2.46, 1.24, 2.3); c.bezierCurveTo(1.0, 2.14, -1.0, 2.14, -1.26, 2.3); c.closePath(); fs(c, lin(c, 0, 2.1, 0, 2.5, g.hair, mix(g.hair, g.hairL, .6)), g.line, .055);
    c.save(); c.translate(wob * .6, 0); c.save(); c.translate(0, br); drawBack(c, g, true, t); c.restore();
    if (pose !== 'cheer' && pose !== 'worry' && pose !== 'shy') { arm(c, g, -1, pose, t); if (pose !== 'wave') arm(c, g, 1, pose, t); }
    // neck
    c.beginPath(); c.moveTo(-.16, .8); c.lineTo(-.15, 1.12); c.lineTo(.15, 1.12); c.lineTo(.16, .8); c.closePath(); fs(c, mix(g.skin, g.skin2, .75), g.line, .05);
    // gel dress melting into the puddle
    const dress = () => { c.beginPath(); c.moveTo(-.36, 1.08); c.quadraticCurveTo(0, 1.22, .36, 1.08); c.bezierCurveTo(.52, 1.2, .34, 1.42, .4, 1.56); c.bezierCurveTo(.56, 1.84, 1.02 + wob, 1.96, 1.02, 2.3); c.bezierCurveTo(.86, 2.4, .76, 2.24, .62, 2.34); c.bezierCurveTo(.48, 2.46, .34, 2.28, .18, 2.38); c.bezierCurveTo(.04, 2.48, -.1, 2.3, -.26, 2.38); c.bezierCurveTo(-.42, 2.48, -.54, 2.26, -.68, 2.34); c.bezierCurveTo(-.82, 2.42, -.92, 2.36, -1.02, 2.3); c.bezierCurveTo(-1.02 + wob, 1.96, -.56, 1.84, -.4, 1.56); c.bezierCurveTo(-.34, 1.42, -.52, 1.2, -.36, 1.08); c.closePath(); };
    dress(); fs(c, g.id === 'mochi' ? lin(c, 0, 1, 0, 2.4, '#fff', '#ffdbe4', '#ffb3c7') : g.id === 'regina' ? hairFill(c, g) : lin(c, 0, 1, 0, 2.4, g.hair, mix(g.hair, g.hairD, .35), mix(g.hair, g.hairL, .75)), g.line, .055);
    c.save(); dress(); c.clip();
    c.beginPath(); for (let i = 0; i < 9; i++) { const x = -1 + i * .25; c.ellipse(x, 2.06 + .12 * Math.cos(x * 1.6) - .1, .135, .11, 0, 0, Math.PI); } fs(c, hex(g.skin, .92), hex(g.line, .5), .025);
    c.beginPath(); for (const x of [-.5, -.16, .2, .52]) { c.moveTo(x * .5, 1.62); c.quadraticCurveTo(x * .9, 1.9, x * 1.3, 2.3); } fs(c, 0, hex(g.hairD, .4), .03);
    el(c, -.3, 1.82, .05, .16, .55); fs(c, 'rgba(255,255,255,.65)');
    for (let i = 0; i < 4; i++) { const u = (t * .14 + i * .27) % 1; el(c, Math.sin(i * 2.1) * .5, 2.35 - u * .9, .035, .035); c.globalAlpha = Math.sin(u * Math.PI) * .8; fs(c, '#fff'); c.globalAlpha = 1; }
    c.restore();
    // collar, ribbon and glowing heart core
    c.beginPath(); c.moveTo(-.38, 1.06); c.quadraticCurveTo(-.3, 1.34, -.04, 1.22); c.lineTo(0, 1.16); c.lineTo(.04, 1.22); c.quadraticCurveTo(.3, 1.34, .38, 1.06); c.quadraticCurveTo(0, 1.2, -.38, 1.06); c.closePath(); fs(c, '#fff', g.line, .04);
    mirror(c, () => { c.beginPath(); c.moveTo(0, 1.26); c.bezierCurveTo(.1, 1.12, .3, 1.14, .27, 1.28); c.bezierCurveTo(.28, 1.4, .1, 1.4, 0, 1.26); fs(c, g.id === 'berri' || g.id === 'ember' ? '#ffd65c' : '#ff5f8c', g.line, .035); });
    const pulse = 1 + Math.max(0, Math.sin(t * 4)) * .12; heart(c, 0, 1.27, .085 * pulse); fs(c, '#fff3b5', g.line, .03);
    if (pose === 'cheer' || pose === 'worry' || pose === 'shy') { arm(c, g, -1, pose, t); arm(c, g, 1, pose, t); } else if (pose === 'wave') arm(c, g, 1, pose, t);
    // head
    c.save(); c.translate(0, br * 1.6); c.rotate(wob * (pose === 'cheer' ? 2.2 : 1.1));
    c.fillStyle = (() => { const q = c.createRadialGradient(.05, .45, .05, 0, .1, 1.2); q.addColorStop(0, '#fff'); q.addColorStop(.5, g.skin); q.addColorStop(1, g.skin2); return q; })(); c.fill(headPath); c.strokeStyle = g.line; c.lineWidth = .055; c.stroke(headPath);
    c.save(); c.clip(headPath); c.translate(0, .08); c.fillStyle = hex(g.hairD, .22); c.fill(capHair(g)); c.restore();
    drawFace(c, g, ex, { lod: 2, lx: o.lx || 0, ly: o.ly || 0, talk: o.talk });
    c.fillStyle = hairFill(c, g); c.fill(capHair(g)); c.lineWidth = .055; c.strokeStyle = g.line; c.stroke(capHair(g));
    c.save(); c.clip(capHair(g)); hairDetail(c, g, 2); c.lineWidth = .14; c.strokeStyle = 'rgba(255,255,255,.28)'; c.stroke(capHair(g)); c.restore(); c.strokeStyle = g.line; c.lineWidth = .05; c.stroke(capHair(g));
    if (ex !== 'happy') brows(c, g, ex);
    c.fillStyle = 'rgba(255,255,255,.85)'; el(c, -.6, -.68, .17, .075, -.78); c.fill(); el(c, -.83, -.4, .04, .07, .35); c.fill();
    mirror(c, () => { el(c, 1.03, g.side + .3, .03, .07); fs(c, 'rgba(255,255,255,.7)'); });
    drawDeco(c, g, true, t); drawOutfit(c, o.outfit); if (ex === 'worry') sweat(c, g);
    c.restore(); c.restore(); c.restore();
  }
  // A question-mark jelly for sisters not met yet.
  function drawUnknown(c, x, y, r, ink = '#0d4a5c') {
    c.save(); c.translate(x, y); el(c, 0, 0, r, r); fs(c, hex(ink, .13), hex(ink, .4), Math.max(1.5, r * .05)); c.fillStyle = hex(ink, .6); c.font = `${r * 1.05}px "Mochiy Pop One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, r * .06); c.restore();
  }
  return { drawBall, drawBallBack, drawIcon, drawPortrait, drawRainbow, drawUnknown, drawOutfit, circlePath, star, heart, el, hex, mix, lin, ID, TAU };
})();
