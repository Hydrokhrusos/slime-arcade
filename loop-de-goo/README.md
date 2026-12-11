# Loop de Goo

Steer a slime girl around a picnic blanket. Her goo trail follows her; cross it to close a loop and every critter inside gets hugged. A loop's points are multiplied by how many critters it holds. Spiky burrs snip the goo, pop any loop they are inside, and cost a heart if you bump into them.

Open `index.html` in a browser, or serve the arcade folder above this one (`python -m http.server`) and open `/loop-de-goo/`. Progress is saved in that browser's localStorage.

| File | What it holds |
| --- | --- |
| `../shared/` | The sisters' looks and outfits, character drawing, audio engine and common styles (shared with Squish Sisters) |
| `js/data.js` | Tuning, critters, talents, missions |
| `js/critters.js` | Critter, power bubble and blanket drawing |
| `js/game.js` | Rules, spawning, loops, collisions, rendering, input |
| `js/ui.js` | Title, HUD, dialogs, missions, results |
| `js/audio.js` | The song and sound effects |
| `js/save.js` | localStorage save |
| `dev/bot.js` | Playtest bot for balancing (not loaded by the game) |

Part of the Slime Sisters Arcade: the code both games use (the sisters' looks, the character art, the audio engine and the common styles) is in `../shared/`.
