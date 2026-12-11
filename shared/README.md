# Shared code

Code used by both games (Squish Sisters and Loop de Goo) and by the arcade page. The games load it as `../shared/`, so serve the arcade folder (not a single game's folder) when running a game from a web server. Opening a game's `index.html` straight from disk works too.

| File | What it holds | Used by |
| --- | --- | --- |
| `cast.js` | The eleven sisters' looks, bios and lines (`GIRLS`, `TOP`) and the outfits (`OUTFITS`) | both games, arcade |
| `art.js` | All character drawing: jar icons, portraits, outfits | both games, arcade |
| `synth.js` | The audio engine (`Synth`): buses, music scheduler, tone, noise and voice synths. Each game's `js/audio.js` brings the song and sound effects | both games |
| `base.css` | Common styles (cards, round buttons, title lettering, the "All games" link). Load before the game's `style.css` | both games |
| `scores.js` | Daily high scores: run tickets, the name entry on the results screen and the boards. Talks to the Worker in `../worker`; paste the deployed address into `PROD` | both games |
| `arcade-link.js` | Adds the "All games" link when a game is opened from the arcade (`?arcade`) | both games |

A change here changes every game.
