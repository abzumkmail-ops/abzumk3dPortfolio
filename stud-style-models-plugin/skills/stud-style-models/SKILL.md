---
name: "stud-style-models"
description: "Build 3D models in the Fish Pack / Stud box style (boxes + pyramids, block.png texture) and export optimized FBX files, 2 icon PNGs per model and a Download-all ZIP. Use for stud-style, Fish/Dino Pack, voxel Roblox model packs, FBX + icons."
---

# Stud Style Model Generator

Generate any subject as chunky box models in the Fish Pack / Stud style, view them in a browser page, and export **optimized FBX + 2 icons per model + one Download-all ZIP**.

**Everything except the models is already written and tested.** It lives in this skill's folder (`<skill dir>` = the folder holding this SKILL.md):

| Path | What it is | Do you edit it? |
|---|---|---|
| `kit/models.js` | `PACK` + `DEFS`: the models. Ships with 5 Lucky Blocks as a worked example | **Yes: the only file you write** |
| `kit/fish-build.js` | toolkit `T` + pipeline (dezfight, cull, normalize, blockUV, merge) → `buildFish(def)` | no |
| `kit/fbx-writer.js` | `toFBX(root, opts)`: binary FBX 7.4, one mesh per colour, texture embedded | no |
| `kit/golem-build.js` | `textureReady()`, `blockTex()` | no |
| `kit/icons.js`, `kit/zip.js`, `kit/export.js` | icon renderer, store-only ZIP, `exportPack()` | no |
| `kit/index.html`, `kit/main.js` | viewer: list, orbit, ↑↓ keys, stats, icon thumbs, **Download all** / **Download this model** | no |
| `kit/textures/block.png` | the user's original texture | never (see Gotchas) |
| `scripts/check.mjs` | headless check: stats table, icon contact sheet, FBX re-read, real ZIP | no |

Do not open the kit files to "understand" them. The API you need is documented below. Reading or rewriting them is where most of the effort went before this kit existed.

## Fast path (target: about 3 check runs for a whole pack)

1. **Brief.** One `AskUserQuestion` call with up to 4 questions, offering concrete options. Ask only what is missing from the request:
   - which variants (offer 2–3 themed sets and recommend one),
   - size (longest side in metres, or "all share one body size"),
   - faces yes/no (characters default yes, props/vehicles default no),
   - must-haves (separate named parts, toppers, palette).
   Don't ask for project files: the kit has them. If the user attaches newer originals (`fish-build.js`, `fbx-writer.js`, `block.png`…), copy them over the kit files, then run the check.
2. **Copy the kit** into the project: `cp -r <skill dir>/kit <project>/<pack-slug>` and delete the example models from `models.js` (keep its helpers if they are useful: `onFace`, `qmark`, `sparkles`).
3. **Write `models.js`**: `export const PACK = { title, slug }` and `export const DEFS = [...]` (format below). Write every model in one pass.
4. **Check (quick):** `node <skill dir>/scripts/check.mjs <project>/<pack-slug> <scratchpad>/chk --quick`, then **Read `<scratchpad>/chk/sheet.png`** (top row icon_1, bottom row icon_2, triangle count in each label). One image shows every model; don't take separate screenshots.
5. **Fix** what looks wrong. Re-check only the changed models with `--only=slug_a,slug_b` (it filters the table and sheet; add `--quick`, since a full run always zips the whole pack).
6. **Full check:** run without `--quick`. It clicks the real **Download all**, saves `pack.zip`, and runs `assimp info` on every FBX if assimp is installed (`apt-get install -y assimp-utils`, about 20 s; optional).
7. **Deliver:** commit and push the pack folder, send `pack.zip` and `sheet.png` with SendUserFile, and print the model table (from the check output) plus the checklist. Tell the user to open the viewer with `cd <pack-slug> && python3 -m http.server 8000`.

The first run of `check.mjs` installs three@0.184.0 from npm into a temp cache. unpkg is usually blocked in the sandbox, so the script routes the import map to that local copy. It uses the global Playwright and swiftshader WebGL. Don't build your own test harness.

## Model def

```js
export const PACK = { title: 'Farm Animals', slug: 'farm_animals' };   // ZIP: farm_animals_pack_<N>.zip
export const DEFS = [{
  id: 1, slug: 'cow', name: 'Cow', group: 'Farm',
  size: 1.6,            // longest side in metres after scaling, OR
  // scale: 1.07,       // fixed scale factor instead of size: use when variants must share a body size
  pal: { body: '#ffffff', spot: '#2b2d38', belly: '#ffd9e6', horn: '#f3e7cf' },
  view: { yaw: .9, pitch: .22 },   // optional hero-icon camera
  merge: true,
  tile: .165,           // optional; big models (>5 m): Math.max(.165, size * .03)
  build(T) { /* boxes */ },
}];
```

