/* Daily high scores for the Slime Sisters Arcade.
 *
 *   POST /run     {game, player}                 -> {token, day}   at the start of a daily run
 *   POST /score   {token, name, score, stats}    -> {rank, total, best, improved}
 *   GET  /board   ?game=&day=&player=&n=          -> {day, total, top: [{rank, name, score, me}], me}
 *   /admin/...    Authorization: Bearer ADMIN_KEY (see README.md)
 */

const NAME_MAX = 15;
const TOKEN_TTL = 26 * 3600e3;            // a daily run can be saved and resumed later the same day
const GAMES = {
  // Squish Sisters: every point is a multiple of 10, a merge needs a drop, and drops have a 0.38 s cooldown at best
  squish(st, score, secs) {
    const drops = st.drops, merges = st.merges;
    if (!Number.isInteger(drops) || !Number.isInteger(merges) || drops < 1 || merges < 0 || merges > drops) return 'stats';
    if (score % 10) return 'score';
    if (drops > secs / .38 + 5) return 'time';
    return '';
  },
  // Loop de Goo: the run's clock can't run ahead of the real one
  loop(st, score, secs) {
    const t = st.time;
    if (typeof t !== 'number' || !(t >= 1)) return 'stats';
    if (t > secs + 15) return 'time';
    return '';
  }
};

export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const cors = allowed.includes(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '86400' } });
    let res;
    try { res = await route(req, env, ctx, new URL(req.url), allowed.includes(origin)); }
    catch (e) { console.error(e); res = json({ error: 'server' }, 500); }
    for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
    return res;
  }
};

async function route(req, env, ctx, url, okOrigin) {
  const ip = req.headers.get('CF-Connecting-IP') || 'local', p = url.pathname;
  if (p.startsWith('/admin/')) return admin(req, env, url);
  if (req.method === 'GET' && p === '/board') {
    if (!await allow(env.RL_READ, 'read:' + ip)) return json({ error: 'slow-down' }, 429);
    return board(env, url);
  }
  if (req.method === 'POST' && (p === '/run' || p === '/score')) {
    if (!okOrigin) return json({ error: 'origin' }, 403);
    if (!env.TOKEN_SECRET) return json({ error: 'not-configured' }, 500);
    if (!await allow(env.RL_WRITE, p + ':' + ip)) return json({ error: 'slow-down' }, 429);
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') return json({ error: 'bad-request' }, 400);
    return p === '/run' ? startRun(env, body) : postScore(env, ctx, body);
  }
  return json({ error: 'not-found' }, 404);
}

/* ---------- runs and scores ---------- */
const today = () => new Date().toISOString().slice(0, 10);
const isPlayer = s => typeof s === 'string' && /^[a-f0-9]{32}$/.test(s);
const isDay = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

async function startRun(env, { game, player }) {
  if (!GAMES[game] || !isPlayer(player)) return json({ error: 'bad-request' }, 400);
  const day = today(), token = await sign(env, { g: game, d: day, t: Date.now(), p: player, n: crypto.randomUUID() });
  return json({ token, day });
}

async function postScore(env, ctx, { token, name, score, stats }) {
  const run = await verify(env, token);
  if (!run) return json({ error: 'token' }, 400);
  const now = Date.now(), secs = (now - run.t) / 1000;
  if (now - run.t > TOKEN_TTL) return json({ error: 'expired' }, 400);
  if (!await allow(env.RL_WRITE, 'player:' + run.p)) return json({ error: 'slow-down' }, 429);
  const nm = cleanName(name);
  if (!nm) return json({ error: 'name' }, 400);
  if (!Number.isSafeInteger(score) || score < 1) return json({ error: 'score' }, 400);
  if (!stats || typeof stats !== 'object' || stats.date !== run.d) return json({ error: 'day' }, 400);
  if (secs < 5) return json({ error: 'time' }, 422);
  const why = GAMES[run.g](stats, score, secs);
  if (why) return json({ error: why }, 422);
  const DB = env.DB;
  if (await DB.prepare('SELECT 1 FROM banned WHERE player = ?').bind(run.p).first()) return json({ error: 'banned' }, 403);
  const spent = await DB.prepare('INSERT INTO used (nonce, at) VALUES (?, ?) ON CONFLICT DO NOTHING').bind(run.n, now).run();
  if (!spent.meta.changes) return json({ error: 'posted' }, 409);
  if (Math.random() < .02) ctx.waitUntil(DB.prepare('DELETE FROM used WHERE at < ?').bind(now - 3 * 86400e3).run());
  const up = await DB.prepare(`INSERT INTO scores (game, day, player, name, score, at) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT (game, day, player) DO UPDATE SET name = excluded.name, score = excluded.score, at = excluded.at WHERE excluded.score > scores.score`)
    .bind(run.g, run.d, run.p, nm, score, now).run();
  const me = await mine(DB, run.g, run.d, run.p);
  return json({ ...me, improved: !!up.meta.changes });
}

