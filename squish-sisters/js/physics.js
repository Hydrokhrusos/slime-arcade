'use strict';
/* Position-based jelly: soft circles for play, a strain tensor and contact planes for the squish you see. */
class Slime {
  constructor(tier, x, y, r, opts) {
    this.tier = tier; this.x = this.px = x; this.y = this.py = y; this.vx = this.vy = 0;
    this.R = r; this.r = r; this.grow = 1;
    this.e1 = this.e2 = this.v1 = this.v2 = 0;      // strain: e1 = wide/tall, e2 = diagonal
    this.tilt = 0; this.contacts = []; this.load = 0; this.age = 0; this.touched = false;
    this.partner = null; this.mergeT = 0; this.mood = null; this.moodT = 0; this.blink = 1 + Math.random() * 4;
    this.lx = this.ly = 0; this.over = 0; this.sparkle = false; this.rainbow = false; this.seed = Math.random() * 99;
    Object.assign(this, opts);
  }
  kick(nx, ny, k) {                                // squash along a normal
    const c2 = nx * nx - ny * ny, s2 = 2 * nx * ny; this.v1 -= k * c2; this.v2 -= k * s2;
  }
  feel(m, t) { this.mood = m; this.moodT = t; }
}

class World {
  constructor(w, h, o = {}) { this.w = w; this.h = h; this.g = o.g || 1700; this.list = []; this.onHit = null; this.onPair = null; this.lid = o.lid ?? -1e9; }
  add(s) { this.list.push(s); return s; }
  step(dt) {
    const L = this.list, n = L.length, G = this.g * dt, D = Math.pow(.35, dt);
    for (const s of L) {
      s.age += dt; s.contacts.length = 0; s.load = 0;
      if (s.grow < 1) s.grow = Math.min(1, s.grow + dt * 4.5);
      s.r = s.R * (.45 + .55 * (1 - (1 - s.grow) ** 3));
      s.vy += G; s.vx *= D; s.vy *= D;
      const sp = Math.hypot(s.vx, s.vy), mx = 1500; if (sp > mx) { s.vx *= mx / sp; s.vy *= mx / sp; }
      s.px = s.x; s.py = s.y; s.x += s.vx * dt; s.y += s.vy * dt;
    }
    for (let it = 0; it < 5; it++) {
      const last = it === 4;
      for (let i = 0; i < n; i++) {
        const a = L[i];
        for (let j = i + 1; j < n; j++) {
          const b = L[j], R = a.r + b.r, dx = b.x - a.x, dy = b.y - a.y;
          const reach = last ? R * 1.07 : R;
          if (dx > reach || dx < -reach || dy > reach || dy < -reach) continue;
          const d2 = dx * dx + dy * dy; if (d2 >= reach * reach) continue;
          if (a.partner === b) continue;
          const d = Math.sqrt(d2) || .001, nx = d2 ? dx / d : 0, ny = d2 ? dy / d : 1, pen = R - d;
          if (pen > 0) {
            const wa = 1 / (a.r * a.r), wb = 1 / (b.r * b.r), k = pen * .42 / (wa + wb);
            a.x -= nx * k * wa; a.y -= ny * k * wa; b.x += nx * k * wb; b.y += ny * k * wb;
          }
          if (last) this.touch(a, b, nx, ny, d, pen);
        }
        this.walls(a, last);
      }
    }
    for (const s of L) { s.vx = (s.x - s.px) / dt; s.vy = (s.y - s.py) / dt; }
    // a little stickiness where slimes touch, so piles settle instead of sliding forever
    for (const s of L) for (const c of s.contacts) if (c.o) {
      const o = c.o, tx = -c.ny, ty = c.nx, rv = (o.vx - s.vx) * tx + (o.vy - s.vy) * ty, wa = o.r * o.r / (s.r * s.r + o.r * o.r), f = rv * wa * 2.2 * dt;
      s.vx += tx * f; s.vy += ty * f;
    } else { const f = Math.max(0, 1 - 3 * dt); if (c.ny) s.vx *= f; }
    for (const s of L) {                            // damped strain springs: the wobble
      const k = 330 * Math.min(1.8, 46 / s.r), c = 7.5;
      s.v1 += (-k * s.e1 - c * s.v1) * dt; s.v2 += (-k * s.e2 - c * s.v2) * dt;
      s.e1 = Math.max(-.2, Math.min(.2, s.e1 + s.v1 * dt)); s.e2 = Math.max(-.2, Math.min(.2, s.e2 + s.v2 * dt));
      const lean = Math.max(-.4, Math.min(.4, s.vx * .0011)); s.tilt += (lean - s.tilt) * Math.min(1, dt * 7);
    }
  }
  touch(a, b, nx, ny, d, pen) {
    const rd = (a.r + b.r) * 1.07 - d, pa = a.r * 1.07 - rd * .5, pb = b.r * 1.07 - rd * .5;
    a.contacts.push({ nx, ny, d: pa, o: b }); b.contacts.push({ nx: -nx, ny: -ny, d: pb, o: a });
    const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    a.load += Math.max(0, pen) / a.r; b.load += Math.max(0, pen) / b.r;
    if (v > 60) { const k = Math.min(v, 900) * .0085, m = a.r * a.r + b.r * b.r; a.kick(nx, ny, k * 2 * b.r * b.r / m); b.kick(nx, ny, k * 2 * a.r * a.r / m); if (this.onHit && v > 160) this.onHit(a, b, v); }
    if (pen > -1.5) { a.touched = b.touched = true; if (this.onPair) this.onPair(a, b); }
  }
  walls(s, last) {
    const q = s.r * 1.04;
    if (s.x < s.r) { s.x = s.r; } else if (s.x > this.w - s.r) { s.x = this.w - s.r; }
    if (s.y > this.h - s.r) { s.y = this.h - s.r; } else if (s.y < this.lid + s.r) s.y = this.lid + s.r;
    if (!last) return;
    if (s.x < q) s.contacts.push({ nx: -1, ny: 0, d: s.x });
    if (s.x > this.w - q) s.contacts.push({ nx: 1, ny: 0, d: this.w - s.x });
    if (s.y > this.h - q) {
      s.contacts.push({ nx: 0, ny: 1, d: this.h - s.y });
      if (s.vy > 70) { s.kick(0, 1, Math.min(s.vy, 900) * .0095); if (this.onHit && s.vy > 160) this.onHit(s, null, s.vy); }
      s.touched = true;
    }
  }
}

/* Visible outline: a wobbling ellipse, pressed flat wherever it meets a neighbour. */
function slimePath(s, t) {
  const r = s.r * 1.055, C = s.contacts, idle = Math.sin(t * 2.4 + s.seed) * .012;
  const e1 = s.e1 + idle;
  return Art.circlePath(r, a => {
    const ca = Math.cos(a), sa = Math.sin(a);
    let q = 1 + e1 * (ca * ca - sa * sa) + s.e2 * 2 * ca * sa;
    for (let i = 0; i < C.length; i++) {
      const c = C[i], k = ca * c.nx + sa * c.ny; if (k < .5) continue;
      const lim = c.d / (k * r); if (lim < q) { const w = Math.min(1, (q - lim) / .05); q += (lim - q) * (w * w * (3 - 2 * w) * .35 + .65 * w); }
    }
    return q;
  });
}
const slimeMatrix = (s, t) => { const e = s.e1 + Math.sin(t * 2.4 + s.seed) * .012; return [1 + e, s.e2, s.e2, 1 - e]; };
