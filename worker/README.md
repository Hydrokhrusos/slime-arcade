# Score server

Daily high scores for both games: a Cloudflare Worker (`src/index.js`) with a D1 database (`schema.sql`). The games talk to it through `../shared/scores.js`.

## What's ranked

Only the daily runs, and they are played on the same terms by everyone:

- **Squish Sisters, Daily jar:** the same drops for everyone, and a guest partner picked from the date whose perk is at level 3 for everyone. Your own partner and hearts don't count. Rescue is Classic only.
- **Loop de Goo, Daily run:** the same guest sister for everyone, and the blanket is always 768 × 480 (turned on tall screens), so screen size doesn't change how many critters there are.

Classic and Rush stay unranked. Boards turn over at midnight UTC. Each browser keeps its best score per day; the name is typed on the results screen (up to 15 characters, shown in capitals) and remembered.

## Cheating

The Worker turns away runs that couldn't have happened and limits how often anyone can post. It is basic on purpose: a determined player can still post a fake score, so check the boards now and then and use the admin calls below to remove scores and ban browsers.

## Run it locally

```powershell
cd worker
npm install
copy .dev.vars.example .dev.vars    # then put two long random strings in it
npm run db:local
npm run dev                          # http://127.0.0.1:8787
```

Serve the arcade on port 8125 (the `arcade` entry in `.claude/launch.json`). The games use the local Worker whenever they're opened from `localhost` or `127.0.0.1`.

## Deploy

1. Make a free Cloudflare account, then run `npx wrangler login` in `worker/`.
2. `npx wrangler d1 create slime-arcade-scores`, and put the `database_id` it prints into `wrangler.toml`.
3. `npm run db:remote` creates the tables.
4. Set the two secrets, each a long random string: `npx wrangler secret put TOKEN_SECRET` and `npx wrangler secret put ADMIN_KEY`.
5. Check `ALLOWED_ORIGINS` in `wrangler.toml`: it must be the address the games are served from (for GitHub Pages, `https://<user>.github.io`, with no path).
6. `npm run deploy`. Paste the `https://slime-arcade-scores.<you>.workers.dev` address it prints into `PROD` at the top of `shared/scores.js`, then commit and push.

For GitHub Pages: in the repository's Settings → Pages, deploy from the `main` branch, root folder. Until `PROD` is filled in, the online games simply hide the boards.

Everything fits Cloudflare's free plan. If it is ever exceeded, requests fail until the daily limits reset; nothing is billed.

## Admin

All admin calls need `Authorization: Bearer <ADMIN_KEY>`.

```sh
# today's board with each entry's browser id
curl -H "Authorization: Bearer $KEY" "https://<worker>/admin/board?game=squish&day=2026-12-11"
# take one entry off a board
curl -X POST -H "Authorization: Bearer $KEY" -d '{"game":"squish","day":"2026-12-11","player":"<id>"}' https://<worker>/admin/remove
# ban a browser: removes all its scores and stops it posting
curl -X POST -H "Authorization: Bearer $KEY" -d '{"player":"<id>"}' https://<worker>/admin/ban
curl -X POST -H "Authorization: Bearer $KEY" -d '{"player":"<id>"}' https://<worker>/admin/unban
```

`game` is `squish` or `loop`.
