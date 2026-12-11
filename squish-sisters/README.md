# Squish Sisters

A drop-and-merge jelly game with eleven slime girls. Plain HTML, CSS and JavaScript: open `index.html` in a browser, no build step.

| File | What it holds |
| --- | --- |
| `../shared/` | The sisters' looks and outfits, character drawing, audio engine and common styles (shared with Loop de Goo) |
| `js/data.js` | Quests, snacks, rooms, prices and tuning |
| `js/physics.js` | Soft-body jar physics and the squished outlines |
| `js/game.js` | Rules, scoring, rendering, input |
| `js/audio.js` | The song and sound effects |
| `js/rooms.js` | Painted backdrops |
| `js/ui.js`, `js/save.js` | Menus, HUD, saved progress |
| `dev/art.html` | Every sister, expression and outfit on one page |
| `dev/bot.js` | Fast playtest bot for balance checks: load it on the page, then run `bots('classic', 1, 10, true)` |

Progress is kept in the browser's localStorage.

Part of the Slime Sisters Arcade: the code both games use (the sisters' looks, the character art, the audio engine and the common styles) is in `../shared/`.