- Design in **real metres at about final size** (k ≈ 1): 0.165 = 1 stud tile. The check prints `k`; keep it between 0.8 and 1.3 so studs keep their size.
- **Size:** `size` scales the longest side including toppers, so variants with different toppers end up with different body sizes. When a set should match in game (blocks, crates, cars of one class), give every def the same `scale` and report the measured sizes (the check prints them; `manifest.json` stores `size_m` and `dims_m`).
- Default palette keys on every model: `eye #ffffff`, `pupil #16131f`, `shine #ffffff`, `mouth #3a1030`, `tooth #ffffff`. An unknown key falls back to `body`.
- **Texture by key prefix:** `eye`, `pupil`, `shine` → glossy, no texture. `glow*` → no texture, emissive 1.5 (lights, magic, gems that glow). `flat*` → no texture, matte: use it for **small details** such as letters, symbols, stripes thinner than one tile, pupils of props, so a bevel doesn't read as noise. Everything else gets `block.png`.

## Toolkit `T` (as implemented in `kit/fish-build.js`)

| Call | Does |
|---|---|
| `T.b(par, name, key, w, h, d, x, y, z, rx?, ry?, rz?)` | box; `par` null = root. The main tool. |
| `T.g(par, name, x, y, z, rx?, ry?, rz?)` | empty group (pivot for wheels, doors, wings, horns) |
| `T.spike(par, name, key, rad, h, x, y, z, dir=[0,1,0])` | 4-sided pyramid, **base centred at (x,y,z)**, tip along `dir`; 6 tris |
| `T.fin(par, name, key, {x,y,z,rx,ry,rz,len,h,th,n,rake,taper,tip,back})` | `n` boxes stacked up local +Y; box = `th` (x) × `h/n` (y) × `len·(1−taper·i)` (z); each step shifted −Z by `rake·h/n·i` (`back:true` → +Z); last box uses key `tip` |
| `T.pecs(par, key, {x,y,z,droop,yaw,name, ...fin})` | mirrored pair of `fin`s pointing ±X (wings, ears, arms, handles) |
| `T.eyes(par, x, y, z, size, {yaw, pupil, iris, lid, style:'dot'})` | side eyes at ±x, yawed forward |
| `T.feyes(par, x, y, z, size, opts)` | front-facing eyes (+Z) |
| `T.teeth(par, n, from[3], to[3], size, dir)` | row of pyramid teeth |
| `T.body(slices, {bf, split})` | slices front (+Z) → back: `[len, w, h, y, key?, bellyKey?]`; returns `S[i] = {z, z0, z1, top, bot, w, h, y}`, `S.front`, `S.last`, `S.tail` (group from index `split`) |
| `T.anim(group, axis, amp, freq, phase, kind)` | marks a group as moving: excluded from culling. Exports are static; the viewer only spins the model. |
| `T.LR` `[1,-1]`, `T.PI`, `T.r()` seeded random, `T.fish` root, `T.pal` | |

`buildFish(def)` returns `{ root, tris, parts, mats, dims, k, pushes, culled }`. `root` holds one Mesh per palette key, already baked, scaled and resting on Y = 0.

**Face decal helper** (in the example `models.js`, copy it for props): `onFace(T, name, key, face, U, V, du, dv, depth, raise)` puts a flat box on a cube face (`'+z'`, `'-x'`, `'+y'`…) in face coordinates (U right, V up as seen from outside). Use it for logos, symbols, windows and panels on boxy props.

## Style rules

1. Only boxes and pyramids. Round = stacked stepped slices. Fins, horns, leaves, flames = 2–5 boxes shrinking toward the tip.
2. Part sizes near multiples of 0.165, so faces get whole tiles (tile count = `max(1, round(size·k/0.165))`).
3. Front/nose **+Z**, Y up, rests on Y = 0. Chunky, friendly proportions: oversized head, eyes, wheels, handles.
4. Detail is **colour, not geometry**: thin boxes (0.02–0.06 m) in another key, or a body slice in another colour, which is free.
5. Cartoon faces for creatures/characters: big square eyes + white `shine`, thin mouth, pink cheeks, chunky white teeth on predators. Props/vehicles only if asked.
6. Groups for anything that moves (wheels, doors, wings, tail, jaw), named clearly (`wheel_FL`, `door_L`), mirrored with `T.LR`.
7. Materials are fixed by the kit (roughness .72, flatShading, block.png). Don't change the texture, tile size or pipeline.

## Design for low triangles and no flicker

The pipeline fixes what it can, but design decides the count:

- A box costs 12 tris; a face buried in or flush against **one other** box is culled. A small decal half-sunk into a body ≈ 10 tris; a box under a box ≈ 8.
- Culling checks **one covering box at a time**. A face hidden only by the union of several boxes stays. Size parts so a single box covers them (e.g. sink frame bars into the core so their inner faces sit inside it).
- Rotated boxes (not multiples of 90°) are never culled and only de-z-fought inside their own group. Use rotation for horns and wings, not for big body parts.
- **Z-fighting:** `dezfight` pushes a later box out by 0.004 m when same-facing faces are coplanar **and overlap in area**. Faces that only touch along an edge are fine. Aim for `push = 0` in the check table: overlays should stand proud (≥ 0.01 m) or be half-sunk, not flush.
- Budgets (lower is better): small models 300–600, creatures and props ≤ 1,500, vehicles and buildings ≤ 3,000. Flag anything above its band and say why.

