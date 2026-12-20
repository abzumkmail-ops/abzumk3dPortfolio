---
name: cut-counter-short
description: Render a fast-paced, satisfying ~19 s vertical (720x1280) 3D YouTube Short / Reel / TikTok in the "3x more cuts every round" format. Any food or object (lime, pizza, watermelon, cake, donut, burger, cheese, soap, anything) sits alone in the middle of a clean, colorful seamless backdrop (a bold gradient chosen to contrast with the item, soft shadows, no clutter). A knife cuts it in 5 quick rounds (3, 9, 27, 81, 243 cuts) with a live "X cuts / N pieces" counter. Each round the item falls apart into a real rigid-body physics pile, with ASMR chop sounds and an impact sound for every piece. Use this whenever the user wants a cutting / slicing / dicing video, a "how many pieces" or "cut it X times" short, a satisfying 3D food-cutting clip, or another of these videos with a new item, even if they don't name the skill.
---

# Cut-counter Short

The video is fully procedural and cheap: Three.js and the Rapier physics engine run in headless Chromium (SwiftShader), frames are piped into ffmpeg, and Python builds the sound from the actual simulation. No network or paid services are needed; everything is in `scripts/vendor/`. A video takes about 8-12 min of CPU, mostly physics for the last two rounds.

Requirements: Node 18+, the `playwright` npm package with Chromium, ffmpeg, Python 3 with numpy.

## Make a video
```bash
node <skill>/scripts/render.mjs --item pizza --out out/pizza.mp4
```
Built-in items (25): food `lime orange tomato apple watermelon pizza cake donut lemon kiwi avocado strawberry peach bloodorange dragonfruit cheese burger sushi egg bread` and satisfying non-food `kineticsand soap candle crayon clayball`.
Batch: `node <skill>/scripts/render-all.mjs [--gpu] [--jobs 2] [--items a,b | all]` renders the 20-item `LINEUP` into `scripts/out/`, skipping finished ones. Use `--gpu` on a machine with a graphics card (it's much faster; the log prints which renderer is in use).
Options: `--introA "3x more cuts" --introB "every round"` (opening text), `--fps 60`, and color overrides `--bg1 ffc4b6 --bg2 ff7a86 --ink ffffff --ink2 fff0ee` (backdrop gradient center/edge and counter text, hex without `#`).

Always look at stills first (about 1-3 min), then do the full render in the background:
```bash
node <skill>/scripts/render.mjs --item pizza --out /tmp/p.mp4 --stills 0.5,2.6,5.5,9.5
```
This writes `/tmp/p_<time>.jpg`. Check that the item reads clearly, cut faces show the right inside colors, and pieces stay mostly on the board.

## Any other item
Write a file that does `export default {...}` (import helpers from `./items.js`, which is served next to it). Render it with `--itemfile path/to/item.js`. The fields:

- `size: [hx, hy, hz]`: half-extents of the bounding box, centered at the origin with y up. Keep the largest horizontal size under ~1.9 (the board radius is 2.7). A lime is about `[1, .97, 1]`.
- `axes`: which axes get cut. Default `['x','z','y']`; use `['x','z']` for flat things like pizza, cookies or bread slices, so they're cut into squares, not split horizontally.
- `sdf(x,y,z)`: the shape as a signed distance (negative inside). Combine the helpers `sphere`, `ellipsoid`, `roundCyl`, `box`, `torus`, `smin`, `smax`. Toppings can be unioned in with `Math.min`.
- `skin(x,y,z) → [r,g,b]` (0-1, sRGB): the outside color at a surface point. Use `fbm`/`noise` for natural variation, but keep frequencies ≲ 15: color is stored per vertex, so finer detail turns to blotches. The shader adds fine bump detail on its own.
- `inside(x,y,z,d) → [r,g,b]`: the color of the cut faces. `d` is the (negative) depth below the surface; use it for peel, rind or frosting layers, use y-bands for layers and angle for segments. This is what makes it look real, so model the real cross-section.
- `line`: the color of the cut lines drawn on the skin before it falls apart.
- `bg: [center, edge]` and `shadow`: the backdrop gradient and shadow tint. Pick a bold color that contrasts with the item (coral behind green, teal behind red and yellow, blue behind orange) and a dark shadow tint of the same hue. Optional `ink`/`ink2` set the text colors (default white).
- `sound`: `juicy` (default; fruit and food: crunch + squelch, juicy plips), `sand` (kinetic sand, clay: soft shhk + pff crumbles), `hard` (soap, wax, crayon: waxy scrape + clicky ticks).
- `mat`: `{rough, inRough, clearcoat, bump, bumpFreq, inBump}`: skin and inside roughness, gloss, and bump. Juicy things get a lower `inRough`; bread and cake higher. Clearcoat only shows on the skin.

The `ITEMS` in `scripts/items.js` (lime citrus segments, watermelon rind and seeds, pizza layers and pepperoni, cake layers, donut glaze and sprinkles) are good examples to copy. If the user wants an item kept, add it to `ITEMS`.

## How it works (for edits)
- `scene.html`: `ROUNDS` sets the pace: `cs`/`ce` = cut start/end, `sp` = when it falls apart, `C` = cuts that round, `pop` = how hard pieces fall outward. `END` = video length. The knife stroke is in `renderAt` (fast chop, short hold, lift). Piece counts are exact: occupied cells of the cut grid, merged for partial cuts.
- Pieces: rounds with ≤1400 pieces get real meshes (surface nets on shape ∩ cell box, `mesh.js`) with convex-hull colliders. Bigger rounds use instanced boxes, sampled down to at most 15k physics bodies; the counter still shows the true count. Each split starts with a short slow-motion burst (`simTarget`).
- Physics: Rapier, stepped in order during the render, so it's deterministic. Gravity `G`, friction and restitution are in `buildSim`. If pieces fly off the board, lower `pop` or the `.2` outward factor.
- Look: the canvas is transparent over a CSS radial gradient, and an invisible `ShadowMaterial` floor catches only the soft VSM shadows, so the background stays seamless. The reflections are neutral (tinted slightly toward the backdrop), so the steel knife reads as steel.
- Sound (`sfx.py`, stereo ASMR, no music): each cut has a granular fibre crunch while the blade passes through (from blade entry to contact; both times come from the knife stroke), then a crisp surface "tock" with a faint steel ring at contact. The pitch rises slightly as a round speeds up. Every physics landing becomes a juicy pitch-dropping "plip" (lower and heavier for big pieces), panned to where it landed; big swarms turn into sandy rain. A short room reverb and a gentle limiter finish it.
