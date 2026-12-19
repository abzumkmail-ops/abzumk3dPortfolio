---
name: cut-counter-short
description: Render a ~22 s vertical (720x1280, 30 fps) 3D YouTube Short / Reel / TikTok in the "3x more cuts every round" format — a fruit or vegetable on a round end-grain cutting board in front of a green wall gets cut in 5 rounds (3, 9, 27, 81, 243 cuts) with a live "X cuts / N pieces" counter, a knife, piles of pieces, a slow orbiting camera and synthesized chop / scatter sounds. Use this whenever the user wants a cutting video, "how many pieces" video, "cut it X times" short, slicing/dicing satisfying 3D clip, or asks for another one of these with a different item (orange, tomato, apple, watermelon, onion, blueberry, or a custom color item), even if they don't say "skill".
---

# Cut-counter Short

Everything renders locally and cheaply: a Three.js scene in headless Chromium (SwiftShader), frames piped straight to ffmpeg, audio synthesized by Python. One video takes ~4-5 min of CPU. No assets or network needed (three.js and the Oswald font are bundled in `scripts/vendor/`).

## Requirements
Node 18+, the `playwright` npm package with Chromium, ffmpeg, Python 3 with numpy.

## Make a video
```bash
node <skill>/scripts/render.mjs --item orange --out out/orange.mp4
```
- `--item`: `lime` (default), `orange`, `tomato`, `apple`, `watermelon`, `onion`, `blueberry`.
- Custom item: any preset plus color overrides (hex without `#`): `--skin 7b3fa0 --skin2 9a5cc0 --flesh f0e0ff --rind ffffff --line ffffff`.
- Intro text: `--introA "3x more cuts" --introB "every round"`.
- `--fps 60` for smoother output (twice as long to render).

Before a full render, check the look with stills (seconds, takes ~10 s):
```bash
node <skill>/scripts/render.mjs --item tomato --out /tmp/t.mp4 --stills 0.5,3.6,5.5,13.8,21
```
This writes `/tmp/t_<time>.jpg`. Look at them, then do the full render. Render in the background, because it takes several minutes.

## Adding a new item
Add an entry to `PRESETS` in `scripts/scene.html`: `skin` and `skin2` (skin texture), `flesh` (inside), `rind` (the band just under the skin), `line` (the cut lines drawn on the skin), `sy` (vertical squash, e.g. 0.9 for a tomato) and `stripes:true` for a striped skin. The layout, timing, camera and sound stay the same for every item. That's the point of the format.

## How it's built (when editing)
- `scene.html`: the `ROUNDS` table sets the timing: `cs`/`ce` = cut start/end, `sp` = when it falls apart into pieces, and `N` = cuts per axis. The piece counts are exact: cells of the cut grid that touch the sphere. Rounds 1-3 use real clipped-sphere pieces. Rounds 4-5 use instanced cubes, sampled down to stay fast. `window.renderAt(t)` is deterministic, so each frame renders the same way every time.
- `render.mjs`: a tiny static server, Playwright, then JPEG frames piped into ffmpeg (libx264, CRF 20) plus the audio.
- `sfx.py`: takes `EVENTS` (chops, whooshes, splits) from the scene and makes the knife chops, the piece scatter (it turns sandy once a round has over 5k pieces) and a soft 120 bpm pluck bed.