async function mine(DB, game, day, player) {
  const row = await DB.prepare('SELECT name, score, at FROM scores WHERE game = ? AND day = ? AND player = ?').bind(game, day, player).first();
  const total = (await DB.prepare('SELECT COUNT(*) AS n FROM scores WHERE game = ? AND day = ?').bind(game, day).first()).n;
  if (!row) return { total, rank: 0, best: 0 };
  const above = await DB.prepare('SELECT COUNT(*) AS n FROM scores WHERE game = ? AND day = ? AND (score > ? OR (score = ? AND at < ?))')
    .bind(game, day, row.score, row.score, row.at).first();
  return { total, rank: above.n + 1, best: row.score, name: row.name };
}

async function board(env, url) {
  const q = url.searchParams, game = q.get('game'), day = q.get('day') || today(), player = q.get('player');
  const n = Math.max(1, Math.min(100, parseInt(q.get('n'), 10) || 20));
  if (!GAMES[game] || !isDay(day)) return json({ error: 'bad-request' }, 400);
  const { results } = await env.DB.prepare('SELECT name, score, player FROM scores WHERE game = ? AND day = ? ORDER BY score DESC, at LIMIT ?').bind(game, day, n).all();
  const top = results.map((r, i) => ({ rank: i + 1, name: r.name, score: r.score, me: r.player === player }));
  const me = isPlayer(player) ? await mine(env.DB, game, day, player) : null;
  const total = me ? me.total : (await env.DB.prepare('SELECT COUNT(*) AS n FROM scores WHERE game = ? AND day = ?').bind(game, day).first()).n;
  return json({ day, total, top, me: me && me.rank ? { rank: me.rank, score: me.best, name: me.name } : null }, 200, { 'Cache-Control': 'no-store' });
}

/* ---------- names ---------- */
// Arcade style: up to 15 letters, digits and a little punctuation, shown in capitals.
const BLOCK = ['fuck', 'shit', 'cunt', 'bitch', 'nigg', 'faggot', 'nazi', 'hitler', 'whore', 'slut', 'pussy', 'penis', 'porn', 'retard', 'wank', 'twat', 'kike', 'chink', 'dildo'];
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
export function cleanName(s) {
  if (typeof s !== 'string') return '';
  const n = s.normalize('NFC').toUpperCase().replace(/[^\p{L}\p{N} .\-_'!?]/gu, '').replace(/\s+/g, ' ').trim();
  if (!n || [...n].length > NAME_MAX) return '';
  const flat = [...n.toLowerCase()].map(c => LEET[c] || c).join('').replace(/[^a-z]/g, '');
  return BLOCK.some(w => flat.includes(w)) ? '' : n;
}

/* ---------- admin ---------- */
async function admin(req, env, url) {
  if (!env.ADMIN_KEY || req.headers.get('Authorization') !== 'Bearer ' + env.ADMIN_KEY) return json({ error: 'not-found' }, 404);
  const DB = env.DB, p = url.pathname, q = url.searchParams;
  if (req.method === 'GET' && p === '/admin/board') {
    const { results } = await DB.prepare('SELECT player, name, score, at FROM scores WHERE game = ? AND day = ? ORDER BY score DESC, at LIMIT 100').bind(q.get('game'), q.get('day') || today()).all();
    return json(results.map(r => ({ ...r, at: new Date(r.at).toISOString() })));
  }
  const b = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  if (p === '/admin/remove') { const r = await DB.prepare('DELETE FROM scores WHERE game = ? AND day = ? AND player = ?').bind(b.game, b.day, b.player).run(); return json({ removed: r.meta.changes }); }
  if (p === '/admin/ban' && isPlayer(b.player)) {
    await DB.prepare('INSERT INTO banned (player, at) VALUES (?, ?) ON CONFLICT DO NOTHING').bind(b.player, Date.now()).run();
    const r = await DB.prepare('DELETE FROM scores WHERE player = ?').bind(b.player).run(); return json({ banned: b.player, removed: r.meta.changes });
  }
  if (p === '/admin/unban') { const r = await DB.prepare('DELETE FROM banned WHERE player = ?').bind(b.player).run(); return json({ unbanned: r.meta.changes }); }
  return json({ error: 'not-found' }, 404);
}

/* ---------- helpers ---------- */
function json(o, status = 200, headers = {}) { return new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', ...headers } }); }
async function allow(limiter, key) { if (!limiter) return true; const { success } = await limiter.limit({ key }); return success; }

const enc = new TextEncoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const hmacKey = env => crypto.subtle.importKey('raw', enc.encode(env.TOKEN_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
async function sign(env, payload) {
  const body = b64(enc.encode(JSON.stringify(payload)));
  return body + '.' + b64(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(body)));
}
async function verify(env, token) {
  if (typeof token !== 'string' || token.length > 600) return null;
  const [body, sig] = token.split('.');
  try {
    if (!body || !sig || !await crypto.subtle.verify('HMAC', await hmacKey(env), unb64(sig), enc.encode(body))) return null;
    const run = JSON.parse(new TextDecoder().decode(unb64(body)));
    return GAMES[run.g] && isDay(run.d) && isPlayer(run.p) && typeof run.t === 'number' && typeof run.n === 'string' ? run : null;
  } catch { return null; }
}
