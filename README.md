# Slime Sisters Arcade

Two browser games starring eleven slime girl sisters.

**Play it:** https://hydrokhrusos.github.io/slime-arcade/

- **[Squish Sisters](squish-sisters/)**: drop sisters into the candy jar. Two that match merge into a bigger one, all the way up to Queen Regina. Classic, Rush and Daily modes.
- **[Loop de Goo](loop-de-goo/)**: steer a sister and close loops with her stretchy goo around the critters. Keep the spiky burrs out! Includes a Daily run.

Progress and best scores are saved in your browser. The daily runs are the same for everyone each day and have online high-score boards that turn over at midnight UTC.

## Run it locally

Plain HTML, CSS and JavaScript, with no build step. Serve the whole folder (the games load `../shared/`) and open it in a browser:

```powershell
python -m http.server 8125
```

Then go to http://localhost:8125/. Opening `index.html` straight from disk works too.

## What's where

| Folder | What it holds |
| --- | --- |
| `index.html` | The arcade page that links to both games |
| [`squish-sisters/`](squish-sisters/README.md) | The drop-and-merge game |
| [`loop-de-goo/`](loop-de-goo/README.md) | The loop-drawing game |
| [`shared/`](shared/README.md) | Code both games use: the sisters' looks and art, the audio engine, common styles and the score boards |
| [`worker/`](worker/README.md) | The score server: a Cloudflare Worker with a D1 database, and how to run, deploy and moderate it |

Each folder's README has the details.

## Publishing

The site is served by GitHub Pages from the `main` branch, root folder. Pushing to `main` updates it.