| Subject | Body | Detail | Groups |
|---|---|---|---|
| Land animal / dino | `T.body` head→tail, 4 stepped legs | eyes, snout, spots, plates (`T.fin`) | legs, tail, jaw |
| Bird / flyer | short `T.body`, `T.pecs` wings | beak (2 boxes or pyramid), eyes | wings, tail |
| Fish | `T.body` slices; stripes = thin slices in another key | fins (`T.fin`), fan/fork tail = 3–5 / 2 fins spread | tail |
| Vehicle | chassis + cab + hood boxes | windows, lights, bumpers, stripes as thin boxes | `wheel_*` (2 crossed boxes + hub), doors |
| Building | base box + 2–3 shrinking roof slabs | windows/door as raised thin boxes, chimney | door, sign |
| Block / crate / prop | core cube + edge frame (12 bars sunk into the core) | `onFace` decals, `flat*` symbols, `glow*` gems | lid |
| Plant / rock | stacked shrinking boxes | fruit, flowers, moss as small boxes | none |
| Character / robot | torso, head, 4 limbs | `T.feyes`, belts, buttons | arms, legs, head |
| Weapon / tool | long boxes along Z | guard, grip, `glow*` gems | none |

## Colours

Saturated toy colours plus a pale belly/light side; secondary parts slightly darker or lighter; one accent for tips/trims. Mouths, gaps and tyres dark wine or navy (`#3a1030`, `#7a2410`, `#141a3a`, `#2b2d38`), gums `#ff5c86`, teeth white. Glow colours read pastel after ACES tone mapping, so pick them more saturated than you want them to look. Variants of one set need clearly different **main + frame** colours (e.g. a "golden" and a "classic yellow" block looked alike until the frame colours split them).
References: Great White `#5b9be0`/belly `#ffffff`/fin `#4a86cc`; Hammerhead `#3fb8b0`/`#f0fffd`; Clownfish `#ff7a12`/white/stripe `#1b1720`. Group chip colours: `#3fa9ff #ff8a1f #b07bff #2fd8c8 #7ee05a #ff6b3d #ffb02a`.

## Gotchas (each one cost a full extra iteration before)

- **`block.png` is a transparent shading overlay** (alpha only, max ~45%, RGB black). The kit composites it over white for the preview and icons (`golem-build.js`) and embeds the **untouched** file in the FBX, where Roblox shows the part colour through the transparent areas. Black gaps between studs in the viewer mean someone bypassed `golem-build.js`. Don't "fix" or redraw the texture.
- **Sizes:** when a def has toppers, `size` shrinks the body. Use `scale` for matching sets (see Model def) instead of guessing sizes and re-running.
- **Ambiguous toppers:** horns, crowns and gems make the top face crowded. Skip decals on faces a topper covers (the example's `faces` option).
- **Long stacks of small offsets read badly:** a 4-step horn that shifts sideways at every step looked like a stack of balls. Keep step offsets small and consistent, and give the tip an accent or `glow*` key.
- The check exits clean only with **no page errors and no HTTP ≥ 400**. A 404 in the list means a missing file in the pack folder.

## FBX / ZIP (already implemented, don't re-derive)

- Binary FBX 7.4, one Model + Geometry + Material per palette key, positions deduplicated, normals per polygon-vertex, UVs indexed, `DiffuseColor` in sRGB, glow keys get `EmissiveColor`/`EmissiveFactor`, all meshes in root space, `UnitScaleFactor 100` (metres), Y up, front +Z, static only. `EMBED_TEXTURE` in `export.js`: `true` embeds block.png per FBX; `false` ships one shared `fbx/block.png` (smaller ZIP).
- ZIP: `<slug>_pack_<N>/fbx/01_slug.fbx…`, `icons/01_slug_icon_1.png` (hero 3/4, yaw 1.05 / pitch .22 or `def.view`) + `_icon_2.png` (side, yaw π/2), 512×512 transparent, cropped with 8% padding; `manifest.json`; `README.txt` (Roblox Studio: Home > Import 3D).
- The FBX is written before the icons render; the icon renderer rotates the root and resets it.

## Checklist before saying done

1. Only boxes and pyramids; whole-tile part sizes; `k` between 0.8 and 1.3 (or scaled `tile` for big models).
2. Original `block.png` untouched; untextured only `eye`, `pupil`, `shine`, `glow*`, `flat*`.
3. Front +Z, Y up, on Y = 0; sizes reported from the check output.
4. Check table: every FBX re-read `ok`, `push` 0 (or explained), tris within budget (or explained), no page errors.
5. `sheet.png` looked at: every model reads at icon size, nothing cropped, variants clearly different.
6. Full run produced `pack.zip` with `fbx/`, `icons/`, `manifest.json`, `README.txt`.
7. Pack folder committed and pushed; ZIP + sheet sent; final table: id, name, size (W×H×D), triangles, meshes.
